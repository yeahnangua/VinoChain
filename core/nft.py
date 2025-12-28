from dataclasses import dataclass
from typing import Dict, List, Optional


@dataclass
class NFTToken:
    token_id: str
    metadata: Dict
    owner: str
    status: str
    created_at: float

    def to_dict(self) -> Dict:
        return {
            "token_id": self.token_id,
            "metadata": self.metadata,
            "owner": self.owner,
            "status": self.status,
            "created_at": self.created_at,
        }

    @staticmethod
    def from_dict(data: Dict) -> "NFTToken":
        return NFTToken(
            token_id=data["token_id"],
            metadata=data["metadata"],
            owner=data["owner"],
            status=data.get("status", "OK"),
            created_at=data["created_at"],
        )


class NFTRegistry:
    def __init__(self, tokens: Dict[str, NFTToken] = None) -> None:
        self.tokens = tokens or {}

    def mint(self, token: NFTToken) -> None:
        if token.token_id in self.tokens:
            raise ValueError("Token already exists")
        self.tokens[token.token_id] = token

    def transfer(self, token_id: str, new_owner: str) -> None:
        if token_id not in self.tokens:
            raise KeyError("Token not found")
        self.tokens[token_id].owner = new_owner

    def mark_damaged(self, token_id: str) -> None:
        if token_id not in self.tokens:
            raise KeyError("Token not found")
        self.tokens[token_id].status = "DAMAGED"

    def get(self, token_id: str) -> Optional[NFTToken]:
        return self.tokens.get(token_id)

    def list_all(self) -> List[Dict]:
        return [token.to_dict() for token in self.tokens.values()]
