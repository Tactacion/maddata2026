/**
 * MapView.jsx — arcline v5.1
 *
 * Real Mapbox satellite imagery. Pitch-black panels.
 * Cinematic lock-in animation when sites arrive:
 *   1. Zoom out to 30,000ft overview
 *   2. Arc across sky to region
 *   3. Plunge down at 70° pitch
 *   4. Slow breathe-settle at 45°
 *
 * On site select: sonar pulse ring in antique gold.
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GREEN      = '#34d399';
const GREEN_GLOW = 'rgba(52,211,153,0.28)';
// keep GOLD as alias so nothing else breaks
const GOLD       = GREEN;
const GOLD_GLOW  = GREEN_GLOW;
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || '';

// ── Arc geometry ──────────────────────────────────────────────────────────────
function arcBetween(c1, c2, steps = 80) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    out.push([
      c1[0] + (c2[0] - c1[0]) * t,
      c1[1] + (c2[1] - c1[1]) * t + Math.sin(Math.PI * t) * Math.hypot(c2[0]-c1[0], c2[1]-c1[1]) * 0.12,
    ]);
  }
  return out;
}

function makeArcGeoJSON(sites) {
  if (sites.length < 2) return { type: 'FeatureCollection', features: [] };
  return {
    type: 'FeatureCollection',
    features: sites.slice(1, 5).map((s, i) => ({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: arcBetween(
          [sites[0].coordinates.lon, sites[0].coordinates.lat],
          [s.coordinates.lon, s.coordinates.lat]
        ),
      },
      properties: { rank: i + 1 },
    })),
  };
}

// ── Circle polygon for sonar ring ─────────────────────────────────────────────
function makeCircleGeoJSON(lat, lon, radiusDeg, pts = 128) {
  const coords = Array.from({ length: pts + 1 }, (_, i) => {
    const a = (i / pts) * 2 * Math.PI;
    return [lon + radiusDeg * Math.cos(a), lat + radiusDeg * Math.sin(a)];
  });
  return {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: {} }],
  };
}

// ── HTML Marker ───────────────────────────────────────────────────────────────
function createMarkerElement(site, index, isSelected) {
  const isTop = index === 0;
  const isGold = isSelected || isTop;
  const score = site.satellite_score;

  const el = document.createElement('div');
  el.className = `solarisq-marker${isSelected ? ' selected' : ''}${isGold ? ' ember' : ''}`;
  el.style.setProperty('--drop-delay', `${index * 0.12 + 0.1}s`);
  el.style.setProperty('--ping-delay', `${index * 0.3}s`);

  el.innerHTML = `
    ${isGold ? '<div class="radar-ring-1"></div><div class="radar-ring-2"></div>' : ''}
    <div class="solarisq-marker-inner">
      <span class="solarisq-marker-score">${score}</span>
    </div>
    ${isSelected ? '<div class="solarisq-marker-orbit"></div>' : ''}
    <div class="solarisq-marker-rank">#${index + 1}</div>
  `;
  return el;
}

// ── Sonar pulse animation via MapLibre GeoJSON radius ────────────────────────
// Animates 3 expanding rings by updating source data on rAF
function startSonarPulse(map, lat, lon) {
  let frame = 0;
  let alive = true;

  const RINGS = [
    { phase: 0,    speed: 0.0018, maxR: 0.06 },
    { phase: 0.33, speed: 0.0018, maxR: 0.06 },
    { phase: 0.66, speed: 0.0018, maxR: 0.06 },
  ];

  const tick = () => {
    if (!alive || !map.getSource('sonar-r1')) return;
    frame++;

    RINGS.forEach((ring, i) => {
      const src = map.getSource(`sonar-r${i + 1}`);
      if (!src) return;
      const t = ((frame * ring.speed + ring.phase) % 1);
      const r = t * ring.maxR;
      const opacity = 1 - t;
      src.setData(makeCircleGeoJSON(lat, lon, r));
      try {
        map.setPaintProperty(`sonar-ring-${i + 1}`, 'line-opacity', opacity * 0.75);
      } catch (_) {}
    });

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
  return () => { alive = false; };
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function MapView({ sites, selectedSite, onSiteSelect, params, isBuilding = false }) {
  const containerRef  = useRef(null);
  const mapRef        = useRef(null);
  const mapglRef      = useRef(null);
  const popupRef      = useRef(null);
  const markersRef    = useRef([]);
  const sonarStopRef  = useRef(null);
  const [loaded,    setLoaded]    = useState(false);
  const [mapError,  setMapError]  = useState(false);
  const [mapMeta,   setMapMeta]   = useState({ zoom: 5, pitch: 0, bearing: 0 });
  const [showArcs,  setShowArcs]  = useState(true);

  const sitesRef        = useRef(sites);        sitesRef.current        = sites;
  const onSiteSelectRef = useRef(onSiteSelect); onSiteSelectRef.current = onSiteSelect;

  // ── Init MapLibre GL ─────────────────────────────────────────────────────
  // Strictly MapLibre only — consistent marker API, pitchAlignment:'map' works.
  // For satellite imagery we use a free raster tile overlay on top of the dark base.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        const mod = await import('maplibre-gl');
        const MapLib = mod.default || mod;

        // Dark style — Stadia Alidade Smooth Dark (free, no token required)
        const styleUrl = 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json';
        const MapLib_resolved = MapLib;

        if (cancelled) return;
        mapglRef.current = MapLib_resolved;

        const map = new MapLib_resolved.Map({
          container:   containerRef.current,
          style:       styleUrl,
          center:      [-100.5, 35.5],
          zoom:        4.5,
          pitch:       0,
          bearing:     0,
          antialias:   true,
          attributionControl: false,
        });

        map.on('style.load', () => {
          // Add fog for satellite depth
          if (map.setFog) {
            map.setFog({
              color: 'rgba(5,5,7,0.6)',
              'high-color': '#050507',
              'horizon-blend': 0.06,
              'space-color': '#050507',
              'star-intensity': 0.3,
            });
          }
        });

        map.on('load', () => {
          if (cancelled) return;
          mapRef.current = map;
          setLoaded(true);
          _setupLayers(map);
        });

        map.on('error', (e) => {
          // Non-fatal tile errors — don't kill the map
          console.warn('[MapView] tile error:', e?.error?.message);
        });

        map.on('move', () => {
          setMapMeta({
            zoom:    map.getZoom().toFixed(1),
            pitch:   map.getPitch().toFixed(0),
            bearing: map.getBearing().toFixed(0),
          });
        });

        setTimeout(() => {
          if (!mapRef.current) { setMapError(true); setLoaded(true); }
        }, 15000);

      } catch (err) {
        console.warn('[MapView] init failed:', err);
        setMapError(true);
        setLoaded(true);
      }
    })();

    return () => { cancelled = true; };
  }, []); // eslint-disable-line

  function _setupLayers(map) {
    // Arcs
    map.addSource('arcs', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'arc-glow', type: 'line', source: 'arcs',
      paint: { 'line-color': GOLD, 'line-width': 6, 'line-blur': 8, 'line-opacity': 0.08 },
    });
    map.addLayer({
      id: 'arc-lines', type: 'line', source: 'arcs',
      paint: {
        'line-color': GOLD,
        'line-width': ['interpolate', ['linear'], ['get', 'rank'], 1, 1.5, 4, 0.5],
        'line-opacity': ['interpolate', ['linear'], ['get', 'rank'], 1, 0.55, 4, 0.15],
        'line-dasharray': [4, 8],
      },
    });

    // Sonar rings — 3 layers
    for (let i = 1; i <= 3; i++) {
      map.addSource(`sonar-r${i}`, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: `sonar-ring-${i}`, type: 'line', source: `sonar-r${i}`,
        paint: {
          'line-color': GOLD,
          'line-width': 1.5,
          'line-opacity': 0,
          'line-blur': 1,
        },
      });
    }

    // Animate arc dash
    let step = 0;
    const animArcs = () => {
      step = (step + 0.05) % 12;
      if (map.getLayer('arc-lines')) {
        map.setPaintProperty('arc-lines', 'line-dasharray', [4, 8 - Math.sin(step) * 0.6]);
      }
      requestAnimationFrame(animArcs);
    };
    animArcs();
  }

  // ── FLY TO SITES when they arrive ────────────────────────────────────────
  // Derive center from actual site coordinates — guaranteed to be accurate.
  // Split into [sites, loaded] dependency so it fires when BOTH are ready.
  useEffect(() => {
    if (!mapRef.current || !loaded || sites.length === 0) return;
    const map = mapRef.current;

    // Compute tight bounding box from actual site coordinates
    const lats = sites.map(s => s.coordinates.lat);
    const lons = sites.map(s => s.coordinates.lon);
    const cLat = (Math.min(...lats) + Math.max(...lats)) / 2;
    const cLon = (Math.min(...lons) + Math.max(...lons)) / 2;

    // Choose zoom based on spread of sites
    const latSpread = Math.max(...lats) - Math.min(...lats);
    const lonSpread = Math.max(...lons) - Math.min(...lons);
    const spread = Math.max(latSpread, lonSpread);
    const targetZoom = spread < 0.5 ? 11 : spread < 1.5 ? 10 : spread < 3 ? 9 : 8;

    const t0 = setTimeout(() => {
      if (!mapRef.current) return;
      // Pull back from wherever we are
      map.easeTo({ zoom: 4, pitch: 0, bearing: 0, duration: 700 });
    }, 0);

    const t1 = setTimeout(() => {
      if (!mapRef.current) return;
      // Fly across sky to region — high pitch, dramatic bearing
      map.flyTo({
        center: [cLon, cLat],
        zoom: targetZoom - 1,
        pitch: 60,
        bearing: -30,
        duration: 2600,
        essential: true,
        easing: t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2,
      });
    }, 750);

    const t2 = setTimeout(() => {
      if (!mapRef.current) return;
      // Settle flat, land on exact center
      map.easeTo({
        center: [cLon, cLat],
        zoom: targetZoom,
        pitch: 0,
        bearing: 0,
        duration: 1800,
        easing: t => 1 - Math.pow(1-t, 3),
      });
    }, 3500);

    return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
  }, [sites, loaded]);

  // ── Dive on site select ───────────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !loaded || !selectedSite) return;
    const map = mapRef.current;
    const { lon, lat } = selectedSite.coordinates;

    // Fly directly to the exact coordinate — no guesswork
    map.flyTo({
      center: [lon, lat],
      zoom: 13,
      pitch: 55,
      bearing: -20,
      duration: 2000,
      essential: true,
      easing: t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2,
    });

    // Settle flat so markers are perfectly readable
    const t = setTimeout(() => {
      if (!mapRef.current) return;
      map.easeTo({
        pitch: 0, bearing: 0, zoom: 12.5,
        duration: 1600,
        easing: t => 1 - Math.pow(1-t, 3),
      });
    }, 2200);

    return () => clearTimeout(t);
  }, [selectedSite, loaded]);

  // ── Pitch-up when building (Phase 2+3) ───────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !loaded) return;
    if (isBuilding && selectedSite) {
      mapRef.current.easeTo({ pitch: 60, duration: 1200 });
    }
  }, [isBuilding]); // eslint-disable-line

  // ── Popup ─────────────────────────────────────────────────────────────────
  const showPopup = useCallback((map, site, lngLat) => {
    const MapLib = mapglRef.current;
    if (!MapLib) return;
    if (popupRef.current) popupRef.current.remove();

    const isTop = sitesRef.current.indexOf(site) === 0;
    const scoreColor = isTop ? GOLD : 'rgba(234,234,234,0.65)';

    const popup = new MapLib.Popup({
      closeButton: false, closeOnClick: false, offset: 30, maxWidth: '260px',
    }).setLngLat(lngLat).setHTML(`
      <div style="
        background:rgba(5,5,7,0.97);
        border:1px solid rgba(255,255,255,0.07);
        border-radius:4px;padding:16px 18px;
        font-family:'JetBrains Mono',monospace;
        box-shadow:0 20px 60px rgba(0,0,0,0.9),0 0 0 0.5px rgba(255,255,255,0.04);
        min-width:210px;
      ">
        <div style="font-family:'Playfair Display',serif;font-size:14px;font-weight:700;
                    color:#EAEAEA;margin-bottom:6px;letter-spacing:-0.01em;line-height:1.3;">
          ${site.name}
        </div>
        <div style="font-size:9px;color:rgba(255,255,255,0.28);margin-bottom:14px;letter-spacing:0.05em;">
          ${site.coordinates.lat.toFixed(4)}°N &nbsp; ${Math.abs(site.coordinates.lon).toFixed(4)}°W
        </div>
        <div style="display:flex;align-items:baseline;gap:5px;margin-bottom:12px;">
          <span style="font-size:26px;font-weight:700;color:${scoreColor};letter-spacing:-0.05em;line-height:1;">
            ${site.satellite_score}
          </span>
          <span style="font-size:9px;color:rgba(255,255,255,0.2);letter-spacing:0.08em;">/ 100</span>
        </div>
        <div style="font-size:9px;color:rgba(255,255,255,0.2);border-top:1px solid rgba(255,255,255,0.05);
                    padding-top:10px;display:flex;gap:12px;">
          ${site.solar_irradiance ? `<span>${site.solar_irradiance} kWh/m²</span>` : ''}
          ${site.slope ? `<span>${site.slope}° slope</span>` : ''}
        </div>
      </div>
    `).addTo(map);

    popupRef.current = popup;
  }, []);

  // ── Markers + arcs + sonar ────────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !loaded || !mapglRef.current) return;
    const map   = mapRef.current;
    const MapLib = mapglRef.current;

    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Arcs
    const arcSrc = map.getSource('arcs');
    if (arcSrc) arcSrc.setData(makeArcGeoJSON(sites));

    // Sonar pulse — stop old, start new
    if (sonarStopRef.current) { sonarStopRef.current(); sonarStopRef.current = null; }
    // Clear ring sources
    for (let i = 1; i <= 3; i++) {
      const src = map.getSource(`sonar-r${i}`);
      if (src) src.setData({ type: 'FeatureCollection', features: [] });
      try { map.setPaintProperty(`sonar-ring-${i}`, 'line-opacity', 0); } catch (_) {}
    }
    if (selectedSite) {
      const { lat, lon } = selectedSite.coordinates;
      sonarStopRef.current = startSonarPulse(map, lat, lon);
    }

    // HTML markers
    sites.forEach((site, i) => {
      const isSel = selectedSite?.id === site.id;
      const el = createMarkerElement(site, i, isSel);
      el.addEventListener('click', e => { e.stopPropagation(); onSiteSelectRef.current(site, i); });
      el.addEventListener('mouseenter', () => showPopup(map, site, [site.coordinates.lon, site.coordinates.lat]));
      el.addEventListener('mouseleave', () => {
        if (popupRef.current) { popupRef.current.remove(); popupRef.current = null; }
      });
      // anchor: 'center'      → MapLibre applies translate(-50%,-50%) + coord translate
      // pitchAlignment: 'map' → marker tilts with map during 3D pitch (no drift)
      // rotationAlignment: 'map' → marker rotates with bearing
      // Do NOT touch el.style.transform after this — MapLibre owns it
      const m = new MapLib.Marker({
        element: el,
        anchor: 'center',
        pitchAlignment: 'map',
        rotationAlignment: 'map',
      })
        .setLngLat([site.coordinates.lon, site.coordinates.lat])
        .addTo(map);
      markersRef.current.push(m);
    });

  }, [sites, selectedSite, loaded, showPopup]);

  // ── Arc toggle ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !loaded) return;
    ['arc-lines', 'arc-glow'].forEach(id => {
      if (mapRef.current.getLayer(id)) {
        mapRef.current.setLayoutProperty(id, 'visibility', showArcs ? 'visible' : 'none');
      }
    });
  }, [showArcs, loaded]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: '#050507' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {mapError && <FallbackMap sites={sites} selectedSite={selectedSite} onSiteSelect={onSiteSelect} />}

      {/* HUD — bottom right */}
      <AnimatePresence>
        {loaded && !mapError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            style={{ position: 'absolute', bottom: 18, right: 18, display: 'flex', gap: 10, alignItems: 'center' }}
          >
            {[
              { label: 'ARCS', active: showArcs, onClick: () => setShowArcs(p => !p) },
              {
                label: '3D',
                active: Number(mapMeta.pitch) > 5,
                onClick: () => {
                  if (!mapRef.current) return;
                  const p = mapRef.current.getPitch();
                  mapRef.current.easeTo({ pitch: p > 5 ? 0 : 55, bearing: p > 5 ? 0 : -20, duration: 1400 });
                },
              },
            ].map(btn => (
              <button
                key={btn.label}
                onClick={btn.onClick}
                style={{
                  padding: '4px 10px',
                  background: 'transparent',
                  border: `1px solid ${btn.active ? 'rgba(200,169,110,0.3)' : 'rgba(255,255,255,0.07)'}`,
                  borderRadius: 3,
                  color: btn.active ? GOLD : 'rgba(255,255,255,0.2)',
                  fontSize: 9, fontFamily: 'var(--font-mono)',
                  cursor: 'pointer', letterSpacing: '0.08em',
                  transition: 'all 0.2s',
                }}
              >
                {btn.label}
              </button>
            ))}
            <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.12)', letterSpacing: '0.05em' }}>
              z{mapMeta.zoom} · {mapMeta.pitch}° · {mapMeta.bearing}°
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Site count — bottom left */}
      <AnimatePresence>
        {sites.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            style={{ position: 'absolute', bottom: 18, left: 18, display: 'flex', alignItems: 'center', gap: 10 }}
          >
            <motion.div
              animate={{ opacity: [0.35, 1, 0.35] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              style={{ width: 5, height: 5, borderRadius: '50%', background: GOLD, boxShadow: `0 0 8px ${GOLD_GLOW}` }}
            />
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.06em' }}>
              {sites.length} SITES SCORED
              {selectedSite && (
                <span style={{ color: 'rgba(255,255,255,0.55)', marginLeft: 12 }}>
                  {selectedSite.name}
                </span>
              )}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {sites.length === 0 && !mapError && loaded && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          style={{
            position: 'absolute', bottom: 22, left: '50%', transform: 'translateX(-50%)',
            fontSize: 9, fontFamily: 'var(--font-mono)',
            color: 'rgba(255,255,255,0.12)', letterSpacing: '0.12em', whiteSpace: 'nowrap',
          }}
        >
          AWAITING QUERY
        </motion.div>
      )}
    </div>
  );
}

