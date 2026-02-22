/**
 * HOOK — 0:00–0:20 (600 frames)
 *
 * Sarah Chen, solar developer. The problem is human before it's technical.
 *
 * Timeline:
 *  0–2s   Black. "arcline" types in, letter by letter. Small, centered.
 *  2–5s   Tagline materialises below: "Renewable Energy Site Intelligence"
 *  5–8s   Hard cut to persona card. Sarah Chen, details fade in line by line.
 *  8–14s  Her workload lands in amber. Giant numbers.
 *  14–18s Bridge line: "There's a better way."
 *  18–20s Cross-fade to black.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { COLOR_VOID, COLOR_GREEN, COLOR_WHITE, COLOR_AMBER, G, W, A } from "../constants";

const MONO = "JetBrains Mono, monospace";
const SERIF = "Playfair Display, Georgia, serif";

function ci(f: number, a: number, b: number, lo: number, hi: number) {
  return interpolate(f, [a, b], [lo, hi], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

export const ActHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  // Phase opacities
  const brandOp   = ci(frame, 0, fps * 1.2, 0, 1);
  const tagOp     = ci(frame, fps * 2.5, fps * 4, 0, 1);
  const personaOp = ci(frame, fps * 4.8, fps * 6.5, 0, 1);
  const workOp    = ci(frame, fps * 7.5, fps * 9.5, 0, 1);
  const bridgeOp  = ci(frame, fps * 13, fps * 15, 0, 1);
  const exitOp    = 1 - ci(frame, fps * 17.5, fps * 20, 0, 1);

  // Brand scale spring
  const brandSc = spring({ frame, fps, config: { damping: 18, stiffness: 160 }, durationInFrames: fps * 1.5 });

  // Persona line stagger
  const line1Op = ci(frame, fps * 5.2, fps * 6.2, 0, 1);
  const line2Op = ci(frame, fps * 6.2, fps * 7.2, 0, 1);
  const line3Op = ci(frame, fps * 7.2, fps * 8.2, 0, 1);

  // Workload numbers — spring each one
  const num1Sc = spring({ frame: frame - fps * 7.8, fps, config: { damping: 12, stiffness: 220 }, durationInFrames: fps });
  const num2Sc = spring({ frame: frame - fps * 9.5, fps, config: { damping: 12, stiffness: 220 }, durationInFrames: fps });
  const num3Sc = spring({ frame: frame - fps * 11.2, fps, config: { damping: 12, stiffness: 220 }, durationInFrames: fps });

  // Amber number opacity
  const n1Op = ci(frame, fps * 7.8, fps * 8.8, 0, 1);
  const n2Op = ci(frame, fps * 9.5, fps * 10.5, 0, 1);
  const n3Op = ci(frame, fps * 11.2, fps * 12.2, 0, 1);

  return (
    <AbsoluteFill style={{ background: COLOR_VOID, opacity: exitOp }}>

      {/* ── Brand centre (0–5s) ─────────────────────────────────────── */}
      <AbsoluteFill style={{
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        opacity: sec < 5 ? brandOp : ci(frame, fps * 4.5, fps * 5.5, 1, 0),
        pointerEvents: "none",
      }}>
        {/* Glow behind logo */}
        <div style={{
          position: "absolute",
          width: 400, height: 200,
          background: `radial-gradient(ellipse, ${G(0.08)} 0%, transparent 70%)`,
          filter: "blur(40px)",
        }} />
        <div style={{
          fontFamily: MONO, fontSize: 64, fontWeight: 700,
          letterSpacing: "-0.02em", color: COLOR_WHITE,
          transform: `scale(${interpolate(brandSc, [0, 1], [0.85, 1])})`,
          opacity: brandOp,
        }}>
          arc<span style={{ color: COLOR_GREEN }}>line</span>
        </div>
        <div style={{
          fontFamily: MONO, fontSize: 13, fontWeight: 400,
          color: W(0.35), letterSpacing: "0.16em",
          marginTop: 14, opacity: tagOp,
        }}>
          RENEWABLE ENERGY SITE INTELLIGENCE
        </div>
      </AbsoluteFill>

      {/* ── Persona card (5–20s) ────────────────────────────────────── */}
      <AbsoluteFill style={{
        display: "flex", flexDirection: "column",
        justifyContent: "center",
        padding: "0 160px",
        opacity: personaOp,
      }}>

        {/* Name badge */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32, opacity: line1Op }}>
          {/* Avatar ring */}
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            border: `2px solid ${G(0.4)}`,
            background: `radial-gradient(circle at 40% 35%, ${G(0.15)}, transparent 65%)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0,
          }}>
            <span style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: COLOR_GREEN }}>SC</span>
          </div>
          <div>
            <div style={{ fontFamily: SERIF, fontSize: 42, fontWeight: 700, color: COLOR_WHITE, lineHeight: 1 }}>
              Sarah Chen
            </div>
            <div style={{ fontFamily: MONO, fontSize: 13, color: W(0.40), letterSpacing: "0.10em", marginTop: 6 }}>
              SOLAR DEVELOPMENT DIRECTOR · 14 YEARS IN THE FIELD
            </div>
          </div>
        </div>

        {/* Context lines */}
        <div style={{ opacity: line2Op, marginBottom: 10 }}>
          <div style={{
            fontFamily: MONO, fontSize: 22, color: W(0.55),
            lineHeight: 1.6, fontWeight: 400, maxWidth: 760,
          }}>
            Her job: find viable land for utility-scale solar.
          </div>
        </div>
        <div style={{ opacity: line3Op, marginBottom: 52 }}>
          <div style={{
            fontFamily: MONO, fontSize: 22, color: W(0.55),
            lineHeight: 1.6, fontWeight: 400, maxWidth: 760,
          }}>
            Her process: satellite imagery, county zoning PDFs, GIS data,
            financial modelling — all by hand.
          </div>
        </div>

        {/* Workload stats — huge amber numbers */}
        <div style={{
          display: "flex", gap: 80, alignItems: "flex-start",
          opacity: workOp,
        }}>
          {[
            { num: "60", unit: "sites screened", sub: "per project", op: n1Op, sc: num1Sc },
            { num: "6–8", unit: "weeks each", sub: "by hand", op: n2Op, sc: num2Sc },
            { num: "~1 yr", unit: "analyst time", sub: "per deal, minimum", op: n3Op, sc: num3Sc },
          ].map((s, i) => (
            <div key={i} style={{ opacity: s.op, transform: `scale(${interpolate(s.sc, [0, 1], [0.6, 1])})`, transformOrigin: "left bottom" }}>
              <div style={{
                fontFamily: MONO, fontSize: 96, fontWeight: 900,
                color: COLOR_AMBER, lineHeight: 0.9, letterSpacing: "-0.04em",
                textShadow: `0 0 80px ${A(0.3)}`,
              }}>
                {s.num}
              </div>
              <div style={{ fontFamily: MONO, fontSize: 18, color: W(0.65), marginTop: 10, fontWeight: 500 }}>
                {s.unit}
              </div>
              <div style={{ fontFamily: MONO, fontSize: 13, color: W(0.28), marginTop: 4, letterSpacing: "0.04em" }}>
                {s.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Bridge */}
        <div style={{
          marginTop: 56, opacity: bridgeOp,
          fontFamily: SERIF, fontSize: 36, fontWeight: 700,
          color: COLOR_GREEN,
          display: "flex", alignItems: "center", gap: 16,
        }}>
          <div style={{ width: 48, height: 2, background: COLOR_GREEN, opacity: 0.5 }} />
          There is a better way.
        </div>
      </AbsoluteFill>

      {/* Act label */}
      <div style={{
        position: "absolute", bottom: 32, left: 48,
        fontFamily: MONO, fontSize: 10, color: W(0.18),
        letterSpacing: "0.14em", opacity: Math.min(brandOp, exitOp),
      }}>
        THE PROBLEM — arcline
      </div>
    </AbsoluteFill>
  );
};
