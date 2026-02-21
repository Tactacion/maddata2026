"""Server-Sent Events manager — pushes live agent thoughts to the frontend."""
import json
import queue
import threading
import time
from typing import Generator, Dict

_session_queues: Dict[str, queue.Queue] = {}
_lock = threading.Lock()


def create_session(session_id: str) -> None:
    with _lock:
        _session_queues[session_id] = queue.Queue(maxsize=500)


def destroy_session(session_id: str) -> None:
    with _lock:
        _session_queues.pop(session_id, None)


def emit(session_id: str, event_type: str, data: dict) -> None:
    """Push an SSE event to a session queue."""
    with _lock:
        q = _session_queues.get(session_id)
    if q:
        try:
            q.put_nowait({"type": event_type, "data": data, "ts": time.time()})
        except queue.Full:
            pass


def stream(session_id: str) -> Generator[str, None, None]:
    """Yields SSE-formatted strings for a Flask streaming response."""
    with _lock:
        q = _session_queues.get(session_id)
    if not q:
        yield "data: {\"type\":\"error\",\"data\":{\"message\":\"Session not found\"}}\n\n"
        return

    # Send a heartbeat immediately so the connection opens fast
    yield f"data: {json.dumps({'type': 'connected', 'data': {'session_id': session_id}})}\n\n"

    timeout_count = 0
    max_timeouts = 120  # 120 × 0.5s = 60 seconds max idle

    while True:
        try:
            event = q.get(timeout=0.5)
            payload = json.dumps(event)
            yield f"data: {payload}\n\n"
            timeout_count = 0

            if event.get("type") in ("packet_complete", "phase1_complete"):
                break
        except queue.Empty:
            timeout_count += 1
            yield ": heartbeat\n\n"
            if timeout_count >= max_timeouts:
                break
