import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatMs } from '../utils/api';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter';

export default function Header({ timerMs, timerActive, isActive, agentEvents = [] }) {
  const formattedTime = formatMs(timerMs);
  const isUnder60 = timerMs <= 60000;

  return (
    <motion.header
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        height: 56,
        background: 'var(--bg-panel)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
        zIndex: 100,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated top accent line */}
      <motion.div
        animate={{
          opacity: isActive ? [0.4, 1, 0.4] : 0.3,
          scaleX: isActive ? [0.8, 1, 0.8] : 1,
        }}
        transition={{ duration: 2, repeat: isActive ? Infinity : 0, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          top: 0,
          left: '5%',
          right: '5%',
          height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(52, 211, 153, 0.3), transparent)',
          transformOrigin: 'center',
        }}
      />

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <motion.div
          animate={isActive ? { boxShadow: ['0 0 16px rgba(52,211,153,0.1)', '0 0 24px rgba(52,211,153,0.25)', '0 0 16px rgba(52,211,153,0.1)'] } : {}}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: 'linear-gradient(135deg, var(--green-700), var(--brand))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
        </motion.div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: '-0.03em', color: '#f0fdf4' }}>
            Terra<span style={{ color: 'var(--green-400)' }}>Link</span>
          </span>
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.3 }}
            style={{
              fontSize: 10,
              fontWeight: 600,
              padding: '2px 7px',
              background: 'rgba(52, 211, 153, 0.1)',
              border: '1px solid rgba(52, 211, 153, 0.2)',
              borderRadius: 5,
              color: 'var(--green-400)',
              letterSpacing: '0.06em',
            }}
          >
            v4.0
          </motion.span>
        </div>
      </div>

      {/* Center: Tagline + Pipeline */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div style={{
          fontSize: 12,
          color: 'var(--text-dim)',
          letterSpacing: '0.01em',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <span style={{ color: 'var(--green-400)', fontSize: 11 }}>&#9889;</span>
          <span>From satellite score to investor-ready project</span>
          <span style={{ color: 'var(--green-400)', fontWeight: 600 }}>in 60s</span>
        </div>

        <AnimatePresence>
          {isActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <PipelineProgress agentEvents={agentEvents} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right: Timer + Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <AnimatePresence>
          {(timerActive || timerMs > 0) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 10,
                background: timerActive
                  ? (isUnder60 ? 'rgba(52, 211, 153, 0.08)' : 'rgba(245, 158, 11, 0.08)')
                  : 'rgba(52, 211, 153, 0.1)',
                border: `1px solid ${timerActive
                  ? (isUnder60 ? 'rgba(52, 211, 153, 0.25)' : 'rgba(245, 158, 11, 0.25)')
                  : 'rgba(52, 211, 153, 0.3)'}`,
                boxShadow: timerActive
                  ? `0 0 12px ${isUnder60 ? 'rgba(52,211,153,0.1)' : 'rgba(245,158,11,0.1)'}`
                  : 'none',
              }}
            >
              {timerActive && (
                <motion.div
                  animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: isUnder60 ? '#34d399' : '#fbbf24',
                    boxShadow: `0 0 6px ${isUnder60 ? 'rgba(52,211,153,0.6)' : 'rgba(251,191,36,0.6)'}`,
                  }}
                />
              )}
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 15,
                fontWeight: 700,
                color: timerActive ? (isUnder60 ? '#34d399' : '#fbbf24') : '#34d399',
                minWidth: 55,
                textAlign: 'right',
                letterSpacing: '-0.01em',
              }}>
                {formattedTime}
              </span>
              {!timerActive && timerMs > 0 && (
                <motion.svg
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500 }}
                  width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round"
                >
                  <polyline points="20 6 9 17 4 12"/>
                </motion.svg>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ display: 'flex', gap: 6 }}>
          <StatusBadge label="10 Agents" active={isActive} color="green" />
          <StatusBadge label="MCP" active={isActive} color="blue" />
          <StatusBadge label="SSE" active={isActive} color="purple" />
        </div>
      </div>
    </motion.header>
  );
}

