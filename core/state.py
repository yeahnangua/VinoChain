from typing import Dict, List, TYPE_CHECKING

from core.nft import NFTRegistry, NFTToken

if TYPE_CHECKING:
    from core.contract import SmartContractEngine
    from core.transaction import Transaction


class WorldState:
    def __init__(self, registry: NFTRegistry, sensors: Dict = None, events: List = None) -> None:
        self.registry = registry
        self.sensors: Dict[str, List[Dict]] = sensors or {}
        self.events: List[Dict] = events or []

    def apply_transaction(self, tx: "Transaction", contract_engine: "SmartContractEngine") -> None:
        if tx.tx_type == "NFT_MINT":
            payload = tx.payload
            token = NFTToken(
                token_id=payload["token_id"],
                metadata=payload["metadata"],
                owner=payload["owner"],
                status="OK",
                created_at=payload["created_at"],
            )
            self.registry.mint(token)
        elif tx.tx_type == "TRANSFER":
            self.registry.transfer(tx.payload["token_id"], tx.payload["to"])
        elif tx.tx_type == "SENSOR":
            token_id = tx.payload["token_id"]
            if not self.registry.get(token_id):
                return
            reading = {
                "timestamp": tx.timestamp,
                "temperature": tx.payload["temperature"],
                "location": tx.payload.get("location", ""),
            }
            contract_engine.evaluate(token_id, reading, self)
            self.sensors.setdefault(token_id, []).append(reading)

    def mark_damaged(self, token_id: str) -> None:
        self.registry.mark_damaged(token_id)

    def add_event(self, event: Dict) -> None:
        self.events.append(event)
