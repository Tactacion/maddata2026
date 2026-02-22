/**
 * PROOF — 1:45–2:15 (750 frames)
 *
 * The result. Real numbers. Wheeler County.
 * Two beats:
 *   Beat A  0–14s  Site card — cinematic lock-in. All the numbers.
 *   Beat B  14–25s Sarah's reaction. What 11 seconds means.
 */
import React from "react";
import {
  AbsoluteFill, useCurrentFrame, useVideoConfig,
  interpolate, spring,
} from "remotion";
import {
  COLOR_VOID, COLOR_GREEN, COLOR_WHITE, COLOR_AMBER,
  COLOR_BLUE, COLOR_PURPLE, G, W, A, B,
} from "../constants";

const MONO  = "JetBrains Mono, monospace";
const SERIF = "Playfair Display, Georgia, serif";

function ci(f: number, a: number, b: number, lo: number, hi: number) {
  return interpolate(f, [a, b], [lo, hi], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

// ── Beat A: Site card ────────────────────────────────────────────────────
const METRICS = [
  { label: "SATELLITE SCORE",  value: "91",        unit: "/ 100",   color: COLOR_GREEN,  size: 96 },
  { label: "P50 IRR",          value: "17.8",       unit: "%",       color: COLOR_GREEN,  size: 96 },
  { label: "IRA CREDIT",       value: "$28.2",      unit: "M",       color: COLOR_AMBER,  size: 96 },
  { label: "NET CAPEX",        value: "$66",        unit: "M",       color: COLOR_WHITE,  size: 72 },
  { label: "P50 YIELD",        value: "24,000",     unit: " MWh/yr", color: COLOR_WHITE,  size: 72 },
  { label: "GRID DISTANCE",    value: "12.4",       unit: " mi",     color: COLOR_BLUE,   size: 72 },
];

const BeatA: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const sec = frame / fps;

  const headerOp = ci(frame, fps * 0.5, fps * 2, 0, 1);
  const exitOp   = 1 - ci(frame, fps * 13, fps * 14, 0, 1);

  // Score ring
  const scoreSc = spring({ frame: frame - fps * 1, fps, config: { damping: 14, stiffness: 160 }, durationInFrames: fps * 1.5 });

  return (
    <AbsoluteFill style={{ opacity: exitOp, padding: "52px 80px" }}>
      {/* Green glow */}
      <div style={{
        position: "absolute", width: "60%", height: "60%", left: "20%", top: "20%",
        background: `radial-gradient(ellipse, ${G(0.07)} 0%, transparent 70%)`,
        filter: "blur(100px)", pointerEvents: "none",
      }}/>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", opacity: headerOp, marginBottom: 36 }}>
        <div>
          <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: COLOR_GREEN, letterSpacing: "0.22em", marginBottom: 10 }}>
            SITE REPORT · GENERATED IN 11.2 SECONDS
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 56, fontWeight: 700, color: COLOR_WHITE, lineHeight: 1, letterSpacing: "-0.02em" }}>
            Wheeler County
          </div>
          <div style={{ fontFamily: MONO, fontSize: 16, color: W(0.40), marginTop: 8, letterSpacing: "0.06em" }}>
            35.8420°N · 100.2740°W · Panhandle, Texas
          </div>
        </div>

        {/* Generation badge */}
        <div style={{
          border: `1px solid ${G(0.35)}`,
          borderRadius: 8,
          padding: "12px 20px",
          background: G(0.06),
          textAlign: "center",
          boxShadow: `0 0 40px ${G(0.12)}`,
        }}>
          <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.30), letterSpacing: "0.12em", marginBottom: 6 }}>
            ANALYSIS TIME
          </div>
          <div style={{ fontFamily: MONO, fontSize: 52, fontWeight: 900, color: COLOR_GREEN, letterSpacing: "-0.03em", textShadow: `0 0 40px ${G(0.4)}` }}>
            11.2<span style={{ fontSize: 22, fontWeight: 400, color: W(0.45) }}>s</span>
          </div>
          <div style={{ fontFamily: MONO, fontSize: 10, color: G(0.6), marginTop: 4 }}>
            vs 6–8 weeks by hand
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: `linear-gradient(90deg, ${G(0.4)}, transparent)`, marginBottom: 32, opacity: headerOp }}/>

      {/* Metrics grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "28px 48px" }}>
        {METRICS.map((m, i) => {
          const mSc  = spring({ frame: frame - fps * (1.5 + i * 0.4), fps, config: { damping: 14, stiffness: 180 }, durationInFrames: fps });
          const mOp  = ci(frame, fps * (1.5 + i * 0.4), fps * (2.2 + i * 0.4), 0, 1);
          return (
            <div key={i} style={{
              opacity: mOp,
              transform: `translateY(${interpolate(mSc, [0, 1], [20, 0])}px)`,
              borderBottom: `1px solid ${W(0.06)}`,
              paddingBottom: 20,
            }}>
              <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.28), letterSpacing: "0.14em", marginBottom: 8 }}>
                {m.label}
              </div>
              <div style={{
                fontFamily: MONO, fontSize: m.size, fontWeight: 900,
                color: m.color, lineHeight: 0.9, letterSpacing: "-0.03em",
                textShadow: `0 0 60px ${m.color}40`,
              }}>
                {m.value}<span style={{ fontSize: m.size * 0.45, fontWeight: 500, color: W(0.45) }}>{m.unit}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom row — qualitative findings */}
      <div style={{ marginTop: 24, display: "flex", gap: 32, opacity: ci(frame, fps * 8, fps * 10, 0, 1) }}>
        {[
          { label: "CUP REQUIRED", value: "No",           color: COLOR_GREEN },
          { label: "SETBACK",      value: "150 ft",       color: COLOR_GREEN },
          { label: "RISK LEVEL",   value: "LOW",          color: COLOR_GREEN },
          { label: "INTERCONNECT", value: "$500K–$1.2M",  color: COLOR_WHITE },
          { label: "PAYBACK",      value: "7 years",      color: COLOR_WHITE },
          { label: "QUEUE REGION", value: "ERCOT South",  color: COLOR_BLUE  },
        ].map((item, i) => (
          <div key={i} style={{ opacity: ci(frame, fps * (8 + i * 0.3), fps * (9 + i * 0.3), 0, 1) }}>
            <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.25), letterSpacing: "0.12em", marginBottom: 4 }}>{item.label}</div>
            <div style={{ fontFamily: MONO, fontSize: 18, fontWeight: 700, color: item.color }}>{item.value}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── Beat B: Sarah's reaction ─────────────────────────────────────────────
