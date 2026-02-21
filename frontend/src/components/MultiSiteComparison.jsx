import React from 'react';
import { getScoreColor } from '../utils/api';

export default function MultiSiteComparison({ sites, onSelect }) {
  if (!sites || sites.length === 0) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: 220,
        color: 'var(--text-dim)',
        textAlign: 'center',
        gap: 10,
      }}>
        <div style={{
          width: 52,
          height: 52,
          borderRadius: 14,
          background: 'rgba(96, 165, 250, 0.06)',
          border: '1px solid rgba(96, 165, 250, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" opacity="0.6">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
          </svg>
        </div>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
          Multi-Site Comparison
        </div>
        <div style={{ fontSize: 11 }}>
          Run a search to compare top 3 sites
        </div>
      </div>
    );
  }

  const top3 = sites.slice(0, 3);

  const COMPARE_ROWS = [
    {
      label: 'Score',
      render: (site) => {
        const c = getScoreColor(site.satellite_score);
        return (
          <span style={{
            color: c,
            fontWeight: 800,
            fontFamily: 'var(--font-mono)',
            textShadow: `0 0 8px ${c}25`,
          }}>
            {site.satellite_score}
          </span>
        );
      },
      highlight: true,
    },
    {
      label: 'Irradiance',
      render: (site) => `${site.solar_irradiance} kWh/m²`,
    },
    {
      label: 'Slope',
      render: (site) => `${site.slope}° (${site.slope_rating})`,
    },
    {
      label: 'Land Cover',
      render: (site) => site.land_cover?.split('/')[0]?.trim(),
    },
    {
      label: 'Protected',
      render: (site) => site.protected_area,
    },
    {
      label: 'Location',
      render: (site) => `${site.coordinates.lat.toFixed(2)}°N`,
    },
  ];

  return (
    <div>
      <div style={{
        fontSize: 12,
        fontWeight: 700,
        color: 'var(--text-secondary)',
        marginBottom: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round">
          <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
        </svg>
        Top {top3.length} Comparison
      </div>

      {/* Site headers */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `70px repeat(${top3.length}, 1fr)`,
        gap: 0,
      }}>
        <div />
        {top3.map((site, i) => {
          const scoreColor = getScoreColor(site.satellite_score);
          return (
            <div
              key={site.id}
              onClick={() => onSelect(site, i)}
              style={{
                padding: '10px 6px',
                textAlign: 'center',
                cursor: 'pointer',
                background: 'rgba(18, 30, 21, 0.4)',
                border: '1px solid var(--border)',
                borderBottom: 'none',
                borderRadius: i === 0 ? '10px 0 0 0' : i === top3.length - 1 ? '0 10px 0 0' : '0',
                transition: 'all 0.2s',
                backdropFilter: 'blur(8px)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(52, 211, 153, 0.05)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(18, 30, 21, 0.4)';
              }}
            >
              <div style={{
                fontSize: 10,
                fontWeight: 700,
                color: ['#34d399', '#60a5fa', '#c084fc'][i],
                letterSpacing: '0.05em',
              }}>
                #{i + 1}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 2, lineHeight: 1.2 }}>
                {site.name?.split(' ').slice(0, 2).join(' ')}
              </div>
              <div style={{
                marginTop: 6,
                fontSize: 18,
                fontWeight: 800,
                color: scoreColor,
                fontFamily: 'var(--font-mono)',
                textShadow: `0 0 10px ${scoreColor}25`,
              }}>
                {site.satellite_score}
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison table */}
      <div style={{
        border: '1px solid var(--border)',
        borderRadius: '0 0 10px 10px',
        overflow: 'hidden',
      }}>
        {COMPARE_ROWS.map((row, ri) => (
          <div
            key={row.label}
            style={{
              display: 'grid',
              gridTemplateColumns: `70px repeat(${top3.length}, 1fr)`,
              borderBottom: ri < COMPARE_ROWS.length - 1 ? '1px solid var(--border-subtle)' : 'none',
              background: ri % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
            }}
          >
            <div style={{
              padding: '7px 8px',
              fontSize: 10,
              color: 'var(--text-dim)',
              fontWeight: 600,
              borderRight: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
            }}>
              {row.label}
            </div>
            {top3.map((site) => (
              <div key={site.id} style={{
                padding: '7px 6px',
                fontSize: 11,
                color: row.highlight ? 'inherit' : 'var(--text-secondary)',
                textAlign: 'center',
                borderRight: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {row.render(site)}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{
        marginTop: 10,
        fontSize: 10.5,
        color: 'var(--text-ghost)',
        textAlign: 'center',
      }}>
        Click a column to build its project packet
      </div>
    </div>
  );
}
