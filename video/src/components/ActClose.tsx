/**
 * CLOSE — 2:15–2:30 (600 frames)
 *
 * The mic drop. Minimal math. One Wasserstein equation. One brand line.
 *
 * Timeline:
 *  0–4s   Black. Wasserstein distance formula types in (LaTeX-style in SVG).
 *  4–8s   The formula resolves to a single glowing point — the winning site.
 *  8–13s  Typography stamps: "10 Agents." "1 Perfect Asset."
 *  13–17s arcline logotype fades in, large.
 *  17–20s Slow breathe. Hold.
 */
import React from "react";
import {
  AbsoluteFill, useCurrentFrame, useVideoConfig,
  interpolate, spring,
} from "remotion";
import {
  COLOR_VOID, COLOR_GREEN, COLOR_WHITE, COLOR_AMBER, COLOR_GHOST,
  BRAND_NAME, G, W, A,
} from "../constants";

const MONO  = "JetBrains Mono, monospace";
const SERIF = "Playfair Display, Georgia, serif";

function ci(f: number, a: number, b: number, lo: number, hi: number) {
  return interpolate(f, [a, b], [lo, hi], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

// Wasserstein equation as SVG text, built up character by character
const EQ_PARTS = [
  { text: "W",         color: COLOR_WHITE,  bold: true,  size: 48 },
  { text: "₂",         color: W(0.5),       bold: false, size: 32 },
  { text: "(μ, ν)  =", color: W(0.6),       bold: false, size: 48 },
  { text: "  inf",     color: COLOR_GREEN,  bold: true,  size: 48 },
  { text: "γ",         color: COLOR_GREEN,  bold: false, size: 32 },
  { text: "  ∫∫",      color: W(0.7),       bold: false, size: 48 },
  { text: " ‖x − y‖",  color: COLOR_AMBER,  bold: true,  size: 48 },
  { text: " dγ",       color: W(0.6),       bold: false, size: 40 },
];

export const ActClose: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const cx = width / 2;
  const cy = height / 2;

  // Candidate site positions (5 sites → 1 winner)
  const SITES = [
    { x: cx - 200, y: cy - 120, label: "Site A" },
    { x: cx + 180, y: cy - 90,  label: "Site B" },
    { x: cx - 140, y: cy + 110, label: "Site C" },
    { x: cx + 220, y: cy + 100, label: "Site D" },
    { x: cx + 40,  y: cy - 150, label: "Site E" },
  ];
  const WINNER = { x: cx, y: cy }; // center = Wheeler County

  // Equation phases
  const eqOp    = ci(frame, fps * 0.5, fps * 2, 0, 1);
  const eqChars = Math.floor(ci(frame, fps * 1, fps * 3.5, 0, 80));

  // Flow lines from sites to winner
  const flowOp  = ci(frame, fps * 3.5, fps * 5, 0, 1);
  const flowProg = ci(frame, fps * 4, fps * 6, 0, 1);

  // Winner burst
  const burstSc = spring({ frame: frame - fps * 5.5, fps, config: { damping: 10, stiffness: 280 }, durationInFrames: fps });
  const burstOp = ci(frame, fps * 5.5, fps * 7, 0, 1);

  // Equation fade out as winner resolves
  const eqExit = 1 - ci(frame, fps * 5, fps * 6.5, 0, 1);

  // Stamp lines
  const stamp1Sc = spring({ frame: frame - fps * 7.5, fps, config: { damping: 10, stiffness: 300 }, durationInFrames: fps });
  const stamp1Op = ci(frame, fps * 7.5, fps * 8.5, 0, 1);
  const stamp2Sc = spring({ frame: frame - fps * 9.5, fps, config: { damping: 10, stiffness: 300 }, durationInFrames: fps });
  const stamp2Op = ci(frame, fps * 9.5, fps * 10.5, 0, 1);
  const stamp3Sc = spring({ frame: frame - fps * 11.5, fps, config: { damping: 10, stiffness: 300 }, durationInFrames: fps });
  const stamp3Op = ci(frame, fps * 11.5, fps * 12.5, 0, 1);

  // Brand reveal
  const brandOp = ci(frame, fps * 13, fps * 15, 0, 1);
  const brandSc = spring({ frame: frame - fps * 13, fps, config: { damping: 16, stiffness: 140 }, durationInFrames: fps * 2 });

  // Breathing glow
  const breathe = Math.sin(sec * 1.1) * 0.5 + 0.5;

  const showStamps = sec >= 7;
  const showFlow   = sec >= 3.5 && sec < 8;
  const showEq     = sec < 6.5;
  const showBrand  = sec >= 13;

  return (
    <AbsoluteFill style={{ background: COLOR_VOID }}>
      {/* Global glow pulse */}
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse at center, ${G(0.06 * breathe)} 0%, transparent 60%)`,
        pointerEvents: "none",
      }}/>

      {/* ── Wasserstein equation (0–6.5s) ─────────────────────────── */}
      {showEq && (
        <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", opacity: eqOp * eqExit }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ fontFamily: MONO, fontSize: 11, color: W(0.25), letterSpacing: "0.18em", marginBottom: 16 }}>
              OPTIMAL TRANSPORT — WHY THIS SITE WINS
            </div>
            {/* Equation rendered as inline spans */}
            <div style={{ display: "flex", alignItems: "baseline", gap: 2 }}>
              {EQ_PARTS.map((part, i) => {
                // Stagger each part
                const partStart = i * 10;
                const partVisible = Math.max(0, eqChars - partStart);
                const visText = part.text.slice(0, partVisible);
                if (visText.length === 0) return null;
                return (
                  <span key={i} style={{
                    fontFamily: MONO,
                    fontSize: part.size,
                    fontWeight: part.bold ? 800 : 400,
                    color: part.color,
                    lineHeight: 1,
                    letterSpacing: "0.02em",
                    textShadow: part.bold ? `0 0 40px ${part.color}60` : "none",
                  }}>
                    {visText}
                  </span>
                );
              })}
            </div>
            <div style={{ fontFamily: MONO, fontSize: 14, color: W(0.30), marginTop: 8 }}>
              Wasserstein-2 distance · probability mass flows to the optimal parcel
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* ── Optimal transport flow (3.5–8s) ──────────────────────── */}
      {showFlow && (
        <svg width={width} height={height} style={{ position: "absolute", opacity: flowOp }}>
          {SITES.map((site, i) => {
            const dx = WINNER.x - site.x;
            const dy = WINNER.y - site.y;
            const px = site.x + dx * flowProg;
            const py = site.y + dy * flowProg;
            const lineAlpha = 0.2 + i * 0.05;
            return (
              <g key={i}>
                {/* Flow line */}
                <line x1={site.x} y1={site.y} x2={WINNER.x} y2={WINNER.y}
                  stroke={G(0.15)} strokeWidth="1" strokeDasharray="4 8"/>
                {/* Site node */}
                <circle cx={site.x} cy={site.y} r="10"
                  fill={G(0.08)} stroke={G(0.4)} strokeWidth="1.5"/>
                <text x={site.x} y={site.y - 18} textAnchor="middle"
                  fill={G(0.5)} fontSize="10" fontFamily={MONO}>{site.label}</text>
                {/* Moving probability mass dot */}
                <circle cx={px} cy={py} r="5"
                  fill={COLOR_GREEN} opacity="0.7"
                  style={{ filter: `drop-shadow(0 0 6px ${COLOR_GREEN})` }}
                />
              </g>
            );
          })}
          {/* Winner node */}
          <circle cx={WINNER.x} cy={WINNER.y} r={interpolate(burstSc, [0, 1], [0, 32])}
            fill={G(0.10)} stroke={COLOR_GREEN} strokeWidth="2"
            opacity={burstOp}
            style={{ filter: `drop-shadow(0 0 20px ${COLOR_GREEN})` }}
          />
          <text x={WINNER.x} y={WINNER.y + 52} textAnchor="middle"
            fill={COLOR_GREEN} fontSize="13" fontFamily={MONO}
            fontWeight="700" letterSpacing="0.1em"
            opacity={burstOp}
          >
            WHEELER COUNTY · 91/100
          </text>
        </svg>
      )}

      {/* ── Stamp lines (7s+) ────────────────────────────────────── */}
      {showStamps && (
        <AbsoluteFill style={{
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          gap: 12,
        }}>
          {[
            { text: "10 Agents.", size: 120, color: COLOR_WHITE,  sc: stamp1Sc, op: stamp1Op },
            { text: "1 Perfect Asset.", size: 88, color: COLOR_GREEN, sc: stamp2Sc, op: stamp2Op },
            { text: "11 seconds.", size: 72, color: COLOR_AMBER,  sc: stamp3Sc, op: stamp3Op },
          ].map((s, i) => (
            <div key={i} style={{
              fontFamily: MONO, fontSize: s.size, fontWeight: 900,
              color: s.color, letterSpacing: "-0.03em", lineHeight: 0.95,
              opacity: s.op,
              transform: `scale(${interpolate(s.sc, [0, 0.6, 1], [0.4, 1.06, 1])})`,
              transformOrigin: "center",
              textShadow: `0 0 100px ${s.color}40`,
            }}>
              {s.text}
            </div>
          ))}
        </AbsoluteFill>
      )}

      {/* ── arcline brand (13s+) ──────────────────────────────────── */}
      {showBrand && (
        <AbsoluteFill style={{
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "flex-end",
          paddingBottom: 80,
          opacity: brandOp,
          pointerEvents: "none",
        }}>
          <div style={{
            fontFamily: MONO, fontSize: 80, fontWeight: 700,
            color: COLOR_WHITE, letterSpacing: "-0.03em",
            transform: `scale(${interpolate(brandSc, [0, 1], [0.85, 1])})`,
          }}>
            arc<span style={{ color: COLOR_GREEN }}>line</span>
          </div>
          <div style={{
            fontFamily: MONO, fontSize: 14, color: W(0.30),
            letterSpacing: "0.20em", marginTop: 12,
          }}>
            RENEWABLE ENERGY SITE INTELLIGENCE
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
