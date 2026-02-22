/**
 * PROBLEM — 0:20–0:55 (1050 frames)
 *
 * The math of why this is impossible by hand.
 * 4 punches in sequence — each gets its own screen:
 *
 *  Beat A  0–9s   2,300,000,000 acres. You can't look at them all.
 *  Beat B  9–19s  0.4% meets criteria. The needle is real.
 *  Beat C  19–28s 33,000 pages of county zoning law. Per project.
 *  Beat D  28–35s The equation: 60 sites × 6 weeks = 360 weeks. ~7 years.
 */
import React from "react";
import {
  AbsoluteFill, useCurrentFrame, useVideoConfig,
  interpolate, spring,
} from "remotion";
import {
  COLOR_VOID, COLOR_GREEN, COLOR_WHITE, COLOR_AMBER,
  COLOR_RED, G, W, A, R,
} from "../constants";

const MONO  = "JetBrains Mono, monospace";
const SERIF = "Playfair Display, Georgia, serif";

function ci(f: number, a: number, b: number, lo: number, hi: number) {
  return interpolate(f, [a, b], [lo, hi], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

// ── Beat A — The Haystack ───────────────────────────────────────────────
const BeatA: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const sec = frame / fps;

  const titleOp  = ci(frame, 0, fps * 0.8, 0, 1);
  const numSc    = spring({ frame, fps, config: { damping: 14, stiffness: 180 }, durationInFrames: fps * 1.2 });
  const numOp    = ci(frame, fps * 0.6, fps * 1.6, 0, 1);
  const subOp    = ci(frame, fps * 1.8, fps * 2.8, 0, 1);
  const statsOp  = ci(frame, fps * 3, fps * 4.2, 0, 1);
  const exitOp   = 1 - ci(frame, fps * 8, fps * 9, 0, 1);

  // Animated parcel counter
  const parcelCount = Math.floor(ci(frame, fps * 1, fps * 7, 0, 2300000000));

  // Scrolling grid background
  const gridOffset = (frame * 0.8) % 60;

  return (
    <AbsoluteFill style={{ opacity: exitOp, overflow: "hidden" }}>
      {/* Scrolling coordinate grid */}
      <svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.04 }}>
        <defs>
          <pattern id="gridA" x={gridOffset} y={gridOffset} width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke={COLOR_GREEN} strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#gridA)"/>
      </svg>

      {/* Radial glow */}
      <div style={{
        position: "absolute", width: "50%", height: "60%",
        left: "25%", top: "20%",
        background: `radial-gradient(ellipse, ${G(0.06)} 0%, transparent 70%)`,
        filter: "blur(80px)",
      }}/>

      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        {/* Eyebrow */}
        <div style={{
          fontFamily: MONO, fontSize: 13, fontWeight: 700,
          color: COLOR_GREEN, letterSpacing: "0.22em",
          opacity: titleOp, marginBottom: 24,
        }}>
          THE HAYSTACK
        </div>

        {/* The giant number */}
        <div style={{
          fontFamily: MONO, fontWeight: 900, lineHeight: 0.85,
          color: COLOR_WHITE, letterSpacing: "-0.04em",
          fontSize: 180,
          transform: `scale(${interpolate(numSc, [0, 0.7, 1], [0.4, 1.05, 1])})`,
          transformOrigin: "center",
          opacity: numOp,
          textShadow: `0 0 120px ${W(0.12)}`,
        }}>
          2.3<span style={{ fontSize: 100, color: W(0.5) }}>B</span>
        </div>

        <div style={{
          fontFamily: MONO, fontSize: 28, fontWeight: 400,
          color: W(0.5), letterSpacing: "0.04em",
          opacity: numOp, marginTop: 16,
        }}>
          acres of US land
        </div>

        {/* Divider */}
        <div style={{
          width: 480, height: 1,
          background: `linear-gradient(90deg, transparent, ${W(0.2)}, transparent)`,
          margin: "32px 0", opacity: subOp,
        }}/>

        <div style={{ opacity: subOp, textAlign: "center" }}>
          <div style={{ fontFamily: MONO, fontSize: 20, color: W(0.40), marginBottom: 8 }}>
            No human can screen all of it. No team can.
          </div>
          <div style={{ fontFamily: MONO, fontSize: 20, color: W(0.40) }}>
            A developer looks at maybe <span style={{ color: COLOR_AMBER, fontWeight: 700 }}>60 parcels</span> per project.
          </div>
        </div>

        {/* Live counter */}
        <div style={{ marginTop: 40, opacity: statsOp, textAlign: "center" }}>
          <div style={{ fontFamily: MONO, fontSize: 11, color: W(0.22), letterSpacing: "0.16em", marginBottom: 6 }}>
            PARCELS IN VIEW RIGHT NOW
          </div>
          <div style={{
            fontFamily: MONO, fontSize: 52, fontWeight: 800,
            color: COLOR_GREEN, letterSpacing: "-0.03em",
            textShadow: `0 0 40px ${G(0.35)}`,
          }}>
            {parcelCount.toLocaleString()}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── Beat B — The Needle ─────────────────────────────────────────────────
const CRITERIA = [
  { label: "GHI solar irradiance  > 5.0 kWh/m²/day", pass: true  },
  { label: "Terrain slope  < 5°",                     pass: true  },
  { label: "No protected land within 0.5 mi",          pass: true  },
  { label: "Grid substation within 25 mi",             pass: true  },
  { label: "Agricultural / grassland cover",           pass: true  },
  { label: "No federal land adjacent",                 pass: true  },
  { label: "Not in FEMA flood zone",                   pass: true  },
  { label: "County zoning: solar by-right",            pass: false },
];

const BeatB: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const titleOp  = ci(frame, 0, fps * 0.8, 0, 1);
  const numSc    = spring({ frame, fps, config: { damping: 12, stiffness: 200 }, durationInFrames: fps });
  const numOp    = ci(frame, fps * 0.5, fps * 1.4, 0, 1);
  const barW     = ci(frame, fps * 1.5, fps * 4, 1, 0.004);
  const critOp   = ci(frame, fps * 2, fps * 3, 0, 1);
  const exitOp   = 1 - ci(frame, fps * 9, fps * 10, 0, 1);

  return (
    <AbsoluteFill style={{ opacity: exitOp, display: "flex", alignItems: "center", padding: "0 120px", gap: 100 }}>
      {/* Amber glow */}
      <div style={{
        position: "absolute", width: "50%", height: "60%", left: 0, top: "20%",
        background: `radial-gradient(ellipse, ${A(0.04)} 0%, transparent 70%)`,
        filter: "blur(100px)", pointerEvents: "none",
      }}/>

      {/* Left — big number */}
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: COLOR_AMBER, letterSpacing: "0.22em", opacity: titleOp, marginBottom: 24 }}>
          THE NEEDLE
        </div>
        <div style={{
          fontFamily: MONO, fontSize: 220, fontWeight: 900, lineHeight: 0.85,
          color: COLOR_GREEN, letterSpacing: "-0.05em",
          opacity: numOp,
          transform: `scale(${interpolate(numSc, [0, 0.7, 1], [0.4, 1.06, 1])})`,
          transformOrigin: "left center",
          textShadow: `0 0 150px ${G(0.3)}`,
        }}>
          0.4<span style={{ fontSize: 120 }}>%</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 20, color: W(0.45), marginTop: 16, opacity: numOp, maxWidth: 520 }}>
          of US land meets all utility-scale solar criteria simultaneously
        </div>

        {/* Bar shrinking from 100% → 0.4% */}
        <div style={{ marginTop: 36, opacity: numOp }}>
          <div style={{ fontFamily: MONO, fontSize: 11, color: W(0.25), letterSpacing: "0.12em", marginBottom: 8 }}>
            VIABLE FRACTION OF US LAND
          </div>
          <div style={{ width: 480, height: 10, background: W(0.06), borderRadius: 5, overflow: "hidden" }}>
            <div style={{
              height: "100%", borderRadius: 5,
              width: `${barW * 100}%`,
              background: `linear-gradient(90deg, ${COLOR_GREEN}, ${G(0.6)})`,
              boxShadow: `0 0 16px ${G(0.5)}`,
              transition: "none",
            }}/>
          </div>
          <div style={{ fontFamily: MONO, fontSize: 11, color: W(0.22), marginTop: 6 }}>
            100% of US land → {(barW * 100).toFixed(1)}% after all filters
          </div>
        </div>
      </div>

      {/* Right — criteria checklist */}
      <div style={{ width: 460, opacity: critOp }}>
        <div style={{ fontFamily: MONO, fontSize: 11, color: W(0.25), letterSpacing: "0.14em", marginBottom: 20 }}>
          12 FILTERS APPLIED SIMULTANEOUSLY
        </div>
        {CRITERIA.map((c, i) => {
          const rowOp = ci(frame, fps * (2 + i * 0.35), fps * (2.6 + i * 0.35), 0, 1);
          return (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 14,
              marginBottom: 14, opacity: rowOp,
            }}>
              <div style={{
                width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                border: `2px solid ${c.pass ? COLOR_GREEN : COLOR_RED}`,
                background: c.pass ? G(0.12) : R(0.12),
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {c.pass
                  ? <span style={{ color: COLOR_GREEN, fontSize: 11, lineHeight: 1 }}>✓</span>
                  : <span style={{ color: COLOR_RED, fontSize: 13, lineHeight: 1 }}>✗</span>
                }
              </div>
              <div style={{
                fontFamily: MONO, fontSize: 13,
                color: c.pass ? W(0.55) : COLOR_RED,
                fontWeight: c.pass ? 400 : 600,
              }}>
                {c.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── Beat C — The Zoning Wall ─────────────────────────────────────────────
const FRAGS = [
  "§ 12.4.3 — Setback from residential structures: 300 ft minimum",
  "§ 7.2.1 — CUP required for installations exceeding 5 MW AC",
  "Exhibit B-4: Visual Screening Requirements along county roads",
  "§ 18.110.040 — Maximum panel height: 20 ft above grade",
  "§ 9.3.2 — Decommissioning bond: 125% of estimated removal cost",
  "Planning Commission: 45-day public notice required before hearing",
  "§ 14.6 — Agricultural Land Preservation — solar permitted by variance only",
  "Appendix D: Stormwater management plan required for lots > 1 acre",
  "§ 22.3.1 — Glare study required within 1,500 ft of any public road",
  "Sec. 4.8 — Fire access road: minimum 20 ft clearance around perimeter",
  "§ 11.2.4 — Noise limit: 45 dB(A) at nearest residential property line",
  "Exhibit F: Archaeological survey required in Zone III parcels",
];

const BeatC: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const titleOp  = ci(frame, 0, fps * 0.8, 0, 1);
  const numSc    = spring({ frame, fps, config: { damping: 14, stiffness: 180 }, durationInFrames: fps });
  const numOp    = ci(frame, fps * 0.5, fps * 1.5, 0, 1);
  const pageCount = Math.floor(ci(frame, fps * 1, fps * 8, 0, 33000));
  const fragVis   = Math.floor(ci(frame, fps * 2, fps * 8, 0, FRAGS.length));
  const kickOp    = ci(frame, fps * 7, fps * 8.5, 0, 1);
  const exitOp    = 1 - ci(frame, fps * 8.5, fps * 9, 0, 1);

  return (
    <AbsoluteFill style={{ opacity: exitOp, padding: "52px 80px", display: "flex", flexDirection: "column" }}>
      {/* Red glow */}
      <div style={{
        position: "absolute", width: "40%", height: "50%", right: 60, top: "25%",
        background: `radial-gradient(ellipse, rgba(248,113,113,0.05) 0%, transparent 70%)`,
        filter: "blur(80px)", pointerEvents: "none",
      }}/>

      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", opacity: titleOp, marginBottom: 4 }}>
        <div>
          <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: COLOR_RED, letterSpacing: "0.18em", marginBottom: 10 }}>
            THE ZONING WALL
          </div>
          <div style={{
            fontFamily: MONO, fontSize: 120, fontWeight: 900,
            color: COLOR_WHITE, letterSpacing: "-0.04em", lineHeight: 0.88,
            transform: `scale(${interpolate(numSc, [0, 0.6, 1], [0.6, 1.04, 1])})`,
            transformOrigin: "left center", opacity: numOp,
          }}>
            33,000
          </div>
          <div style={{ fontFamily: MONO, fontSize: 22, color: W(0.40), letterSpacing: "0.03em", marginTop: 10, opacity: numOp }}>
            pages of county zoning law — per project
          </div>
        </div>

        {/* Live counter */}
        <div style={{ textAlign: "right", opacity: numOp }}>
          <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.22), letterSpacing: "0.12em", marginBottom: 6 }}>
            PAGES BEING READ BY KIMI k2.5
          </div>
          <div style={{
            fontFamily: MONO, fontSize: 60, fontWeight: 800,
            color: COLOR_GREEN, letterSpacing: "-0.03em",
            textShadow: `0 0 40px ${G(0.4)}`,
          }}>
            {pageCount.toLocaleString()}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 11, color: W(0.20), marginTop: 4 }}>
            200,000 token context window
          </div>
        </div>
      </div>

      {/* Accent line */}
      <div style={{ height: 1, background: `linear-gradient(90deg, ${R(0.5)}, transparent)`, opacity: titleOp, marginBottom: 20 }}/>

      {/* Fragment stream */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 40px", flex: 1, overflow: "hidden" }}>
        {FRAGS.slice(0, fragVis).map((frag, i) => {
          const fOp = ci(frame, fps * (2 + i * 0.5), fps * (2.5 + i * 0.5), 0, 1);
          const fX  = ci(frame, fps * (2 + i * 0.5), fps * (2.4 + i * 0.5), -16, 0);
          const isNew = i === fragVis - 1;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, opacity: fOp, transform: `translateX(${fX}px)` }}>
              <div style={{
                width: 5, height: 5, borderRadius: "50%", flexShrink: 0,
                background: isNew ? COLOR_GREEN : W(0.18),
                boxShadow: isNew ? `0 0 8px ${COLOR_GREEN}` : "none",
              }}/>
              <div style={{
                fontFamily: MONO, fontSize: 12,
                color: isNew ? W(0.85) : W(0.35),
                lineHeight: 1.4, letterSpacing: "0.005em",
              }}>
                {frag}
              </div>
            </div>
          );
        })}
      </div>

      {/* Kicker */}
      <div style={{
        marginTop: 20, paddingTop: 14,
        borderTop: `1px solid ${W(0.06)}`,
        display: "flex", justifyContent: "space-between", alignItems: "baseline",
        opacity: kickOp,
      }}>
        <div style={{ fontFamily: MONO, fontSize: 15, color: W(0.35) }}>
          A human reads 50 pages/hr. That's <span style={{ color: COLOR_AMBER }}>660 hours.</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 15, color: W(0.35) }}>
          Kimi k2.5 does it in <span style={{ color: COLOR_GREEN, fontWeight: 700 }}>11 seconds.</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Beat D — The Equation ───────────────────────────────────────────────
