import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getScoreColor } from '../utils/api';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || 'YOUR_MAPBOX_ACCESS_TOKEN';

// ── Helpers ────────────────────────────────────────────
function arcBetween(coord1, coord2, steps = 64) {
  const coords = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lng = coord1[0] + (coord2[0] - coord1[0]) * t;
    const lat = coord1[1] + (coord2[1] - coord1[1]) * t;
    const dist = Math.sqrt((coord2[0] - coord1[0]) ** 2 + (coord2[1] - coord1[1]) ** 2);
    const alt = Math.sin(Math.PI * t) * dist * 0.15;
    coords.push([lng, lat + alt]);
  }
  return coords;
}

function makeArcGeoJSON(sites) {
  if (sites.length < 2) return { type: 'FeatureCollection', features: [] };
  const features = [];
  const top = sites[0];
  for (let i = 1; i < Math.min(sites.length, 5); i++) {
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: arcBetween(
          [top.coordinates.lon, top.coordinates.lat],
          [sites[i].coordinates.lon, sites[i].coordinates.lat]
        ),
      },
      properties: {
        fromScore: top.satellite_score,
        toScore: sites[i].satellite_score,
        rank: i,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

// ── SVG icons for energy types and ranks ────────────────
function getMarkerIcon(site, color, size = 16) {
  const energy = (site.energy_type || '').toLowerCase();
  // Solar icon (sun with rays)
  if (energy === 'wind') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 3px ${color}40);">
      <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/>
      <path d="M9.6 4.6A2 2 0 1 1 11 8H2"/>
      <path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>
    </svg>`;
  }
  // Default: solar (sun)
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 3px ${color}40);">
    <circle cx="12" cy="12" r="4"/>
    <path d="M12 2v2"/>
    <path d="M12 20v2"/>
    <path d="m4.93 4.93 1.41 1.41"/>
    <path d="m17.66 17.66 1.41 1.41"/>
    <path d="M2 12h2"/>
    <path d="M20 12h2"/>
    <path d="m6.34 17.66-1.41 1.41"/>
    <path d="m19.07 4.93-1.41 1.41"/>
  </svg>`;
}

function getRankMedal(rank) {
  if (rank === 0) return `<svg width="10" height="10" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" stroke-width="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  if (rank === 1) return `<svg width="9" height="9" viewBox="0 0 24 24" fill="#c0c0c0" stroke="#c0c0c0" stroke-width="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  if (rank === 2) return `<svg width="9" height="9" viewBox="0 0 24 24" fill="#cd7f32" stroke="#cd7f32" stroke-width="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  return '';
}

// ── Create HTML marker element ──────────────────────────
function createMarkerElement(site, index, isSelected) {
  const score = site.satellite_score;
  const color = getScoreColor(score);
  const dropDelay = `${index * 0.15 + 0.2}s`;
  const pingDelay = `${index * 0.3}s`;

  // Color-specific glow
  const glowMap = {
    '#34d399': { bg: 'rgba(52,211,153,0.18)', glow: 'rgba(52,211,153,0.35)', glowOuter: 'rgba(52,211,153,0.12)', dim: 'rgba(52,211,153,0.25)' },
    '#60a5fa': { bg: 'rgba(96,165,250,0.18)', glow: 'rgba(96,165,250,0.35)', glowOuter: 'rgba(96,165,250,0.12)', dim: 'rgba(96,165,250,0.25)' },
    '#fbbf24': { bg: 'rgba(251,191,36,0.18)', glow: 'rgba(251,191,36,0.35)', glowOuter: 'rgba(251,191,36,0.12)', dim: 'rgba(251,191,36,0.25)' },
    '#f87171': { bg: 'rgba(248,113,113,0.18)', glow: 'rgba(248,113,113,0.35)', glowOuter: 'rgba(248,113,113,0.12)', dim: 'rgba(248,113,113,0.25)' },
  };
  const g = glowMap[color] || glowMap['#34d399'];
  const icon = getMarkerIcon(site, '#fff', 14);
  const medal = getRankMedal(index);
  const shortName = site.name.split(' ').slice(0, 3).join(' ');

  const el = document.createElement('div');
  el.className = `solarisq-marker${isSelected ? ' selected' : ''}`;
  el.style.cssText = `
    --marker-color: ${color};
    --marker-bg: ${g.bg};
    --marker-glow: ${g.glow};
    --marker-glow-outer: ${g.glowOuter};
    --marker-color-dim: ${g.dim};
    --drop-delay: ${dropDelay};
    --ping-delay: ${pingDelay};
  `;

  el.innerHTML = `
    <div class="solarisq-marker-halo"></div>
    <div class="solarisq-marker-inner">
      <div style="display:flex;flex-direction:column;align-items:center;gap:1px;">
        ${icon}
        <span class="solarisq-marker-score" style="font-size:13px;">${score}</span>
      </div>
    </div>
    ${isSelected ? '<div class="solarisq-marker-orbit"></div>' : ''}
    <div class="solarisq-marker-rank">${medal} #${index + 1} ${shortName}</div>
  `;

  return el;
}

// ── Component ──────────────────────────────────────────
export default function MapView({ sites, selectedSite, onSiteSelect, params }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const mapboxglRef = useRef(null);
  const popupRef = useRef(null);
  const markersRef = useRef([]);
  const [loaded, setLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showArcs, setShowArcs] = useState(true);
  const [mapMeta, setMapMeta] = useState({ zoom: 5, bearing: 0, pitch: 0, center: [-100.5, 35.5] });

  // Stable refs
  const sitesRef = useRef(sites);
  sitesRef.current = sites;
  const onSiteSelectRef = useRef(onSiteSelect);
  onSiteSelectRef.current = onSiteSelect;

  // ── Initialize Map ───────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        const mapboxglModule = await import('mapbox-gl');
        const mapboxgl = mapboxglModule.default || mapboxglModule;
        if (cancelled) return;
        mapboxglRef.current = mapboxgl;
        mapboxgl.accessToken = MAPBOX_TOKEN;

        const map = new mapboxgl.Map({
          container: containerRef.current,
          style: 'mapbox://styles/mapbox/satellite-streets-v12',
          center: [-100.5, 35.5],
          zoom: 5,
          pitch: 0,
          bearing: 0,
          attributionControl: false,
          antialias: true,
          projection: 'globe',
        });

        map.on('style.load', () => {
          map.setFog({
            color: 'rgba(4, 8, 18, 0.9)',
            'high-color': 'rgba(16, 40, 68, 0.8)',
            'horizon-blend': 0.08,
            'space-color': '#040812',
            'star-intensity': 0.6,
          });

          if (!map.getSource('mapbox-dem')) {
            map.addSource('mapbox-dem', {
              type: 'raster-dem',
              url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
              tileSize: 512,
              maxzoom: 14,
            });
            map.setTerrain({ source: 'mapbox-dem', exaggeration: 1.5 });
          }

          if (!map.getLayer('sky')) {
            map.addLayer({
              id: 'sky',
              type: 'sky',
              paint: {
                'sky-type': 'atmosphere',
                'sky-atmosphere-sun': [0.0, 90.0],
                'sky-atmosphere-sun-intensity': 5,
                'sky-atmosphere-color': 'rgba(16, 40, 68, 1)',
              },
            });
          }
        });

        map.on('load', () => {
          if (cancelled) return;
          mapRef.current = map;
          setLoaded(true);
          setupArcLayers(map);
        });

        map.on('error', (e) => {
          const status = e?.error?.status;
          if (status === 401 || status === 403) {
            setMapError(true);
            setLoaded(true);
          }
        });

        map.on('move', () => {
          const c = map.getCenter();
          setMapMeta({
            zoom: map.getZoom().toFixed(1),
            bearing: map.getBearing().toFixed(0),
            pitch: map.getPitch().toFixed(0),
            center: [c.lng.toFixed(3), c.lat.toFixed(3)],
          });
        });

        setTimeout(() => {
          if (!mapRef.current) {
            setMapError(true);
            setLoaded(true);
          }
        }, 12000);
      } catch {
        setMapError(true);
        setLoaded(true);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // ── Setup arc layers (GL native — arcs only) ────────
  function setupArcLayers(map) {
    map.addSource('arcs', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    // Heatmap source (reuse sites geojson)
    map.addSource('sites-heat-src', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.addLayer({
      id: 'sites-heat',
      type: 'heatmap',
      source: 'sites-heat-src',
      paint: {
        'heatmap-weight': ['interpolate', ['linear'], ['get', 'score'], 40, 0, 100, 1],
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 5, 1, 12, 3],
        'heatmap-color': [
          'interpolate', ['linear'], ['heatmap-density'],
          0, 'rgba(0,0,0,0)',
          0.1, 'rgba(16,185,129,0.08)',
          0.3, 'rgba(52,211,153,0.2)',
          0.5, 'rgba(52,211,153,0.4)',
          0.7, 'rgba(110,231,183,0.6)',
          1, 'rgba(167,243,208,0.8)',
        ],
        'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 5, 30, 12, 60],
        'heatmap-opacity': 0.7,
      },
      layout: { visibility: 'none' },
    });

    // Arc glow (below lines)
    map.addLayer({
      id: 'arc-glow',
      type: 'line',
      source: 'arcs',
      paint: {
        'line-color': 'rgba(52,211,153,0.12)',
        'line-width': 10,
        'line-blur': 8,
      },
    });

    // Arc lines
    map.addLayer({
      id: 'arc-lines',
      type: 'line',
      source: 'arcs',
      paint: {
        'line-color': [
          'interpolate', ['linear'], ['get', 'rank'],
          1, 'rgba(52,211,153,0.6)',
          4, 'rgba(52,211,153,0.2)',
        ],
        'line-width': [
          'interpolate', ['linear'], ['get', 'rank'],
          1, 2.5,
          4, 1,
        ],
        'line-dasharray': [2, 4],
      },
    });

    // Animate arc dashes
    let arcStep = 0;
    function animateArcs() {
      arcStep = (arcStep + 0.15) % 6;
      if (map.getLayer('arc-lines')) {
        map.setPaintProperty('arc-lines', 'line-dasharray', [2, 4 - Math.sin(arcStep) * 0.5]);
      }
      requestAnimationFrame(animateArcs);
    }
    animateArcs();
  }

  // ── Popup ──────────────────────────────────────────
  const showPopup = useCallback((map, site, lngLat) => {
    if (!mapboxglRef.current) return;
    if (popupRef.current) popupRef.current.remove();

    const scoreColor = getScoreColor(site.satellite_score);
    const popup = new mapboxglRef.current.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 35,
      className: 'solarisq-popup',
      maxWidth: '280px',
    }).setLngLat(lngLat).setHTML(`
      <div style="
        background: rgba(4, 8, 18, 0.94);
        backdrop-filter: blur(24px) saturate(1.6);
        -webkit-backdrop-filter: blur(24px) saturate(1.6);
        border: 1px solid ${scoreColor}25;
        border-radius: 16px;
        padding: 16px 18px;
        color: #f0fdf4;
        font-family: Inter, -apple-system, sans-serif;
        min-width: 230px;
        box-shadow: 0 16px 48px rgba(0,0,0,0.6), 0 0 40px ${scoreColor}08, inset 0 1px 0 rgba(255,255,255,0.05);
      ">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
          <div>
            <div style="font-weight: 800; font-size: 14px; letter-spacing: -0.02em; line-height: 1.3;">${site.name}</div>
            <div style="font-size: 10px; color: #6b7280; margin-top: 3px; font-family: 'JetBrains Mono', monospace;">
              ${site.coordinates.lat.toFixed(4)}°N, ${Math.abs(site.coordinates.lon).toFixed(4)}°W
            </div>
          </div>
          <div style="
            width: 42px; height: 42px; border-radius: 50%;
            background: ${scoreColor}15;
            border: 2px solid ${scoreColor};
            display: flex; align-items: center; justify-content: center;
            font-size: 16px; font-weight: 900; color: ${scoreColor};
            font-family: 'JetBrains Mono', monospace;
            box-shadow: 0 0 16px ${scoreColor}30;
          ">${site.satellite_score}</div>
        </div>
        <div style="display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 10px;">
          ${site.solar_irradiance ? `<span style="background: rgba(251,191,36,0.08); border: 1px solid rgba(251,191,36,0.2); color: #fbbf24; padding: 3px 10px; border-radius: 8px; font-size: 10px; font-weight: 600;">
            ${site.solar_irradiance} kWh/m²
          </span>` : ''}
          ${site.slope ? `<span style="background: rgba(96,165,250,0.08); border: 1px solid rgba(96,165,250,0.2); color: #60a5fa; padding: 3px 10px; border-radius: 8px; font-size: 10px;">
            ${site.slope}° slope
          </span>` : ''}
          ${site.land_cover ? `<span style="background: rgba(52,211,153,0.08); border: 1px solid rgba(52,211,153,0.2); color: #34d399; padding: 3px 10px; border-radius: 8px; font-size: 10px;">
            ${site.land_cover.split('/')[0].trim()}
          </span>` : ''}
        </div>
        <div style="font-size: 10px; color: #4b5563; display: flex; align-items: center; gap: 5px; border-top: 1px solid rgba(255,255,255,0.04); padding-top: 8px;">
          <span style="color: ${scoreColor};">&#9654;</span> Click to build investor packet
        </div>
      </div>
    `).addTo(map);

    popupRef.current = popup;
  }, []);

  // ── Fly to region ──────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !params?.bbox) return;
    const map = mapRef.current;
    const { north, south, east, west } = params.bbox;
    const centerLat = (north + south) / 2;
    const centerLon = (east + west) / 2;

    // Stage 1: Cinematic swoop
    map.flyTo({
      center: [centerLon, centerLat],
      zoom: 9.5,
      pitch: 65,
      bearing: -35,
      duration: 3500,
      essential: true,
      curve: 1.6,
    });

    // Stage 2: Orbit
    setTimeout(() => {
      if (!mapRef.current) return;
      map.easeTo({
        pitch: 50,
        bearing: 15,
        zoom: 10.2,
        duration: 2500,
        easing: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
      });
    }, 3700);

    // Stage 3: Settle flat
    setTimeout(() => {
      if (!mapRef.current) return;
      map.easeTo({
        pitch: 0,
        bearing: 0,
        zoom: 10.5,
        duration: 2000,
        easing: t => 1 - Math.pow(1 - t, 3),
      });
    }, 6500);
  }, [params]);

  // ── Update markers (HTML markers) ───────────────────
  useEffect(() => {
    if (!mapRef.current || !loaded || !mapboxglRef.current) return;
    const map = mapRef.current;
    const mapboxgl = mapboxglRef.current;

    // Remove old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Update heatmap data
    const heatSrc = map.getSource('sites-heat-src');
    if (heatSrc) {
      heatSrc.setData({
        type: 'FeatureCollection',
        features: sites.map((site, i) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [site.coordinates.lon, site.coordinates.lat] },
          properties: { score: site.satellite_score, index: i },
        })),
      });
    }

    // Update arcs
    const arcSrc = map.getSource('arcs');
    if (arcSrc) arcSrc.setData(makeArcGeoJSON(sites));

    // Create HTML markers for each site
    sites.forEach((site, i) => {
      const isSelected = selectedSite?.id === site.id;
      const el = createMarkerElement(site, i, isSelected);

      // Click handler
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSiteSelectRef.current(site, i);
      });

      // Hover popup
      el.addEventListener('mouseenter', () => {
        showPopup(map, site, [site.coordinates.lon, site.coordinates.lat]);
      });
      el.addEventListener('mouseleave', () => {
        if (popupRef.current) {
          popupRef.current.remove();
          popupRef.current = null;
        }
      });

      const marker = new mapboxgl.Marker({
        element: el,
        anchor: 'center',
      })
        .setLngLat([site.coordinates.lon, site.coordinates.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });

    // Fly to selected site
    if (selectedSite) {
      map.flyTo({
        center: [selectedSite.coordinates.lon, selectedSite.coordinates.lat],
        zoom: Math.max(map.getZoom(), 12),
        pitch: 50,
        bearing: map.getBearing() - 10,
        duration: 1800,
        essential: true,
        curve: 1.2,
      });
      setTimeout(() => {
        if (!mapRef.current) return;
        map.easeTo({
          pitch: 0,
          bearing: 0,
          duration: 1200,
          easing: t => 1 - Math.pow(1 - t, 3),
        });
      }, 2000);
    }
  }, [sites, selectedSite, loaded, showPopup]);

  // ── Toggle heatmap ─────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !loaded) return;
    const map = mapRef.current;
    if (map.getLayer('sites-heat')) {
      map.setLayoutProperty('sites-heat', 'visibility', showHeatmap ? 'visible' : 'none');
    }
  }, [showHeatmap, loaded]);

  // ── Toggle arcs ────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !loaded) return;
    const map = mapRef.current;
    ['arc-lines', 'arc-glow'].forEach(layer => {
      if (map.getLayer(layer)) {
        map.setLayoutProperty(layer, 'visibility', showArcs ? 'visible' : 'none');
      }
    });
  }, [showArcs, loaded]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: '#040812' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* Fallback */}
      {mapError && (
        <FallbackMap sites={sites} selectedSite={selectedSite} onSiteSelect={onSiteSelect} />
      )}

      {/* ── Map Controls HUD ── */}
      <AnimatePresence>
        {loaded && !mapError && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <MapToggle
              label="Heat"
              active={showHeatmap}
              onClick={() => setShowHeatmap(p => !p)}
              icon={<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>}
            />
            <MapToggle
              label="Arcs"
              active={showArcs}
              onClick={() => setShowArcs(p => !p)}
              icon={<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 12c0 6-4.39 10-9.806 10C7.792 22 4.24 19.665 3 16"/><path d="M2 12C2 6.477 6.477 2 12 2c3.504 0 6.583 1.8 8.387 4.523"/></svg>}
            />
            <MapToggle
              label="3D"
              active={Number(mapMeta.pitch) > 0}
              onClick={() => {
                if (!mapRef.current) return;
                const current = mapRef.current.getPitch();
                mapRef.current.easeTo({
                  pitch: current > 10 ? 0 : 55,
                  bearing: current > 10 ? 0 : -15,
                  duration: 1000,
                  easing: t => 1 - Math.pow(1 - t, 3),
                });
              }}
              icon={<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3L2 12l10 9 10-9z"/><path d="M2 12l10 9"/><path d="M12 21l10-9"/></svg>}
            />
            <MapToggle
              label="Orbit"
              active={false}
              onClick={() => {
                if (!mapRef.current) return;
                const map = mapRef.current;
                const currentBearing = map.getBearing();
                map.easeTo({
                  bearing: currentBearing + 90,
                  pitch: 50,
                  duration: 3000,
                  easing: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
                });
              }}
              icon={<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.5 2v6h-6"/><path d="M21.34 15.57a10 10 0 1 1-.57-8.38"/></svg>}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Bottom HUD ── */}
      <AnimatePresence>
        {sites.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute',
              bottom: 16,
              left: 16,
              right: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              pointerEvents: 'none',
            }}
          >
            {/* Site counter */}
            <div style={{
              padding: '10px 16px',
              background: 'rgba(4, 8, 18, 0.88)',
              backdropFilter: 'blur(24px) saturate(1.5)',
              WebkitBackdropFilter: 'blur(24px) saturate(1.5)',
              border: '1px solid rgba(52, 211, 153, 0.12)',
              borderRadius: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.03)',
              pointerEvents: 'auto',
            }}>
              <motion.div
                animate={{ scale: [1, 1.25, 1], opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#34d399',
                  boxShadow: '0 0 8px rgba(52,211,153,0.6)',
                }}
              />
              <span style={{ fontSize: 12, color: '#d1fae5' }}>
                <span style={{ color: '#34d399', fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", fontSize: 14 }}>
                  {sites.length}
                </span>
                <span style={{ color: '#6b7280', marginLeft: 4 }}>sites scored</span>
              </span>
              {selectedSite && (
                <span style={{
                  borderLeft: '1px solid rgba(52,211,153,0.15)',
                  paddingLeft: 10,
                  fontSize: 11,
                  color: '#d1fae5',
                  fontWeight: 600,
                }}>
                  {selectedSite.name}
                </span>
              )}
            </div>

            {/* Camera info */}
            <div style={{
              padding: '6px 12px',
              background: 'rgba(4, 8, 18, 0.7)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 10,
              fontSize: 9,
              fontFamily: "'JetBrains Mono', monospace",
              color: 'rgba(107,114,128,0.7)',
              display: 'flex',
              gap: 10,
              letterSpacing: '0.02em',
              pointerEvents: 'auto',
            }}>
              <span>z{mapMeta.zoom}</span>
              <span>{mapMeta.pitch}°</span>
              <span>{mapMeta.center[1]}°N</span>
              <span>{Math.abs(mapMeta.center[0])}°W</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {sites.length === 0 && !mapError && loaded && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          style={{
            position: 'absolute',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 20px',
            background: 'rgba(4, 8, 18, 0.8)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid rgba(52,211,153,0.08)',
            borderRadius: 12,
            fontSize: 11,
            color: '#6b7280',
            whiteSpace: 'nowrap',
            letterSpacing: '0.01em',
          }}
        >
          Enter a query to discover renewable energy sites
        </motion.div>
      )}
    </div>
  );
}

// ── Map Toggle Button ────────────────────────────────
function MapToggle({ label, active, onClick, icon }) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '7px 12px',
        background: active ? 'rgba(52,211,153,0.12)' : 'rgba(4, 8, 18, 0.8)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: `1px solid ${active ? 'rgba(52,211,153,0.3)' : 'rgba(255,255,255,0.08)'}`,
        borderRadius: 10,
        color: active ? '#34d399' : '#6b7280',
        fontSize: 10,
        fontWeight: 600,
        fontFamily: 'Inter, -apple-system, sans-serif',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        letterSpacing: '0.02em',
        boxShadow: active ? '0 0 12px rgba(52,211,153,0.08)' : 'none',
      }}
    >
      {icon}
      {label}
    </motion.button>
  );
}

