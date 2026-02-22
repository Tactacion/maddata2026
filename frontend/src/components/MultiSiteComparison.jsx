import React from 'react';
import { getScoreColor } from '../utils/api';

const BD = 'rgba(255,255,255,0.07)';   // border
const BDS = 'rgba(255,255,255,0.04)';  // border subtle

export default function MultiSiteComparison({ sites, onSelect }) {
  if (!sites || sites.length === 0) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        height: 220, gap: 12, textAlign: 'center',
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: 12,
          background: 'rgba(96,165,250,0.07)',
          border: '1px solid rgba(96,165,250,0.14)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" opacity="0.7">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
          </svg>
        </div>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#DADADA' }}>Multi-Site Comparison</div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.42)' }}>Run a search to compare top 3 sites</div>
      </div>
    );
  }

  const top3 = sites.slice(0, 3);

  const ROWS = [
    { label: 'Score',     render: s => { const c = getScoreColor(s.satellite_score); return <span style={{ color: c, fontWeight: 800, fontFamily: 'var(--font-mono)' }}>{s.satellite_score}</span>; }, highlight: true },
    { label: 'Irradiance',render: s => `${s.solar_irradiance} kWh/m²` },
    { label: 'Slope',     render: s => `${s.slope}°` },
    { label: 'Land',      render: s => s.land_cover?.split('/')[0]?.trim() },
    { label: 'Protected', render: s => s.protected_area },
    { label: 'Lat',       render: s => `${s.coordinates.lat.toFixed(2)}°N` },
  ];

  const RANK_COLORS = ['#34d399', '#60a5fa', '#c084fc'];

  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 700, color: '#D0D0D0', marginBottom: 12 }}>
        Top {top3.length} Comparison
      </div>

      {/* Column headers */}
      <div style={{ display: 'grid', gridTemplateColumns: `64px repeat(${top3.length}, 1fr)`, gap: 0 }}>
        <div />
        {top3.map((site, i) => {
          const scoreColor = getScoreColor(site.satellite_score);
          return (
            <div
              key={site.id}
              onClick={() => onSelect(site, i)}
              style={{
                padding: '10px 6px', textAlign: 'center', cursor: 'pointer',
                background: 'rgba(255,255,255,0.025)',
                border: `1px solid ${BD}`,
                borderBottom: 'none',
                borderRadius: i === 0 ? '7px 0 0 0' : i === top3.length - 1 ? '0 7px 0 0' : '0',
                transition: 'background 0.18s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(52,211,153,0.05)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.025)'; }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, color: RANK_COLORS[i], letterSpacing: '0.05em' }}>#{i + 1}</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 2, lineHeight: 1.3 }}>
                {site.name?.split(' ').slice(0, 2).join(' ')}
              </div>
              <div style={{ marginTop: 6, fontSize: 20, fontWeight: 800, color: scoreColor, fontFamily: 'var(--font-mono)', letterSpacing: '-0.03em' }}>
                {site.satellite_score}
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div style={{ border: `1px solid ${BD}`, borderRadius: '0 0 7px 7px', overflow: 'hidden' }}>
        {ROWS.map((row, ri) => (
          <div
            key={row.label}
            style={{
              display: 'grid',
              gridTemplateColumns: `64px repeat(${top3.length}, 1fr)`,
              borderBottom: ri < ROWS.length - 1 ? `1px solid ${BDS}` : 'none',
              background: ri % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
            }}
          >
            <div style={{
              padding: '8px 10px', fontSize: 10, fontWeight: 600,
              color: 'rgba(255,255,255,0.42)',
              borderRight: `1px solid ${BDS}`,
              display: 'flex', alignItems: 'center',
            }}>
              {row.label}
            </div>
            {top3.map(site => (
              <div key={site.id} style={{
                padding: '8px 6px', fontSize: 11,
                color: row.highlight ? 'inherit' : 'rgba(255,255,255,0.65)',
                textAlign: 'center',
                borderRight: `1px solid ${BDS}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {row.render(site)}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 10, fontSize: 11, color: 'rgba(255,255,255,0.28)', textAlign: 'center' }}>
        Click a column to build its project packet
      </div>
    </div>
  );
}
