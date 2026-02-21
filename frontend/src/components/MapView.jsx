import React, { useEffect, useRef, useState } from 'react';
import { getScoreColor } from '../utils/api';

// MapLibre GL — uses OpenFreeMap for free tiles
export default function MapView({ sites, selectedSite, onSiteSelect, params }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initMap = async () => {
      try {
        const maplibregl = await import('maplibre-gl');
        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: 'https://tiles.openfreemap.org/styles/liberty',
          center: [-100.5, 35.5],
          zoom: 5,
          attributionControl: false,
        });

        map.on('load', () => {
          setMapLoaded(true);
          mapRef.current = map;
        });

        map.on('error', () => {
          // Fallback to dark style
          map.setStyle({
            version: 8,
            sources: {},
            layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#0a0f0d' } }],
          });
          setMapLoaded(true);
          setMapError(true);
          mapRef.current = map;
        });

        return () => map.remove();
      } catch (err) {
        setMapError(true);
        setMapLoaded(true);
      }
    };

    initMap();
  }, []);

  // Fly to region when params change
  useEffect(() => {
    if (!mapRef.current || !params?.bbox) return;
    const { north, south, east, west } = params.bbox;
    const centerLat = (north + south) / 2;
    const centerLon = (east + west) / 2;

    mapRef.current.flyTo({
      center: [centerLon, centerLat],
      zoom: 8.5,
      duration: 1500,
      essential: true,
    });
  }, [params]);

  // Add/update markers when sites change
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;

    const updateMarkers = async () => {
      try {
        const maplibregl = await import('maplibre-gl');

        // Remove old markers
        markersRef.current.forEach(m => m.remove());
        markersRef.current = [];

        sites.forEach((site, i) => {
          const scoreColor = getScoreColor(site.satellite_score);
          const isSelected = selectedSite?.id === site.id;

          // Create marker element
          const el = document.createElement('div');
          el.style.cssText = `
            width: ${isSelected ? 48 : 36}px;
            height: ${isSelected ? 48 : 36}px;
            border-radius: 50%;
            background: ${scoreColor}22;
            border: 2px solid ${scoreColor};
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: ${isSelected ? 14 : 12}px;
            font-weight: 800;
            color: ${scoreColor};
            font-family: 'JetBrains Mono', monospace;
            box-shadow: 0 0 ${isSelected ? 20 : 10}px ${scoreColor}55;
            transition: all 0.3s;
            animation: pulse-green 2s infinite;
          `;
          el.textContent = site.satellite_score;

          // Popup
          const popup = new maplibregl.Popup({
            closeButton: false,
            closeOnClick: false,
            offset: 25,
            className: 'terralink-popup',
          }).setHTML(`
            <div style="
              background: #141f17;
              border: 1px solid rgba(26, 122, 58, 0.3);
              border-radius: 8px;
              padding: 10px 12px;
              color: #f0fdf4;
              font-family: Inter, sans-serif;
              min-width: 180px;
            ">
              <div style="font-weight: 700; font-size: 13px; margin-bottom: 4px;">${site.name}</div>
              <div style="font-size: 11px; color: #6b7280; margin-bottom: 6px;">
                ${site.coordinates.lat.toFixed(3)}°N, ${Math.abs(site.coordinates.lon).toFixed(3)}°W
              </div>
              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                <span style="background: ${scoreColor}22; border: 1px solid ${scoreColor}44; color: ${scoreColor}; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700;">
                  Score: ${site.satellite_score}
                </span>
                <span style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #d1fae5; padding: 2px 8px; border-radius: 4px; font-size: 11px;">
                  ☀️ ${site.solar_irradiance} kWh/m²
                </span>
              </div>
            </div>
          `);

          const marker = new maplibregl.Marker({ element: el })
            .setLngLat([site.coordinates.lon, site.coordinates.lat])
            .setPopup(popup)
            .addTo(mapRef.current);

          el.addEventListener('click', (e) => {
            e.stopPropagation();
            onSiteSelect(site, i);
          });

          el.addEventListener('mouseenter', () => popup.addTo(mapRef.current));
          el.addEventListener('mouseleave', () => popup.remove());

          markersRef.current.push(marker);
        });
      } catch (err) {
        console.warn('Map markers error:', err);
      }
    };

    updateMarkers();
  }, [sites, selectedSite, mapLoaded, onSiteSelect]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Fallback canvas when no tiles */}
      {mapError && (
        <FallbackMap sites={sites} selectedSite={selectedSite} onSiteSelect={onSiteSelect} />
      )}

      {/* Map overlay info */}
      {sites.length > 0 && (
        <div style={{
          position: 'absolute',
          bottom: 16,
          left: 16,
          padding: '8px 12px',
          background: 'rgba(10, 15, 13, 0.85)',
          backdropFilter: 'blur(8px)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          fontSize: 11,
          color: 'var(--text-secondary)',
        }}>
          <span style={{ color: 'var(--green-400)', fontWeight: 700 }}>{sites.length}</span> sites scored
          {selectedSite && (
            <span style={{ marginLeft: 8, color: 'var(--text-dim)' }}>
              · Selected: <span style={{ color: 'var(--text-primary)' }}>{selectedSite.name}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// Simple SVG fallback map when MapLibre fails
function FallbackMap({ sites, selectedSite, onSiteSelect }) {
  const WIDTH = 800;
  const HEIGHT = 600;

  // Map lat/lon to SVG coordinates (rough US projection)
  const project = (lat, lon) => {
    const x = ((lon + 125) / 60) * WIDTH;
    const y = ((50 - lat) / 25) * HEIGHT;
    return { x: Math.max(0, Math.min(WIDTH, x)), y: Math.max(0, Math.min(HEIGHT, y)) };
  };

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      background: 'var(--bg-base)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    }}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Grid */}
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={`v${i}`}
            x1={(i / 11) * WIDTH} y1={0}
            x2={(i / 11) * WIDTH} y2={HEIGHT}
            stroke="rgba(26,122,58,0.08)" strokeWidth={1}
          />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <line
            key={`h${i}`}
            x1={0} y1={(i / 7) * HEIGHT}
            x2={WIDTH} y2={(i / 7) * HEIGHT}
            stroke="rgba(26,122,58,0.08)" strokeWidth={1}
          />
        ))}

        {/* Center label */}
        {sites.length === 0 && (
          <text x={WIDTH / 2} y={HEIGHT / 2} textAnchor="middle" fill="rgba(107,114,128,0.5)" fontSize={16}>
            Enter a query to discover sites
          </text>
        )}

        {/* Site markers */}
        {sites.map((site, i) => {
          const { x, y } = project(site.coordinates.lat, site.coordinates.lon);
          const color = getScoreColor(site.satellite_score);
          const isSelected = selectedSite?.id === site.id;
          const r = isSelected ? 22 : 16;

          return (
            <g key={site.id} onClick={() => onSiteSelect(site, i)} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={r + 4} fill={`${color}11`} stroke={`${color}33`} strokeWidth={1} />
              <circle cx={x} cy={y} r={r} fill={`${color}20`} stroke={color} strokeWidth={isSelected ? 2 : 1.5} />
              <text x={x} y={y + 5} textAnchor="middle" fill={color}
                fontSize={isSelected ? 13 : 11} fontWeight={700} fontFamily="monospace">
                {site.satellite_score}
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{
        position: 'absolute',
        top: 12,
        left: 12,
        padding: '4px 10px',
        background: 'rgba(10,15,13,0.8)',
        border: '1px solid var(--border)',
        borderRadius: 6,
        fontSize: 11,
        color: 'var(--text-dim)',
      }}>
        Interactive map (configure Mapbox token for satellite view)
      </div>
    </div>
  );
}
