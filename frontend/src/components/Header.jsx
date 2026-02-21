import React from 'react';
import { formatMs } from '../utils/api';

export default function Header({ timerMs, timerActive, isActive }) {
  const formattedTime = formatMs(timerMs);
  const isUnder60 = timerMs <= 60000;

  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 20px',
      height: 52,
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      flexShrink: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: 'var(--brand)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 16,
        }}>
          🌱
        </div>
        <div>
          <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.02em', color: '#f0fdf4' }}>
            Terra<span style={{ color: 'var(--green-400)' }}>Link</span>
          </span>
          <span style={{
            marginLeft: 8,
            fontSize: 11,
            fontWeight: 500,
            padding: '2px 6px',
            background: 'rgba(26, 122, 58, 0.2)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            color: 'var(--green-400)',
            letterSpacing: '0.05em',
          }}>
            v3.0
          </span>
        </div>
      </div>

      {/* Tagline */}
      <div style={{
        fontSize: 12,
        color: 'var(--text-dim)',
        letterSpacing: '0.01em',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <span style={{ color: 'var(--green-400)' }}>⚡</span>
        From satellite score to investor-ready project
        <span style={{ color: 'var(--green-400)', fontWeight: 600 }}>in 60 seconds</span>
      </div>

      {/* Timer */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}>
        {(timerActive || timerMs > 0) && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            borderRadius: 8,
            background: timerActive
              ? (isUnder60 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)')
              : 'rgba(16, 185, 129, 0.15)',
            border: `1px solid ${timerActive
              ? (isUnder60 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)')
              : 'rgba(16, 185, 129, 0.4)'}`,
          }}>
            {timerActive && (
              <div style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: isUnder60 ? '#34d399' : '#fbbf24',
                animation: 'pulse-green 1.5s infinite',
              }} />
            )}
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 15,
              fontWeight: 600,
              color: timerActive
                ? (isUnder60 ? '#34d399' : '#fbbf24')
                : '#34d399',
              minWidth: 55,
              textAlign: 'right',
            }}>
              {formattedTime}
            </span>
            {!timerActive && timerMs > 0 && (
              <span style={{ fontSize: 11, color: '#34d399' }}>✓</span>
            )}
          </div>
        )}

        {/* Status badges */}
        <div style={{ display: 'flex', gap: 6 }}>
          <StatusBadge label="10 Agents" active={isActive} />
          <StatusBadge label="MCP" active={isActive} color="blue" />
          <StatusBadge label="SSE" active={isActive} color="purple" />
        </div>
      </div>
    </header>
  );
}

function StatusBadge({ label, active, color = 'green' }) {
  const colors = {
    green: { bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.3)', text: '#34d399' },
    blue: { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.3)', text: '#60a5fa' },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.3)', text: '#c084fc' },
  };
  const c = colors[color];

  return (
    <div style={{
      padding: '3px 8px',
      borderRadius: 6,
      background: active ? c.bg : 'rgba(107, 114, 128, 0.1)',
      border: `1px solid ${active ? c.border : 'rgba(107, 114, 128, 0.2)'}`,
      fontSize: 11,
      fontWeight: 600,
      color: active ? c.text : 'var(--text-dim)',
      letterSpacing: '0.05em',
      transition: 'all 0.3s',
    }}>
      {label}
    </div>
  );
}
