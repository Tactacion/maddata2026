"""Unit tests for utils/cache.py (in-memory backend; Redis is never contacted)."""
import pytest

from utils import cache


# --- _make_key: deterministic and collision-resistant --------------------------

def test_key_is_deterministic():
    """Same prefix and data must give the same key, or cached results are never found."""
    assert cache._make_key("gee", {"lat": 1, "lon": 2}) == cache._make_key("gee", {"lat": 1, "lon": 2})


def test_key_ignores_dict_insertion_order():
    """json.dumps(sort_keys=True) makes {a,b} and {b,a} the same key."""
    assert cache._make_key("p", {"a": 1, "b": 2}) == cache._make_key("p", {"b": 2, "a": 1})


def test_different_data_or_prefix_gives_different_keys():
    keys = {cache._make_key("p", {"a": 1}), cache._make_key("p", {"a": 2}),
            cache._make_key("q", {"a": 1}), cache._make_key("p", [1]), cache._make_key("p", "1")}
    assert len(keys) == 5


def test_key_format():
    """Keys are namespaced as tl:<prefix>:<12 hex chars>."""
    key = cache._make_key("financials", {"x": 1})
    prefix, name, digest = key.split(":")
    assert (prefix, name, len(digest)) == ("tl", "financials", 12)
    int(digest, 16)


def test_non_json_values_are_stringified_not_rejected():
    """default=str lets objects such as sets or dates be part of a key."""
    from datetime import date
    assert cache._make_key("p", {"d": date(2026, 1, 1)}) == cache._make_key("p", {"d": "2026-01-01"})


# --- get / set / permanent -------------------------------------------------------

def test_set_then_get_round_trip():
    cache.cache_set("p", {"k": 1}, {"value": [1, 2]})
    assert cache.cache_get("p", {"k": 1}) == {"value": [1, 2]}


def test_get_missing_returns_none():
    assert cache.cache_get("p", {"k": "absent"}) is None


def test_entry_expires_after_ttl(monkeypatch):
    now = [1000.0]
    monkeypatch.setattr(cache.time, "time", lambda: now[0])
    cache.cache_set("p", "k", "v", ttl=10)
    now[0] = 1009.9
    assert cache.cache_get("p", "k") == "v"
    now[0] = 1010.0
    assert cache.cache_get("p", "k") is None


def test_permanent_entry_never_expires(monkeypatch):
    now = [1000.0]
    monkeypatch.setattr(cache.time, "time", lambda: now[0])
    cache.cache_set_permanent("p", "k", "forever")
    now[0] = 10 ** 12
    assert cache.cache_get("p", "k") == "forever"


@pytest.mark.parametrize("falsy", [0, "", [], {}])
def test_falsy_values_round_trip(falsy):
    """In the memory backend a cached 0 or empty list is returned as-is (not treated as a miss)."""
    cache.cache_set("p", "k", falsy)
    assert cache.cache_get("p", "k") == falsy


def test_set_accepts_values_json_cannot_encode_natively():
    """cache_set serialises with default=str, so a set does not raise; the memory
    backend then returns the original object, not its string form."""
    cache.cache_set("p", "k", {"s": {1, 2}})
    assert cache.cache_get("p", "k") == {"s": {1, 2}}
