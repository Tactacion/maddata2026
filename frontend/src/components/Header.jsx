import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatMs } from '../utils/api';

const GOLD = '#34d399';

export default function Header({ timerMs, timerActive, isActive, agentEvents = [] }) {
  const formattedTime = formatMs(timerMs);
  const isUnder60 = timerMs <= 60000;

  return (
    <motion.header
      initial={{ y: -8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: 52,
        background: 'var(--void-lifted)',
        borderBottom: '1px solid var(--void-border)',
        flexShrink: 0,
        zIndex: 100,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle top line that pulses gold when active */}
      <motion.div
        animate={{ opacity: isActive ? [0.3, 0.8, 0.3] : 0.2, scaleX: isActive ? [0.6, 1, 0.6] : 1 }}
        transition={{ duration: 2.5, repeat: isActive ? Infinity : 0, ease: 'easeInOut' }}
        style={{
          position: 'absolute', top: 0, left: '8%', right: '8%', height: 1,
          background: `linear-gradient(90deg, transparent, ${GOLD}50, transparent)`,
          transformOrigin: 'center',
        }}
      />

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <motion.div
          animate={isActive
            ? { boxShadow: [`0 0 0 1px ${GOLD}20`, `0 0 0 3px ${GOLD}30`, `0 0 0 1px ${GOLD}20`] }
            : { boxShadow: '0 0 0 1px rgba(255,255,255,0.08)' }
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'rgba(52,211,153,0.08)',
            border: `1px solid ${GOLD}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
        </motion.div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{
            fontFamily: 'var(--font-serif)',
            fontWeight: 700, fontSize: 20,
            letterSpacing: '-0.03em',
            color: '#EAEAEA',
          }}>
            arc<span style={{ color: GOLD }}>line</span>
          </span>
          <span style={{
            fontSize: 9, fontWeight: 600, fontFamily: 'var(--font-mono)',
            padding: '2px 6px',
            background: `${GOLD}10`,
            border: `1px solid ${GOLD}25`,
            borderRadius: 3,
            color: GOLD,
            letterSpacing: '0.08em',
          }}>
            v5.0
          </span>
        </div>
      </div>

      {/* Center — pipeline progress or tagline */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
        <AnimatePresence mode="wait">
          {isActive ? (
            <motion.div
              key="pipeline"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
            >
              <PipelineProgress agentEvents={agentEvents} />
            </motion.div>
          ) : (
            <motion.div
              key="tagline"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                fontSize: 11,
                fontFamily: 'var(--font-mono)',
                color: 'rgba(255,255,255,0.22)',
                letterSpacing: '0.08em',
              }}
            >
              SATELLITE SCORE → INVESTOR PACKET — 60s
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right — timer + badges */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <AnimatePresence>
          {(timerActive || timerMs > 0) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '5px 14px', borderRadius: 4,
                background: 'rgba(52,211,153,0.06)',
                border: `1px solid ${GOLD}25`,
              }}
            >
              {timerActive && (
                <motion.div
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  style={{
                    width: 5, height: 5, borderRadius: '50%',
                    background: isUnder60 ? GOLD : 'rgba(255,255,255,0.4)',
                    boxShadow: `0 0 6px ${GOLD}80`,
                  }}
                />
              )}
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 16, fontWeight: 700,
                color: timerActive ? GOLD : 'rgba(52,211,153,0.5)',
                minWidth: 58, textAlign: 'right',
                letterSpacing: '-0.02em',
              }}>
                {formattedTime}
              </span>
              {!timerActive && timerMs > 0 && (
                <motion.svg
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500 }}
                  width="11" height="11" viewBox="0 0 24 24"
                  fill="none" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round"
                >
                  <polyline points="20 6 9 17 4 12"/>
                </motion.svg>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ display: 'flex', gap: 5 }}>
          {[
            { label: '10 AGENTS', active: isActive },
            { label: 'MCP', active: isActive },
            { label: 'SSE', active: isActive },
          ].map(b => (
            <div key={b.label} style={{
              padding: '3px 8px', borderRadius: 3,
              border: `1px solid ${b.active ? `${GOLD}20` : 'rgba(255,255,255,0.06)'}`,
              fontSize: 9, fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              color: b.active ? GOLD : 'rgba(255,255,255,0.15)',
              letterSpacing: '0.07em',
              display: 'flex', alignItems: 'center', gap: 4,
              transition: 'all 0.3s',
            }}>
              {b.active && (
                <motion.div
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  style={{ width: 3, height: 3, borderRadius: '50%', background: GOLD }}
                />
              )}
              {b.label}
            </div>
          ))}
        </div>
      </div>
    </motion.header>
  );
}

function PipelineProgress({ agentEvents }) {
  const eventMap = {};
  agentEvents.forEach(e => { eventMap[e.agent_id] = e; });

  const phases = [
    { id: 1, label: 'DISCOVERY',     agents: [1,2,3,4] },
    { id: 2, label: 'INTELLIGENCE',  agents: [5,6,7,8] },
    { id: 3, label: 'RISK',          agents: [9,10] },
  ];

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      {phases.map((phase, i) => {
        const done    = phase.agents.filter(id => eventMap[id]?.type === 'agent_result').length;
        const active  = phase.agents.filter(id =>
          eventMap[id]?.type === 'agent_start' || eventMap[id]?.type === 'agent_thought'
        ).length;
        const progress  = done / phase.agents.length;
        const isLit     = done > 0 || active > 0;

        return (
          <div key={phase.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', minWidth: 70 }}>
            <div style={{
              width: 70, height: 2, borderRadius: 1,
              background: 'rgba(255,255,255,0.06)',
              overflow: 'hidden', position: 'relative',
            }}>
              <motion.div
                animate={{ width: `${progress * 100}%` }}
                transition={{ duration: 0.5, ease: [0.16,1,0.3,1] }}
                style={{ height: '100%', borderRadius: 1, background: GOLD, opacity: 0.8 }}
              />
              {active > 0 && (
                <motion.div
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                  style={{
                    position: 'absolute', top: 0, height: '100%', width: '40%',
                    background: `linear-gradient(90deg, transparent, ${GOLD}60, transparent)`,
                  }}
                />
              )}
            </div>
            <span style={{
              fontSize: 8, fontWeight: 700, fontFamily: 'var(--font-mono)',
              color: isLit ? GOLD : 'rgba(255,255,255,0.14)',
              letterSpacing: '0.08em', transition: 'color 0.4s',
            }}>
              {phase.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
