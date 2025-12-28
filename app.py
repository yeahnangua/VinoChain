import copy
import time
import uuid

from flask import Flask, jsonify, request, render_template

from config import (
    DIFFICULTY,
    TEMP_THRESHOLD_C,
    TEMP_BREACH_SECONDS,
    NFT_FILE,
    SENSOR_FILE,
    EVENTS_FILE,
)
from core.blockchain import Blockchain
from core.contract import SmartContractEngine
from core.nft import NFTRegistry, NFTToken
from core.state import WorldState
from core.transaction import NFTMintTx, TransferTx, SensorTx
from storage.json_store import read_json, write_json

app = Flask(__name__)


def get_json_body():
    payload = request.get_json(silent=True)
    if payload is None or not isinstance(payload, dict):
        return None
    return payload


def load_registry() -> NFTRegistry:
    nft_data = read_json(NFT_FILE, [])
    tokens = {}
    for item in nft_data:
        token = NFTToken.from_dict(item)
        tokens[token.token_id] = token
    return NFTRegistry(tokens=tokens)


def save_registry(registry: NFTRegistry) -> None:
    write_json(NFT_FILE, registry.list_all())


def load_sensors() -> dict:
    return read_json(SENSOR_FILE, {})


def save_sensors(sensors: dict) -> None:
    write_json(SENSOR_FILE, sensors)


def load_events() -> list:
    return read_json(EVENTS_FILE, [])


def save_events(events: list) -> None:
    write_json(EVENTS_FILE, events)


blockchain = Blockchain(difficulty=DIFFICULTY)
registry = load_registry()
state = WorldState(registry=registry, sensors=load_sensors(), events=load_events())
contracts = SmartContractEngine(TEMP_THRESHOLD_C, TEMP_BREACH_SECONDS)


# ==================== HTML Routes ====================

@app.route("/")
def index():
    return render_template("spa.html")


@app.route("/producer")
def producer_page():
    return render_template("spa.html")


@app.route("/logistics")
def logistics_page():
    return render_template("spa.html")


@app.route("/transfer")
def transfer_page():
    return render_template("spa.html")


@app.route("/explorer")
def explorer_page():
    return render_template("spa.html")


@app.route("/tamper")
def tamper_page():
    return render_template("spa.html")


# ==================== API Routes ====================

@app.get("/api/chain")
def get_chain():
    return jsonify({"length": len(blockchain.chain), "chain": [b.to_dict() for b in blockchain.chain]})


@app.get("/api/chain/validate")
def validate_chain():
    errors = []
    broken_links = []
    chain = blockchain.chain
    for i in range(1, len(chain)):
        block = chain[i]
        prev_block = chain[i - 1]
        computed = block.compute_hash()
        if block.hash != computed:
            errors.append({"index": block.index, "reason": "Hash mismatch"})
        if not computed.startswith("0" * DIFFICULTY):
            errors.append({"index": block.index, "reason": "Invalid PoW"})
        if block.prev_hash != prev_block.hash:
            broken_links.append({
                "index": block.index,
                "expected": prev_block.hash,
                "actual": block.prev_hash,
            })
    valid = len(errors) == 0 and len(broken_links) == 0
    return jsonify({"valid": valid, "errors": errors, "broken_links": broken_links})


def values_equal(orig, mod):
    """Check if two values are semantically equal, handling float/int/string differences."""
    if orig == mod:
        return True
    try:
        return float(orig) == float(mod)
    except (TypeError, ValueError):
        pass
    if isinstance(orig, dict) and isinstance(mod, dict):
        if set(orig.keys()) != set(mod.keys()):
            return False
        return all(values_equal(orig[k], mod[k]) for k in orig)
    if isinstance(orig, list) and isinstance(mod, list):
        if len(orig) != len(mod):
            return False
        return all(values_equal(o, m) for o, m in zip(orig, mod))
    return False