const BeatB: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const introOp = ci(frame, 0, fps * 1.2, 0, 1);

  const line1Op = ci(frame, fps * 1.5, fps * 2.5, 0, 1);
  const line2Op = ci(frame, fps * 3,   fps * 4.2, 0, 1);
  const line3Op = ci(frame, fps * 5,   fps * 6.2, 0, 1);

  const sc1 = spring({ frame: frame - fps * 1.5, fps, config: { damping: 12, stiffness: 250 }, durationInFrames: fps });
  const sc2 = spring({ frame: frame - fps * 3,   fps, config: { damping: 12, stiffness: 250 }, durationInFrames: fps });
  const sc3 = spring({ frame: frame - fps * 5,   fps, config: { damping: 12, stiffness: 250 }, durationInFrames: fps });

  return (
    <AbsoluteFill style={{
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
    }}>
      {/* Green glow */}
      <div style={{
        position: "absolute", width: "50%", height: "50%",
        background: `radial-gradient(ellipse, ${G(0.08)} 0%, transparent 70%)`,
        filter: "blur(100px)",
      }}/>

      <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: COLOR_GREEN, letterSpacing: "0.22em", opacity: introOp, marginBottom: 40 }}>
        WHAT THIS MEANS FOR SARAH
      </div>

      {[
        { text: "6 weeks of work.", color: W(0.35), size: 72, sc: sc1, op: line1Op, cross: true },
        { text: "→ 11 seconds.", color: COLOR_GREEN, size: 96, sc: sc2, op: line2Op, cross: false },
        { text: "60 sites. Not 1. In an hour.", color: COLOR_AMBER, size: 56, sc: sc3, op: line3Op, cross: false },
      ].map((line, i) => (
        <div key={i} style={{
          fontFamily: MONO, fontSize: line.size, fontWeight: 900,
          color: line.color, letterSpacing: "-0.03em", lineHeight: 1,
          opacity: line.op,
          transform: `scale(${interpolate(line.sc, [0, 0.7, 1], [0.5, 1.05, 1])})`,
          transformOrigin: "center",
          textShadow: `0 0 80px ${line.color}50`,
          marginBottom: i < 2 ? 16 : 0,
          position: "relative",
        }}>
          {line.cross && (
            <div style={{
              position: "absolute", left: 0, right: 0, top: "50%",
              height: 4, background: W(0.4), opacity: line.op,
            }}/>
          )}
          {line.text}
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ── Main export ──────────────────────────────────────────────────────────
export const ActProof: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps }  = useVideoConfig();

  const showB = frame >= fps * 13;
  const bF    = frame - fps * 13;

  return (
    <AbsoluteFill style={{ background: COLOR_VOID }}>
      {!showB && <BeatA frame={frame} fps={fps} />}
      {showB  && <BeatB frame={bF}   fps={fps} />}

      <div style={{
        position: "absolute", bottom: 32, left: 48,
        fontFamily: MONO, fontSize: 10, color: W(0.15),
        letterSpacing: "0.14em",
      }}>
        THE RESULT — arcline · WHEELER COUNTY
      </div>
    </AbsoluteFill>
  );
};
