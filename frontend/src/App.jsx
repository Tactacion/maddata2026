import React, { useState, useCallback, useRef } from 'react';
import Header from './components/Header';
import ChatInput from './components/ChatInput';
import MapView from './components/MapView';
import SiteList from './components/SiteList';
import AgentPanel from './components/AgentPanel';
import ProjectPacket from './components/ProjectPacket';
import MultiSiteComparison from './components/MultiSiteComparison';
import WeightSliders from './components/WeightSliders';
import { useSSE } from './hooks/useSSE';
import { API_BASE } from './utils/api';

export default function App() {
  const [query, setQuery] = useState('');
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [packet, setPacket] = useState(null);
  const [agentEvents, setAgentEvents] = useState([]);
  const [phase1SessionId, setPhase1SessionId] = useState(null);
  const [packetSessionId, setPacketSessionId] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [timerMs, setTimerMs] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [activeTab, setActiveTab] = useState('map'); // map | compare | weights
  const [weights, setWeights] = useState({
    solar_irradiance: 0.35,
    slope: 0.25,
    land_cover: 0.20,
    grid_proximity: 0.15,
    protected_area: 0.05,
  });
  const [params, setParams] = useState(null);
  const timerRef = useRef(null);

  // SSE for Phase 1 (search)
  useSSE(phase1SessionId, (event) => {
    handleSSEEvent(event, 'phase1');
  });

  // SSE for Phase 2+3 (packet)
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
    }

    if (type === 'phase1_complete') {
      setSites(data.sites || []);
      setParams(data.params);
      setIsSearching(false);
      setPhase1SessionId(null);
    }

    if (type === 'packet_complete') {
      if (data.packet) {
        setPacket(data.packet);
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

    try {
      const res = await fetch(`${API_BASE}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryText, weights }),
      });
      const { session_id } = await res.json();
      setPhase1SessionId(session_id);
    } catch (err) {
      setIsSearching(false);
      stopTimer();
      console.error('Search failed:', err);
    }
  };

  const handleSiteSelect = async (site, siteIndex = 0) => {
    setSelectedSite(site);
    setPacket(null);
    setIsBuilding(true);

    // Don't restart timer if already running from search
    if (!timerActive) startTimer();

    try {
      const res = await fetch(`${API_BASE}/packet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: phase1SessionId,
          site_index: siteIndex,
          site,
          params,
        }),
      });
      const { session_id } = await res.json();
      setPacketSessionId(session_id);
    } catch (err) {
      setIsBuilding(false);
      console.error('Packet failed:', err);
    }
  };

  const handleReweight = async (newWeights) => {
    setWeights(newWeights);
    if (!phase1SessionId || sites.length === 0) return;
    try {
      const res = await fetch(`${API_BASE}/reweight`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: phase1SessionId, weights: newWeights }),
      });
      const { sites: reweighted } = await res.json();
      if (reweighted) setSites(reweighted);
    } catch (err) {
      console.error('Reweight failed:', err);
    }
  };

  const isActive = isSearching || isBuilding;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-base)' }}>
      <Header timerMs={timerMs} timerActive={timerActive} isActive={isActive} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', gap: 0 }}>
        {/* LEFT PANEL */}
        <div style={{
          width: 380,
          minWidth: 320,
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-panel)',
          borderRight: '1px solid var(--border)',
          overflow: 'hidden',
        }}>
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
            gap: 0,
            padding: '12px 16px 0',
            borderBottom: '1px solid var(--border)',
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
                  padding: '6px 16px',
                  background: activeTab === tab.id ? 'var(--brand)' : 'transparent',
                  color: activeTab === tab.id ? '#fff' : 'var(--text-dim)',
                  border: 'none',
                  borderRadius: '6px 6px 0 0',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 500,
                  fontFamily: 'inherit',
                  transition: 'all 0.2s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: '12px 16px' }}>
            {activeTab === 'map' && (
              <SiteList
                sites={sites}
                selectedSite={selectedSite}
                onSelect={handleSiteSelect}
                isLoading={isSearching}
                query={query}
              />
            )}
            {activeTab === 'compare' && (
              <MultiSiteComparison sites={sites.slice(0, 3)} onSelect={handleSiteSelect} />
            )}
            {activeTab === 'weights' && (
              <WeightSliders
                weights={weights}
                onChange={handleReweight}
                energyType={params?.energy_type || 'solar'}
              />
            )}
          </div>
        </div>

        {/* CENTER — MAP */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <MapView
            sites={sites}
            selectedSite={selectedSite}
            onSiteSelect={handleSiteSelect}
            params={params}
          />
        </div>

        {/* RIGHT PANEL — Agents + Packet */}
        <div style={{
          width: 420,
          minWidth: 360,
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-panel)',
          borderLeft: '1px solid var(--border)',
          overflow: 'hidden',
        }}>
          <AgentPanel events={agentEvents} isActive={isActive} />

          {(selectedSite || packet) && (
            <div style={{ flex: 1, overflow: 'auto', borderTop: '1px solid var(--border)' }}>
              <ProjectPacket
                site={selectedSite}
                packet={packet}
                isLoading={isBuilding}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
