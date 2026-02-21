import hashlib
import json
import os
import time
from typing import Any, Optional

try:
    import redis
    _redis_client = redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379/0"))
    _redis_client.ping()
    USE_REDIS = True
except Exception:
    USE_REDIS = False
    _redis_client = None

_memory_cache: dict = {}

def _make_key(prefix: str, data: Any) -> str:
    payload = json.dumps(data, sort_keys=True, default=str)
    h = hashlib.md5(payload.encode()).hexdigest()[:12]
    return f"tl:{prefix}:{h}"

def cache_get(prefix: str, key_data: Any) -> Optional[Any]:
    key = _make_key(prefix, key_data)
    if USE_REDIS:
        val = _redis_client.get(key)
        if val:
            return json.loads(val)
    else:
        entry = _memory_cache.get(key)
        if entry and (entry["ttl"] == -1 or time.time() < entry["expires"]):
            return entry["data"]
    return None

def cache_set(prefix: str, key_data: Any, value: Any, ttl: int = 3600) -> None:
    key = _make_key(prefix, key_data)
    serialized = json.dumps(value, default=str)
    if USE_REDIS:
        _redis_client.setex(key, ttl, serialized)
    else:
        _memory_cache[key] = {
            "data": value,
            "expires": time.time() + ttl,
            "ttl": ttl,
        }

def cache_set_permanent(prefix: str, key_data: Any, value: Any) -> None:
    key = _make_key(prefix, key_data)
    serialized = json.dumps(value, default=str)
    if USE_REDIS:
        _redis_client.set(key, serialized)
    else:
        _memory_cache[key] = {"data": value, "expires": -1, "ttl": -1}