def coerce_numeric(orig, mod):
    """Coerce numeric-like values to the original numeric type when possible."""
    if isinstance(orig, bool) or isinstance(mod, bool):
        return mod
    if isinstance(orig, float):
        try:
            return float(mod)
        except (TypeError, ValueError):
            return mod
    if isinstance(orig, int):
        try:
            num = float(mod)
            return int(num) if num.is_integer() else num
        except (TypeError, ValueError):
            return mod
    return mod


def merge_value(orig, mod):
    """Return original if values are equal, otherwise return modified."""
    if values_equal(orig, mod):
        return copy.deepcopy(orig)
    if isinstance(orig, dict) and isinstance(mod, dict):
        result = copy.deepcopy(orig)
        for key in mod:
            if key in orig:
                result[key] = merge_value(orig[key], mod[key])
            else:
                result[key] = mod[key]
        return result
    if isinstance(orig, (int, float)) and not isinstance(orig, bool):
        return coerce_numeric(orig, mod)
    return mod


def merge_transactions(original_txs: list, modified_txs: list) -> list:
    """Merge modified transactions with originals, preserving original format for unchanged values."""
    if not modified_txs:
        return copy.deepcopy(original_txs)
    result = []
    for i, orig_tx in enumerate(original_txs):
        if i >= len(modified_txs):
            result.append(copy.deepcopy(orig_tx))
        else:
            result.append(merge_value(orig_tx, modified_txs[i]))
    return result


@app.post("/api/chain/tamper")
def tamper_chain():
    payload = get_json_body()
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400
    block_index = payload.get("block_index")
    transactions = payload.get("transactions")
    try:
        block_index = int(block_index)
    except (TypeError, ValueError):
        return jsonify({"error": "block_index must be integer"}), 400
    if block_index < 0 or block_index >= len(blockchain.chain):
        return jsonify({"error": "block_index out of range"}), 400

    block = blockchain.chain[block_index]
    original_txs = block.transactions  # Already dicts from JSON
    merged_txs = merge_transactions(original_txs, transactions)

    from core.block import Block
    block_copy = Block(
        index=block.index,
        timestamp=block.timestamp,
        transactions=merged_txs,
        prev_hash=block.prev_hash,
        nonce=block.nonce,
        hash=block.hash,
    )
    tampered_hash = block_copy.compute_hash()
    block_copy.hash = tampered_hash

    next_block = None
    chain_broken = False
    if block_index + 1 < len(blockchain.chain):
        next_block = blockchain.chain[block_index + 1].to_dict()
        chain_broken = next_block["prev_hash"] != tampered_hash

    return jsonify({
        "original_block": block.to_dict(),
        "tampered_block": block_copy.to_dict(),
        "original_hash": block.hash,
        "tampered_hash": tampered_hash,
        "next_block": next_block,
        "chain_broken": chain_broken,
    })


@app.post("/api/chain/tamper/confirm")
def confirm_tamper():
    """Permanently apply tampered transactions to a block."""
    payload = get_json_body()
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400
    block_index = payload.get("block_index")
    transactions = payload.get("transactions")
    try:
        block_index = int(block_index)
    except (TypeError, ValueError):
        return jsonify({"error": "block_index must be integer"}), 400
    if block_index < 0 or block_index >= len(blockchain.chain):
        return jsonify({"error": "block_index out of range"}), 400
    if block_index == 0:
        return jsonify({"error": "Cannot tamper genesis block"}), 400

    block = blockchain.chain[block_index]
    merged_txs = merge_transactions(block.transactions, transactions)
    block.transactions = merged_txs
    new_hash = block.compute_hash()
    old_hash = block.hash
    block.hash = new_hash
    blockchain._save_chain()

    return jsonify({
        "success": True,
        "block_index": block_index,
        "old_hash": old_hash,
        "new_hash": new_hash,
    })


