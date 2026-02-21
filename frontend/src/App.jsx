import React, { useState, useCallback, useRef, useEffect } from 'react';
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

const TAB_VARIANTS = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.15 } },
};

export default function App() {
  const [query, setQuery] = useState('');
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [packet, setPacket] = useState(null);
  const [agentEvents, setAgentEvents] = useState([]);
  const [phase1SessionId, setPhase1SessionId] = useState(null);
  const [packetSessionId, setPacketSessionId] = useState(null);
  // Persists after phase1 completes — needed for reweight + packet building
  const lastSessionIdRef = useRef(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [timerMs, setTimerMs] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [activeTab, setActiveTab] = useState('map');
  const [phaseFlash, setPhaseFlash] = useState(null); // {color, label} for transition flash
  const [weights, setWeights] = useState({
    solar_irradiance: 0.35,
    slope: 0.25,
    land_cover: 0.20,
    grid_proximity: 0.15,
    protected_area: 0.05,
  });
  const [params, setParams] = useState(null);
  const timerRef = useRef(null);

  // SSE for Phase 1
  useSSE(phase1SessionId, (event) => {
    handleSSEEvent(event, 'phase1');
  });

  // SSE for Phase 2+3
  useSSE(packetSessionId, (event) => {
    handleSSEEvent(event, 'packet');
  });

  const startTimer = () => {
    setTimerMs(0);
    setTimerActive(true);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimerMs(prev => prev + 100);
    }, 100);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerActive(false);
  };

  const handleSSEEvent = useCallback((event, phase) => {
    const { type, data } = event;

    if (type === 'agent_start' || type === 'agent_thought' || type === 'agent_result' || type === 'agent_error') {
      setAgentEvents(prev => {
        const existing = prev.findIndex(e => e.agent_id === data.agent_id);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = { ...updated[existing], ...data, type, lastUpdate: Date.now() };
          return updated;
        }
        return [...prev, { ...data, type, lastUpdate: Date.now() }];
      });

      // Toast on agent completion with phase-colored styling
      if (type === 'agent_result' && data.agent_id) {
        const names = { 1: 'Query Parser', 2: 'Dataset Discovery', 3: 'GEE Scorer', 4: 'Results Explainer', 5: 'Land Intelligence', 6: 'Grid Connection', 7: 'Financial Model', 8: 'Outreach & PDF', 9: 'Permitting Risk', 10: 'Yield P50/P90' };
        const agentId = data.agent_id;
        const phaseColor = agentId <= 4 ? '#34d399' : agentId <= 8 ? '#60a5fa' : '#c084fc';
        toast.success(`Agent ${agentId}: ${names[agentId] || 'Agent'} complete`, {
          duration: 2000,
          style: {
            fontSize: 12,
            borderLeft: `3px solid ${phaseColor}`,
          },
        });
      }
    }

    if (type === 'phase1_complete') {
      setSites(data.sites || []);
      setParams(data.params);
      setIsSearching(false);
      if (data.session_id) lastSessionIdRef.current = data.session_id;
      setPhase1SessionId(null);

      // Phase completion flash
      setPhaseFlash({ color: '#34d399', label: 'DISCOVERY COMPLETE' });
      setTimeout(() => setPhaseFlash(null), 1200);

      if (data.sites?.length > 0) {
        const topScore = data.sites[0]?.satellite_score;
        toast.success(`Found ${data.sites.length} sites — top score ${topScore}/100`, {
          duration: 3000,
        });
      }
    }

    if (type === 'packet_complete') {
      if (data.packet) {
        setPacket(data.packet);
        // Flash for packet completion
        setPhaseFlash({ color: '#c084fc', label: 'PACKET READY' });
        setTimeout(() => setPhaseFlash(null), 1200);
        toast.success('Project packet ready — investor-grade intelligence compiled', {
          duration: 3000,
        });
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
    setSites([]);
    setSelectedSite(null);
    setPacket(null);
    setAgentEvents([]);
    setIsSearching(true);
    startTimer();

    toast('Launching 10-agent pipeline...', {
      icon: '⚡',
      duration: 2000,
    });

    try {
      const res = await fetch(`${API_BASE}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryText, weights }),
      });
      const { session_id } = await res.json();
      lastSessionIdRef.current = session_id;
      setPhase1SessionId(session_id);
    } catch (err) {
      setIsSearching(false);
      stopTimer();
      toast.error('Search failed — check your connection');
    }
  };

  const handleSiteSelect = async (site, siteIndex = 0) => {
    setSelectedSite(site);
    setPacket(null);
    setIsBuilding(true);

    if (!timerActive) startTimer();

    try {
      const res = await fetch(`${API_BASE}/packet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: lastSessionIdRef.current,
          site_index: siteIndex,
          site,
          params,
        }),
      });
      const { session_id } = await res.json();
      setPacketSessionId(session_id);
    } catch (err) {
      setIsBuilding(false);
      toast.error('Packet generation failed');
    }
  };

  const handleReweight = async (newWeights) => {
    setWeights(newWeights);
    if (!lastSessionIdRef.current || sites.length === 0) return;
    try {
      const res = await fetch(`${API_BASE}/reweight`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: lastSessionIdRef.current, weights: newWeights }),
      });
      const { sites: reweighted } = await res.json();
      if (reweighted) {
        setSites(reweighted);
        toast('Sites re-ranked with new weights', { duration: 2000 });
      }
    } catch (err) {
      console.error('Reweight failed:', err);
    }
  };

  const isActive = isSearching || isBuilding;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-base)', position: 'relative' }}>
      {/* Mesh gradient background */}
      <div className="mesh-bg" />

      {/* Phase Transition Flash Overlay */}
      <AnimatePresence>
        {phaseFlash && (
          <motion.div
            key="phase-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9000,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Radial pulse */}
            <motion.div
              initial={{ scale: 0.3, opacity: 0.5 }}
              animate={{ scale: 3, opacity: 0 }}
              transition={{ duration: 1, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                width: 200,
                height: 200,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${phaseFlash.color}20 0%, transparent 70%)`,
              }}
            />
            {/* Horizontal line sweep */}
            <motion.div
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: 1, opacity: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: 2,
                background: `linear-gradient(90deg, transparent 5%, ${phaseFlash.color}80 50%, transparent 95%)`,
                boxShadow: `0 0 30px ${phaseFlash.color}40`,
                transformOrigin: 'center',
              }}
            />
            {/* Label */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.8, 1, 1, 0.95], y: [10, 0, 0, -5] }}
              transition={{ duration: 1.2, times: [0, 0.2, 0.7, 1] }}
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: phaseFlash.color,
                letterSpacing: '0.2em',
                fontFamily: 'var(--font-mono)',
                textShadow: `0 0 20px ${phaseFlash.color}60`,
              }}
            >
              {phaseFlash.label}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Command Palette */}
      <CommandPalette
        onSearch={handleSearch}
        onTabChange={setActiveTab}
        sites={sites}
      />

      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'rgba(8, 14, 12, 0.94)',
            border: '1px solid rgba(52, 211, 153, 0.15)',
            color: '#f0fdf4',
            backdropFilter: 'blur(16px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
            fontSize: 12,
          },
        }}
      />

      <Header
        timerMs={timerMs}
        timerActive={timerActive}
        isActive={isActive}
        agentEvents={agentEvents}
      />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        style={{ display: 'flex', flex: 1, overflow: 'hidden', gap: 0, position: 'relative', zIndex: 1 }}
      >
        {/* LEFT PANEL */}
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          style={{
            width: 380,
            minWidth: 320,
            display: 'flex',
            flexDirection: 'column',
            background: 'rgba(10, 18, 16, 0.75)',
            backdropFilter: 'blur(16px) saturate(1.3)',
            WebkitBackdropFilter: 'blur(16px) saturate(1.3)',
            borderRight: '1px solid var(--border)',
            overflow: 'hidden',
            zIndex: 2,
          }}
        >
          <div style={{ padding: '16px 16px 0' }}>
            <ChatInput
              value={query}
              onChange={setQuery}
              onSubmit={handleSearch}
              isLoading={isSearching}
            />
          </div>

          {/* Tabs */}
          <div style={{
            display: 'flex',
            gap: 2,
            padding: '12px 16px 0',
            borderBottom: '1px solid var(--border-subtle)',
            position: 'relative',
          }}>
            {[
              { id: 'map', label: 'Sites' },
              { id: 'compare', label: 'Compare' },
              { id: 'weights', label: 'Weights' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '7px 16px',
                  background: activeTab === tab.id ? 'rgba(52, 211, 153, 0.08)' : 'transparent',
                  color: activeTab === tab.id ? '#34d399' : 'var(--text-dim)',
                  border: 'none',
                  borderBottom: activeTab === tab.id ? '2px solid #34d399' : '2px solid transparent',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  fontFamily: 'inherit',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  letterSpacing: '0.01em',
                  position: 'relative',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: '12px 16px' }}>
            <AnimatePresence mode="wait">
              {activeTab === 'map' && (
                <motion.div key="sites" {...TAB_VARIANTS}>
                  <SiteList
                    sites={sites}
                    selectedSite={selectedSite}
                    onSelect={handleSiteSelect}
                    isLoading={isSearching}
                    query={query}
                  />
                </motion.div>
              )}
              {activeTab === 'compare' && (
                <motion.div key="compare" {...TAB_VARIANTS}>
                  <MultiSiteComparison sites={sites.slice(0, 3)} onSelect={handleSiteSelect} />
                </motion.div>
              )}
              {activeTab === 'weights' && (
                <motion.div key="weights" {...TAB_VARIANTS}>
                  <WeightSliders
                    weights={weights}
                    onChange={handleReweight}
                    energyType={params?.energy_type || 'solar'}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Cmd+K hint */}
          <div style={{
            padding: '8px 16px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            fontSize: 10,
            color: 'var(--text-ghost)',
          }}>
            <kbd>⌘</kbd><kbd>K</kbd>
            <span>Command palette</span>
          </div>
        </motion.div>

        {/* CENTER — MAP */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <MapView
            sites={sites}
            selectedSite={selectedSite}
            onSiteSelect={handleSiteSelect}
            params={params}
          />
        </div>

        {/* RIGHT PANEL */}
        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          style={{
            width: 420,
            minWidth: 360,
            display: 'flex',
            flexDirection: 'column',
            background: 'rgba(10, 18, 16, 0.75)',
            backdropFilter: 'blur(16px) saturate(1.3)',
            WebkitBackdropFilter: 'blur(16px) saturate(1.3)',
            borderLeft: '1px solid var(--border)',
            overflow: 'hidden',
            zIndex: 2,
          }}
        >
          <AgentPanel events={agentEvents} isActive={isActive} />

          <AnimatePresence>
            {(selectedSite || packet) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                style={{ flex: 1, overflow: 'auto', borderTop: '1px solid var(--border)' }}
              >
                <ProjectPacket
                  site={selectedSite}
                  packet={packet}
                  isLoading={isBuilding}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}
