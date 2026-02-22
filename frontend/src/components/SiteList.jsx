import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter';

const GOLD = '#34d399';

function getScoreStyle(score) {
  if (score >= 88) return { color: GOLD,                       opacity: 1 };
  if (score >= 74) return { color: 'rgba(234,234,234,0.85)',   opacity: 1 };
  if (score >= 60) return { color: 'rgba(234,234,234,0.55)',   opacity: 1 };
  return                  { color: 'rgba(234,234,234,0.30)',   opacity: 1 };
}

export default function SiteList({ sites, selectedSite, onSelect, isLoading, query }) {
  if (isLoading && sites.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[0,1,2,3,4].map(i => <SkeletonCard key={i} delay={i * 80} />)}
      </div>
    );
  }

  if (!isLoading && sites.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          height: 280, gap: 16, textAlign: 'center',
        }}
      >
        {/* Globe icon */}
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
          style={{
            width: 56, height: 56, borderRadius: '50%',
            border: `1px solid ${GOLD}20`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.5">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/>
            <path d="M2 12h20"/>
          </svg>
        </motion.div>
        <div>
          <div style={{ fontSize: 15, fontFamily: 'var(--font-serif)', fontWeight: 700, color: '#EAEAEA', marginBottom: 6 }}>
            Ready to discover
          </div>
          <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.45)', lineHeight: 1.6, maxWidth: 220 }}>
            Enter a natural language query to rank top renewable energy sites
          </div>
        </div>
        <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.12)', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 5 }}>
          <kbd>⌘</kbd><kbd>K</kbd> <span>COMMAND PALETTE</span>
        </div>
      </motion.div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {query && (
        <div style={{
          padding: '7px 12px', marginBottom: 2,
          background: 'rgba(52,211,153,0.04)',
          border: '1px solid rgba(52,211,153,0.12)',
          borderRadius: 4,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.52)', letterSpacing: '0.02em' }}>
            {query.length > 52 ? query.slice(0, 52) + '…' : query}
          </span>
          {sites.length > 0 && (
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: GOLD, fontWeight: 700 }}>
              {sites.length}
            </span>
          )}
        </div>
      )}

      <AnimatePresence>
        {sites.map((site, i) => (
          <motion.div
            key={site.id}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 200, damping: 22, delay: i * 0.08 }}
            layout
          >
            <SiteCard
              site={site}
              rank={i}
              selected={selectedSite?.id === site.id}
              onClick={() => onSelect(site, i)}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ── Score arc ring ──────────────────────────────────────────────────────────
function ScoreRing({ score, rank }) {
  const animated = useAnimatedCounter(score, 1000);
  const { color } = getScoreStyle(score);
  const r = 17;
  const circ = 2 * Math.PI * r;

  return (
    <div style={{ position: 'relative', width: 48, height: 48, flexShrink: 0 }}>
      <svg width="48" height="48" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="20" cy="20" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="2"/>
        <motion.circle
          cx="20" cy="20" r={r}
          fill="none" stroke={color} strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - score / 100) }}
          transition={{ duration: 1.2, delay: rank * 0.1 + 0.3, ease: [0.16,1,0.3,1] }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-mono)', fontWeight: 800,
        fontSize: 14, color, letterSpacing: '-0.04em',
      }}>
        {animated}
      </div>
    </div>
  );
}

