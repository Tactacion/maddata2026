"""Put backend/ on sys.path (modules import each other as ``utils.cache``) and force
the in-memory cache so no test ever talks to a Redis server."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from utils import cache  # noqa: E402


@pytest.fixture(autouse=True)
def memory_cache(monkeypatch):
    monkeypatch.setattr(cache, "USE_REDIS", False)
    monkeypatch.setattr(cache, "_memory_cache", {})
    return cache._memory_cache
