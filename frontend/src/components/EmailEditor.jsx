import React, { useState } from 'react';

const TONES = [
  { id: 'formal', label: 'Formal', desc: 'Professional & measured', color: '#34d399' },
  { id: 'warm', label: 'Warm', desc: 'Conversational', color: '#60a5fa' },
  { id: 'concise', label: 'Concise', desc: '3 sentences max', color: '#c084fc' },
];

export default function EmailEditor({ emails, ownerName }) {
  const [activeTone, setActiveTone] = useState('formal');
  const [editedEmails, setEditedEmails] = useState({ ...emails });
  const [copied, setCopied] = useState(false);

  if (!emails) return null;

  const currentEmail = editedEmails[activeTone] || '';
  const activeToneConfig = TONES.find(t => t.id === activeTone);

  const handleCopy = () => {
    navigator.clipboard.writeText(currentEmail).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleEdit = (val) => {
    setEditedEmails(prev => ({ ...prev, [activeTone]: val }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Owner badge */}
      {ownerName && (
        <div style={{
          padding: '8px 12px',
          background: 'rgba(52, 211, 153, 0.04)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 10,
          fontSize: 12,
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
          </svg>
          Personalized for <strong style={{ color: 'var(--text-primary)' }}>{ownerName}</strong>
        </div>
      )}

      {/* Tone selector */}
      <div style={{
        display: 'flex',
        gap: 6,
      }}>
        {TONES.map(tone => {
          const isActive = activeTone === tone.id;
          return (
            <button
              key={tone.id}
              onClick={() => setActiveTone(tone.id)}
              style={{
                flex: 1,
                padding: '10px 6px',
                background: isActive ? `${tone.color}0a` : 'rgba(255,255,255,0.015)',
                border: `1px solid ${isActive ? `${tone.color}30` : 'var(--border-subtle)'}`,
                borderRadius: 10,
                cursor: 'pointer',
                color: isActive ? tone.color : 'var(--text-dim)',
                fontFamily: 'inherit',
                textAlign: 'center',
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Top glow line for active */}
              {isActive && (
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: '20%',
                  right: '20%',
                  height: 1,
                  background: `linear-gradient(90deg, transparent, ${tone.color}60, transparent)`,
                }} />
              )}
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 2 }}>{tone.label}</div>
              <div style={{ fontSize: 9, opacity: 0.7 }}>{tone.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Email editor */}
      <div style={{ position: 'relative' }}>
        <textarea
          value={currentEmail}
          onChange={e => handleEdit(e.target.value)}
          style={{
            width: '100%',
            minHeight: 280,
            padding: '12px',
            background: 'rgba(12, 20, 15, 0.6)',
            border: '1px solid var(--border)',
            borderRadius: 11,
            color: 'var(--text-primary)',
            fontSize: 12,
            fontFamily: 'var(--font-mono)',
            lineHeight: 1.7,
            resize: 'vertical',
            outline: 'none',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            backdropFilter: 'blur(8px)',
          }}
          onFocus={e => {
            e.target.style.borderColor = `${activeToneConfig.color}40`;
            e.target.style.boxShadow = `0 0 0 3px ${activeToneConfig.color}08`;
          }}
          onBlur={e => {
            e.target.style.borderColor = 'var(--border)';
            e.target.style.boxShadow = 'none';
          }}
        />

        {/* Action buttons */}
        <div style={{
          position: 'absolute',
          top: 8,
          right: 8,
          display: 'flex',
          gap: 6,
        }}>
          <button
            onClick={handleCopy}
            style={{
              padding: '4px 10px',
              background: copied ? 'rgba(52, 211, 153, 0.12)' : 'rgba(6, 11, 8, 0.8)',
              border: `1px solid ${copied ? 'rgba(52, 211, 153, 0.3)' : 'var(--border)'}`,
              borderRadius: 6,
              color: copied ? '#34d399' : 'var(--text-dim)',
              fontSize: 10.5,
              cursor: 'pointer',
              fontFamily: 'inherit',
              backdropFilter: 'blur(8px)',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontWeight: 600,
            }}
          >
            {copied ? (
              <>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                Copied
              </>
            ) : (
              <>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <div style={{
        fontSize: 10,
        color: 'var(--text-ghost)',
        lineHeight: 1.5,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        Generated by Claude API. Edit inline before sending. All 3 variants available.
      </div>
    </div>
  );
}
