import React, { useState, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import Header from './components/Header';
import ChatInput from './components/ChatInput';
import MapView from './components/MapView';
import SiteList from './components/SiteList';
import AgentPanel from './components/AgentPanel';
import ProjectPacket from './components/ProjectPacket';
import MultiSiteComparison from './components/MultiSiteComparison';
import WeightSliders from './components/WeightSliders';
import CommandPalette from './components/CommandPalette';
import { useSSE } from './hooks/useSSE';
import { API_BASE } from './utils/api';

const GOLD = '#34d399';

const TAB_VARIANTS = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } },
  exit:    { opacity: 0, y: -4, transition: { duration: 0.12 } },
};

const AGENT_NAMES = {
  1:'Query Parser',2:'Dataset Discovery',3:'GEE Scorer',4:'Results Explainer',
  5:'Land Intelligence',6:'Grid Connection',7:'Financial Model',8:'Outreach',
  9:'Permitting',10:'Yield P50/P90',
};

// ── Agent Log — full step-by-step view of all 10 agents ─────────────────────
function AgentLog({ events }) {
  if (!events.length) {
    return (
      <div style={{
        padding: '48px 16px', textAlign: 'center',
        fontFamily: 'var(--font-mono)', fontSize: 12,
        color: 'rgba(255,255,255,0.50)', letterSpacing: '0.04em',
      }}>
        Run a query to see live agent execution
      </div>
    );
  }

  // Build a timeline from events — each agent shows all its states
  const byAgent = {};
  events.forEach(e => {
    if (!byAgent[e.agent_id]) byAgent[e.agent_id] = [];
    byAgent[e.agent_id].push(e);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {Object.entries(byAgent)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([agentId, agentEvents]) => {
          const latest = agentEvents[agentEvents.length - 1];
          const isDone  = latest.type === 'agent_result';
          const isError = latest.type === 'agent_error';
          const isActive = !isDone && !isError;

          return (
            <AgentLogEntry
              key={agentId}
              agentId={Number(agentId)}
              events={agentEvents}
              isDone={isDone}
              isError={isError}
              isActive={isActive}
            />
          );
        })}
    </div>
  );
}

