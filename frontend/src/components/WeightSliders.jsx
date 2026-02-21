import React from 'react';

const CRITERIA = {
  solar: [
    { key: 'solar_irradiance', label: 'Solar Irradiance', desc: 'GHI kWh/m²/day', color: '#fbbf24' },
    { key: 'slope', label: 'Terrain Slope', desc: 'Lower slope = better', color: '#60a5fa' },
    { key: 'land_cover', label: 'Land Cover', desc: 'Cropland preferred', color: '#34d399' },
    { key: 'grid_proximity', label: 'Grid Proximity', desc: 'Distance to substation', color: '#c084fc' },
    { key: 'protected_area', label: 'Protected Areas', desc: 'Avoid exclusion zones', color: '#f87171' },
  ],
  wind: [
    { key: 'wind_speed', label: 'Wind Speed', desc: 'Average annual m/s', color: '#60a5fa' },
    { key: 'slope', label: 'Terrain', desc: 'Ridgelines preferred', color: '#34d399' },
    { key: 'land_cover', label: 'Land Cover', desc: 'Open land preferred', color: '#fbbf24' },
    { key: 'grid_proximity', label: 'Grid Proximity', desc: 'Distance to substation', color: '#c084fc' },
    { key: 'protected_area', label: 'Protected Areas', desc: 'Avoid exclusion zones', color: '#f87171' },
  ],
};

export default function WeightSliders({ weights, onChange, energyType }) {
  const criteria = CRITERIA[energyType] || CRITERIA.solar;
  const total = Object.values(weights).reduce((s, v) => s + v, 0);
  const isBalanced = Math.abs(total - 1) < 0.05;

  const handleChange = (key, rawVal) => {
    const val = Math.round(rawVal * 100) / 100;
    const newWeights = { ...weights, [key]: val };
    onChange(newWeights);
  };

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
      }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="2" strokeLinecap="round">
            <line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>
            <line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>
          </svg>
          Scoring Weights
        </div>
        <span style={{
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
          padding: '2px 8px',
          background: isBalanced ? 'rgba(52, 211, 153, 0.06)' : 'rgba(245, 158, 11, 0.06)',
          border: `1px solid ${isBalanced ? 'rgba(52, 211, 153, 0.2)' : 'rgba(245, 158, 11, 0.2)'}`,
          borderRadius: 5,
          color: isBalanced ? '#34d399' : '#fbbf24',
          fontWeight: 700,
        }}>
          {(total * 100).toFixed(0)}%
        </span>
      </div>

      <div style={{ fontSize: 10.5, color: 'var(--text-dim)', marginBottom: 14 }}>
        Adjust weights to re-score sites instantly — no re-query needed.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {criteria.map(c => {
          const val = weights[c.key] || 0;
          const pct = Math.round(val * 100);

          return (
            <div key={c.key}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}>
                <div>
                  <div style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                    <div style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: c.color,
                      boxShadow: `0 0 4px ${c.color}40`,
                    }} />
                    {c.label}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 1, marginLeft: 12 }}>{c.desc}</div>
                </div>
                <div style={{
                  minWidth: 44,
                  textAlign: 'right',
                  fontSize: 15,
                  fontWeight: 800,
                  color: pct > 0 ? c.color : 'var(--text-ghost)',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '-0.02em',
                  transition: 'color 0.2s',
                  textShadow: pct > 20 ? `0 0 8px ${c.color}20` : 'none',
                }}>
                  {pct}%
                </div>
              </div>

              <div style={{ position: 'relative' }}>
                <input
                  type="range"
                  min={0}
                  max={0.6}
                  step={0.01}
                  value={val}
                  onChange={e => handleChange(c.key, parseFloat(e.target.value))}
                  style={{
                    width: '100%',
                    height: 6,
                    background: `linear-gradient(to right, ${c.color} ${(pct / 60) * 100}%, rgba(255,255,255,0.04) 0%)`,
                    borderRadius: 3,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick presets */}
      <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{
          fontSize: 9,
          color: 'var(--text-ghost)',
          marginBottom: 8,
          fontWeight: 700,
          letterSpacing: '0.1em',
        }}>
          QUICK PRESETS
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            {
              label: 'Max Yield',
              weights: { solar_irradiance: 0.5, slope: 0.15, land_cover: 0.15, grid_proximity: 0.15, protected_area: 0.05 },
              color: '#fbbf24',
            },
            {
              label: 'Min Cost',
              weights: { solar_irradiance: 0.2, slope: 0.2, land_cover: 0.2, grid_proximity: 0.35, protected_area: 0.05 },
              color: '#34d399',
            },
            {
              label: 'Permitting',
              weights: { solar_irradiance: 0.2, slope: 0.15, land_cover: 0.3, grid_proximity: 0.1, protected_area: 0.25 },
              color: '#f87171',
            },
            {
              label: 'Balanced',
              weights: { solar_irradiance: 0.35, slope: 0.25, land_cover: 0.2, grid_proximity: 0.15, protected_area: 0.05 },
              color: '#60a5fa',
            },
          ].map(p => (
            <button
              key={p.label}
              onClick={() => onChange(p.weights)}
              style={{
                padding: '5px 10px',
                background: 'rgba(255,255,255,0.015)',
                border: '1px solid var(--border)',
                borderRadius: 7,
                color: 'var(--text-secondary)',
                fontSize: 10.5,
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = `${p.color}08`;
                e.currentTarget.style.borderColor = `${p.color}25`;
                e.currentTarget.style.color = p.color;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.015)';
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              <div style={{ width: 4, height: 4, borderRadius: '50%', background: p.color }} />
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
