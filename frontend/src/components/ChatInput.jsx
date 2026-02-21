import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const EXAMPLE_QUERIES = [
  "Find me a 50-acre solar site in the Texas Panhandle",
  "100 MW wind farm near Pampa Texas",
  "Solar development site in Arizona Sonoran Desert",
  "Renewable energy site in Ohio Appalachian region",
];

export default function ChatInput({ value, onChange, onSubmit, isLoading }) {
  const [focused, setFocused] = useState(false);

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit(value);
    }
  };

  return (
    <div>
      {/* Input Container */}
      <div style={{
        position: 'relative',
        borderRadius: 14,
        background: 'var(--bg-input)',
        border: `1px solid ${focused ? 'rgba(52, 211, 153, 0.35)' : 'var(--border)'}`,
        transition: 'border-color 0.3s, box-shadow 0.3s',
        boxShadow: focused
          ? '0 0 0 3px rgba(52, 211, 153, 0.08), 0 0 20px rgba(52, 211, 153, 0.05)'
          : 'none',
        overflow: 'hidden',
      }}>
        {/* Top glow line when focused */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: '15%',
          right: '15%',
          height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(52, 211, 153, 0.4), transparent)',
          opacity: focused ? 1 : 0,
          transition: 'opacity 0.3s',
          pointerEvents: 'none',
        }} />

        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Describe your renewable energy project..."
          rows={3}
          style={{
            width: '100%',
            padding: '14px 16px 38px',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontSize: 13,
            fontFamily: 'inherit',
            resize: 'none',
            lineHeight: 1.6,
          }}
        />

        {/* Bottom bar */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '8px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(0,0,0,0.15)',
        }}>
          <span style={{
            fontSize: 10,
            color: 'var(--text-ghost)',
            letterSpacing: '0.03em',
          }}>
            Enter ↵ to analyze
          </span>

          <motion.button
            onClick={() => onSubmit(value)}
            disabled={isLoading || !value.trim()}
            whileHover={!isLoading && value.trim() ? { scale: 1.04, boxShadow: '0 4px 16px rgba(26, 122, 58, 0.4)' } : {}}
            whileTap={!isLoading && value.trim() ? { scale: 0.95 } : {}}
            style={{
              padding: '5px 14px',
              background: isLoading || !value.trim()
                ? 'rgba(26, 122, 58, 0.2)'
                : 'linear-gradient(135deg, var(--brand), var(--brand-light))',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor: isLoading || !value.trim() ? 'not-allowed' : 'pointer',
              fontSize: 11,
              fontWeight: 700,
              fontFamily: 'inherit',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: isLoading || !value.trim()
                ? 'none'
                : '0 2px 8px rgba(26, 122, 58, 0.3)',
              letterSpacing: '0.03em',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Shimmer sweep on active loading */}
            {isLoading && (
              <motion.div
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '40%',
                  height: '100%',
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
                  pointerEvents: 'none',
                }}
              />
            )}
            <AnimatePresence mode="wait">
              {isLoading ? (
                <motion.span
                  key="loading"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Spinner />
                  Analyzing...
                </motion.span>
              ) : (
                <motion.span
                  key="ready"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                  Analyze
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Example Queries */}
      <div style={{ marginTop: 12 }}>
        <div style={{
          fontSize: 10,
          color: 'var(--text-ghost)',
          marginBottom: 7,
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}>
          Quick Examples
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {EXAMPLE_QUERIES.map((q, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.3 }}
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { onChange(q); onSubmit(q); }}
              disabled={isLoading}
              style={{
                padding: '5px 10px',
                background: 'rgba(15, 25, 20, 0.5)',
                border: '1px solid rgba(52, 211, 153, 0.08)',
                borderRadius: 8,
                color: 'var(--text-secondary)',
                fontSize: 10.5,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                textAlign: 'left',
                backdropFilter: 'blur(8px)',
                lineHeight: 1.4,
              }}
              onMouseEnter={e => {
                if (!isLoading) {
                  e.currentTarget.style.background = 'rgba(52, 211, 153, 0.08)';
                  e.currentTarget.style.borderColor = 'rgba(52, 211, 153, 0.25)';
                  e.currentTarget.style.color = '#a7f3d0';
                }
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(15, 25, 20, 0.5)';
                e.currentTarget.style.borderColor = 'rgba(52, 211, 153, 0.08)';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              {q.length > 45 ? q.slice(0, 45) + '...' : q}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div style={{
      width: 12,
      height: 12,
      border: '2px solid rgba(255,255,255,0.2)',
      borderTop: '2px solid #fff',
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
    }} />
  );
}