@app.post("/api/chain/reset")
def reset_chain():
    """Reset blockchain to genesis block and clear all data."""
    from core.block import Block
    genesis = Block(index=0, timestamp=time.time(), transactions=[], prev_hash="0")
    genesis.hash = genesis.compute_hash()
    blockchain.chain = [genesis]
    blockchain.mempool = []
    blockchain._save_chain()
    blockchain._save_mempool()
    state.registry.tokens.clear()
    state.sensors.clear()
    state.events.clear()
    save_registry(state.registry)
    save_sensors(state.sensors)
    save_events(state.events)
    return jsonify({"success": True, "message": "Blockchain reset to genesis"})


@app.post("/api/blocks/mine")
def mine_block():
    block, txs = blockchain.mine_pending_transactions()
    if not block:
        return jsonify({"error": "No transactions to mine"}), 400
    for tx in txs:
        state.apply_transaction(tx, contracts)
    save_registry(state.registry)
    save_sensors(state.sensors)
    save_events(state.events)
    return jsonify({"block": block.to_dict()})


@app.get("/api/transactions/pending")
def pending_transactions():
    return jsonify({"mempool": [tx.to_dict() for tx in blockchain.mempool]})


@app.get("/api/nfts")
def list_nfts():
    return jsonify({"nfts": state.registry.list_all()})


@app.post("/api/nfts")
def mint_nft():
    payload = get_json_body()
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400
    required = ["producer", "vintage", "grape", "batch", "owner"]
    missing = [key for key in required if key not in payload]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400
    token_id = uuid.uuid4().hex
    created_at = time.time()
    metadata = {
        "producer": payload["producer"],
        "vintage": payload["vintage"],
        "grape": payload["grape"],
        "batch": payload["batch"],
    }
    tx = NFTMintTx(token_id=token_id, metadata=metadata, owner=payload["owner"], created_at=created_at)
    blockchain.add_transaction(tx)
    return jsonify({"token_id": token_id, "tx_id": tx.tx_id})


@app.get("/api/nfts/<token_id>")
def get_nft(token_id: str):
    token = state.registry.get(token_id)
    if not token:
        return jsonify({"error": "NFT not found"}), 404
    return jsonify(token.to_dict())


@app.post("/api/nfts/<token_id>/transfer")
def transfer_nft(token_id: str):
    token = state.registry.get(token_id)
    if not token:
        return jsonify({"error": "NFT not found"}), 404
    payload = get_json_body()
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400
    to_owner = payload.get("to")
    if not to_owner:
        return jsonify({"error": "Missing 'to' field"}), 400
    from_owner = token.owner
    tx = TransferTx(token_id=token_id, from_owner=from_owner, to_owner=to_owner)
    blockchain.add_transaction(tx)
    return jsonify({"tx_id": tx.tx_id})


@app.post("/api/sensors/log")
def log_sensor():
    payload = get_json_body()
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400
    token_id = payload.get("token_id")
    temperature = payload.get("temperature")
    location = payload.get("location", "")
    if token_id is None or temperature is None:
        return jsonify({"error": "token_id and temperature are required"}), 400
    if not state.registry.get(token_id):
        return jsonify({"error": "NFT not found"}), 404
    timestamp = payload.get("timestamp") or time.time()
    tx = SensorTx(token_id=token_id, temperature=float(temperature), location=location, timestamp=timestamp)
    blockchain.add_transaction(tx)
    return jsonify({"tx_id": tx.tx_id})


@app.get("/api/sensors/<token_id>")
def get_sensors(token_id: str):
    readings = state.sensors.get(token_id, [])
    return jsonify({"token_id": token_id, "readings": readings})


@app.get("/api/verify/<token_id>")
def verify_token(token_id: str):
    token = state.registry.get(token_id)
    if not token:
        return jsonify({"error": "NFT not found"}), 404
    history = blockchain.get_history(token_id)
    readings = state.sensors.get(token_id, [])
    events = [event for event in state.events if event.get("token_id") == token_id]
    return jsonify({
        "nft": token.to_dict(),
        "status": token.status,
        "history": history,
        "readings": readings,
        "events": events,
    })


@app.get("/api/events")
def list_events():
    return jsonify({"events": state.events})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
