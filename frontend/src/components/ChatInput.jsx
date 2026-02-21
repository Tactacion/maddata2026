import React, { useState } from 'react';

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
      {/* Input */}
      <div style={{
        position: 'relative',
        border: `1px solid ${focused ? 'var(--brand)' : 'var(--border)'}`,
        borderRadius: 10,
        background: 'var(--bg-input)',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        boxShadow: focused ? '0 0 0 3px var(--brand-glow)' : 'none',
      }}>
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Describe your renewable energy project… e.g. 'Find me a 50-acre solar site in the Texas Panhandle'"
          rows={3}
          style={{
            width: '100%',
            padding: '12px 14px 36px',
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

        {/* Submit button */}
        <button
          onClick={() => onSubmit(value)}
          disabled={isLoading || !value.trim()}
          style={{
            position: 'absolute',
            bottom: 8,
            right: 8,
            padding: '6px 14px',
            background: isLoading || !value.trim() ? 'rgba(26, 122, 58, 0.3)' : 'var(--brand)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: isLoading || !value.trim() ? 'not-allowed' : 'pointer',
            fontSize: 12,
            fontWeight: 600,
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'background 0.2s',
          }}
        >
          {isLoading ? (
            <>
              <Spinner />
              Analyzing...
            </>
          ) : (
            <>
              <span>⚡</span>
              Analyze
            </>
          )}
        </button>

        {/* Char hint */}
        <div style={{
          position: 'absolute',
          bottom: 12,
          left: 14,
          fontSize: 11,
          color: 'var(--text-dim)',
        }}>
          Enter ↵ to search
        </div>
      </div>

      {/* Example queries */}
      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 6, fontWeight: 500, letterSpacing: '0.05em' }}>
          QUICK EXAMPLES
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {EXAMPLE_QUERIES.map((q, i) => (
            <button
              key={i}
              onClick={() => { onChange(q); onSubmit(q); }}
              disabled={isLoading}
              style={{
                padding: '4px 10px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                color: 'var(--text-secondary)',
                fontSize: 11,
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'all 0.2s',
                textAlign: 'left',
              }}
              onMouseEnter={e => {
                e.target.style.background = 'var(--bg-card-hover)';
                e.target.style.borderColor = 'var(--border-hover)';
              }}
              onMouseLeave={e => {
                e.target.style.background = 'var(--bg-card)';
                e.target.style.borderColor = 'var(--border)';
              }}
            >
              {q.length > 42 ? q.slice(0, 42) + '…' : q}
            </button>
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
      border: '2px solid rgba(255,255,255,0.3)',
      borderTop: '2px solid #fff',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
  );
}
