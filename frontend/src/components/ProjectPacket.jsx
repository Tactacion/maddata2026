import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getRiskColor, API_BASE } from '../utils/api';
import EmailEditor from './EmailEditor';
import YieldChart from './YieldChart';

export default function ProjectPacket({ site, packet, isLoading }) {
  const [activeSection, setActiveSection] = useState('overview');
  const [exporting, setExporting] = useState(false);

  if (isLoading && !packet) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{ padding: 16, position: 'relative', overflow: 'hidden' }}
      >
        {/* Scan line */}
        <motion.div
          animate={{ top: ['0%', '100%'] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.25), transparent)',
            boxShadow: '0 0 12px rgba(52,211,153,0.1)',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        />
        <div style={{ marginBottom: 14 }}>
          <motion.div
            animate={{ opacity: [1, 0.7, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ fontSize: 13, fontWeight: 700, color: 'var(--green-400)', marginBottom: 3 }}
          >
            {site?.name}
          </motion.div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: 6 }}>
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
          </div>
        </div>
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            style={{
              height: 10,
              borderRadius: 5,
              marginBottom: 8,
              width: `${60 + (i * 7) % 40}%`,
              position: 'relative',
              overflow: 'hidden',
              background: `rgba(52, 211, 153, ${0.03 + (i % 3) * 0.02})`,
            }}
          >
            <motion.div
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.1 }}
              style={{
                position: 'absolute',
                top: 0,
                width: '40%',
                height: '100%',
                background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.08), transparent)',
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
      if (!res.ok) throw new Error('PDF generation failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SolarisQ_${(site?.name || 'project').replace(/\s+/g, '_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const SECTIONS = [
    { id: 'overview', label: 'Overview', icon: <SvgIcon type="layers" /> },
    { id: 'financial', label: 'Financial', icon: <SvgIcon type="chart" /> },
    { id: 'permitting', label: 'Permitting', icon: <SvgIcon type="shield" /> },
    { id: 'yield', label: 'Yield', icon: <SvgIcon type="trending" /> },
    { id: 'email', label: 'Email', icon: <SvgIcon type="mail" /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      style={{ padding: '12px 14px' }}
    >
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
      }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3, letterSpacing: '-0.01em' }}>
            {site?.name}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
            {land?.owner_name} &middot; {land?.parcel_id}
          </div>
        </div>
        <button
          onClick={handleExportPDF}
          disabled={exporting}
          style={{
            padding: '6px 14px',
            background: exporting
              ? 'rgba(26,122,58,0.2)'
              : 'linear-gradient(135deg, var(--brand), var(--brand-light))',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            cursor: exporting ? 'not-allowed' : 'pointer',
            fontSize: 11,
            fontWeight: 700,
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
            boxShadow: exporting ? 'none' : '0 2px 8px rgba(26, 122, 58, 0.3)',
            transition: 'all 0.2s',
            letterSpacing: '0.02em',
          }}
        >
          {exporting ? (
            <>
              <div style={{ width: 10, height: 10, border: '2px solid rgba(255,255,255,0.3)', borderTop: '2px solid #fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              Exporting...
            </>
          ) : (
            <>
              <SvgIcon type="download" size={12} color="#fff" />
              Export PDF
            </>
          )}
        </button>
      </div>

      {/* Section tabs */}
      <div style={{
        display: 'flex',
        gap: 2,
        marginBottom: 14,
        background: 'rgba(255,255,255,0.02)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 10,
        padding: 3,
      }}>
        {SECTIONS.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            style={{
              padding: '5px 9px',
              background: activeSection === s.id ? 'rgba(52, 211, 153, 0.12)' : 'transparent',
              color: activeSection === s.id ? '#34d399' : 'var(--text-dim)',
              border: activeSection === s.id ? '1px solid rgba(52, 211, 153, 0.2)' : '1px solid transparent',
              borderRadius: 7,
              cursor: 'pointer',
              fontSize: 10.5,
              fontWeight: activeSection === s.id ? 700 : 500,
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              flex: 1,
              justifyContent: 'center',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Sections with AnimatePresence */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeSection === 'overview' && (
            <OverviewSection site={site} land={land} grid={grid} community={community} financials={financials} />
          )}
          {activeSection === 'financial' && (
            <FinancialSection financials={financials} />
          )}
          {activeSection === 'permitting' && (
            <PermittingSection permitting={permitting} riskColor={riskColor} />
          )}
          {activeSection === 'yield' && (
            <YieldSection yieldData={yield_forecast} />
          )}
          {activeSection === 'email' && (
            <EmailEditor emails={email} ownerName={land?.owner_name} />
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

// ── Sub-sections ─────────────────────────────────────────────────────────────

function OverviewSection({ site, land, grid, community, financials }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <PacketSection title="Satellite Analysis" icon={<SvgIcon type="satellite" size={11} />}>
        <DataRow label="Score" value={`${site?.satellite_score}/100`} highlight />
        <DataRow label="Irradiance" value={`${site?.solar_irradiance} kWh/m²/day`} />
        <DataRow label="Slope" value={`${site?.slope}° — ${site?.slope_rating}`} />
        <DataRow label="Land Cover" value={site?.land_cover} />
        <DataRow label="Protected Area" value={site?.protected_area} />
      </PacketSection>

      <PacketSection title="Land Ownership" icon={<SvgIcon type="mappin" size={11} />}>
        <DataRow label="Owner" value={land?.owner_name} highlight />
        <DataRow label="Parcel ID" value={land?.parcel_id} mono />
        <DataRow label="Acreage" value={`${land?.acreage} acres`} />
        <DataRow label="Last Sale" value={land?.last_sale_price} />
        <DataRow label="Tax Assessment" value={land?.tax_assessment} />
        <DataRow label="Land Use" value={land?.land_use} />
      </PacketSection>

      <PacketSection title="Grid Connection" icon={<SvgIcon type="zap" size={11} />}>
        <DataRow label="Substation" value={grid?.substation_name} />
        <DataRow label="Distance" value={grid?.distance_mi} highlight />
        <DataRow label="Interconnection Est." value={grid?.cost_range} />
        <DataRow label="Queue Region" value={grid?.queue_region} />
        <DataRow label="Queue Status" value={grid?.queue_status} />
      </PacketSection>

      <PacketSection title="Community" icon={<SvgIcon type="users" size={11} />}>
        <DataRow
          label="Acceptance Score"
          value={`${community?.score}/100 — ${community?.rating}`}
          highlight
        />
        <DataRow
          label="IRA Energy Community"
          value={community?.ira_community ? 'YES (+10% IRA adder)' : 'No'}
          positive={community?.ira_community}
        />
        <DataRow label="Employment Rate" value={`${community?.employment_rate}%`} />
        {community?.notes && (
          <div style={{ fontSize: 10, color: 'var(--text-dim)', lineHeight: 1.5, marginTop: 4 }}>
            {community.notes}
          </div>
        )}
      </PacketSection>
    </div>
  );
}

function FinancialSection({ financials }) {
  if (!financials) return <LoadingPlaceholder />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <PacketSection title="Project Sizing" icon={<SvgIcon type="chart" size={11} />}>
        <DataRow label="Project Size" value={financials.project_size_mw} highlight />
        <DataRow label="Total Capex" value={financials.capex} />
        <DataRow label="Capex/W" value={financials.capex_per_w} />
        <DataRow label="Annual Opex" value={financials.annual_opex} />
        <DataRow label="Power Price" value={financials.power_price} />
      </PacketSection>

      <PacketSection title="Revenue — P50/P90 Dual Case" icon={<SvgIcon type="trending" size={11} />}>
        <DataRow label="P50 Yield" value={financials.p50_yield_mwh} />
        <DataRow label="P90 Yield" value={financials.p90_yield_mwh} />
        <DataRow label="P50 Revenue" value={financials.p50_revenue} highlight />
        <DataRow label="P90 Revenue" value={financials.p90_revenue} />
      </PacketSection>

      <PacketSection title="IRA Tax Credits" icon={<SvgIcon type="dollar" size={11} />}>
        {financials.is_energy_community && (
          <div style={{
            padding: '7px 10px',
            background: 'rgba(52, 211, 153, 0.06)',
            border: '1px solid rgba(52, 211, 153, 0.15)',
            borderRadius: 8,
            fontSize: 11,
            color: '#34d399',
            fontWeight: 600,
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
            Energy Community Designation — +10% IRA adder
          </div>
        )}
        <DataRow label="IRA Credit" value={financials.ira_credit} highlight />
        <DataRow label="Total ITC%" value={financials.ira_itc_pct} />
        <DataRow label="Net Capex (after IRA)" value={financials.net_capex} />
      </PacketSection>

      <PacketSection title="Returns" icon={<SvgIcon type="trending" size={11} />}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginBottom: 8,
        }}>
          {[
            { label: 'P50 IRR', value: financials.p50_irr, color: '#34d399' },
            { label: 'P90 IRR', value: financials.p90_irr, color: '#60a5fa' },
          ].map(m => (
            <div key={m.label} style={{
              padding: '12px',
              background: `${m.color}06`,
              border: `1px solid ${m.color}20`,
              borderRadius: 10,
              textAlign: 'center',
            }}>
              <div style={{
                fontSize: 22,
                fontWeight: 800,
                color: m.color,
                fontFamily: 'var(--font-mono)',
                textShadow: `0 0 12px ${m.color}30`,
                letterSpacing: '-0.02em',
              }}>
                {m.value}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 3, fontWeight: 500 }}>{m.label}</div>
            </div>
          ))}
        </div>
        <DataRow label="NPV" value={financials.npv} />
        <DataRow label="Payback" value={financials.payback_year} />
        <DataRow label="Project Life" value={financials.project_life} />
      </PacketSection>
    </div>
  );
}

function PermittingSection({ permitting, riskColor }) {
  if (!permitting) return <LoadingPlaceholder />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Risk Badge */}
      <div style={{
        padding: '14px 16px',
        background: `${riskColor}06`,
        border: `1px solid ${riskColor}20`,
        borderRadius: 12,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
      }}>
        <div style={{
          width: 50,
          height: 50,
          borderRadius: '50%',
          background: `${riskColor}10`,
          border: `2.5px solid ${riskColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: `0 0 16px ${riskColor}15`,
        }}>
          {permitting.risk_level === 'low' ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={riskColor} strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
          ) : permitting.risk_level === 'medium' ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={riskColor} strokeWidth="2.5" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={riskColor} strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          )}
        </div>
        <div>
          <div style={{
            fontSize: 16,
            fontWeight: 800,
            color: riskColor,
            letterSpacing: '0.03em',
            textShadow: `0 0 8px ${riskColor}20`,
          }}>
            {permitting.risk_level?.toUpperCase()} RISK
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 3 }}>
            {permitting.cup_required
              ? `CUP Required — ${permitting.cup_timeline}`
              : 'No CUP required — by-right development'}
          </div>
        </div>
      </div>

      <PacketSection title="Zoning Details" icon={<SvgIcon type="shield" size={11} />}>
        <DataRow label="Zoning Class" value={permitting.zoning_class} highlight />
        <DataRow label="CUP Required" value={permitting.cup_required ? `Yes — ${permitting.cup_timeline}` : 'No'} />
        <DataRow label="Setback" value={`${permitting.setback_ft} ft from property line`} />
        <DataRow label="Moratorium" value={permitting.moratorium ? 'Active moratorium' : 'None'} />
        <DataRow label="Permit Timeline" value={permitting.estimated_permit_timeline} />
      </PacketSection>

      <PacketSection title="Notes" icon={<SvgIcon type="file" size={11} />}>
        {permitting.notes && (
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {permitting.notes}
          </div>
        )}
        {permitting.state_incentives && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 9, color: 'var(--text-ghost)', marginBottom: 4, fontWeight: 600, letterSpacing: '0.08em' }}>STATE INCENTIVES</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {permitting.state_incentives}
            </div>
          </div>
        )}
        {permitting.federal_flags && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 9, color: 'var(--text-ghost)', marginBottom: 4, fontWeight: 600, letterSpacing: '0.08em' }}>FEDERAL FLAGS</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {permitting.federal_flags}
            </div>
          </div>
        )}
      </PacketSection>
    </div>
  );
}

function YieldSection({ yieldData }) {
  if (!yieldData) return <LoadingPlaceholder />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* P50/P90 cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {[
          { label: 'P50 (Base)', value: yieldData.p50_label, color: '#34d399', desc: 'Median yield' },
          { label: 'P90 (Conservative)', value: yieldData.p90_label, color: '#60a5fa', desc: 'Downside case' },
        ].map(p => (
          <div key={p.label} style={{
            padding: '12px',
            background: `${p.color}06`,
            border: `1px solid ${p.color}18`,
            borderRadius: 10,
          }}>
            <div style={{ fontSize: 9, color: 'var(--text-dim)', marginBottom: 4, fontWeight: 600, letterSpacing: '0.05em' }}>
              {p.label}
            </div>
            <div style={{
              fontSize: 13,
              fontWeight: 700,
              color: p.color,
              fontFamily: 'var(--font-mono)',
              textShadow: `0 0 8px ${p.color}20`,
            }}>
              {p.value}
            </div>
            <div style={{ fontSize: 9, color: 'var(--text-ghost)', marginTop: 3 }}>{p.desc}</div>
          </div>
        ))}
      </div>

      <PacketSection title="Resource Analysis" icon={<SvgIcon type="sun" size={11} />}>
        <DataRow label="Annual GHI" value={`${yieldData.annual_ghi_kwh_m2} kWh/m²/yr`} highlight />
        <DataRow label="Inter-annual Var." value={`${yieldData.inter_annual_variability}%`} />
        <DataRow label="P50/P90 Variance" value={`${yieldData.variance_pct}%`} />
        <DataRow label="Cap. Factor P50" value={`${(yieldData.capacity_factor_p50 * 100).toFixed(1)}%`} />
        <DataRow label="Cap. Factor P90" value={`${(yieldData.capacity_factor_p90 * 100).toFixed(1)}%`} />
        <DataRow label="Soiling Loss" value={`${yieldData.soiling_loss_pct}%`} />
        <DataRow label="Temp Loss" value={`${yieldData.temperature_loss_pct}%`} />
        <DataRow label="Degradation/yr" value={`${yieldData.degradation_rate_pct}%`} />
        <DataRow label="Confidence" value={`${(yieldData.confidence_score * 100).toFixed(0)}%`} />
      </PacketSection>

      {yieldData.yield_chart_data && (
        <PacketSection title="20-Year Yield Distribution" icon={<SvgIcon type="trending" size={11} />}>
          <YieldChart data={yieldData.yield_chart_data} p50={yieldData.p50_mwh_yr} p90={yieldData.p90_mwh_yr} />
        </PacketSection>
      )}

      {yieldData.notes && (
        <div style={{ fontSize: 10.5, color: 'var(--text-dim)', lineHeight: 1.5 }}>
          {yieldData.notes}
        </div>
      )}
    </div>
  );
}

// ── Shared helpers ─────────────────────────────────────────────────────────────

function PacketSection({ title, icon, children }) {
  return (
    <div style={{
      background: 'rgba(18, 30, 21, 0.4)',
      border: '1px solid var(--border)',
      borderRadius: 11,
      overflow: 'hidden',
      backdropFilter: 'blur(8px)',
    }}>
      <div style={{
        padding: '8px 12px',
        background: 'rgba(52, 211, 153, 0.04)',
        borderBottom: '1px solid var(--border-subtle)',
        fontSize: 11,
        fontWeight: 700,
        color: 'var(--green-400)',
        letterSpacing: '0.02em',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        {icon}
        {title}
      </div>
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {children}
      </div>
    </div>
  );
}

function DataRow({ label, value, highlight, mono, positive }) {
  if (!value && value !== 0) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
      <span style={{ fontSize: 11, color: 'var(--text-dim)', flexShrink: 0 }}>{label}</span>
      <span style={{
        fontSize: 11,
        fontWeight: highlight ? 700 : 500,
        color: positive === true ? '#34d399' : positive === false ? 'var(--text-dim)' : highlight ? 'var(--text-primary)' : 'var(--text-secondary)',
        fontFamily: mono ? 'var(--font-mono)' : 'inherit',
        textAlign: 'right',
        wordBreak: 'break-word',
      }}>
        {String(value)}
      </span>
    </div>
  );
}

function LoadingPlaceholder() {
  return (
    <div style={{ padding: 8 }}>
      {[1, 2, 3].map(i => (
        <div key={i} className="shimmer" style={{
          height: 10,
          background: 'rgba(52, 211, 153, 0.03)',
          borderRadius: 5,
          marginBottom: 8,
          width: `${50 + i * 15}%`,
        }} />
      ))}
    </div>
  );
}

function SvgIcon({ type, size = 14, color = 'currentColor' }) {
  const icons = {
    layers: <><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></>,
    chart: <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>,
    trending: <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></>,
    mail: <><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>,
    satellite: <><circle cx="12" cy="12" r="3"/><path d="M12 1v4"/><path d="M12 19v4"/><path d="M1 12h4"/><path d="M19 12h4"/></>,
    mappin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>,
    zap: <><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></>,
    users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
    dollar: <><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></>,
    sun: <><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></>,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {icons[type]}
    </svg>
  );
}
