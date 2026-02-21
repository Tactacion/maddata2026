import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const AGENT_META = {
  1: { name: 'Query Parser', icon: '01', phase: 1, model: 'Gemini 2.0' },
  2: { name: 'Dataset Discovery', icon: '02', phase: 1, model: 'GEE MCP' },
  3: { name: 'GEE Scorer', icon: '03', phase: 1, model: 'Earth Engine' },
  4: { name: 'Results Explainer', icon: '04', phase: 1, model: 'Gemini 2.0' },
  5: { name: 'Land Intelligence', icon: '05', phase: 2, model: 'REGRID MCP' },
  6: { name: 'Grid Connection', icon: '06', phase: 2, model: 'Overpass API' },
  7: { name: 'Financial Model', icon: '07', phase: 2, model: 'NREL + EIA' },
  8: { name: 'Outreach & PDF', icon: '08', phase: 2, model: 'Claude Sonnet' },
  9: { name: 'Permitting Risk', icon: '09', phase: 3, model: 'OpenZoning' },
  10: { name: 'Yield P50/P90', icon: '10', phase: 3, model: 'NSRDB + ML' },
};

const PHASE_CONFIG = {
  1: { label: 'PHASE 1 — DISCOVERY', color: '#34d399', agents: [1, 2, 3, 4] },
  2: { label: 'PHASE 2 — INTELLIGENCE', color: '#60a5fa', agents: [5, 6, 7, 8] },
  3: { label: 'PHASE 3 — RISK & YIELD', color: '#c084fc', agents: [9, 10] },
};

