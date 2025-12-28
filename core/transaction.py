from dataclasses import dataclass, field
import hashlib
import json
import time
from typing import Dict


def _compute_tx_id(tx_type: str, payload: Dict, timestamp: float) -> str:
    raw = json.dumps({"tx_type": tx_type, "payload": payload, "timestamp": timestamp}, sort_keys=True)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


@dataclass
class Transaction:
    tx_type: str
    payload: Dict
    timestamp: float = field(default_factory=time.time)
    tx_id: str = field(init=False)

    def __post_init__(self) -> None:
        self.tx_id = _compute_tx_id(self.tx_type, self.payload, self.timestamp)

    def to_dict(self) -> Dict:
        return {
            "tx_id": self.tx_id,
            "tx_type": self.tx_type,
            "payload": self.payload,
            "timestamp": self.timestamp,
        }


class NFTMintTx(Transaction):
    def __init__(self, token_id: str, metadata: Dict, owner: str, created_at: float = None) -> None:
        ts = created_at or time.time()
        payload = {"token_id": token_id, "metadata": metadata, "owner": owner, "created_at": ts}
        super().__init__(tx_type="NFT_MINT", payload=payload, timestamp=ts)


class TransferTx(Transaction):
    def __init__(self, token_id: str, from_owner: str, to_owner: str, timestamp: float = None) -> None:
        payload = {"token_id": token_id, "from": from_owner, "to": to_owner}
        super().__init__(tx_type="TRANSFER", payload=payload, timestamp=timestamp or time.time())


class SensorTx(Transaction):
    def __init__(self, token_id: str, temperature: float, location: str, timestamp: float = None) -> None:
        payload = {"token_id": token_id, "temperature": temperature, "location": location}
        super().__init__(tx_type="SENSOR", payload=payload, timestamp=timestamp or time.time())


def transaction_from_dict(data: Dict) -> Transaction:
    tx_type = data.get("tx_type")
    payload = data.get("payload", {})
    timestamp = data.get("timestamp", time.time())
    try:
        if tx_type == "NFT_MINT":
            return NFTMintTx(
                token_id=payload["token_id"],
                metadata=payload["metadata"],
                owner=payload["owner"],
                created_at=timestamp,
            )
        if tx_type == "TRANSFER":
            return TransferTx(
                token_id=payload["token_id"],
                from_owner=payload.get("from", ""),
                to_owner=payload.get("to", ""),
                timestamp=timestamp,
            )
        if tx_type == "SENSOR":
            return SensorTx(
                token_id=payload["token_id"],
                temperature=payload["temperature"],
                location=payload.get("location", ""),
                timestamp=timestamp,
            )
    except KeyError:
        pass
    return Transaction(tx_type=tx_type or "GENERIC", payload=payload, timestamp=timestamp)