function PipelineProgress({ agentEvents }) {
  const eventMap = {};
  agentEvents.forEach(e => { eventMap[e.agent_id] = e; });

  const phases = [
    { id: 1, label: 'P1', agents: [1, 2, 3, 4], color: '#34d399' },
    { id: 2, label: 'P2', agents: [5, 6, 7, 8], color: '#60a5fa' },
    { id: 3, label: 'P3', agents: [9, 10], color: '#c084fc' },
  ];

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: 320 }}>
      {phases.map((phase, i) => {
        const doneCount = phase.agents.filter(id => eventMap[id]?.type === 'agent_result').length;
        const activeCount = phase.agents.filter(id =>
          eventMap[id]?.type === 'agent_start' || eventMap[id]?.type === 'agent_thought'
        ).length;
        const progress = doneCount / phase.agents.length;
        const isComplete = progress === 1;

        return (
          <React.Fragment key={phase.id}>
            <div style={{
              flex: phase.agents.length,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              alignItems: 'center',
            }}>
              <div style={{
                width: '100%',
                height: 3,
                borderRadius: 2,
                background: 'rgba(255,255,255,0.05)',
                overflow: 'hidden',
                position: 'relative',
              }}>
                <motion.div
                  animate={{ width: `${progress * 100}%` }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    height: '100%',
                    borderRadius: 2,
                    background: isComplete
                      ? `linear-gradient(90deg, ${phase.color}cc, ${phase.color})`
                      : phase.color,
                    boxShadow: progress > 0 ? `0 0 8px ${phase.color}40` : 'none',
                  }}
                />
                {activeCount > 0 && progress < 1 && (
                  <motion.div
                    animate={{ x: ['-100%', '300%'] }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: `${progress * 100 - 20}%`,
                      width: '25%',
                      height: '100%',
                      background: `linear-gradient(90deg, transparent, ${phase.color}60, transparent)`,
                    }}
                  />
                )}
              </div>
              <span style={{
                fontSize: 7,
                fontWeight: 700,
                color: (doneCount > 0 || activeCount > 0) ? phase.color : 'rgba(255,255,255,0.15)',
                letterSpacing: '0.06em',
                transition: 'color 0.3s',
              }}>
                {phase.label}
              </span>
            </div>
            {i < phases.length - 1 && (
              <motion.div
                animate={{
                  background: isComplete ? phase.color : (doneCount > 0 || activeCount > 0) ? `${phase.color}60` : 'rgba(255,255,255,0.1)',
                  scale: activeCount > 0 ? [1, 1.5, 1] : 1,
                  boxShadow: isComplete ? `0 0 6px ${phase.color}` : 'none',
                }}
                transition={{ duration: 0.8, repeat: activeCount > 0 ? Infinity : 0 }}
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  flexShrink: 0,
                  marginBottom: 10,
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function StatusBadge({ label, active, color = 'green' }) {
  const colors = {
    green:  { bg: 'rgba(52, 211, 153, 0.08)', border: 'rgba(52, 211, 153, 0.2)', text: '#34d399' },
    blue:   { bg: 'rgba(96, 165, 250, 0.08)', border: 'rgba(96, 165, 250, 0.2)', text: '#60a5fa' },
    purple: { bg: 'rgba(192, 132, 252, 0.08)', border: 'rgba(192, 132, 252, 0.2)', text: '#c084fc' },
  };
  const c = colors[color];

  return (
    <motion.div
      animate={{
        background: active ? c.bg : 'rgba(107, 114, 128, 0.06)',
        borderColor: active ? c.border : 'rgba(107, 114, 128, 0.12)',
      }}
      style={{
        padding: '3px 8px',
        borderRadius: 6,
        border: '1px solid',
        fontSize: 10,
        fontWeight: 600,
        color: active ? c.text : 'var(--text-dim)',
        letterSpacing: '0.05em',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}
    >
      {active && (
        <motion.div
          animate={{ scale: [1, 1.4, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{
            width: 4,
            height: 4,
            borderRadius: '50%',
            background: c.text,
            boxShadow: `0 0 4px ${c.text}`,
          }}
        />
      )}
      {label}
    </motion.div>
  );
}