const BeatD: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const titleOp = ci(frame, 0, fps * 0.8, 0, 1);
  const eq1Op   = ci(frame, fps * 1, fps * 2.2, 0, 1);
  const eq2Op   = ci(frame, fps * 2.5, fps * 3.5, 0, 1);
  const eq3Op   = ci(frame, fps * 4, fps * 5, 0, 1);
  const ansOp   = ci(frame, fps * 5.2, fps * 6.5, 0, 1);
  const ansSc   = spring({ frame: frame - fps * 5.2, fps, config: { damping: 10, stiffness: 250 }, durationInFrames: fps });
  const callOp  = ci(frame, fps * 6.8, fps * 8, 0, 1);
  const exitOp  = 1 - ci(frame, fps * 8.5, fps * 9, 0, 1);

  return (
    <AbsoluteFill style={{
      opacity: exitOp,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
    }}>
      {/* Dark amber glow */}
      <div style={{
        position: "absolute", width: "50%", height: "50%",
        background: `radial-gradient(ellipse, ${A(0.06)} 0%, transparent 70%)`,
        filter: "blur(100px)",
      }}/>

      <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: COLOR_AMBER, letterSpacing: "0.22em", opacity: titleOp, marginBottom: 48 }}>
        THE REAL COST
      </div>

      {/* Equation lines */}
      {[
        { text: "60 sites × 6 weeks each", op: eq1Op },
        { text: "= 360 weeks of analyst work", op: eq2Op },
        { text: "= 7 years. Per deal.", op: eq3Op },
      ].map((line, i) => (
        <div key={i} style={{
          fontFamily: MONO,
          fontSize: i < 2 ? 52 : 72,
          fontWeight: i < 2 ? 500 : 900,
          color: i < 2 ? W(0.6) : COLOR_AMBER,
          letterSpacing: "-0.02em",
          lineHeight: 1.2,
          opacity: line.op,
          textShadow: i === 2 ? `0 0 80px ${A(0.3)}` : "none",
          marginBottom: i < 2 ? 8 : 0,
        }}>
          {line.text}
        </div>
      ))}

      {/* The real answer */}
      <div style={{
        marginTop: 52, opacity: ansOp,
        transform: `scale(${interpolate(ansSc, [0, 0.7, 1], [0.5, 1.06, 1])})`,
        textAlign: "center",
      }}>
        <div style={{ fontFamily: MONO, fontSize: 200, fontWeight: 900, color: COLOR_RED, lineHeight: 0.85, letterSpacing: "-0.04em", textShadow: `0 0 120px ${R(0.3)}` }}>
          ×
        </div>
        <div style={{ fontFamily: MONO, fontSize: 22, color: W(0.45), marginTop: 12 }}>
          No developer can do this at scale.
        </div>
      </div>

      {/* The call-to-action bridge */}
      <div style={{
        marginTop: 48, opacity: callOp,
        fontFamily: MONO, fontSize: 20,
        color: COLOR_GREEN, letterSpacing: "0.04em",
        display: "flex", alignItems: "center", gap: 16,
      }}>
        <div style={{ width: 40, height: 1, background: COLOR_GREEN, opacity: 0.6 }}/>
        Enter arcline.
        <div style={{ width: 40, height: 1, background: COLOR_GREEN, opacity: 0.6 }}/>
      </div>
    </AbsoluteFill>
  );
};

