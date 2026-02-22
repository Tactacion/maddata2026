import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GOLD = '#C8A96E';

export default function ChatInput({ value, onChange, onSubmit, isLoading }) {
  const [focused, setFocused] = useState(false);

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit(value);
    }
  };

  const hasValue = value.trim().length > 0;

  return (
    <div style={{ position: 'relative' }}>
      {/* Outer border — gold when focused */}
      <div style={{
        borderRadius: 6,
        border: `1px solid ${focused ? `${GOLD}45` : 'rgba(255,255,255,0.09)'}`,
        background: 'rgba(255,255,255,0.025)',
        transition: 'border-color 0.2s',
        overflow: 'hidden',
        boxShadow: focused ? `0 0 0 2px ${GOLD}12` : 'none',
      }}>
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="e.g. 100MW solar site near the Texas Panhandle"
          rows={3}
          style={{
            width: '100%',
            padding: '14px 16px 12px',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#EAEAEA',
            fontSize: 13,
            fontFamily: 'var(--font-mono)',
            resize: 'none',
            lineHeight: 1.6,
            letterSpacing: '0.01em',
          }}
        />

        {/* Bottom bar */}
        <div style={{
          padding: '8px 12px',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span style={{
            fontSize: 9,
            fontFamily: 'var(--font-mono)',
            color: 'rgba(255,255,255,0.18)',
            letterSpacing: '0.08em',
          }}>
            ENTER ↵
          </span>

          <motion.button
            onClick={() => onSubmit(value)}
            disabled={isLoading || !hasValue}
            whileTap={hasValue && !isLoading ? { scale: 0.96 } : {}}
            style={{
              padding: '5px 16px',
              background: isLoading || !hasValue
                ? 'rgba(200,169,110,0.08)'
                : `${GOLD}18`,
              color: isLoading || !hasValue ? 'rgba(200,169,110,0.3)' : GOLD,
              border: `1px solid ${isLoading || !hasValue ? 'rgba(200,169,110,0.12)' : `${GOLD}35`}`,
              borderRadius: 4,
              cursor: isLoading || !hasValue ? 'not-allowed' : 'pointer',
              fontSize: 9,
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.1em',
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              position: 'relative',
              overflow: 'hidden',
              transition: 'all 0.2s',
            }}
          >
            {isLoading && (
              <motion.div
                animate={{ x: ['-100%', '300%'] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  position: 'absolute', top: 0, height: '100%', width: '35%',
                  background: `linear-gradient(90deg, transparent, ${GOLD}20, transparent)`,
                  pointerEvents: 'none',
                }}
              />
            )}
            <AnimatePresence mode="wait">
              {isLoading ? (
                <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                    style={{
                      width: 8, height: 8,
                      border: `1px solid ${GOLD}40`,
                      borderTop: `1px solid ${GOLD}`,
                      borderRadius: '50%',
                    }}
                  />
                  ANALYZING
                </motion.span>
              ) : (
                <motion.span key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  ANALYZE
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
