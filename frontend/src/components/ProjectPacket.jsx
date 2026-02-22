import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE } from '../utils/api';
import EmailEditor from './EmailEditor';
import YieldChart from './YieldChart';

const GREEN = '#34d399';
const G = (o) => `rgba(52,211,153,${o})`;

function getRiskColor(level) {
  return { low: '#34d399', medium: '#fbbf24', high: '#f87171' }[level?.toLowerCase()] || '#6b7280';
}

export default function ProjectPacket({ site, packet, isLoading }) {
  const [activeSection, setActiveSection] = useState('overview');
  const [exporting, setExporting] = useState(false);

  if (isLoading && !packet) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{ padding: 16, position: 'relative', overflow: 'hidden' }}
      >
        <motion.div
          animate={{ top: ['0%', '100%'] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
          style={{
            position: 'absolute', left: 0, right: 0, height: 1,
            background: `linear-gradient(90deg, transparent, ${G(0.25)}, transparent)`,
            zIndex: 5, pointerEvents: 'none',
          }}
        />
        <div style={{ marginBottom: 14 }}>
          <motion.div
            animate={{ opacity: [1, 0.6, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ fontSize: 14, fontWeight: 700, color: GREEN, marginBottom: 4 }}
          >
            {site?.name}
          </motion.div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              style={{
                width: 10, height: 10,
                border: `1.5px solid ${G(0.2)}`,
                borderTop: `1.5px solid ${GREEN}`,
                borderRadius: '50%',
              }}
            />
            Building project packet…
          </div>
        </div>
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.07 }}
            style={{
              height: 9, borderRadius: 4, marginBottom: 8,
              width: `${55 + (i * 7) % 40}%`,
              background: G(0.025 + (i % 3) * 0.015),
              position: 'relative', overflow: 'hidden',
            }}
          >
            <motion.div
              animate={{ x: ['-100%', '250%'] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.1 }}
              style={{
                position: 'absolute', top: 0, width: '40%', height: '100%',
                background: `linear-gradient(90deg, transparent, ${G(0.07)}, transparent)`,
              }}
            />
          </motion.div>
        ))}
      </motion.div>
    );
  }

  if (!packet) return null;

  const { land, grid, permitting, financials, community, email, yield_forecast } = packet;
  const riskColor = getRiskColor(permitting?.risk_level);

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const res = await fetch(`${API_BASE}/export-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packet }),
      });
      if (!res.ok) throw new Error('PDF failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `arcline_${(site?.name || 'project').replace(/\s+/g, '_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const SECTIONS = [
    { id: 'overview',   label: 'Overview'   },
    { id: 'financial',  label: 'Financial'  },
    { id: 'permitting', label: 'Permitting' },
    { id: 'yield',      label: 'Yield'      },
    { id: 'email',      label: 'Email'      },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{ padding: '14px 14px' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#F0F0F0', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
            {site?.name}
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
            {land?.owner_name}{land?.parcel_id ? ` · ${land?.parcel_id}` : ''}
          </div>
        </div>
        <button
          onClick={handleExportPDF}
          disabled={exporting}
          style={{
            padding: '6px 14px',
            background: exporting ? G(0.06) : G(0.12),
            color: exporting ? G(0.4) : GREEN,
            border: `1px solid ${exporting ? G(0.12) : G(0.3)}`,
            borderRadius: 5,
            cursor: exporting ? 'not-allowed' : 'pointer',
            fontSize: 11, fontWeight: 700,
            fontFamily: 'var(--font-mono)',
            display: 'flex', alignItems: 'center', gap: 6,
            flexShrink: 0, letterSpacing: '0.04em',
            transition: 'all 0.2s',
          }}
        >
          {exporting ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                style={{ width: 9, height: 9, border: `1.5px solid ${G(0.3)}`, borderTop: `1.5px solid ${GREEN}`, borderRadius: '50%' }} />
              EXPORTING
            </>
          ) : (
            <>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              EXPORT PDF
            </>
          )}
        </button>
      </div>

      {/* Section tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        {SECTIONS.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            style={{
              padding: '5px 10px',
              background: 'transparent',
              color: activeSection === s.id ? GREEN : 'rgba(255,255,255,0.52)',
              border: 'none',
              borderBottom: `2px solid ${activeSection === s.id ? GREEN : 'transparent'}`,
              cursor: 'pointer',
              fontSize: 11, fontWeight: 600,
              fontFamily: 'var(--font-sans)',
              whiteSpace: 'nowrap',
              transition: 'color 0.18s, border-color 0.18s',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
        >
          {activeSection === 'overview'   && <OverviewSection   site={site} land={land} grid={grid} community={community} financials={financials} />}
          {activeSection === 'financial'  && <FinancialSection  financials={financials} />}
          {activeSection === 'permitting' && <PermittingSection permitting={permitting} riskColor={riskColor} />}
          {activeSection === 'yield'      && <YieldSection      yieldData={yield_forecast} />}
          {activeSection === 'email'      && <EmailEditor       emails={email} ownerName={land?.owner_name} />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function OverviewSection({ site, land, grid, community }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Section title="Satellite Analysis">
        <Row label="Score"          value={`${site?.satellite_score}/100`}            highlight />
        <Row label="Irradiance"     value={`${site?.solar_irradiance} kWh/m²/day`} />
        <Row label="Slope"          value={`${site?.slope}° — ${site?.slope_rating}`} />
        <Row label="Land Cover"     value={site?.land_cover} />
        <Row label="Protected Area" value={site?.protected_area} />
      </Section>
      <Section title="Land Ownership">
        <Row label="Owner"     value={land?.owner_name}  highlight />
        <Row label="Parcel ID" value={land?.parcel_id}   mono />
        <Row label="Acreage"   value={land?.acreage && `${land.acreage} acres`} />
        <Row label="Last Sale" value={land?.last_sale_price} />
        <Row label="Land Use"  value={land?.land_use} />
      </Section>
      <Section title="Grid Connection">
        <Row label="Substation"        value={grid?.substation_name} />
        <Row label="Distance"          value={grid?.distance_mi}  highlight />
        <Row label="Interconnect Est." value={grid?.cost_range} />
        <Row label="Queue Region"      value={grid?.queue_region} />
      </Section>
      <Section title="Community">
        <Row label="Acceptance"           value={`${community?.score}/100 — ${community?.rating}`} highlight />
        <Row label="IRA Energy Community" value={community?.ira_community ? 'YES — +10% adder' : 'No'} positive={community?.ira_community} />
        <Row label="Employment Rate"      value={`${community?.employment_rate}%`} />
        {community?.notes && (
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.48)', lineHeight: 1.65, marginTop: 4 }}>
            {community.notes}
          </div>
        )}
      </Section>
    </div>
  );
}

function FinancialSection({ financials }) {
  if (!financials) return <Skeleton />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Section title="Project Sizing">
        <Row label="Size"        value={financials.project_size_mw} highlight />
        <Row label="Total Capex" value={financials.capex} />
        <Row label="Capex/W"     value={financials.capex_per_w} />
        <Row label="Annual Opex" value={financials.annual_opex} />
        <Row label="Power Price" value={financials.power_price} />
      </Section>
      <Section title="Revenue — P50/P90">
        <Row label="P50 Yield"   value={financials.p50_yield_mwh} />
        <Row label="P90 Yield"   value={financials.p90_yield_mwh} />
        <Row label="P50 Revenue" value={financials.p50_revenue} highlight />
        <Row label="P90 Revenue" value={financials.p90_revenue} />
      </Section>
      <Section title="IRA Tax Credits">
        {financials.is_energy_community && (
          <div style={{
            padding: '8px 11px', marginBottom: 8,
            background: G(0.06), border: `1px solid ${G(0.18)}`,
            borderRadius: 5, fontSize: 11, color: GREEN, fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Energy Community — +10% IRA adder
          </div>
        )}
        <Row label="IRA Credit"           value={financials.ira_credit}  highlight />
        <Row label="Total ITC%"           value={financials.ira_itc_pct} />
        <Row label="Net Capex (post-IRA)" value={financials.net_capex} />
      </Section>
      <Section title="Returns">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
          {[
            { label: 'P50 IRR', value: financials.p50_irr, color: GREEN    },
            { label: 'P90 IRR', value: financials.p90_irr, color: '#60a5fa' },
          ].map(m => (
            <div key={m.label} style={{
              padding: 14, textAlign: 'center',
              background: `${m.color}08`, border: `1px solid ${m.color}22`, borderRadius: 6,
            }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: m.color, fontFamily: 'var(--font-mono)', letterSpacing: '-0.03em' }}>
                {m.value}
              </div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.40)', marginTop: 4 }}>{m.label}</div>
            </div>
          ))}
        </div>
        <Row label="NPV"          value={financials.npv} />
        <Row label="Payback"      value={financials.payback_year} />
        <Row label="Project Life" value={financials.project_life} />
      </Section>
    </div>
  );
}

function PermittingSection({ permitting, riskColor }) {
  if (!permitting) return <Skeleton />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{
        padding: '14px 16px',
        background: `${riskColor}07`, border: `1px solid ${riskColor}22`,
        borderRadius: 7, display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{
          width: 46, height: 46, borderRadius: '50%',
          background: `${riskColor}10`, border: `2px solid ${riskColor}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {permitting.risk_level === 'low'
            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={riskColor} strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
            : permitting.risk_level === 'medium'
            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={riskColor} strokeWidth="2.5" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={riskColor} strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          }
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, color: riskColor, letterSpacing: '0.04em' }}>
            {permitting.risk_level?.toUpperCase()} RISK
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.48)', marginTop: 3 }}>
            {permitting.cup_required ? `CUP Required — ${permitting.cup_timeline}` : 'No CUP — by-right development'}
          </div>
        </div>
      </div>
      <Section title="Zoning Details">
        <Row label="Zoning Class"    value={permitting.zoning_class}                                               highlight />
        <Row label="CUP Required"    value={permitting.cup_required ? `Yes — ${permitting.cup_timeline}` : 'No'} />
        <Row label="Setback"         value={`${permitting.setback_ft} ft`} />
        <Row label="Moratorium"      value={permitting.moratorium ? 'Active' : 'None'} />
        <Row label="Permit Timeline" value={permitting.estimated_permit_timeline} />
      </Section>
      <Section title="Notes">
        {permitting.notes && <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)', lineHeight: 1.65 }}>{permitting.notes}</p>}
        {permitting.state_incentives && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.30)', marginBottom: 4, fontWeight: 700, letterSpacing: '0.1em' }}>STATE INCENTIVES</div>
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.52)', lineHeight: 1.6 }}>{permitting.state_incentives}</p>
          </div>
        )}
      </Section>
    </div>
  );
}

function YieldSection({ yieldData }) {
  if (!yieldData) return <Skeleton />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {[
          { label: 'P50 Base',         value: yieldData.p50_label, color: GREEN     },
          { label: 'P90 Conservative', value: yieldData.p90_label, color: '#60a5fa' },
        ].map(p => (
          <div key={p.label} style={{
            padding: 12, background: `${p.color}07`,
            border: `1px solid ${p.color}20`, borderRadius: 6,
          }}>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.38)', marginBottom: 5, fontWeight: 600, letterSpacing: '0.06em' }}>{p.label}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: p.color, fontFamily: 'var(--font-mono)' }}>{p.value}</div>
          </div>
        ))}
      </div>
      <Section title="Resource Analysis">
        <Row label="Annual GHI"       value={`${yieldData.annual_ghi_kwh_m2} kWh/m²/yr`} highlight />
        <Row label="P50/P90 Variance" value={`${yieldData.variance_pct}%`} />
        <Row label="Cap. Factor P50"  value={`${(yieldData.capacity_factor_p50 * 100).toFixed(1)}%`} />
        <Row label="Cap. Factor P90"  value={`${(yieldData.capacity_factor_p90 * 100).toFixed(1)}%`} />
        <Row label="Degradation/yr"   value={`${yieldData.degradation_rate_pct}%`} />
        <Row label="Confidence"       value={`${(yieldData.confidence_score * 100).toFixed(0)}%`} />
      </Section>
      {yieldData.yield_chart_data && (
        <Section title="20-Year Yield Distribution">
          <YieldChart data={yieldData.yield_chart_data} p50={yieldData.p50_mwh_yr} p90={yieldData.p90_mwh_yr} />
        </Section>
      )}
    </div>
  );
}

// ── Primitives ────────────────────────────────────────────────────────────────

function Section({ title, children }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.02)',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 7, overflow: 'hidden',
    }}>
      <div style={{
        padding: '7px 12px',
        background: G(0.04),
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        fontSize: 11, fontWeight: 700, color: GREEN, letterSpacing: '0.02em',
      }}>
        {title}
      </div>
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {children}
      </div>
    </div>
  );
}

function Row({ label, value, highlight, mono, positive }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.42)', flexShrink: 0 }}>{label}</span>
      <span style={{
        fontSize: 11,
        fontWeight: highlight ? 700 : 500,
        color: positive === true ? GREEN : positive === false ? 'rgba(255,255,255,0.35)' : highlight ? '#F0F0F0' : 'rgba(255,255,255,0.65)',
        fontFamily: mono ? 'var(--font-mono)' : 'inherit',
        textAlign: 'right', wordBreak: 'break-word',
      }}>
        {String(value)}
      </span>
    </div>
  );
}

function Skeleton() {
  return (
    <div style={{ padding: 8 }}>
      {[1,2,3].map(i => (
        <div key={i} style={{
          height: 9, borderRadius: 4, marginBottom: 8,
          width: `${50 + i*15}%`,
          background: G(0.03), overflow: 'hidden', position: 'relative',
        }}>
          <motion.div
            animate={{ x: ['-100%', '250%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: i*0.1 }}
            style={{
              position: 'absolute', top: 0, width: '40%', height: '100%',
              background: `linear-gradient(90deg, transparent, ${G(0.06)}, transparent)`,
            }}
          />
        </div>
      ))}
    </div>
  );
}
