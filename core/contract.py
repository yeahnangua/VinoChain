from typing import Dict, TYPE_CHECKING

if TYPE_CHECKING:
    from core.state import WorldState


class SmartContractEngine:
    def __init__(self, threshold_c: float, breach_seconds: int) -> None:
        self.threshold_c = threshold_c
        self.breach_seconds = breach_seconds

    def evaluate(self, token_id: str, reading: Dict, state: "WorldState") -> None:
        readings = state.sensors.get(token_id, [])
        if len(readings) < 1:
            return
        token = state.registry.get(token_id)
        if not token or token.status == "DAMAGED":
            return
        previous = readings[-1]
        prev_hot = previous["temperature"] > self.threshold_c
        curr_hot = reading["temperature"] > self.threshold_c
        gap = reading["timestamp"] - previous["timestamp"]
        if gap < 0:
            return
        if prev_hot and curr_hot and gap >= self.breach_seconds:
            state.mark_damaged(token_id)
            event = {
                "token_id": token_id,
                "rule": "TEMP_BREACH",
                "threshold_c": self.threshold_c,
                "prev_timestamp": previous["timestamp"],
                "timestamp": reading["timestamp"],
                "prev_temp": previous["temperature"],
                "curr_temp": reading["temperature"],
                "duration_sec": gap,
                "status": "DAMAGED",
            }
            state.add_event(event)
