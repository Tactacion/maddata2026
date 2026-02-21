import React from 'react';

const CRITERIA = {
  solar: [
    { key: 'solar_irradiance', label: 'Solar Irradiance', icon: '☀️', desc: 'GHI kWh/m²/day' },
    { key: 'slope', label: 'Terrain Slope', icon: '⛰️', desc: 'Lower slope = better' },
    { key: 'land_cover', label: 'Land Cover', icon: '🌿', desc: 'Cropland preferred' },
    { key: 'grid_proximity', label: 'Grid Proximity', icon: '⚡', desc: 'Distance to substation' },
    { key: 'protected_area', label: 'Protected Areas', icon: '🛡️', desc: 'Avoid exclusion zones' },
  ],
  wind: [
    { key: 'wind_speed', label: 'Wind Speed', icon: '💨', desc: 'Average annual m/s' },
    { key: 'slope', label: 'Terrain', icon: '⛰️', desc: 'Ridgelines preferred' },
    { key: 'land_cover', label: 'Land Cover', icon: '🌿', desc: 'Open land preferred' },
    { key: 'grid_proximity', label: 'Grid Proximity', icon: '⚡', desc: 'Distance to substation' },
    { key: 'protected_area', label: 'Protected Areas', icon: '🛡️', desc: 'Avoid exclusion zones' },
  ],
};

export default function WeightSliders({ weights, onChange, energyType }) {
  const criteria = CRITERIA[energyType] || CRITERIA.solar;
  const total = Object.values(weights).reduce((s, v) => s + v, 0);

  const handleChange = (key, rawVal) => {
    const val = Math.round(rawVal * 100) / 100;
    const newWeights = { ...weights, [key]: val };
    onChange(newWeights);
  };

  return (
    <div>
      <div style={{
        fontSize: 12,
        fontWeight: 600,
        color: 'var(--text-secondary)',
        marginBottom: 4,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span>Scoring Criteria Weights</span>
        <span style={{
          fontSize: 11,
          padding: '2px 8px',
          background: Math.abs(total - 1) < 0.05 ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
          border: `1px solid ${Math.abs(total - 1) < 0.05 ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}`,
          borderRadius: 4,
          color: Math.abs(total - 1) < 0.05 ? '#34d399' : '#fbbf24',
        }}>
          Total: {(total * 100).toFixed(0)}%
        </span>
      </div>

      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 12 }}>
        Adjust weights and the site rankings update instantly — no re-query needed.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 14 }}>{c.icon}</span>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {c.label}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>{c.desc}</div>
                  </div>
                </div>
                <div style={{
                  minWidth: 44,
                  textAlign: 'right',
                  fontSize: 14,
                  fontWeight: 700,
                  color: pct > 0 ? 'var(--green-400)' : 'var(--text-dim)',
                  fontFamily: 'var(--font-mono)',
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
                    appearance: 'none',
                    background: `linear-gradient(to right, var(--brand) ${pct * (0.6 / 0.6) * 100}%, rgba(26,122,58,0.15) 0%)`,
                    borderRadius: 3,
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick presets */}
      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 8, fontWeight: 600 }}>
          QUICK PRESETS
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            {
              label: 'Maximize Yield',
              weights: { solar_irradiance: 0.5, slope: 0.15, land_cover: 0.15, grid_proximity: 0.15, protected_area: 0.05 },
            },
            {
              label: 'Minimize Cost',
              weights: { solar_irradiance: 0.2, slope: 0.2, land_cover: 0.2, grid_proximity: 0.35, protected_area: 0.05 },
            },
            {
              label: 'Permitting Focus',
              weights: { solar_irradiance: 0.2, slope: 0.15, land_cover: 0.3, grid_proximity: 0.1, protected_area: 0.25 },
            },
            {
              label: 'Balanced',
              weights: { solar_irradiance: 0.35, slope: 0.25, land_cover: 0.2, grid_proximity: 0.15, protected_area: 0.05 },
            },
          ].map(p => (
            <button
              key={p.label}
              onClick={() => onChange(p.weights)}
              style={{
                padding: '4px 10px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                color: 'var(--text-secondary)',
                fontSize: 11,
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'all 0.15s',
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
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
