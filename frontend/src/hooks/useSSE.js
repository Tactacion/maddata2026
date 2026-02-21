import { useEffect, useRef } from 'react';
import { SSE_BASE } from '../utils/api';

export function useSSE(sessionId, onEvent) {
  const esRef = useRef(null);
  const pollingRef = useRef(null);

  useEffect(() => {
    if (!sessionId) return;

    // Clean up any existing connections
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }

    let usePolling = false;

    const connectSSE = () => {
      try {
        const url = `${SSE_BASE}/${sessionId}`;
        const es = new EventSource(url);
        esRef.current = es;

        es.onmessage = (e) => {
          try {
            const parsed = JSON.parse(e.data);
            onEvent(parsed);
            if (parsed.type === 'packet_complete' || parsed.type === 'phase1_complete') {
              es.close();
              esRef.current = null;
            }
          } catch (err) {
            // heartbeat or non-JSON
          }
        };

        es.onerror = () => {
          es.close();
          esRef.current = null;
          if (!usePolling) {
            usePolling = true;
            startPolling();
          }
        };
      } catch (err) {
        usePolling = true;
        startPolling();
      }
    };

    const startPolling = () => {
      // Fallback polling every 2 seconds
      const API_BASE = '/api';
      pollingRef.current = setInterval(async () => {
        try {
          const res = await fetch(`${API_BASE}/status/${sessionId}`);
          const data = await res.json();

          if (data.sites && data.sites.length > 0) {
            onEvent({ type: 'phase1_complete', data });
          }
          if (data.packet_complete && data.packet) {
            onEvent({ type: 'packet_complete', data: { packet: data.packet, elapsed_ms: data.elapsed_ms } });
            clearInterval(pollingRef.current);
          }
        } catch (err) {
          // swallow
        }
      }, 2000);
    };

    connectSSE();

    return () => {
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
}
