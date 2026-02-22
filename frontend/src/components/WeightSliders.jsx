import React from 'react';

const GREEN = '#34d399';
const G = (o) => `rgba(52,211,153,${o})`;

const CRITERIA = {
  solar: [
    { key: 'solar_irradiance', label: 'Solar Irradiance', desc: 'GHI kWh/m²/day',       color: '#fbbf24' },
    { key: 'slope',            label: 'Terrain Slope',    desc: 'Lower = better',         color: '#60a5fa' },
    { key: 'land_cover',       label: 'Land Cover',       desc: 'Cropland preferred',     color: GREEN     },
    { key: 'grid_proximity',   label: 'Grid Proximity',   desc: 'Distance to substation', color: '#c084fc' },
    { key: 'protected_area',   label: 'Protected Areas',  desc: 'Avoid exclusion zones',  color: '#f87171' },
  ],
  wind: [
    { key: 'wind_speed',       label: 'Wind Speed',       desc: 'Annual avg m/s',         color: '#60a5fa' },
    { key: 'slope',            label: 'Terrain',          desc: 'Ridgelines preferred',   color: GREEN     },
    { key: 'land_cover',       label: 'Land Cover',       desc: 'Open land preferred',    color: '#fbbf24' },
    { key: 'grid_proximity',   label: 'Grid Proximity',   desc: 'Distance to substation', color: '#c084fc' },
    { key: 'protected_area',   label: 'Protected Areas',  desc: 'Avoid exclusion zones',  color: '#f87171' },
  ],
};

const PRESETS = [
  { label: 'Max Yield',  weights: { solar_irradiance: 0.5,  slope: 0.15, land_cover: 0.15, grid_proximity: 0.15, protected_area: 0.05 }, color: '#fbbf24' },
  { label: 'Min Cost',   weights: { solar_irradiance: 0.2,  slope: 0.2,  land_cover: 0.2,  grid_proximity: 0.35, protected_area: 0.05 }, color: GREEN     },
  { label: 'Permitting', weights: { solar_irradiance: 0.2,  slope: 0.15, land_cover: 0.3,  grid_proximity: 0.1,  protected_area: 0.25 }, color: '#f87171' },
  { label: 'Balanced',   weights: { solar_irradiance: 0.35, slope: 0.25, land_cover: 0.2,  grid_proximity: 0.15, protected_area: 0.05 }, color: '#60a5fa' },
];

export default function WeightSliders({ weights, onChange, energyType }) {
  const criteria = CRITERIA[energyType] || CRITERIA.solar;
  const total    = Object.values(weights).reduce((s, v) => s + v, 0);
  const balanced = Math.abs(total - 1) < 0.05;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#D0D0D0' }}>Scoring Weights</span>
        <span style={{
          fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700,
          padding: '2px 9px', borderRadius: 4,
          background: balanced ? G(0.07) : 'rgba(251,191,36,0.07)',
          border: `1px solid ${balanced ? G(0.22) : 'rgba(251,191,36,0.22)'}`,
          color: balanced ? GREEN : '#fbbf24',
        }}>
          {(total * 100).toFixed(0)}%
        </span>
      </div>

      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.42)', marginBottom: 16, lineHeight: 1.5 }}>
        Adjust to re-score all sites instantly — no re-query needed.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {criteria.map(c => {
          const val = weights[c.key] || 0;
          const pct = Math.round(val * 100);
          return (
            <div key={c.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#DADADA', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: c.color, boxShadow: `0 0 5px ${c.color}50` }} />
                    {c.label}
                  </div>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 2, marginLeft: 12 }}>{c.desc}</div>
                </div>
                <div style={{
                  fontSize: 16, fontWeight: 800,
                  color: pct > 0 ? c.color : 'rgba(255,255,255,0.20)',
                  fontFamily: 'var(--font-mono)', letterSpacing: '-0.02em',
                  minWidth: 44, textAlign: 'right', transition: 'color 0.2s',
                }}>
                  {pct}%
                </div>
              </div>
              <input
                type="range"
                min={0} max={0.6} step={0.01} value={val}
                onChange={e => onChange({ ...weights, [c.key]: Math.round(parseFloat(e.target.value) * 100) / 100 })}
                style={{
                  width: '100%', height: 5,
                  background: `linear-gradient(to right, ${c.color} ${(pct / 60) * 100}%, rgba(255,255,255,0.06) 0%)`,
                  borderRadius: 3,
                }}
              />
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.28)', marginBottom: 9, fontWeight: 700, letterSpacing: '0.1em' }}>
          QUICK PRESETS
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {PRESETS.map(p => (
            <button
              key={p.label}
              onClick={() => onChange(p.weights)}
              style={{
                padding: '5px 12px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.09)',
                borderRadius: 5,
                color: 'rgba(255,255,255,0.58)',
                fontSize: 11, cursor: 'pointer',
                fontFamily: 'inherit', fontWeight: 500,
                display: 'flex', alignItems: 'center', gap: 5,
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = `${p.color}10`;
                e.currentTarget.style.borderColor = `${p.color}30`;
                e.currentTarget.style.color = p.color;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)';
                e.currentTarget.style.color = 'rgba(255,255,255,0.58)';
              }}
            >
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: p.color }} />
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
