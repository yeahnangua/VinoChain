import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

DIFFICULTY = 4
TEMP_THRESHOLD_C = 25
TEMP_BREACH_SECONDS = 0  # 演示用: 连续两次超温即触发

CHAIN_FILE = os.path.join(DATA_DIR, "chain.json")
MEMPOOL_FILE = os.path.join(DATA_DIR, "mempool.json")
NFT_FILE = os.path.join(DATA_DIR, "nfts.json")
SENSOR_FILE = os.path.join(DATA_DIR, "sensors.json")
EVENTS_FILE = os.path.join(DATA_DIR, "events.json")
