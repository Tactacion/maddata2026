import React from 'react';
import { getScoreColor, getRiskColor } from '../utils/api';

export default function MultiSiteComparison({ sites, onSelect }) {
  if (!sites || sites.length === 0) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: 200,
        color: 'var(--text-dim)',
        textAlign: 'center',
        gap: 8,
      }}>
        <span style={{ fontSize: 32 }}>📊</span>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Multi-Site Comparison
        </div>
        <div style={{ fontSize: 11 }}>
          Run a search to compare top 3 sites side-by-side
        </div>
      </div>
    );
  }

  const top3 = sites.slice(0, 3);

  const COMPARE_ROWS = [
    {
      label: 'Satellite Score',
      key: null,
      render: (site) => {
        const c = getScoreColor(site.satellite_score);
        return (
          <span style={{ color: c, fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
            {site.satellite_score}/100
          </span>
        );
      },
      highlight: true,
    },
    {
      label: 'Solar Irradiance',
      render: (site) => `${site.solar_irradiance} kWh/m²`,
    },
    {
      label: 'Terrain Slope',
      render: (site) => `${site.slope}° (${site.slope_rating})`,
    },
    {
      label: 'Land Cover',
      render: (site) => site.land_cover?.split('/')[0]?.trim(),
    },
    {
      label: 'Protected Area',
      render: (site) => site.protected_area,
    },
    {
      label: 'Coordinates',
      render: (site) => `${site.coordinates.lat.toFixed(2)}°N, ${Math.abs(site.coordinates.lon).toFixed(2)}°W`,
    },
  ];

  return (
    <div>
      <div style={{
        fontSize: 12,
        fontWeight: 600,
        color: 'var(--text-secondary)',
        marginBottom: 10,
      }}>
        Comparing Top {top3.length} Sites
      </div>

      {/* Site headers */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `80px repeat(${top3.length}, 1fr)`,
        gap: 0,
        marginBottom: 0,
      }}>
        <div /> {/* Empty corner */}
        {top3.map((site, i) => (
          <div
            key={site.id}
            onClick={() => onSelect(site, i)}
            style={{
              padding: '8px 6px',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderBottom: 'none',
              borderRadius: i === 0 ? '8px 0 0 0' : i === top3.length - 1 ? '0 8px 0 0' : '0',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-card-hover)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-card)'; }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
              #{i + 1} {['🥇', '🥈', '🥉'][i]}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 2 }}>
              {site.name?.split(' ').slice(0, 2).join(' ')}
            </div>
            <div style={{
              marginTop: 4,
              fontSize: 16,
              fontWeight: 800,
              color: getScoreColor(site.satellite_score),
              fontFamily: 'var(--font-mono)',
            }}>
              {site.satellite_score}
            </div>
          </div>
        ))}
      </div>

      {/* Comparison table */}
      <div style={{
        border: '1px solid var(--border)',
        borderRadius: '0 0 8px 8px',
        overflow: 'hidden',
      }}>
        {COMPARE_ROWS.map((row, ri) => (
          <div
            key={row.label}
            style={{
              display: 'grid',
              gridTemplateColumns: `80px repeat(${top3.length}, 1fr)`,
              borderBottom: ri < COMPARE_ROWS.length - 1 ? '1px solid var(--border)' : 'none',
              background: ri % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
            }}
          >
            <div style={{
              padding: '7px 8px',
              fontSize: 10,
              color: 'var(--text-dim)',
              fontWeight: 600,
              borderRight: '1px solid var(--border)',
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
                borderRight: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {row.render ? row.render(site) : site[row.key] || '—'}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{
        marginTop: 10,
        fontSize: 11,
        color: 'var(--text-dim)',
        textAlign: 'center',
      }}>
        Click a site column to build its project packet
      </div>
    </div>
  );
}