export default function AgentPanel({ events, isActive }) {
  const eventMap = {};
  events.forEach(e => { eventMap[e.agent_id] = e; });

  const hasAnyEvents = events.length > 0;
  const totalAgents = 10;
  const doneAgents = events.filter(e => e.type === 'agent_result').length;

  if (!hasAnyEvents && !isActive) {
    return (
      <div style={{ padding: '16px 14px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          fontSize: 10,
          fontWeight: 700,
          color: 'var(--text-dim)',
          letterSpacing: '0.1em',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span>10-AGENT PIPELINE</span>
          <span style={{
            fontSize: 9,
            padding: '2px 6px',
            background: 'rgba(107,114,128,0.08)',
            border: '1px solid rgba(107,114,128,0.12)',
            borderRadius: 4,
            color: 'var(--text-ghost)',
            fontWeight: 500,
          }}>
            IDLE
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
          {Object.entries(AGENT_META).map(([id, meta]) => {
            const phaseColor = PHASE_CONFIG[meta.phase].color;
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Number(id) * 0.04, type: 'spring', stiffness: 300, damping: 20 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '5px 8px',
                  background: 'rgba(255,255,255,0.015)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 7,
                }}
              >
                <span style={{
                  fontSize: 9,
                  fontWeight: 700,
                  color: phaseColor,
                  fontFamily: 'var(--font-mono)',
                  opacity: 0.6,
                  minWidth: 14,
                }}>
                  {meta.icon}
                </span>
                <span style={{ fontSize: 10, color: 'var(--text-dim)', lineHeight: 1.2 }}>
                  {meta.name}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      padding: '14px 14px 10px',
      flexShrink: 0,
      maxHeight: 360,
      overflow: 'auto',
      position: 'relative',
    }}>
      {/* Scan line effect when active */}
      {isActive && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          zIndex: 5,
        }}>
          <motion.div
            animate={{ top: ['0%', '100%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              height: 1,
              background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.25), transparent)',
              boxShadow: '0 0 12px rgba(52,211,153,0.15)',
            }}
          />
        </div>
      )}

      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
      }}>
        <div style={{
          fontSize: 10,
          fontWeight: 700,
          color: 'var(--text-dim)',
          letterSpacing: '0.1em',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          AGENT PIPELINE
          {isActive && (
            <motion.div
              style={{ display: 'flex', gap: 3 }}
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            >
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.12, ease: [0.34, 1.56, 0.64, 1] }}
                  style={{
                    width: 3,
                    height: 3,
                    borderRadius: '50%',
                    background: 'var(--green-400)',
                    boxShadow: '0 0 4px rgba(52,211,153,0.4)',
                  }}
                />
              ))}
            </motion.div>
          )}
        </div>
        <motion.span
          key={doneAgents}
          initial={{ scale: 1.5, color: '#6ee7b7' }}
          animate={{ scale: 1, color: '#34d399' }}
          transition={{ type: 'spring', stiffness: 400, damping: 12 }}
          style={{
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
          }}
        >
          {doneAgents}/{totalAgents}
        </motion.span>
      </div>

      {/* 3-Phase Progress */}
      <div style={{ display: 'flex', gap: 3, marginBottom: 12, padding: '6px 0' }}>
        {[1, 2, 3].map(phase => {
          const config = PHASE_CONFIG[phase];
          const phaseAgents = config.agents;
          const phaseDone = phaseAgents.filter(id => eventMap[id]?.type === 'agent_result').length;
          const phaseActive = phaseAgents.filter(id =>
            eventMap[id]?.type === 'agent_start' || eventMap[id]?.type === 'agent_thought'
          ).length;
          const progress = phaseDone / phaseAgents.length;
          const isPhaseComplete = progress === 1;

          return (
            <div key={phase} style={{ flex: phaseAgents.length, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{
                height: 4,
                borderRadius: 2,
                background: 'rgba(255,255,255,0.04)',
                overflow: 'hidden',
                position: 'relative',
              }}>
                <motion.div
                  animate={{ width: `${progress * 100}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    height: '100%',
                    borderRadius: 2,
                    background: isPhaseComplete
                      ? `linear-gradient(90deg, ${config.color}cc, ${config.color})`
                      : config.color,
                    boxShadow: progress > 0 ? `0 0 10px ${config.color}40` : 'none',
                  }}
                />
                {phaseActive > 0 && progress < 1 && (
                  <motion.div
                    animate={{ x: ['-100%', '100%'] }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: `${progress * 100}%`,
                      width: '30%',
                      height: '100%',
                      background: `linear-gradient(90deg, transparent, ${config.color}60, transparent)`,
                    }}
                  />
                )}
                {/* Phase completion flash */}
                {isPhaseComplete && (
                  <motion.div
                    initial={{ opacity: 0.8, scaleX: 1 }}
                    animate={{ opacity: 0, scaleX: 0 }}
                    transition={{ duration: 0.8 }}
                    style={{
                      position: 'absolute',
                      top: -3,
                      left: 0,
                      right: 0,
                      height: 10,
                      background: config.color,
                      filter: 'blur(4px)',
                      transformOrigin: 'center',
                    }}
                  />
                )}
              </div>
              <div style={{
                fontSize: 8,
                color: (phaseDone > 0 || phaseActive > 0) ? config.color : 'var(--text-ghost)',
                fontWeight: 600,
                letterSpacing: '0.05em',
                textAlign: 'center',
                transition: 'color 0.3s',
              }}>
                P{phase}
              </div>
            </div>
          );
        })}
      </div>

      {/* Phase Sections */}
      {[1, 2, 3].map(phase => {
        const config = PHASE_CONFIG[phase];
        const phaseAgents = config.agents.map(id => [id, AGENT_META[id]]);
        const hasPhaseEvents = phaseAgents.some(([id]) => eventMap[id]);

        if (!hasPhaseEvents && phase > 1) return null;

        return (
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: (phase - 1) * 0.15, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            style={{ marginBottom: 10 }}
          >
            {/* Phase label */}
            <div style={{
              fontSize: 9,
              fontWeight: 700,
              color: config.color,
              letterSpacing: '0.08em',
              marginBottom: 5,
              opacity: 0.7,
              position: 'relative',
              display: 'inline-block',
            }}>
              {config.label}
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: (phase - 1) * 0.15 + 0.2, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'absolute',
                  bottom: -2,
                  left: 0,
                  right: 0,
                  height: 1,
                  background: `linear-gradient(90deg, ${config.color}60, transparent)`,
                  transformOrigin: 'left',
                  boxShadow: `0 0 6px ${config.color}20`,
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <AnimatePresence>
                {phaseAgents.map(([id, meta], idx) => {
                  const event = eventMap[id];
                  const state = event?.type === 'agent_result' ? 'done'
                    : event?.type === 'agent_start' || event?.type === 'agent_thought' ? 'active'
                    : event?.type === 'agent_error' ? 'error'
                    : 'idle';

                  return (
                    <motion.div
                      key={id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        type: 'spring',
                        stiffness: 300,
                        damping: 20,
                        delay: idx * 0.06,
                      }}
                    >
                      <AgentCard
                        agentId={id}
                        meta={meta}
                        event={event}
                        state={state}
                        phaseColor={config.color}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ── Typewriter Hook ─────────────────────────────────────────
function useTypewriter(text, speed = 25) {
  const [displayText, setDisplayText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const prevTextRef = useRef('');

  useEffect(() => {
    if (!text || text === prevTextRef.current) return;
    prevTextRef.current = text;
    setIsTyping(true);
    let i = 0;
    setDisplayText('');
    const interval = setInterval(() => {
      i++;
      setDisplayText(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(interval);
        setIsTyping(false);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return { displayText, isTyping };
}

// ── Particle Burst (enhanced) ───────────────────────────────
function ParticleBurst({ color, count = 8 }) {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * 360;
        const distance = 14 + Math.random() * 10;
        const dx = Math.cos(angle * Math.PI / 180) * distance;
        const dy = Math.sin(angle * Math.PI / 180) * distance;
        const size = 2 + Math.random() * 2;
        return (
          <motion.div
            key={i}
            initial={{ x: '50%', y: '50%', scale: 1, opacity: 1 }}
            animate={{
              x: `calc(50% + ${dx}px)`,
              y: `calc(50% + ${dy}px)`,
              scale: 0,
              opacity: 0,
            }}
            transition={{ duration: 0.5 + Math.random() * 0.3, ease: 'easeOut', delay: i * 0.02 }}
            style={{
              position: 'absolute',
              width: size,
              height: size,
              borderRadius: '50%',
              background: color,
              boxShadow: `0 0 6px ${color}`,
            }}
          />
        );
      })}
    </div>
  );
}

// ── Agent Card ──────────────────────────────────────────────
function AgentCard({ agentId, meta, event, state, phaseColor }) {
  const [showBurst, setShowBurst] = useState(false);
  const prevStateRef = useRef(state);

  useEffect(() => {
    if (state === 'done' && prevStateRef.current !== 'done') {
      setShowBurst(true);
      const timeout = setTimeout(() => setShowBurst(false), 700);
      return () => clearTimeout(timeout);
    }
    prevStateRef.current = state;
  }, [state]);

  const stateConfig = {
    idle:   { border: 'var(--border-subtle)', bg: 'transparent', dot: 'var(--text-ghost)' },
    active: { border: `${phaseColor}30`, bg: `${phaseColor}06`, dot: '#fbbf24' },
    done:   { border: 'rgba(52, 211, 153, 0.2)', bg: 'rgba(52, 211, 153, 0.04)', dot: '#34d399' },
    error:  { border: 'rgba(248, 113, 113, 0.25)', bg: 'rgba(248, 113, 113, 0.03)', dot: '#f87171' },
  };

  const s = stateConfig[state] || stateConfig.idle;
  const thought = event?.type === 'agent_thought' ? event.message : null;
  const result = event?.type === 'agent_result' ? event.payload : null;
  const { displayText: typedThought, isTyping } = useTypewriter(thought, 18);

  return (
    <motion.div
      layout
      animate={{
        background: s.bg,
        borderColor: s.border,
      }}
      transition={{ duration: 0.3 }}
      style={{
        padding: '7px 10px',
        border: '1px solid',
        borderRadius: 8,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Completion flash overlay */}
      {showBurst && (
        <motion.div
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(135deg, ${phaseColor}25, transparent 60%)`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Active scanning indicator */}
      {state === 'active' && (
        <motion.div
          animate={{ left: ['0%', '100%'] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            top: 0,
            width: '20%',
            height: 1.5,
            background: `linear-gradient(90deg, transparent, ${phaseColor}60, transparent)`,
            pointerEvents: 'none',
            boxShadow: `0 0 6px ${phaseColor}30`,
          }}
        />
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Status dot with glow */}
        <motion.div
          animate={{
            background: s.dot,
            scale: state === 'active' ? [1, 1.4, 1] : 1,
            boxShadow: state === 'done'
              ? [`0 0 6px ${s.dot}`, `0 0 14px ${s.dot}`, `0 0 6px ${s.dot}`]
              : state === 'active'
              ? [`0 0 4px ${s.dot}60`, `0 0 12px ${s.dot}`, `0 0 4px ${s.dot}60`]
              : 'none',
          }}
          transition={{
            duration: state === 'active' ? 0.7 : 1.5,
            repeat: (state === 'active' || state === 'done') ? Infinity : 0,
          }}
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            flexShrink: 0,
          }}
        />

        <span style={{
          fontSize: 9,
          fontWeight: 700,
          color: state === 'idle' ? 'var(--text-ghost)' : phaseColor,
          fontFamily: 'var(--font-mono)',
          minWidth: 14,
          transition: 'color 0.3s',
        }}>
          {meta.icon}
        </span>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: state === 'idle' ? 'var(--text-dim)' : 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'color 0.3s',
          }}>
            {meta.name}
            {state === 'active' && (
              <motion.span
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 0.5, x: 0 }}
                transition={{ duration: 0.3 }}
                style={{
                  fontSize: 8,
                  color: phaseColor,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {meta.model}
              </motion.span>
            )}
          </div>

          {/* Typewriter thought text */}
          {thought && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 0.8, height: 'auto' }}
              transition={{ duration: 0.2 }}
              style={{
                fontSize: 9.5,
                color: '#fbbf24',
                marginTop: 2,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {typedThought}
              {isTyping && (
                <motion.span
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  style={{ color: '#fbbf24', marginLeft: 1, fontSize: '0.85em' }}
                >
                  &#9610;
                </motion.span>
              )}
            </motion.div>
          )}

          {/* Result with animated reveal */}
          {result && state === 'done' && (
            <motion.div
              initial={{ opacity: 0, x: -8, filter: 'blur(3px)' }}
              animate={{ opacity: 0.8, x: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              style={{
                fontSize: 9.5,
                color: '#34d399',
                marginTop: 2,
                fontFamily: 'var(--font-mono)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {Object.entries(result).slice(0, 2).map(([k, v]) => (
                <span key={k} style={{ marginRight: 8 }}>
                  {k}: <strong>{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</strong>
                </span>
              ))}
            </motion.div>
          )}
        </div>

        {/* Status icon with particle burst */}
        <div style={{ flexShrink: 0, width: 16, display: 'flex', justifyContent: 'center', position: 'relative' }}>
          {state === 'done' && (
            <>
              {showBurst && <ParticleBurst color={phaseColor} count={10} />}
              <motion.svg
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 12 }}
                width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round"
              >
                <polyline points="20 6 9 17 4 12"/>
              </motion.svg>
            </>
          )}
          {state === 'active' && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 0.6, repeat: Infinity, ease: 'linear' }}
              style={{
                width: 13,
                height: 13,
                border: `2px solid ${phaseColor}30`,
                borderTop: `2px solid ${phaseColor}`,
                borderRadius: '50%',
                boxShadow: `0 0 4px ${phaseColor}20`,
              }}
            />
          )}
          {state === 'error' && (
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </motion.svg>
          )}
        </div>
      </div>
    </motion.div>
  );
}
