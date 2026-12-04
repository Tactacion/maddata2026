"""Unit tests for utils/sse_manager.py: per-session queues and the SSE wire format."""
import json

from utils import sse_manager as sse


def _frames(session_id):
    return list(sse.stream(session_id))


def _payload(frame):
    assert frame.startswith("data: ") and frame.endswith("\n\n")
    return json.loads(frame[len("data: "):-2])


# --- wire format ------------------------------------------------------------------

def test_unknown_session_yields_one_error_frame():
    frames = _frames("missing")
    assert len(frames) == 1
    assert _payload(frames[0]) == {"type": "error", "data": {"message": "Session not found"}}


def test_stream_opens_with_connected_frame_then_events_until_complete():
    sse.create_session("s1")
    try:
        sse.emit("s1", "thought", {"agent": 7, "text": "pricing"})
        sse.emit("s1", "packet_complete", {})
        sse.emit("s1", "after", {})  # must not be sent: the stream stops at packet_complete
        frames = _frames("s1")
    finally:
        sse.destroy_session("s1")
    assert _payload(frames[0]) == {"type": "connected", "data": {"session_id": "s1"}}
    assert [_payload(f)["type"] for f in frames[1:]] == ["thought", "packet_complete"]
    assert _payload(frames[1])["data"] == {"agent": 7, "text": "pricing"}


def test_multiline_payload_stays_on_one_data_line():
    """A raw newline inside an SSE data line would split the event; JSON escapes it."""
    sse.create_session("s2")
    try:
        sse.emit("s2", "thought", {"text": "line one\nline two\n\nline four"})
        sse.emit("s2", "phase1_complete", {})
        frames = _frames("s2")
    finally:
        sse.destroy_session("s2")
    body = frames[1][len("data: "):-2]
    assert "\n" not in body
    assert _payload(frames[1])["data"]["text"] == "line one\nline two\n\nline four"


def test_events_carry_a_timestamp():
    sse.create_session("s3")
    try:
        sse.emit("s3", "packet_complete", {})
        frames = _frames("s3")
    finally:
        sse.destroy_session("s3")
    assert isinstance(_payload(frames[1])["ts"], float)


# --- queues -------------------------------------------------------------------------

def test_emit_to_unknown_session_is_a_no_op():
    sse.emit("nobody", "thought", {})  # must not raise


def test_full_queue_drops_events_instead_of_blocking():
    sse.create_session("s4")
    try:
        for i in range(505):
            sse.emit("s4", "thought", {"i": i})
        assert sse._session_queues["s4"].qsize() == 500
    finally:
        sse.destroy_session("s4")


def test_destroy_session_removes_queue_and_is_idempotent():
    sse.create_session("s5")
    sse.destroy_session("s5")
    sse.destroy_session("s5")
    assert "s5" not in sse._session_queues


def test_idle_stream_sends_heartbeats_then_stops(monkeypatch):
    """After 120 empty 0.5 s polls the stream ends; each idle poll yields an SSE comment."""
    import queue

    class Empty:
        def get(self, timeout):
            raise queue.Empty
    monkeypatch.setitem(sse._session_queues, "idle", Empty())
    frames = _frames("idle")
    assert frames[1:] == [": heartbeat\n\n"] * 120