// ── Main export — orchestrates beats with fades ─────────────────────────
export const ActProblem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Each beat is 9s (270 frames) with a 1s fade overlap between them
  const BEAT = fps * 9;

  // Local frame for each beat
  const aF = frame;
  const bF = frame - BEAT;
  const cF = frame - BEAT * 2;
  const dF = frame - BEAT * 3 + fps * 2; // beats A-C are 9s, D runs 26-35s

  // Beat visibility (which one is showing)
  const showA = frame < BEAT + fps;
  const showB = frame >= BEAT - fps * 0.5 && frame < BEAT * 2 + fps;
  const showC = frame >= BEAT * 2 - fps * 0.5 && frame < BEAT * 3 + fps;
  const showD = frame >= BEAT * 3 - fps * 0.5;

  return (
    <AbsoluteFill style={{ background: COLOR_VOID }}>
      {showA && <BeatA frame={aF} fps={fps} />}
      {showB && <BeatB frame={bF} fps={fps} />}
      {showC && <BeatC frame={cF} fps={fps} />}
      {showD && <BeatD frame={dF} fps={fps} />}

      {/* Act label */}
      <div style={{
        position: "absolute", bottom: 32, left: 48,
        fontFamily: MONO, fontSize: 10, color: W(0.15),
        letterSpacing: "0.14em",
      }}>
        WHY IT'S IMPOSSIBLE — arcline
      </div>
    </AbsoluteFill>
  );
};