// ── Fallback SVG ──────────────────────────────────────────────────────────────
function FallbackMap({ sites, selectedSite, onSiteSelect }) {
  const W = 800, H = 520;
  const proj = (lat, lon) => ({
    x: Math.max(0, Math.min(W, ((lon + 125) / 60) * W)),
    y: Math.max(0, Math.min(H, ((50 - lat) / 25) * H)),
  });
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#050507', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '100%' }}>
        {Array.from({ length: 14 }).map((_, i) => (
          <line key={`v${i}`} x1={(i/13)*W} y1={0} x2={(i/13)*W} y2={H} stroke="rgba(255,255,255,0.025)" strokeWidth={1}/>
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`h${i}`} x1={0} y1={(i/8)*H} x2={W} y2={(i/8)*H} stroke="rgba(255,255,255,0.025)" strokeWidth={1}/>
        ))}
        {sites.length >= 2 && sites.slice(1,5).map((s, i) => {
          const f = proj(sites[0].coordinates.lat, sites[0].coordinates.lon);
          const t = proj(s.coordinates.lat, s.coordinates.lon);
          return (
            <path key={i} d={`M${f.x} ${f.y} Q${(f.x+t.x)/2} ${Math.min(f.y,t.y)-28} ${t.x} ${t.y}`}
              fill="none" stroke={GOLD} strokeWidth={0.8} strokeOpacity={0.2} strokeDasharray="4 8">
              <animate attributeName="stroke-dashoffset" from="0" to="24" dur="3s" repeatCount="indefinite"/>
            </path>
          );
        })}
        {sites.map((site, i) => {
          const { x, y } = proj(site.coordinates.lat, site.coordinates.lon);
          const isTop = i === 0;
          const sel = selectedSite?.id === site.id;
          const c = isTop || sel ? GOLD : 'rgba(234,234,234,0.35)';
          const r = sel ? 20 : 16;
          return (
            <g key={site.id} onClick={() => onSiteSelect(site, i)} style={{ cursor: 'pointer' }}>
              {(isTop || sel) && [0, 1].map(j => (
                <circle key={j} cx={x} cy={y} r={r} fill="none" stroke={GOLD} strokeWidth={0.8} opacity="0">
                  <animate attributeName="r" values={`${r};${r+24}`} dur="3s" repeatCount="indefinite" begin={`${j*1.5}s`}/>
                  <animate attributeName="opacity" values="0.6;0" dur="3s" repeatCount="indefinite" begin={`${j*1.5}s`}/>
                </circle>
              ))}
              <circle cx={x} cy={y} r={r} fill="rgba(5,5,7,0.92)" stroke={c} strokeWidth={sel ? 1.5 : 0.8}/>
              <text x={x} y={y+5} textAnchor="middle" fill={c}
                fontSize={sel ? 13 : 11} fontWeight={700} fontFamily="'JetBrains Mono',monospace">
                {site.satellite_score}
              </text>
            </g>
          );
        })}
        {!sites.length && (
          <text x={W/2} y={H/2} textAnchor="middle" fill="rgba(255,255,255,0.07)"
            fontSize={10} fontFamily="'JetBrains Mono',monospace" letterSpacing="0.12em">
            AWAITING QUERY
          </text>
        )}
      </svg>
    </div>
  );
}