function AgentLogEntry({ agentId, events, isDone, isError, isActive }) {
  const [open, setOpen] = useState(isActive);
  const name = AGENT_NAMES[agentId] || `Agent ${agentId}`;
  const phase = agentId <= 4 ? 1 : agentId <= 8 ? 2 : 3;
  const phaseLabel = ['', 'DISCOVERY', 'INTELLIGENCE', 'RISK'][phase];

  // Status color
  const statusColor = isDone ? GOLD : isError ? '#ff4444' : isActive ? '#EAEAEA' : 'rgba(255,255,255,0.3)';
  const statusChar  = isDone ? '✓' : isError ? '✗' : isActive ? '▶' : '○';

  // Find thought and result
  const thought = events.find(e => e.type === 'agent_thought');
  const result  = events.find(e => e.type === 'agent_result');

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        border: '1px solid',
        borderColor: open ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.05)',
        borderRadius: 4,
        overflow: 'hidden',
        background: open ? 'rgba(255,255,255,0.025)' : 'transparent',
        transition: 'all 0.2s',
      }}
    >
      {/* Header row — always visible, click to expand */}
      <button
        onClick={() => setOpen(p => !p)}
        style={{
          width: '100%',
          padding: '10px 12px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          textAlign: 'left',
        }}
      >
        {/* Status char */}
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 12,
          color: statusColor, flexShrink: 0, width: 14,
        }}>
          {isActive ? (
            <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>
              {statusChar}
            </motion.span>
          ) : statusChar}
        </span>

        {/* Agent number */}
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700,
          color: 'rgba(255,255,255,0.58)', letterSpacing: '0.02em', flexShrink: 0,
        }}>
          {String(agentId).padStart(2,'0')}
        </span>

        {/* Name */}
        <span style={{
          fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
          color: isDone ? '#E0E0E0' : isActive ? '#FFFFFF' : 'rgba(255,255,255,0.50)',
          flex: 1, letterSpacing: '-0.01em',
        }}>
          {name}
        </span>

        {/* Phase label */}
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 10,
          color: 'rgba(255,255,255,0.50)', letterSpacing: '0.04em', flexShrink: 0,
        }}>
          {phaseLabel}
        </span>

        {/* Expand chevron */}
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.18 }}
          style={{ color: 'rgba(255,255,255,0.52)', fontSize: 12, flexShrink: 0 }}
        >
          ▾
        </motion.span>
      </button>

      {/* Expanded content */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              padding: '0 12px 12px',
              borderTop: '1px solid rgba(255,255,255,0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}>

              {/* Thought / what Kimi was thinking */}
              {thought?.message && (
                <div style={{ marginTop: 8 }}>
                  <div style={{
                    fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600,
                    color: 'rgba(255,255,255,0.55)', letterSpacing: '0.08em',
                    marginBottom: 6, textTransform: 'uppercase',
                  }}>
                    Thinking
                  </div>
                  <div style={{
                    fontSize: 12, fontFamily: 'var(--font-mono)',
                    color: 'rgba(255,255,255,0.60)',
                    lineHeight: 1.7, fontStyle: 'italic',
                    background: 'rgba(255,255,255,0.025)',
                    padding: '10px 12px', borderRadius: 4,
                    borderLeft: `2px solid ${GOLD}40`,
                  }}>
                    {thought.message}
                  </div>
                </div>
              )}

              {/* Result payload */}
              {result?.payload && (
                <div>
                  <div style={{
                    fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600,
                    color: 'rgba(255,255,255,0.55)', letterSpacing: '0.08em',
                    marginBottom: 6, textTransform: 'uppercase',
                  }}>
                    Output
                  </div>
                  <div style={{
                    background: 'rgba(0,0,0,0.35)', borderRadius: 4,
                    padding: '10px 12px',
                    display: 'flex', flexDirection: 'column', gap: 6,
                  }}>
                    {Object.entries(result.payload).slice(0, 8).map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <span style={{
                          fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
                          color: GOLD, letterSpacing: '0.02em',
                          flexShrink: 0, minWidth: 100, opacity: 0.80,
                        }}>
                          {k.replace(/_/g, ' ')}
                        </span>
                        <span style={{
                          fontFamily: 'var(--font-mono)', fontSize: 11,
                          color: '#D0D0D0', wordBreak: 'break-word', lineHeight: 1.5,
                        }}>
                          {typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v).slice(0, 140)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Error */}
              {isError && (
                <div style={{
                  fontSize: 12, fontFamily: 'var(--font-mono)',
                  color: '#ff5555', padding: '8px 12px',
                  background: 'rgba(255,68,68,0.06)',
                  borderRadius: 4, borderLeft: '2px solid rgba(255,68,68,0.3)',
                }}>
                  {events.find(e => e.type === 'agent_error')?.message || 'Agent failed'}
                </div>
              )}

              {/* Still running */}
              {isActive && !thought && (
                <div style={{
                  fontSize: 12, fontFamily: 'var(--font-mono)',
                  color: 'rgba(255,255,255,0.35)',
                  display: 'flex', alignItems: 'center', gap: 8,
                  marginTop: 4,
                }}>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    style={{
                      width: 10, height: 10,
                      border: `1.5px solid ${GOLD}30`,
                      borderTop: `1.5px solid ${GOLD}`,
                      borderRadius: '50%',
                    }}
                  />
                  Running…
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [query, setQuery]               = useState('');
  const [sites, setSites]               = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [packet, setPacket]             = useState(null);
  const [agentEvents, setAgentEvents]   = useState([]);
  const [phase1SessionId, setPhase1SessionId] = useState(null);
  const [packetSessionId, setPacketSessionId] = useState(null);
  const lastSessionIdRef = useRef(null);
  const [isSearching, setIsSearching]   = useState(false);
  const [isBuilding, setIsBuilding]     = useState(false);
  const [timerMs, setTimerMs]           = useState(0);
  const [timerActive, setTimerActive]   = useState(false);
  const [activeTab, setActiveTab]       = useState('sites');
  const [phaseFlash, setPhaseFlash]     = useState(null);
  const [weights, setWeights]           = useState({
    solar_irradiance: 0.35, slope: 0.25,
    land_cover: 0.20, grid_proximity: 0.15, protected_area: 0.05,
  });
  const [params, setParams]             = useState(null);
  const timerRef = useRef(null);

  // SSE hooks
  useSSE(phase1SessionId, (event) => handleSSEEvent(event, 'phase1'));
  useSSE(packetSessionId, (event) => handleSSEEvent(event, 'packet'));

  const startTimer = () => {
    setTimerMs(0);
    setTimerActive(true);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setTimerMs(p => p + 100), 100);
  };

  const stopTimer = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setTimerActive(false);
  };

  const handleSSEEvent = useCallback((event, phase) => {
    const { type, data } = event;

    if (['agent_start','agent_thought','agent_result','agent_error'].includes(type)) {
      setAgentEvents(prev => {
        const idx = prev.findIndex(e => e.agent_id === data.agent_id);
        if (idx >= 0) {
          const u = [...prev];
          u[idx] = { ...u[idx], ...data, type, lastUpdate: Date.now() };
          return u;
        }
        return [...prev, { ...data, type, lastUpdate: Date.now() }];
      });

      if (type === 'agent_result' && data.agent_id) {
        toast.success(`${AGENT_NAMES[data.agent_id] || `Agent ${data.agent_id}`} complete`, {
          duration: 1800,
          style: { borderLeft: `2px solid ${GOLD}` },
        });
      }
    }

    if (type === 'phase1_complete') {
      setSites(data.sites || []);
      setParams(data.params);
      setIsSearching(false);
      if (data.session_id) lastSessionIdRef.current = data.session_id;
      setPhase1SessionId(null);
      setPhaseFlash({ label: 'DISCOVERY COMPLETE' });
      setTimeout(() => setPhaseFlash(null), 1400);
      if (data.sites?.length > 0) {
        toast.success(`${data.sites.length} sites — top score ${data.sites[0]?.satellite_score}/100`, { duration: 3000 });
        setActiveTab('sites'); // auto-switch to sites
      }
    }

    if (type === 'packet_complete') {
      if (data.packet) {
        setPacket(data.packet);
        setPhaseFlash({ label: 'PACKET READY' });
        setTimeout(() => setPhaseFlash(null), 1400);
        toast.success('Project packet ready', { duration: 3000 });
      }
      setIsBuilding(false);
      setPacketSessionId(null);
      stopTimer();
    }
  }, []);

  const handleSearch = async (q) => {
    const queryText = q || query;
    if (!queryText.trim()) return;
    setQuery(queryText);
    setSites([]); setSelectedSite(null); setPacket(null); setAgentEvents([]);
    setIsSearching(true);
    startTimer();
    setActiveTab('agents'); // show live agent activity
    toast('Pipeline launched', { duration: 1500 });
    try {
      const res = await fetch(`${API_BASE}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryText, weights }),
      });
      const { session_id } = await res.json();
      lastSessionIdRef.current = session_id;
      setPhase1SessionId(session_id);
    } catch {
      setIsSearching(false); stopTimer();
      toast.error('Search failed — check connection');
    }
  };

  const handleSiteSelect = async (site, siteIndex = 0) => {
    setSelectedSite(site); setPacket(null); setIsBuilding(true);
    if (!timerActive) startTimer();
    setActiveTab('agents');
    try {
      const res = await fetch(`${API_BASE}/packet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: lastSessionIdRef.current, site_index: siteIndex, site, params }),
      });
      const { session_id } = await res.json();
      setPacketSessionId(session_id);
    } catch {
      setIsBuilding(false);
      toast.error('Packet generation failed');
    }
  };

  const handleReweight = async (newWeights) => {
    setWeights(newWeights);
    if (!lastSessionIdRef.current || !sites.length) return;
    try {
      const res = await fetch(`${API_BASE}/reweight`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: lastSessionIdRef.current, weights: newWeights }),
      });
      const { sites: reweighted } = await res.json();
      if (reweighted) { setSites(reweighted); toast('Sites re-ranked', { duration: 1500 }); }
    } catch (e) { console.error('Reweight failed:', e); }
  };

  const isActive = isSearching || isBuilding;
  const doneAgents = agentEvents.filter(e => e.type === 'agent_result').length;

  const TABS = [
    { id: 'sites',   label: 'SITES',   badge: sites.length || null },
    { id: 'agents',  label: 'AGENTS',  badge: isActive ? `${doneAgents}/10` : (doneAgents > 0 ? doneAgents : null) },
    { id: 'compare', label: 'COMPARE', badge: null },
    { id: 'weights', label: 'WEIGHTS', badge: null },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#050507', position: 'relative' }}>
      <div className="mesh-bg" />

      {/* Phase flash */}
      <AnimatePresence>
        {phaseFlash && (
          <motion.div
            key="flash"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{ position: 'fixed', inset: 0, zIndex: 9000, pointerEvents: 'none' }}
          >
            <motion.div
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: 1, opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'absolute', top: '50%', left: 0, right: 0, height: 1,
                background: `linear-gradient(90deg, transparent, ${GOLD} 50%, transparent)`,
                transformOrigin: 'center',
              }}
            />
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.7, 0.7, 0] }}
              transition={{ duration: 1.5, times: [0, 0.1, 0.7, 1] }}
              style={{
                position: 'absolute', bottom: 56, left: 24,
                fontSize: 9, fontFamily: 'var(--font-mono)',
                color: GOLD, letterSpacing: '0.18em', fontWeight: 700,
              }}
            >
              {phaseFlash.label}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <CommandPalette onSearch={handleSearch} onTabChange={setActiveTab} sites={sites} />

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#0A0A0D',
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#EAEAEA',
            boxShadow: '0 8px 32px rgba(0,0,0,0.8)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            borderRadius: 4,
          },
        }}
      />

      <Header timerMs={timerMs} timerActive={timerActive} isActive={isActive} agentEvents={agentEvents} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative', zIndex: 1 }}>

        {/* ── LEFT PANEL ── */}
        <div style={{
          width: 380, minWidth: 320,
          display: 'flex', flexDirection: 'column',
          background: 'var(--panel-left-bg)',
          borderRight: '1px solid rgba(255,255,255,0.07)',
          boxShadow: 'inset -1px 0 0 rgba(200,169,110,0.04)',
          overflow: 'hidden',
          zIndex: 2,
        }}>
          {/* Query input */}
          <div style={{ padding: '14px 14px 0' }}>
            <ChatInput
              value={query}
              onChange={setQuery}
              onSubmit={handleSearch}
              isLoading={isSearching}
            />
          </div>

          {/* Tabs */}
          <div style={{
            display: 'flex', padding: '10px 14px 0',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            gap: 0,
          }}>
            {TABS.map(tab => {
              const isSel = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '6px 12px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: `2px solid ${isSel ? GOLD : 'transparent'}`,
                    cursor: 'pointer',
                    fontSize: 11, fontWeight: 600,
                    fontFamily: 'var(--font-sans)',
                    letterSpacing: '0.02em',
                    color: isSel ? GOLD : 'rgba(255,255,255,0.60)',
                    transition: 'color 0.18s, border-color 0.18s',
                    display: 'flex', alignItems: 'center', gap: 6,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tab.label}
                  {tab.badge != null && (
                    <span style={{
                      fontSize: 10, fontFamily: 'var(--font-mono)',
                      color: isSel ? GOLD : 'rgba(255,255,255,0.52)',
                      background: isSel ? `${GOLD}18` : 'rgba(255,255,255,0.06)',
                      padding: '1px 6px', borderRadius: 3,
                    }}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab content */}
          <div style={{ flex: 1, overflow: 'auto', padding: '12px 14px' }}>
            <AnimatePresence mode="wait">
              {activeTab === 'sites' && (
                <motion.div key="sites" {...TAB_VARIANTS}>
                  <SiteList sites={sites} selectedSite={selectedSite} onSelect={handleSiteSelect} isLoading={isSearching} query={query} />
                </motion.div>
              )}
              {activeTab === 'agents' && (
                <motion.div key="agents" {...TAB_VARIANTS}>
                  <AgentLog events={agentEvents} />
                </motion.div>
              )}
              {activeTab === 'compare' && (
                <motion.div key="compare" {...TAB_VARIANTS}>
                  <MultiSiteComparison sites={sites.slice(0, 3)} onSelect={handleSiteSelect} />
                </motion.div>
              )}
              {activeTab === 'weights' && (
                <motion.div key="weights" {...TAB_VARIANTS}>
                  <WeightSliders weights={weights} onChange={handleReweight} energyType={params?.energy_type || 'solar'} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div style={{
            padding: '8px 14px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 6, fontSize: 11, fontFamily: 'var(--font-mono)',
            color: 'rgba(255,255,255,0.18)',
          }}>
            <kbd>⌘</kbd><kbd>K</kbd><span>Command Palette</span>
          </div>
        </div>

        {/* ── MAP CENTER ── */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <MapView
            sites={sites}
            selectedSite={selectedSite}
            onSiteSelect={handleSiteSelect}
            params={params}
            agentEvents={agentEvents}
            isBuilding={isBuilding}
          />
        </div>

        {/* ── RIGHT PANEL ── */}
        <div style={{
          width: 380, minWidth: 320,
          display: 'flex', flexDirection: 'column',
          background: 'var(--panel-right-bg)',
          borderLeft: '1px solid rgba(255,255,255,0.07)',
          boxShadow: 'inset 1px 0 0 rgba(100,80,200,0.04)',
          overflow: 'hidden',
          zIndex: 2,
        }}>
          {/* Command line agent status — always visible at bottom of right panel */}
          <AgentPanel events={agentEvents} isActive={isActive} />

          <AnimatePresence mode="wait">
            {(selectedSite || packet) ? (
              <motion.div
                key="packet"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                style={{ flex: 1, overflow: 'auto', borderTop: '1px solid rgba(255,255,255,0.06)' }}
              >
                <ProjectPacket site={selectedSite} packet={packet} isLoading={isBuilding} />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{
                  flex: 1, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center',
                  gap: 10, padding: 24, textAlign: 'center',
                  borderTop: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 10,
                  background: 'rgba(52,211,153,0.06)',
                  border: '1px solid rgba(52,211,153,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" opacity="0.6">
                    <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
                  </svg>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)' }}>
                  Select a site
                </div>
                <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.25)', lineHeight: 1.6, maxWidth: 200 }}>
                  Click any site card or map marker to build the investor packet
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
