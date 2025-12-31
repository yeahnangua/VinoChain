import time
from typing import List, Tuple, Optional

from config import CHAIN_FILE, MEMPOOL_FILE, DIFFICULTY
from core.block import Block
from core.transaction import Transaction, transaction_from_dict
from storage.json_store import read_json, write_json


class Blockchain:
    def __init__(self, difficulty: int = DIFFICULTY) -> None:
        self.difficulty = difficulty
        self.chain: List[Block] = []
        self.mempool: List[Transaction] = []
        self._load_chain()
        self._load_mempool()

    def _load_chain(self) -> None:
        data = read_json(CHAIN_FILE, [])
        if not data:
            genesis = Block(index=0, timestamp=time.time(), transactions=[], prev_hash="0")
            genesis.hash = genesis.compute_hash()
            self.chain = [genesis]
            self._save_chain()
            return
        self.chain = []
        for item in data:
            block = Block(
                index=item["index"],
                timestamp=item["timestamp"],
                transactions=item["transactions"],
                prev_hash=item["prev_hash"],
                nonce=item.get("nonce", 0),
                hash=item.get("hash", ""),
            )
            self.chain.append(block)

    def _load_mempool(self) -> None:
        data = read_json(MEMPOOL_FILE, [])
        self.mempool = [transaction_from_dict(item) for item in data]

    def _save_chain(self) -> None:
        write_json(CHAIN_FILE, [block.to_dict() for block in self.chain])

    def _save_mempool(self) -> None:
        write_json(MEMPOOL_FILE, [tx.to_dict() for tx in self.mempool])

    def add_transaction(self, tx: Transaction) -> None:
        self.mempool.append(tx)
        self._save_mempool()

    def mine_pending_transactions(self) -> Tuple[Optional[Block], List[Transaction]]:
        if not self.mempool:
            return None, []
        txs = self.mempool[:]
        block = Block(
            index=len(self.chain),
            timestamp=time.time(),
            transactions=[tx.to_dict() for tx in txs],
            prev_hash=self.chain[-1].hash,
        )
        block.hash = self._proof_of_work(block)
        self.chain.append(block)
        self.mempool = []
        self._save_chain()
        self._save_mempool()
        return block, txs

    def _proof_of_work(self, block: Block) -> str:
        block.nonce = 0
        computed_hash = block.compute_hash()
        target = "0" * self.difficulty
        while not computed_hash.startswith(target):
            block.nonce += 1
            computed_hash = block.compute_hash()
        return computed_hash

    def get_history(self, token_id: str) -> List[dict]:
        history = []
        for block in self.chain:
            for tx in block.transactions:
                payload = tx.get("payload", {})
                if payload.get("token_id") == token_id:
                    tx_type = tx.get("tx_type")
                    if tx_type in ("TRANSFER", "SENSOR"):
                        history.append(tx)
        return history
