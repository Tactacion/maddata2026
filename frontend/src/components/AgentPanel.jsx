import React from 'react';

const AGENT_META = {
  1: { name: 'Query Parser', icon: '🔍', phase: 1, model: 'Gemini 1.5 Pro' },
  2: { name: 'Dataset Discovery', icon: '🛰️', phase: 1, model: 'GEE MCP' },
  3: { name: 'GEE Scorer', icon: '📡', phase: 1, model: 'Google Earth Engine' },
  4: { name: 'Results Explainer', icon: '💬', phase: 1, model: 'Gemini 1.5 Pro' },
  5: { name: 'Land Intelligence', icon: '📍', phase: 2, model: 'REGRID MCP' },
  6: { name: 'Grid Connection', icon: '⚡', phase: 2, model: 'Overpass API' },
  7: { name: 'Financial Model', icon: '📊', phase: 2, model: 'NREL ATB + EIA' },
  8: { name: 'Outreach Email', icon: '✉️', phase: 2, model: 'Claude Sonnet' },
  9: { name: 'Permitting Risk', icon: '⚖️', phase: 3, model: 'OpenZoning + Gemini' },
  10: { name: 'Yield Forecast P50/P90', icon: '📈', phase: 3, model: 'NSRDB + XGBoost' },
};

const PHASE_LABELS = {
  1: { label: 'Phase 1 — Site Discovery', color: '#34d399' },
  2: { label: 'Phase 2 — Project Packet', color: '#60a5fa' },
  3: { label: 'Phase 3 — Intelligence', color: '#c084fc' },
};

export default function AgentPanel({ events, isActive }) {
  const eventMap = {};
  events.forEach(e => { eventMap[e.agent_id] = e; });

  const hasAnyEvents = events.length > 0;

  if (!hasAnyEvents && !isActive) {
    return (
      <div style={{
        padding: 20,
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--text-dim)',
          letterSpacing: '0.08em',
          marginBottom: 12,
        }}>
          10-AGENT PIPELINE
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
        }}>
          {Object.entries(AGENT_META).map(([id, meta]) => (
            <div key={id} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 8px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 6,
            }}>
              <span style={{ fontSize: 12 }}>{meta.icon}</span>
              <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>{meta.name}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const phases = [1, 2, 3];

  return (
    <div style={{
      padding: '14px 14px 8px',
      flexShrink: 0,
      maxHeight: 340,
      overflow: 'auto',
    }}>
      <div style={{
        fontSize: 11,
        fontWeight: 600,
        color: 'var(--text-dim)',
        letterSpacing: '0.08em',
        marginBottom: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        AGENT PIPELINE
        {isActive && (
          <div style={{
            display: 'flex',
            gap: 3,
            alignItems: 'center',
          }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 4,
                height: 4,
                borderRadius: '50%',
                background: 'var(--brand)',
                animation: `blink 1.2s ${i * 0.3}s infinite`,
              }} />
            ))}
          </div>
        )}
      </div>

      {phases.map(phase => {
        const phaseAgents = Object.entries(AGENT_META).filter(([, m]) => m.phase === phase);
        const phaseInfo = PHASE_LABELS[phase];
        const hasPhaseEvents = phaseAgents.some(([id]) => eventMap[parseInt(id)]);

        if (!hasPhaseEvents && phase > 1) return null;

        return (
          <div key={phase} style={{ marginBottom: 10 }}>
            <div style={{
              fontSize: 10,
              fontWeight: 600,
              color: phaseInfo.color,
              letterSpacing: '0.06em',
              marginBottom: 6,
              opacity: 0.8,
            }}>
              {phaseInfo.label.toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {phaseAgents.map(([id, meta]) => {
                const event = eventMap[parseInt(id)];
                const state = event?.type === 'agent_result' ? 'done'
                  : event?.type === 'agent_start' || event?.type === 'agent_thought' ? 'active'
                  : event?.type === 'agent_error' ? 'error'
                  : 'idle';

                return (
                  <AgentCard
                    key={id}
                    agentId={parseInt(id)}
                    meta={meta}
                    event={event}
                    state={state}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AgentCard({ agentId, meta, event, state }) {
  const stateStyles = {
    idle: { borderColor: 'var(--border)', bg: 'transparent', dotColor: 'var(--text-dim)' },
    active: { borderColor: 'rgba(245, 158, 11, 0.4)', bg: 'rgba(245, 158, 11, 0.05)', dotColor: '#fbbf24' },
    done: { borderColor: 'rgba(16, 185, 129, 0.3)', bg: 'rgba(16, 185, 129, 0.05)', dotColor: '#34d399' },
    error: { borderColor: 'rgba(239, 68, 68, 0.3)', bg: 'rgba(239, 68, 68, 0.05)', dotColor: '#f87171' },
  };

  const s = stateStyles[state] || stateStyles.idle;
  const thought = event?.type === 'agent_thought' ? event.message : null;
  const result = event?.type === 'agent_result' ? event.payload : null;

  return (
    <div
      className={state !== 'idle' ? 'animate-fade-in' : ''}
      style={{
        padding: '6px 10px',
        background: s.bg,
        border: `1px solid ${s.borderColor}`,
        borderRadius: 7,
        transition: 'all 0.3s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Status dot */}
        <div style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: s.dotColor,
          flexShrink: 0,
          animation: state === 'active' ? 'pulse-green 1s infinite' : 'none',
        }} />

        {/* Agent info */}
        <span style={{ fontSize: 11 }}>{meta.icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: state === 'idle' ? 'var(--text-dim)' : 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            Agent {agentId} — {meta.name}
          </div>
          {thought && (
            <div style={{
              fontSize: 10,
              color: '#fbbf24',
              marginTop: 2,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontFamily: 'var(--font-mono)',
            }}>
              {thought}
            </div>
          )}
          {result && state === 'done' && (
            <div style={{
              fontSize: 10,
              color: '#34d399',
              marginTop: 2,
              fontFamily: 'var(--font-mono)',
            }}>
              {Object.entries(result).slice(0, 2).map(([k, v]) => (
                <span key={k} style={{ marginRight: 8 }}>
                  {k}: <strong>{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</strong>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Status indicator */}
        {state === 'done' && <span style={{ fontSize: 12, flexShrink: 0 }}>✅</span>}
        {state === 'active' && (
          <div style={{
            width: 14,
            height: 14,
            border: '2px solid rgba(245,158,11,0.3)',
            borderTop: '2px solid #fbbf24',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            flexShrink: 0,
          }} />
        )}
        {state === 'error' && <span style={{ fontSize: 12, flexShrink: 0 }}>⚠️</span>}
      </div>
    </div>
  );
}
