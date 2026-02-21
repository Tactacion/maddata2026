import React from 'react';
import { getScoreColor, getScoreLabel } from '../utils/api';

const RANK_MEDALS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

export default function SiteList({ sites, selectedSite, onSelect, isLoading, query }) {
  if (isLoading && sites.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[1, 2, 3, 4, 5].map(i => (
          <SkeletonCard key={i} delay={i * 100} />
        ))}
      </div>
    );
  }

  if (!isLoading && sites.length === 0 && !query) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: 280,
        gap: 12,
        color: 'var(--text-dim)',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 40 }}>🛰️</div>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>
          Ready to find renewable energy sites
        </div>
        <div style={{ fontSize: 12, lineHeight: 1.6, maxWidth: 240 }}>
          Enter a natural language query above to discover and analyze top sites using satellite data
        </div>
      </div>
    );
  }

  if (!isLoading && sites.length === 0 && query) {
    return (
      <div style={{
        padding: 20,
        textAlign: 'center',
        color: 'var(--text-dim)',
        fontSize: 13,
      }}>
        No sites found. Try a different region or query.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {query && (
        <div style={{
          padding: '8px 12px',
          background: 'rgba(26, 122, 58, 0.08)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          fontSize: 12,
          color: 'var(--text-secondary)',
          marginBottom: 4,
        }}>
          <span style={{ color: 'var(--text-dim)' }}>Query: </span>
          "{query}"
          {sites.length > 0 && (
            <span style={{ color: 'var(--green-400)', marginLeft: 8 }}>
              → {sites.length} sites ranked
            </span>
          )}
        </div>
      )}

      {sites.map((site, i) => (
        <SiteCard
          key={site.id}
          site={site}
          rank={i + 1}
          medal={RANK_MEDALS[i]}
          selected={selectedSite?.id === site.id}
          onClick={() => onSelect(site, i)}
          delay={i * 60}
        />
      ))}
    </div>
  );
}

function SiteCard({ site, rank, medal, selected, onClick, delay }) {
  const scoreColor = getScoreColor(site.satellite_score);
  const scoreLabel = getScoreLabel(site.satellite_score);

  return (
    <div
      onClick={onClick}
      className="animate-fade-in"
      style={{
        padding: '12px 14px',
        background: selected ? 'rgba(26, 122, 58, 0.15)' : 'var(--bg-card)',
        border: `1px solid ${selected ? 'var(--brand)' : 'var(--border)'}`,
        borderRadius: 10,
        cursor: 'pointer',
        transition: 'all 0.2s',
        animationDelay: `${delay}ms`,
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={e => {
        if (!selected) {
          e.currentTarget.style.background = 'var(--bg-card-hover)';
          e.currentTarget.style.borderColor = 'var(--border-hover)';
        }
      }}
      onMouseLeave={e => {
        if (!selected) {
          e.currentTarget.style.background = 'var(--bg-card)';
          e.currentTarget.style.borderColor = 'var(--border)';
        }
      }}
    >
      {selected && (
        <div style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: 'var(--brand)',
          borderRadius: '3px 0 0 3px',
        }} />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>{medal}</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
              {site.name}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
              {site.coordinates.lat.toFixed(3)}°N, {Math.abs(site.coordinates.lon).toFixed(3)}°W
            </div>
          </div>
        </div>

        {/* Score circle */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
        }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            border: `2px solid ${scoreColor}`,
            background: `${scoreColor}15`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 800,
            color: scoreColor,
            fontFamily: 'var(--font-mono)',
          }}>
            {site.satellite_score}
          </div>
          <div style={{ fontSize: 9, color: scoreColor, fontWeight: 600, letterSpacing: '0.05em' }}>
            {scoreLabel.toUpperCase()}
          </div>
        </div>
      </div>

      {/* Metrics row */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <MetricPill icon="☀️" label="GHI" value={`${site.solar_irradiance} kWh/m²`} />
        <MetricPill icon="⛰️" label="Slope" value={`${site.slope}°`} />
        <MetricPill icon="🌿" label={site.land_cover?.split('/')[0]?.trim()} value="" />
      </div>

      {/* Explanation */}
      {site.explanation && (
        <div style={{
          marginTop: 8,
          fontSize: 11,
          color: 'var(--text-dim)',
          lineHeight: 1.5,
          borderTop: '1px solid var(--border)',
          paddingTop: 8,
        }}>
          {site.explanation.slice(0, 120)}
          {site.explanation.length > 120 && '…'}
        </div>
      )}

      {selected && (
        <div style={{
          marginTop: 8,
          padding: '4px 8px',
          background: 'rgba(26, 122, 58, 0.15)',
          borderRadius: 4,
          fontSize: 11,
          color: 'var(--green-400)',
          fontWeight: 600,
        }}>
          ⚡ Building project packet…
        </div>
      )}
    </div>
  );
}

function MetricPill({ icon, label, value }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      padding: '2px 8px',
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid var(--border)',
      borderRadius: 6,
      fontSize: 11,
      color: 'var(--text-secondary)',
    }}>
      {icon && <span style={{ fontSize: 10 }}>{icon}</span>}
      {label && <span style={{ color: 'var(--text-dim)' }}>{label}</span>}
      {value && <span style={{ fontWeight: 600 }}>{value}</span>}
    </div>
  );
}

function SkeletonCard({ delay }) {
  return (
    <div
      style={{
        padding: '12px 14px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        animationDelay: `${delay}ms`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div className="skeleton" style={{ width: 24, height: 24, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
          <div>
            <div style={{ width: 140, height: 12, background: 'rgba(255,255,255,0.05)', borderRadius: 4, marginBottom: 4 }} />
            <div style={{ width: 80, height: 10, background: 'rgba(255,255,255,0.03)', borderRadius: 4 }} />
          </div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {[1, 2, 3].map(j => (
          <div key={j} style={{ width: 80, height: 22, background: 'rgba(255,255,255,0.04)', borderRadius: 6 }} />
        ))}
      </div>
    </div>
  );
}