// ── Fallback SVG Map ─────────────────────────────────
function FallbackMap({ sites, selectedSite, onSiteSelect }) {
  const W = 800, H = 600;
  const proj = (lat, lon) => ({
    x: Math.max(0, Math.min(W, ((lon + 125) / 60) * W)),
    y: Math.max(0, Math.min(H, ((50 - lat) / 25) * H)),
  });

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      background: '#040812',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(ellipse 60% 40% at 30% 50%, rgba(16, 185, 129, 0.04) 0%, transparent 50%), ' +
          'radial-gradient(ellipse 40% 30% at 70% 40%, rgba(59, 130, 246, 0.03) 0%, transparent 50%)',
        pointerEvents: 'none',
      }} />
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '100%', position: 'relative', zIndex: 1 }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`v${i}`} x1={(i / 11) * W} y1={0} x2={(i / 11) * W} y2={H}
            stroke="rgba(52,211,153,0.04)" strokeWidth={1} />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`h${i}`} x1={0} y1={(i / 7) * H} x2={W} y2={(i / 7) * H}
            stroke="rgba(52,211,153,0.04)" strokeWidth={1} />
        ))}
        {sites.length === 0 && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fill="rgba(107,114,128,0.3)" fontSize={14} fontFamily="Inter, sans-serif">
            Enter a query to discover sites
          </text>
        )}
        <defs>
          <filter id="glow">
            <feGaussianBlur in="SourceAlpha" stdDeviation="6" />
            <feFlood floodOpacity="0.3" />
            <feComposite operator="in" in2="SourceAlpha" />
            <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          {/* Animated pulse for SVG markers */}
          {sites.map((site, i) => {
            const color = getScoreColor(site.satellite_score);
            return (
              <radialGradient key={`grad-${i}`} id={`site-grad-${i}`}>
                <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </radialGradient>
            );
          })}
        </defs>

        {/* Arc lines between top site and others */}
        {sites.length >= 2 && sites.slice(1, 5).map((site, i) => {
          const from = proj(sites[0].coordinates.lat, sites[0].coordinates.lon);
          const to = proj(site.coordinates.lat, site.coordinates.lon);
          const midX = (from.x + to.x) / 2;
          const midY = Math.min(from.y, to.y) - 40;
          return (
            <path
              key={`arc-${i}`}
              d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
              fill="none"
              stroke="rgba(52,211,153,0.15)"
              strokeWidth={1.5}
              strokeDasharray="4 6"
            >
              <animate attributeName="stroke-dashoffset" from="0" to="20" dur="2s" repeatCount="indefinite" />
            </path>
          );
        })}

        {sites.map((site, i) => {
          const { x, y } = proj(site.coordinates.lat, site.coordinates.lon);
          const color = getScoreColor(site.satellite_score);
          const sel = selectedSite?.id === site.id;
          const r = sel ? 24 : 18;
          return (
            <g key={site.id} onClick={() => onSiteSelect(site, i)} style={{ cursor: 'pointer' }}>
              {/* Outer halo */}
              <circle cx={x} cy={y} r={r + 20} fill={`url(#site-grad-${i})`}>
                <animate attributeName="r" values={`${r + 16};${r + 28};${r + 16}`} dur="3s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.6;0.2;0.6" dur="3s" repeatCount="indefinite" />
              </circle>

              {/* Pulse ring */}
              <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={1.5} opacity="0">
                <animate attributeName="r" values={`${r};${r + 15}`} dur="1.5s" repeatCount="indefinite" begin={`${i * 0.2}s`} />
                <animate attributeName="opacity" values="0.6;0" dur="1.5s" repeatCount="indefinite" begin={`${i * 0.2}s`} />
              </circle>

              {/* Main circle */}
              <circle
                cx={x} cy={y} r={r}
                fill={`${color}20`}
                stroke={color}
                strokeWidth={sel ? 3.5 : 2.5}
                filter="url(#glow)"
              >
                <animate attributeName="r" values={`${r - 1};${r + 1};${r - 1}`} dur="4s" repeatCount="indefinite" begin={`${i * 0.3}s`} />
              </circle>

              {/* Score number */}
              <text x={x} y={y + 5} textAnchor="middle" fill="#fff"
                fontSize={sel ? 15 : 13} fontWeight={800} fontFamily="'JetBrains Mono', monospace"
                style={{ textShadow: `0 1px 4px rgba(0,0,0,0.7)` }}
              >
                {site.satellite_score}
              </text>

              {/* Rank label */}
              <text x={x} y={y + r + 14} textAnchor="middle" fill={color}
                fontSize={8} fontWeight={700} fontFamily="'JetBrains Mono', monospace"
                opacity={0.8}
              >
                #{i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{
        position: 'absolute',
        top: 12,
        left: 12,
        padding: '5px 10px',
        background: 'rgba(4, 8, 18, 0.8)',
        backdropFilter: 'blur(8px)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 8,
        fontSize: 10,
        color: '#4b5563',
      }}>
        Fallback view — Mapbox token required
      </div>
    </div>
  );
}
