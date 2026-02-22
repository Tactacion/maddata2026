import { useEffect, useRef } from 'react';
import { SSE_BASE } from '../utils/api';

export function useSSE(sessionId, onEvent) {
  const esRef      = useRef(null);
  const pollingRef = useRef(null);
  const firedRef   = useRef(false); // guard: prevent duplicate phase1_complete from polling

  useEffect(() => {
    if (!sessionId) return;

    firedRef.current = false; // reset for new session

    if (esRef.current)      { esRef.current.close(); esRef.current = null; }
    if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }

    let usePolling = false;

    const connectSSE = () => {
      try {
        const es = new EventSource(`${SSE_BASE}/${sessionId}`);
        esRef.current = es;

        es.onmessage = (e) => {
          try {
            const parsed = JSON.parse(e.data);
            onEvent(parsed);
            if (parsed.type === 'packet_complete' || parsed.type === 'phase1_complete') {
              es.close();
              esRef.current = null;
            }
          } catch (_) {
            // heartbeat — ignore
          }
        };

        es.onerror = () => {
          es.close();
          esRef.current = null;
          if (!usePolling) { usePolling = true; startPolling(); }
        };
      } catch {
        usePolling = true;
        startPolling();
      }
    };

    const startPolling = () => {
      pollingRef.current = setInterval(async () => {
        try {
          const res  = await fetch(`/api/status/${sessionId}`);
          const data = await res.json();

          // Fire phase1_complete exactly once — not on every tick
          if (data.sites?.length > 0 && !firedRef.current) {
            firedRef.current = true;
            onEvent({ type: 'phase1_complete', data });
          }

          if (data.packet_complete && data.packet) {
            onEvent({ type: 'packet_complete', data: { packet: data.packet, elapsed_ms: data.elapsed_ms } });
            clearInterval(pollingRef.current);
            pollingRef.current = null;
          }
        } catch (_) { /* keep polling */ }
      }, 2000);
    };

    connectSSE();

    return () => {
      if (esRef.current)      { esRef.current.close(); esRef.current = null; }
      if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }
    };
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
}
