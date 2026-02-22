/**
 * AgentPanel.jsx — Obsidian Void
 *
 * The entire 10-agent pipeline compressed into a single bottom-anchored
 * command line. No cards. No grids. No particles.
 * One line of monospace text. One blinking cursor.
 */
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const AGENT_NAMES = {
  1:  'Query Parser',
  2:  'Dataset Discovery',
  3:  'GEE Scorer',
  4:  'Results Explainer',
  5:  'Land Intelligence',
  6:  'Grid Connection',
  7:  'Financial Model',
  8:  'Outreach',
  9:  'Permitting',
  10: 'Yield P50/P90',
};

const PHASE_LABEL = {
  1: 'DISCOVERY',
  2: 'INTELLIGENCE',
  3: 'RISK',
};

function agentPhase(id) {
  if (id <= 4) return 1;
  if (id <= 8) return 2;
  return 3;
}

// ── Build the single active line string ────────────────────────────────────
function getActiveLine(events) {
  if (!events.length) return null;

  // Find the most recently updated event that is still in-progress
  const active = [...events]
    .filter(e => e.type === 'agent_start' || e.type === 'agent_thought')
    .sort((a, b) => (b.lastUpdate || 0) - (a.lastUpdate || 0))[0];

  if (active) {
    const id    = active.agent_id;
    const name  = AGENT_NAMES[id] || `Agent ${id}`;
    const phase = PHASE_LABEL[agentPhase(id)];
    const msg   = active.type === 'agent_thought' && active.message
      ? active.message.slice(0, 72)
      : 'initialising';
    return { id, name, phase, msg, done: false };
  }

  // All done — show last completed
  const done = [...events]
    .filter(e => e.type === 'agent_result')
    .sort((a, b) => (b.lastUpdate || 0) - (a.lastUpdate || 0))[0];

  if (done) {
    const id   = done.agent_id;
    const name = AGENT_NAMES[id] || `Agent ${id}`;
    return { id, name, phase: PHASE_LABEL[agentPhase(id)], msg: 'complete', done: true };
  }

  return null;
}

// ── Blinking cursor ─────────────────────────────────────────────────────────
function Cursor() {
  return (
    <motion.span
      animate={{ opacity: [1, 0, 1] }}
      transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
      style={{
        display: 'inline-block',
        width: 8,
        height: 13,
        background: '#34d399',
        marginLeft: 3,
        verticalAlign: 'text-bottom',
      }}
    />
  );
}

// ── Main export ─────────────────────────────────────────────────────────────
export default function AgentPanel({ events, isActive }) {
  const doneCount  = events.filter(e => e.type === 'agent_result').length;
  const totalCount = 10;
  const line       = getActiveLine(events);
  const hasAny     = events.length > 0;

  // ── Idle ──────────────────────────────────────────────────────────────────
  if (!hasAny && !isActive) {
    return (
      <div style={{
        padding: '10px 20px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        <span style={{
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
          color: 'rgba(255,255,255,0.35)',
          letterSpacing: '0.08em',
        }}>
          PIPELINE STANDBY
        </span>
        <span style={{
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
          color: 'rgba(255,255,255,0.08)',
        }}>
          0 / {totalCount}
        </span>
      </div>
    );
  }

  return (
    <div style={{
      padding: '10px 20px',
      borderTop: '1px solid rgba(255,255,255,0.06)',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      minHeight: 42,
    }}>
      {/* Progress fraction */}
      <span style={{
        fontSize: 10,
        fontFamily: 'var(--font-mono)',
        fontWeight: 700,
        color: doneCount === totalCount ? '#34d399' : 'rgba(255,255,255,0.60)',
        letterSpacing: '0.06em',
        flexShrink: 0,
        transition: 'color 0.4s',
      }}>
        {doneCount}/{totalCount}
      </span>

      {/* Thin progress track */}
      <div style={{
        width: 60,
        height: 1,
        background: 'rgba(255,255,255,0.08)',
        flexShrink: 0,
        position: 'relative',
        overflow: 'hidden',
      }}>
        <motion.div
          animate={{ width: `${(doneCount / totalCount) * 100}%` }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'absolute',
            top: 0, left: 0, bottom: 0,
            background: doneCount === totalCount ? '#34d399' : 'rgba(255,255,255,0.4)',
          }}
        />
        {/* Active sweep shimmer */}
        {isActive && doneCount < totalCount && (
          <motion.div
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
            style={{
              position: 'absolute',
              top: 0, bottom: 0,
              width: '50%',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
            }}
          />
        )}
      </div>

      {/* The command line */}
      <AnimatePresence mode="wait">
        {line ? (
          <motion.div
            key={`${line.id}-${line.msg?.slice(0, 10)}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 0,
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
            }}
          >
            {/* Agent label */}
            <span style={{
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              color: 'rgba(255,255,255,0.60)',
              flexShrink: 0,
              letterSpacing: '0.04em',
            }}>
              {String(line.id).padStart(2, '0')}
            </span>
            <span style={{
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              color: 'rgba(255,255,255,0.40)',
              margin: '0 6px',
              flexShrink: 0,
            }}>
              /
            </span>
            <span style={{
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              fontWeight: 500,
              color: line.done ? 'rgba(255,255,255,0.55)' : '#EAEAEA',
              flexShrink: 0,
              letterSpacing: '0.02em',
              transition: 'color 0.3s',
            }}>
              {line.name}
            </span>
            <span style={{
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              color: 'rgba(255,255,255,0.40)',
              margin: '0 8px',
              flexShrink: 0,
            }}>
              —
            </span>
            <span style={{
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              color: line.done ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.55)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1,
              fontStyle: line.done ? 'normal' : 'italic',
              letterSpacing: '0.01em',
              transition: 'color 0.3s',
            }}>
              {line.msg}
            </span>
            {/* Cursor — only when actively thinking */}
            {!line.done && isActive && <Cursor />}
          </motion.div>
        ) : isActive ? (
          <motion.div
            key="waiting"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontFamily: 'var(--font-mono)', fontSize: 10,
              color: 'rgba(255,255,255,0.52)',
            }}
          >
            <span>initialising pipeline</span>
            <Cursor />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Phase label — right side, serif contrast */}
      {line && (
        <motion.span
          key={line.phase}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          style={{
            fontSize: 8,
            fontFamily: 'var(--font-mono)',
            fontWeight: 700,
            color: 'rgba(255,255,255,0.35)',
            letterSpacing: '0.12em',
            flexShrink: 0,
            textTransform: 'uppercase',
          }}
        >
          {line.phase}
        </motion.span>
      )}
    </div>
  );
}
