import React, { useState } from 'react';
import { getRiskColor, API_BASE } from '../utils/api';
import EmailEditor from './EmailEditor';
import YieldChart from './YieldChart';

export default function ProjectPacket({ site, packet, isLoading }) {
  const [activeSection, setActiveSection] = useState('overview');
  const [exporting, setExporting] = useState(false);

  if (isLoading && !packet) {
    return (
      <div style={{ padding: 16 }}>
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green-400)', marginBottom: 2 }}>
            {site?.name}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
            Building project packet…
          </div>
        </div>
        {[...Array(8)].map((_, i) => (
          <div key={i} style={{
            height: 10,
            background: `rgba(26, 122, 58, ${0.08 + (i % 3) * 0.03})`,
            borderRadius: 4,
            marginBottom: 8,
            width: `${60 + (i * 5) % 40}%`,
            animation: 'blink 1.5s infinite',
            animationDelay: `${i * 150}ms`,
          }} />
        ))}
      </div>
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
      a.download = `TerraLink_${(site?.name || 'project').replace(/\s+/g, '_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const SECTIONS = [
    { id: 'overview', label: 'Overview' },
    { id: 'financial', label: 'Financial' },
    { id: 'permitting', label: 'Permitting' },
    { id: 'yield', label: 'Yield' },
    { id: 'email', label: 'Email' },
  ];

  return (
    <div style={{ padding: '12px 14px', animation: 'fade-in 0.3s ease-out' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
      }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
            {site?.name}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
            {land?.owner_name} · {land?.parcel_id}
          </div>
        </div>
        <button
          onClick={handleExportPDF}
          disabled={exporting}
          style={{
            padding: '6px 12px',
            background: exporting ? 'rgba(26,122,58,0.3)' : 'var(--brand)',
            color: '#fff',
            border: 'none',
            borderRadius: 7,
            cursor: exporting ? 'not-allowed' : 'pointer',
            fontSize: 11,
            fontWeight: 600,
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            flexShrink: 0,
          }}
        >
          {exporting ? '⏳' : '📄'} Export PDF
        </button>
      </div>

      {/* Section tabs */}
      <div style={{
        display: 'flex',
        gap: 0,
        marginBottom: 12,
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: 2,
        overflowX: 'auto',
      }}>
        {SECTIONS.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            style={{
              padding: '5px 10px',
              background: activeSection === s.id ? 'var(--brand)' : 'transparent',
              color: activeSection === s.id ? '#fff' : 'var(--text-dim)',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 500,
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Sections */}
      {activeSection === 'overview' && (
        <OverviewSection
          site={site}
          land={land}
          grid={grid}
          community={community}
          financials={financials}
        />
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
    </div>
  );
}

// ── Sub-sections ─────────────────────────────────────────────────────────────

function OverviewSection({ site, land, grid, community, financials }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <PacketSection title="🛰️ Satellite">
        <DataRow label="Score" value={`${site?.satellite_score}/100`} highlight />
        <DataRow label="Irradiance" value={`${site?.solar_irradiance} kWh/m²/day`} />
        <DataRow label="Slope" value={`${site?.slope}° — ${site?.slope_rating}`} />
        <DataRow label="Land Cover" value={site?.land_cover} />
        <DataRow label="Protected Area" value={site?.protected_area} />
      </PacketSection>

      <PacketSection title="📍 Land Ownership">
        <DataRow label="Owner" value={land?.owner_name} highlight />
        <DataRow label="Parcel ID" value={land?.parcel_id} mono />
        <DataRow label="Acreage" value={`${land?.acreage} acres`} />
        <DataRow label="Last Sale" value={land?.last_sale_price} />
        <DataRow label="Tax Assessment" value={land?.tax_assessment} />
        <DataRow label="Land Use" value={land?.land_use} />
      </PacketSection>

      <PacketSection title="⚡ Grid Connection">
        <DataRow label="Substation" value={grid?.substation_name} />
        <DataRow label="Distance" value={grid?.distance_mi} highlight />
        <DataRow label="Interconnection Est." value={grid?.cost_range} />
        <DataRow label="Queue Region" value={grid?.queue_region} />
        <DataRow label="Queue Status" value={grid?.queue_status} />
      </PacketSection>

      <PacketSection title="🏘️ Community">
        <DataRow
          label="Acceptance Score"
          value={`${community?.score}/100 — ${community?.rating}`}
          highlight
        />
        <DataRow
          label="IRA Energy Community"
          value={community?.ira_community ? '✅ YES (+10% IRA adder)' : 'No'}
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
  if (!financials) return <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>Loading…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <PacketSection title="📊 Project Sizing">
        <DataRow label="Project Size" value={financials.project_size_mw} highlight />
        <DataRow label="Total Capex" value={financials.capex} />
        <DataRow label="Capex/W" value={financials.capex_per_w} />
        <DataRow label="Annual Opex" value={financials.annual_opex} />
        <DataRow label="Power Price" value={financials.power_price} />
      </PacketSection>

      <PacketSection title="🌞 Revenue — P50/P90 Dual Case">
        <DataRow label="P50 Yield" value={financials.p50_yield_mwh} />
        <DataRow label="P90 Yield" value={financials.p90_yield_mwh} />
        <DataRow label="P50 Revenue" value={financials.p50_revenue} highlight />
        <DataRow label="P90 Revenue" value={financials.p90_revenue} />
      </PacketSection>

      <PacketSection title="💰 IRA Tax Credits">
        {financials.is_energy_community && (
          <div style={{
            padding: '6px 10px',
            background: 'rgba(16,185,129,0.1)',
            border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: 6,
            fontSize: 11,
            color: '#34d399',
            fontWeight: 600,
            marginBottom: 8,
          }}>
            ✅ Energy Community Designation — +10% IRA adder applies
          </div>
        )}
        <DataRow label="IRA Credit" value={financials.ira_credit} highlight />
        <DataRow label="Total ITC%" value={financials.ira_itc_pct} />
        <DataRow label="Net Capex (after IRA)" value={financials.net_capex} />
      </PacketSection>

      <PacketSection title="📈 Returns">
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
              padding: '10px',
              background: `${m.color}10`,
              border: `1px solid ${m.color}30`,
              borderRadius: 8,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: m.color, fontFamily: 'var(--font-mono)' }}>
                {m.value}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 2 }}>{m.label}</div>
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
  if (!permitting) return <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>Loading…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Risk Badge */}
      <div style={{
        padding: '12px 16px',
        background: `${riskColor}10`,
        border: `1px solid ${riskColor}30`,
        borderRadius: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        <div style={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          background: `${riskColor}20`,
          border: `2px solid ${riskColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 20,
        }}>
          {permitting.risk_level === 'low' ? '✅' : permitting.risk_level === 'medium' ? '⚠️' : '🚨'}
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, color: riskColor, letterSpacing: '0.02em' }}>
            {permitting.risk_level?.toUpperCase()} RISK
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
            {permitting.cup_required
              ? `CUP Required — ${permitting.cup_timeline}`
              : 'No CUP required — by-right development'}
          </div>
        </div>
      </div>

      <PacketSection title="⚖️ Zoning Details">
        <DataRow label="Zoning Class" value={permitting.zoning_class} highlight />
        <DataRow label="CUP Required" value={permitting.cup_required ? `Yes — ${permitting.cup_timeline}` : 'No'} />
        <DataRow label="Setback" value={`${permitting.setback_ft} ft from property line`} />
        <DataRow label="Moratorium" value={permitting.moratorium ? '🚨 Active moratorium' : 'None'} />
        <DataRow label="Permit Timeline" value={permitting.estimated_permit_timeline} />
      </PacketSection>

      <PacketSection title="📋 Notes">
        {permitting.notes && (
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {permitting.notes}
          </div>
        )}
        {permitting.state_incentives && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 4 }}>STATE INCENTIVES</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {permitting.state_incentives}
            </div>
          </div>
        )}
        {permitting.federal_flags && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 4 }}>FEDERAL FLAGS</div>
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
  if (!yieldData) return <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>Loading…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* P50/P90 comparison */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {[
          { label: 'P50 (Base)', value: yieldData.p50_label, color: '#34d399', desc: 'Median yield (50th percentile)' },
          { label: 'P90 (Conservative)', value: yieldData.p90_label, color: '#60a5fa', desc: 'Downside yield (90th percentile)' },
        ].map(p => (
          <div key={p.label} style={{
            padding: '10px',
            background: `${p.color}10`,
            border: `1px solid ${p.color}30`,
            borderRadius: 8,
          }}>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 4 }}>{p.label}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: p.color }}>{p.value}</div>
            <div style={{ fontSize: 9, color: 'var(--text-dim)', marginTop: 3 }}>{p.desc}</div>
          </div>
        ))}
      </div>

      <PacketSection title="☀️ Resource Analysis">
        <DataRow label="Annual GHI" value={`${yieldData.annual_ghi_kwh_m2} kWh/m²/yr`} highlight />
        <DataRow label="Inter-annual Variability" value={`${yieldData.inter_annual_variability}%`} />
        <DataRow label="P50/P90 Variance" value={`${yieldData.variance_pct}%`} />
        <DataRow label="Capacity Factor P50" value={`${(yieldData.capacity_factor_p50 * 100).toFixed(1)}%`} />
        <DataRow label="Capacity Factor P90" value={`${(yieldData.capacity_factor_p90 * 100).toFixed(1)}%`} />
        <DataRow label="Soiling Loss" value={`${yieldData.soiling_loss_pct}%`} />
        <DataRow label="Temp Loss" value={`${yieldData.temperature_loss_pct}%`} />
        <DataRow label="Degradation/yr" value={`${yieldData.degradation_rate_pct}%`} />
        <DataRow label="Model Confidence" value={`${(yieldData.confidence_score * 100).toFixed(0)}%`} />
      </PacketSection>

      {yieldData.yield_chart_data && (
        <PacketSection title="📈 20-Year Yield Distribution">
          <YieldChart data={yieldData.yield_chart_data} p50={yieldData.p50_mwh_yr} p90={yieldData.p90_mwh_yr} />
        </PacketSection>
      )}

      {yieldData.notes && (
        <div style={{ fontSize: 11, color: 'var(--text-dim)', lineHeight: 1.5 }}>
          {yieldData.notes}
        </div>
      )}
    </div>
  );
}

// ── Shared helpers ─────────────────────────────────────────────────────────────

function PacketSection({ title, children }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 9,
      overflow: 'hidden',
    }}>
      <div style={{
        padding: '7px 12px',
        background: 'rgba(26, 122, 58, 0.1)',
        borderBottom: '1px solid var(--border)',
        fontSize: 11,
        fontWeight: 700,
        color: 'var(--green-400)',
        letterSpacing: '0.03em',
      }}>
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