// ── Site card ────────────────────────────────────────────────────────────────
function SiteCard({ site, rank, selected, onClick }) {
  const [hovered, setHovered] = useState(false);
  const { color } = getScoreStyle(site.satellite_score);

  return (
    <motion.div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      animate={{
        borderColor: selected
          ? `${GOLD}40`
          : hovered
          ? 'rgba(255,255,255,0.10)'
          : 'rgba(255,255,255,0.05)',
        background: selected
          ? `rgba(52,211,153,0.06)`
          : hovered
          ? 'rgba(255,255,255,0.03)'
          : 'rgba(255,255,255,0.015)',
      }}
      transition={{ duration: 0.2 }}
      style={{
        padding: '14px 14px',
        border: '1px solid',
        borderRadius: 6,
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Left selected bar */}
      {selected && (
        <motion.div
          layoutId="selected-bar"
          style={{
            position: 'absolute', left: 0, top: 8, bottom: 8, width: 2,
            background: GOLD,
            borderRadius: 1,
            boxShadow: `0 0 10px ${GOLD}60`,
          }}
        />
      )}

      {/* Hover shimmer */}
      {hovered && !selected && (
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '200%' }}
          transition={{ duration: 0.8, ease: 'easeInOut' }}
          style={{
            position: 'absolute', top: 0, height: '100%', width: '30%',
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.025), transparent)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
          {/* Rank */}
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700,
            color: rank === 0 ? GOLD : 'rgba(255,255,255,0.45)',
            letterSpacing: '0.04em', flexShrink: 0,
            minWidth: 22,
          }}>
            {String(rank + 1).padStart(2, '0')}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            {/* Site name — serif for drama */}
            <div style={{
              fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: 15,
              color: '#EAEAEA', lineHeight: 1.25,
              letterSpacing: '-0.01em',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>
              {site.name}
            </div>
            {/* Coords */}
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 9,
              color: 'rgba(255,255,255,0.45)', marginTop: 3, letterSpacing: '0.04em',
            }}>
              {site.coordinates.lat.toFixed(4)}°N  {Math.abs(site.coordinates.lon).toFixed(4)}°W
            </div>
          </div>
        </div>

        {/* Score ring */}
        <ScoreRing score={site.satellite_score} rank={rank} />
      </div>

      {/* Metrics row */}
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {[
          site.solar_irradiance && { label: `${site.solar_irradiance} kWh/m²` },
          site.slope            && { label: `${site.slope}° slope` },
          site.land_cover       && { label: site.land_cover.split('/')[0].trim() },
          site.county           && { label: site.county },
        ].filter(Boolean).map((m, i) => (
          <div key={i} style={{
            padding: '3px 9px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 3,
            fontSize: 10, fontFamily: 'var(--font-mono)',
            color: 'rgba(255,255,255,0.60)',
            letterSpacing: '0.02em',
          }}>
            {m.label}
          </div>
        ))}
      </div>

      {/* Explanation */}
      {site.explanation && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: rank * 0.1 + 0.5 }}
          style={{
            marginTop: 10, fontSize: 11,
            color: 'rgba(255,255,255,0.55)',
            lineHeight: 1.6,
            borderTop: '1px solid rgba(255,255,255,0.05)',
            paddingTop: 8,
            fontStyle: 'italic',
          }}
        >
          {site.explanation.slice(0, 120)}
          {site.explanation.length > 120 && '…'}
        </motion.div>
      )}

      {/* Selected — building indicator */}
      {selected && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          style={{
            marginTop: 8, padding: '5px 10px',
            background: 'rgba(52,211,153,0.06)',
            border: '1px solid rgba(52,211,153,0.18)',
            borderRadius: 3,
            fontSize: 9, fontFamily: 'var(--font-mono)',
            color: GOLD, letterSpacing: '0.08em',
            display: 'flex', alignItems: 'center', gap: 8,
            position: 'relative', overflow: 'hidden',
          }}
        >
          <motion.div
            animate={{ x: ['-100%', '300%'] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute', top: 0, height: '100%', width: '25%',
              background: `linear-gradient(90deg, transparent, ${GOLD}15, transparent)`,
              pointerEvents: 'none',
            }}
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            style={{
              width: 8, height: 8,
              border: `1px solid ${GOLD}40`,
              borderTop: `1px solid ${GOLD}`,
              borderRadius: '50%',
            }}
          />
          BUILDING PROJECT PACKET
        </motion.div>
      )}
    </motion.div>
  );
}

function SkeletonCard({ delay }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: delay / 1000 }}
      style={{
        padding: '14px', borderRadius: 6,
        border: '1px solid rgba(255,255,255,0.04)',
        background: 'rgba(255,255,255,0.015)',
        position: 'relative', overflow: 'hidden',
      }}
    >
      <motion.div
        animate={{ x: ['-100%', '200%'] }}
        transition={{ duration: 2, repeat: Infinity, ease: [0.4,0,0.2,1], delay: delay / 1000 }}
        style={{
          position: 'absolute', top: 0, height: '100%', width: '50%',
          background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.025), transparent)',
          pointerEvents: 'none',
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ width: 22, height: 10, background: 'rgba(255,255,255,0.04)', borderRadius: 2 }}/>
          <div>
            <div style={{ width: 120, height: 12, background: 'rgba(255,255,255,0.05)', borderRadius: 2, marginBottom: 5 }}/>
            <div style={{ width: 80, height: 9, background: 'rgba(255,255,255,0.03)', borderRadius: 2 }}/>
          </div>
        </div>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.03)' }}/>
      </div>
      <div style={{ display: 'flex', gap: 5 }}>
        {[80,65,90].map((w,i) => (
          <div key={i} style={{ width: w, height: 20, background: 'rgba(255,255,255,0.03)', borderRadius: 3 }}/>
        ))}
      </div>
    </motion.div>
  );
}
