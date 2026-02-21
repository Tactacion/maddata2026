import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getScoreColor, getScoreLabel } from '../utils/api';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter';

const RANK_COLORS = ['#34d399', '#60a5fa', '#c084fc', '#fbbf24', '#94a3b8'];

export default function SiteList({ sites, selectedSite, onSelect, isLoading, query }) {
  if (isLoading && sites.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
      >
        {[1, 2, 3, 4, 5].map(i => (
          <SkeletonCard key={i} delay={i * 100} />
        ))}
      </motion.div>
    );
  }

  if (!isLoading && sites.length === 0 && !query) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: 300,
          gap: 14,
          color: 'var(--text-dim)',
          textAlign: 'center',
        }}
      >
        <motion.div
          animate={{
            scale: [1, 1.05, 1],
            boxShadow: [
              '0 0 0 0 rgba(52,211,153,0)',
              '0 0 20px 4px rgba(52,211,153,0.1)',
              '0 0 0 0 rgba(52,211,153,0)',
            ],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: 'rgba(52, 211, 153, 0.06)',
            border: '1px solid rgba(52, 211, 153, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.6">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/>
            <path d="M2 12h20"/>
          </svg>
        </motion.div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)' }}>
          Ready to discover sites
        </div>
        <div style={{ fontSize: 12, lineHeight: 1.6, maxWidth: 240, color: 'var(--text-dim)' }}>
          Enter a natural language query to find and rank top renewable energy sites
        </div>
        <div style={{ marginTop: 8, fontSize: 10, color: 'var(--text-ghost)', display: 'flex', alignItems: 'center', gap: 4 }}>
          <kbd>&#8984;</kbd><kbd>K</kbd> for command palette
        </div>
      </motion.div>
    );
  }

  if (!isLoading && sites.length === 0 && query) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{ padding: 24, textAlign: 'center', color: 'var(--text-dim)', fontSize: 13 }}
      >
        No sites found. Try a different region or query.
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
    >
      {query && (
        <motion.div
          initial={{ opacity: 0, height: 0, scale: 0.95 }}
          animate={{ opacity: 1, height: 'auto', scale: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          style={{
            padding: '8px 12px',
            background: 'rgba(52, 211, 153, 0.04)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 10,
            fontSize: 11.5,
            color: 'var(--text-secondary)',
            marginBottom: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>
            <span style={{ color: 'var(--text-dim)', fontSize: 10 }}>QUERY </span>
            {query.length > 50 ? query.slice(0, 50) + '...' : query}
          </span>
          {sites.length > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 15, delay: 0.2 }}
              style={{
                color: 'var(--green-400)',
                fontWeight: 700,
                fontSize: 11,
                fontFamily: 'var(--font-mono)',
              }}
            >
              {sites.length} sites
            </motion.span>
          )}
        </motion.div>
      )}

      <AnimatePresence>
        {sites.map((site, i) => (
          <motion.div
            key={site.id}
            initial={{ opacity: 0, y: 30, scale: 0.92, filter: 'blur(4px)' }}
            animate={{
              opacity: 1, y: 0, scale: 1, filter: 'blur(0px)',
              transition: {
                type: 'spring',
                stiffness: 220,
                damping: 22,
                delay: i * 0.12,
              },
            }}
            exit={{ opacity: 0, y: -12, scale: 0.97, filter: 'blur(2px)', transition: { duration: 0.2 } }}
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
    </motion.div>
  );
}

// ── Score Ring with SVG Animation ────────────────────────────
function ScoreRing({ score, color, size = 52, rank }) {
  const animatedScore = useAnimatedCounter(score, 1200);
  const [revealed, setRevealed] = useState(false);
  const circumference = 2 * Math.PI * 18;
  const fillPercent = score / 100;

  useEffect(() => {
    const timer = setTimeout(() => setRevealed(true), rank * 100 + 200);
    return () => clearTimeout(timer);
  }, [rank]);

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      {/* Starburst on reveal */}
      <AnimatePresence>
        {revealed && (
          <motion.div
            initial={{ scale: 0.3, opacity: 0.8 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              inset: -6,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${color}35 0%, transparent 70%)`,
              pointerEvents: 'none',
            }}
          />
        )}
      </AnimatePresence>

      {/* Double expanding ring */}
      <AnimatePresence>
        {revealed && (
          <>
            <motion.div
              initial={{ scale: 0.5, opacity: 1 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut', delay: 0.05 }}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: `2px solid ${color}`,
                pointerEvents: 'none',
              }}
            />
            <motion.div
              initial={{ scale: 0.5, opacity: 0.6 }}
              animate={{ scale: 1.8, opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut', delay: 0.15 }}
              style={{
                position: 'absolute',
                inset: 2,
                borderRadius: '50%',
                border: `1px solid ${color}80`,
                pointerEvents: 'none',
              }}
            />
          </>
        )}
      </AnimatePresence>

      {/* SVG ring with animated stroke */}
      <svg width={size} height={size} viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
        {/* Background ring */}
        <circle cx="20" cy="20" r="18" fill="none" stroke={`${color}12`} strokeWidth="2.5" />
        {/* Animated fill ring */}
        <motion.circle
          cx="20" cy="20" r="18"
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - fillPercent) }}
          transition={{ duration: 1.4, delay: rank * 0.1 + 0.3, ease: [0.16, 1, 0.3, 1] }}
          style={{
            filter: `drop-shadow(0 0 6px ${color}60)`,
          }}
        />
      </svg>

      {/* Score number with pop */}
      <motion.div
        initial={{ scale: 0, opacity: 0, rotate: -15 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{
          type: 'spring',
          stiffness: 350,
          damping: 14,
          delay: rank * 0.1 + 0.5,
        }}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 15,
          fontWeight: 800,
          color,
          fontFamily: 'var(--font-mono)',
          textShadow: `0 0 10px ${color}30`,
        }}
      >
        {animatedScore}
      </motion.div>
    </div>
  );
}

function SiteCard({ site, rank, selected, onClick }) {
  const scoreColor = getScoreColor(site.satellite_score);
  const scoreLabel = getScoreLabel(site.satellite_score);
  const rankColor = RANK_COLORS[rank] || '#94a3b8';
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.98 }}
      style={{
        padding: '14px 14px',
        background: selected ? 'rgba(52, 211, 153, 0.08)' : 'rgba(15, 25, 20, 0.5)',
        border: `1px solid ${selected ? 'rgba(52, 211, 153, 0.3)' : 'rgba(52, 211, 153, 0.08)'}`,
        borderRadius: 12,
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        backdropFilter: 'blur(8px)',
        transition: 'background 0.25s, border-color 0.25s, box-shadow 0.3s',
        boxShadow: isHovered
          ? `0 8px 28px rgba(0,0,0,0.3), 0 0 24px ${scoreColor}08`
          : selected
          ? `0 4px 16px rgba(0,0,0,0.2), 0 0 16px ${scoreColor}06`
          : 'none',
      }}
    >
      {/* Shine sweep on hover */}
      <AnimatePresence>
        {isHovered && !selected && (
          <motion.div
            initial={{ x: '-100%', opacity: 0 }}
            animate={{ x: '200%', opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '30%',
              height: '100%',
              background: `linear-gradient(90deg, transparent, ${scoreColor}08, transparent)`,
              pointerEvents: 'none',
              zIndex: 0,
            }}
          />
        )}
      </AnimatePresence>

      {/* Gradient border sweep on hover */}
      {isHovered && !selected && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 1,
            background: `linear-gradient(90deg, transparent, ${scoreColor}40, transparent)`,
            backgroundSize: '200% 100%',
            animation: 'border-sweep 2s linear infinite',
          }}
        />
      )}

      {/* Selected accent line with glow */}
      {selected && (
        <motion.div
          layoutId="site-accent"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 3,
            background: 'linear-gradient(180deg, var(--green-400), var(--green-600))',
            borderRadius: '3px 0 0 3px',
            boxShadow: '0 0 12px rgba(52, 211, 153, 0.4), 0 0 24px rgba(52, 211, 153, 0.1)',
          }}
        />
      )}

      {/* Selected top glow */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={{ opacity: 0, scaleX: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute',
              top: 0,
              left: '5%',
              right: '5%',
              height: 1,
              background: 'linear-gradient(90deg, transparent, rgba(52, 211, 153, 0.5), transparent)',
              transformOrigin: 'center',
            }}
          />
        )}
      </AnimatePresence>

      {/* Header: Rank + Name + Score */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Animated rank badge */}
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15, delay: rank * 0.08 }}
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: `${rankColor}10`,
              border: `1px solid ${rankColor}30`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              fontWeight: 800,
              color: rankColor,
              fontFamily: 'var(--font-mono)',
              flexShrink: 0,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            #{rank + 1}
            {/* Shine on rank badge */}
            {rank === 0 && (
              <motion.div
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 3 }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '50%',
                  height: '100%',
                  background: `linear-gradient(90deg, transparent, ${rankColor}30, transparent)`,
                  pointerEvents: 'none',
                }}
              />
            )}
          </motion.div>
          <div>
            <div style={{
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--text-primary)',
              lineHeight: 1.3,
              letterSpacing: '-0.01em',
            }}>
              {site.name}
            </div>
            <div style={{
              fontSize: 10.5,
              color: 'var(--text-dim)',
              fontFamily: 'var(--font-mono)',
              marginTop: 1,
            }}>
              {site.coordinates.lat.toFixed(3)}°N, {Math.abs(site.coordinates.lon).toFixed(3)}°W
            </div>
          </div>
        </div>

        {/* Score circle with animated ring */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
          <ScoreRing
            score={site.satellite_score}
            color={scoreColor}
            size={52}
            rank={rank}
          />
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: rank * 0.1 + 0.8 }}
            style={{
              fontSize: 8.5,
              color: scoreColor,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {scoreLabel}
          </motion.div>
        </div>
      </div>

      {/* Metrics row with cascade entrance */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
        {[
          { icon: 'sun', label: 'GHI', value: `${site.solar_irradiance}`, unit: 'kWh/m²', delay: 0 },
          { icon: 'mountain', label: 'Slope', value: `${site.slope}°`, delay: 0.06 },
          { icon: 'leaf', value: site.land_cover?.split('/')[0]?.trim(), delay: 0.12 },
          ...(site.acreage ? [{ icon: 'grid', value: `${site.acreage}`, unit: 'ac', delay: 0.18 }] : []),
          ...(site.county ? [{ icon: 'pin', value: site.county, delay: 0.24 }] : []),
        ].map((pill, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.7, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              delay: rank * 0.1 + pill.delay + 0.4,
              duration: 0.35,
              ease: [0.34, 1.56, 0.64, 1],
            }}
          >
            <MetricPill {...pill} />
          </motion.div>
        ))}
      </div>

      {/* Explanation with fade-in */}
      {site.explanation && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ delay: rank * 0.1 + 0.6, duration: 0.4 }}
          style={{
            marginTop: 8,
            fontSize: 11,
            color: 'var(--text-dim)',
            lineHeight: 1.55,
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 8,
          }}
        >
          {site.explanation.slice(0, 130)}
          {site.explanation.length > 130 && '...'}
        </motion.div>
      )}

      {/* Building indicator */}
      {selected && (
        <motion.div
          initial={{ opacity: 0, height: 0, scale: 0.95 }}
          animate={{ opacity: 1, height: 'auto', scale: 1 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          style={{
            marginTop: 8,
            padding: '5px 10px',
            background: 'rgba(52, 211, 153, 0.08)',
            border: '1px solid rgba(52, 211, 153, 0.15)',
            borderRadius: 6,
            fontSize: 10.5,
            color: 'var(--green-400)',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <motion.div
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute',
              top: 0,
              width: '30%',
              height: '100%',
              background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.1), transparent)',
              pointerEvents: 'none',
            }}
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
            style={{
              width: 10,
              height: 10,
              border: '2px solid rgba(52,211,153,0.3)',
              borderTop: '2px solid #34d399',
              borderRadius: '50%',
            }}
          />
          Building project packet...
        </motion.div>
      )}
    </motion.div>
  );
}

function MetricPill({ icon, label, value, unit }) {
  const iconSvgs = {
    sun: <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
    mountain: <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>,
    leaf: <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round"><path d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>,
    grid: <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>,
    pin: <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      padding: '3px 8px',
      background: 'rgba(255,255,255,0.02)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 7,
      fontSize: 10.5,
      color: 'var(--text-secondary)',
    }}>
      {icon && iconSvgs[icon]}
      {label && <span style={{ color: 'var(--text-dim)', fontSize: 10 }}>{label}</span>}
      {value && <span style={{ fontWeight: 600 }}>{value}</span>}
      {unit && <span style={{ color: 'var(--text-dim)', fontSize: 9 }}>{unit}</span>}
    </div>
  );
}

function SkeletonCard({ delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: delay / 1000, duration: 0.4 }}
      style={{
        padding: '14px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 12,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Wave shimmer sweep */}
      <motion.div
        animate={{ x: ['-100%', '200%'] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: [0.4, 0, 0.2, 1], delay: delay / 1000 }}
        style={{
          position: 'absolute',
          top: 0,
          width: '50%',
          height: '100%',
          background: 'linear-gradient(90deg, transparent 0%, rgba(52,211,153,0.03) 30%, rgba(52,211,153,0.06) 50%, rgba(52,211,153,0.03) 70%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <motion.div
            animate={{ opacity: [0.04, 0.08, 0.04] }}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.04)' }}
          />
          <div>
            <div style={{ width: 130, height: 12, background: 'rgba(255,255,255,0.04)', borderRadius: 4, marginBottom: 5 }} />
            <div style={{ width: 85, height: 9, background: 'rgba(255,255,255,0.03)', borderRadius: 3 }} />
          </div>
        </div>
        <motion.div
          animate={{ opacity: [0.03, 0.06, 0.03] }}
          transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
          style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,255,255,0.03)' }}
        />
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {[1, 2, 3].map(j => (
          <motion.div
            key={j}
            animate={{ opacity: [0.03, 0.06, 0.03] }}
            transition={{ duration: 2, repeat: Infinity, delay: j * 0.15 }}
            style={{ width: 80, height: 22, background: 'rgba(255,255,255,0.03)', borderRadius: 7 }}
          />
        ))}
      </div>
    </motion.div>
  );
}
