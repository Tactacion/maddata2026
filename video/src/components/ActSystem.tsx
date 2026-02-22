/**
 * SYSTEM — 0:55–1:45 (1500 frames)
 *
 * arcline: 10 agents, live. The agent consensus circular HUD.
 * THE HALLUCINATION FLEX is the centrepiece.
 *
 * Timeline:
 *  0–4s    Section title: "How arcline works" fades in then out.
 *  4–8s    HUD materialises — outer ring, parcel target in center.
 *  8–20s   10 agent nodes appear staggered around ring; data pulses.
 *  20–28s  Token counter ticks. Agents complete phase by phase.
 *  28–36s  HALLUCINATION: Agent 09 red alert. Wrong setback = 50 ft.
 *  36–44s  CORRECTION: System cross-references, corrects to 150 ft.
 *  44–50s  ALL GREEN. Consensus panel slides in.
 */
import React from "react";
import {
  AbsoluteFill, useCurrentFrame, useVideoConfig,
  interpolate, spring,
} from "remotion";
import {
  COLOR_VOID, COLOR_GREEN, COLOR_WHITE, COLOR_GHOST,
  COLOR_AMBER, COLOR_BLUE, COLOR_RED, COLOR_PURPLE,
  BRAND_NAME, G, W, A, R, B,
} from "../constants";

const MONO = "JetBrains Mono, monospace";

function ci(f: number, a: number, b: number, lo: number, hi: number) {
  return interpolate(f, [a, b], [lo, hi], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

const AGENTS = [
  { id:  1, name: "Query Parser",      model: "Kimi k2.5",     phase: 1, completeSec:  9 },
  { id:  2, name: "Dataset Discovery", model: "GEE MCP",       phase: 1, completeSec: 11 },
  { id:  3, name: "GEE Scorer",        model: "Earth Engine",  phase: 1, completeSec: 14 },
  { id:  4, name: "Results Explainer", model: "Kimi k2.5",     phase: 1, completeSec: 16 },
  { id:  5, name: "Land Intelligence", model: "REGRID",        phase: 2, completeSec: 19 },
  { id:  6, name: "Grid Connection",   model: "Overpass API",  phase: 2, completeSec: 21 },
  { id:  7, name: "Financial Model",   model: "NREL + EIA",    phase: 2, completeSec: 23 },
  { id:  8, name: "Outreach",          model: "Claude Sonnet", phase: 2, completeSec: 25 },
  { id:  9, name: "Permitting",        model: "Kimi 200k ctx", phase: 3, completeSec: 32, hallucination: true },
  { id: 10, name: "Yield P50/P90",     model: "NSRDB + ML",    phase: 3, completeSec: 42 },
];

const PHASE_COLORS: Record<number, string> = {
  1: COLOR_GREEN,
  2: COLOR_BLUE,
  3: COLOR_PURPLE,
};

function agentPos(index: number, total: number, cx: number, cy: number, r: number) {
  const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

export const ActSystem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const cx = width / 2;
  const cy = height / 2;
  const ringR = 320;
  const nodeR = 28;

  // Phase gates
  const hallucinationSec = 28;
  const correctionSec    = 36;
  const consensusSec     = 44;

  const isHallucination = sec >= hallucinationSec && sec < correctionSec;
  const isCorrection    = sec >= correctionSec && sec < consensusSec;
  const isConsensus     = sec >= consensusSec;

  // HUD materialise
  const hudOp  = ci(frame, fps * 4, fps * 6, 0, 1);
  const ringOp = ci(frame, fps * 5, fps * 7, 0, 1);

  // Token counter
  const tokenCount = Math.floor(ci(frame, fps * 10, fps * 20, 0, 147832));

  // Background flash during hallucination
  const flashIntensity = isHallucination
    ? (Math.sin(frame * 0.25) * 0.5 + 0.5) * 0.12
    : 0;

  // Correction progress bar
  const correctionProg = ci(frame, fps * correctionSec, fps * (correctionSec + 6), 0, 1);

  // Consensus panel slide
  const panelX = isConsensus
    ? ci(frame, fps * consensusSec, fps * (consensusSec + 1.5), 380, 0)
    : 380;
  const panelOp = ci(frame, fps * consensusSec, fps * (consensusSec + 2), 0, 1);

  // Section intro (0–4s)
  const introOp = ci(frame, 0, fps * 1.2, 0, 1);
  const introExit = 1 - ci(frame, fps * 3, fps * 4.5, 0, 1);

  // System label
  let sysLabel = "◈ ARCLINE — MULTI-AGENT INTELLIGENCE";
  if (isHallucination) sysLabel = "⚠ ANOMALY DETECTED — DIFFUSION HALLUCINATION";
  if (isCorrection)    sysLabel = "◈ CROSS-REFERENCING TOKENS — CORRECTING...";
  if (isConsensus)     sysLabel = "✓ AGENT CONSENSUS REACHED — 11.2 SECONDS";

  const sysLabelColor = isHallucination ? COLOR_RED : isConsensus ? COLOR_GREEN : W(0.45);

  return (
    <AbsoluteFill style={{ background: COLOR_VOID }}>
      {/* Red flash overlay during hallucination */}
      <div style={{
        position: "absolute", inset: 0,
        background: `rgba(248,113,113,${flashIntensity})`,
        pointerEvents: "none",
        transition: "none",
      }}/>

      {/* ── Section intro (0–4s) ─────────────────────────────────────── */}
      {sec < 5 && (
        <AbsoluteFill style={{
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          opacity: introOp * introExit,
          pointerEvents: "none",
        }}>
          <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: COLOR_GREEN, letterSpacing: "0.22em", marginBottom: 24 }}>
            THE SOLUTION
          </div>
          <div style={{ fontFamily: MONO, fontSize: 72, fontWeight: 900, color: COLOR_WHITE, letterSpacing: "-0.03em", lineHeight: 1 }}>
            10 Agents.
          </div>
          <div style={{ fontFamily: MONO, fontSize: 72, fontWeight: 900, color: COLOR_GREEN, letterSpacing: "-0.03em", lineHeight: 1 }}>
            60 Seconds.
          </div>
          <div style={{ fontFamily: MONO, fontSize: 22, color: W(0.40), marginTop: 20 }}>
            One investor-ready site report.
          </div>
        </AbsoluteFill>
      )}

      {/* ── The HUD (4s onward) ───────────────────────────────────────── */}
      {sec >= 3.5 && (
        <AbsoluteFill style={{ opacity: hudOp }}>
          <svg width={width} height={height} style={{ position: "absolute" }}>
            {/* Outer decorative rings */}
            <circle cx={cx} cy={cy} r={ringR + 50} stroke={W(0.04)} strokeWidth="1" fill="none" opacity={ringOp}/>
            <circle cx={cx} cy={cy} r={ringR}      stroke={G(0.20)} strokeWidth="1.5" fill="none" strokeDasharray="4 8" opacity={ringOp}/>

            {/* Phase arc labels */}
            {[
              { phase: 1, color: COLOR_GREEN, label: "PHASE I · DISCOVERY",     angleStart: -0.5, angleEnd: 1.4 },
              { phase: 2, color: COLOR_BLUE,  label: "PHASE II · INTELLIGENCE", angleStart: 1.5,  angleEnd: 3.4 },
              { phase: 3, color: COLOR_PURPLE,label: "PHASE III · SYNTHESIS",   angleStart: 3.5,  angleEnd: 4.7 },
            ].map(({ phase, color, label, angleStart, angleEnd }, i) => {
              const midAngle = (angleStart + angleEnd) / 2 - Math.PI / 2;
              const lx = cx + (ringR + 34) * Math.cos(midAngle);
              const ly = cy + (ringR + 34) * Math.sin(midAngle);
              return (
                <text key={i} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
                  fill={color} fontSize="9" fontFamily={MONO} letterSpacing="0.12em"
                  opacity={ringOp * 0.6}
                >
                  {label}
                </text>
              );
            })}

            {/* Data pulse lines from agents to center */}
            {AGENTS.map((agent, i) => {
              const pos = agentPos(i, AGENTS.length, cx, cy, ringR);
              const done = sec >= agent.completeSec;
              const active = sec >= (agent.completeSec - 5) && !done;
              if (!active && !done) return null;

              const isHallAgent = agent.hallucination && isHallucination;
              const lineColor = isHallAgent ? COLOR_RED
                : done ? PHASE_COLORS[agent.phase]
                : W(0.15);

              // Animated pulse along the line
              const pulseProg = done ? 1 : ci(frame, fps * (agent.completeSec - 5), fps * agent.completeSec, 0, 1);
              const px = pos.x + (cx - pos.x) * pulseProg;
              const py = pos.y + (cy - pos.y) * pulseProg;

              return (
                <g key={agent.id}>
                  <line x1={pos.x} y1={pos.y} x2={cx} y2={cy}
                    stroke={lineColor} strokeWidth={done ? 1 : 0.5}
                    opacity={done ? (isHallAgent ? 0.7 : 0.25) : 0.12}
                    strokeDasharray={done ? "none" : "3 6"}
                  />
                  {!done && active && (
                    <circle cx={px} cy={py} r="3" fill={lineColor} opacity="0.8"/>
                  )}
                </g>
              );
            })}
          </svg>

          {/* ── Agent nodes (SVG-based positioning via divs) ────────── */}
          {AGENTS.map((agent, i) => {
            const pos = agentPos(i, AGENTS.length, cx, cy, ringR);
            const appearedAt = fps * (7 + i * 0.6);
            const appSc = spring({ frame: frame - appearedAt, fps, config: { damping: 16, stiffness: 200 }, durationInFrames: fps * 0.8 });
            const nodeOp = ci(frame, appearedAt, appearedAt + fps * 0.6, 0, 1);

            const done   = sec >= agent.completeSec;
            const active = sec >= agent.completeSec - 5 && !done;
            const isHallAgent = !!agent.hallucination && isHallucination;
            const isCorrected = !!agent.hallucination && isCorrection;
            const isFixed     = !!agent.hallucination && isConsensus;

            const nodeColor = isHallAgent ? COLOR_RED
              : (isCorrected || isFixed || done) ? PHASE_COLORS[agent.phase]
              : active ? W(0.5)
              : W(0.2);

            const bgColor = isHallAgent ? R(0.15)
              : done ? `${PHASE_COLORS[agent.phase]}18`
              : W(0.04);

            const glow = isHallAgent ? `0 0 24px ${R(0.6)}`
              : done ? `0 0 12px ${PHASE_COLORS[agent.phase]}50`
              : "none";

            // Label position — push outward from ring
            const labelAngle = (i / AGENTS.length) * 2 * Math.PI - Math.PI / 2;
            const labelR = ringR + 74;
            const lx = cx + labelR * Math.cos(labelAngle);
            const ly = cy + labelR * Math.sin(labelAngle);
            const textAlign = Math.cos(labelAngle) > 0.1 ? "left" : Math.cos(labelAngle) < -0.1 ? "right" : "center";

            return (
              <div key={agent.id} style={{ position: "absolute", top: 0, left: 0, width: 0, height: 0 }}>
                {/* Agent node */}
                <div style={{
                  position: "absolute",
                  left: pos.x - nodeR,
                  top:  pos.y - nodeR,
                  width: nodeR * 2, height: nodeR * 2,
                  borderRadius: "50%",
                  border: `2px solid ${nodeColor}`,
                  background: bgColor,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: glow,
                  transform: `scale(${interpolate(appSc, [0, 1], [0, 1])})`,
                  opacity: nodeOp,
                  transition: "border-color 0.3s, background 0.3s, box-shadow 0.3s",
                }}>
                  {/* Status indicator */}
                  <div style={{ fontFamily: MONO, fontSize: 9, fontWeight: 700, color: nodeColor, letterSpacing: "0.04em" }}>
                    {String(agent.id).padStart(2, "0")}
                  </div>
                  {/* Spinning ring when active */}
                  {active && !isHallAgent && (
                    <div style={{
                      position: "absolute", inset: -3, borderRadius: "50%",
                      border: `1.5px solid transparent`,
                      borderTopColor: PHASE_COLORS[agent.phase],
                      animation: "none",
                      transform: `rotate(${frame * 6}deg)`,
                    }}/>
                  )}
                </div>

                {/* Label */}
                <div style={{
                  position: "absolute",
                  left: lx - 70,
                  top: ly - 20,
                  width: 140,
                  textAlign: textAlign as any,
                  opacity: nodeOp * 0.8,
                  pointerEvents: "none",
                }}>
                  <div style={{ fontFamily: MONO, fontSize: 10, fontWeight: 700, color: nodeColor, letterSpacing: "0.06em", lineHeight: 1.2 }}>
                    {agent.name}
                  </div>
                  <div style={{ fontFamily: MONO, fontSize: 9, color: W(0.28), letterSpacing: "0.04em", marginTop: 2 }}>
                    {agent.model}
                  </div>
                  {done && (
                    <div style={{ fontFamily: MONO, fontSize: 9, color: isHallAgent ? COLOR_RED : PHASE_COLORS[agent.phase], marginTop: 2 }}>
                      {isHallAgent ? "⚠ ANOMALY" : "✓ DONE"}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* ── Central Parcel Target ───────────────────────────────── */}
          <div style={{
            position: "absolute",
            left: cx - 72, top: cy - 72,
            width: 144, height: 144,
            borderRadius: "50%",
            border: `2px solid ${isHallucination ? R(0.5) : G(0.4)}`,
            background: isHallucination ? R(0.08) : G(0.06),
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            boxShadow: isHallucination ? `0 0 40px ${R(0.3)}` : `0 0 40px ${G(0.2)}`,
            transition: "border-color 0.5s, background 0.5s, box-shadow 0.5s",
          }}>
            <div style={{ fontFamily: MONO, fontSize: 9, color: W(0.35), letterSpacing: "0.12em", marginBottom: 4 }}>PARCEL TARGET</div>
            <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: COLOR_WHITE, textAlign: "center", lineHeight: 1.4 }}>
              Wheeler<br/>County
            </div>
            <div style={{ fontFamily: MONO, fontSize: 9, color: W(0.30), marginTop: 6 }}>35.84°N · 100.27°W</div>
            {isConsensus && (
              <div style={{ fontFamily: MONO, fontSize: 20, fontWeight: 900, color: COLOR_GREEN, marginTop: 4, textShadow: `0 0 20px ${G(0.5)}` }}>
                91<span style={{ fontSize: 11, color: W(0.4) }}>/100</span>
              </div>
            )}
          </div>

          {/* ── Top center: system label ────────────────────────────── */}
          <div style={{
            position: "absolute", top: 40, left: 0, right: 0,
            textAlign: "center",
            fontFamily: MONO, fontSize: 12, fontWeight: 700,
            color: sysLabelColor,
            letterSpacing: "0.14em",
            opacity: sec >= 7 ? 1 : 0,
            textShadow: isHallucination ? `0 0 20px ${R(0.6)}` : "none",
            transition: "color 0.5s",
          }}>
            {sysLabel}
          </div>

          {/* ── Token counter (top right) ───────────────────────────── */}
          {sec >= 9 && sec < 26 && (
            <div style={{
              position: "absolute", top: 32, right: 56,
              textAlign: "right",
              opacity: ci(frame, fps * 9, fps * 10.5, 0, 1),
            }}>
              <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.22), letterSpacing: "0.12em", marginBottom: 4 }}>
                TOKENS PROCESSED
              </div>
              <div style={{ fontFamily: MONO, fontSize: 40, fontWeight: 800, color: COLOR_GREEN, letterSpacing: "-0.03em", textShadow: `0 0 30px ${G(0.35)}` }}>
                {tokenCount.toLocaleString()}
              </div>
            </div>
          )}

          {/* ── Hallucination alert panel ───────────────────────────── */}
          {(isHallucination || isCorrection) && (
            <div style={{
              position: "absolute", bottom: 120, left: "50%",
              transform: "translateX(-50%)",
              width: 680,
              border: `2px solid ${isCorrection ? G(0.5) : R(0.7)}`,
              borderRadius: 6,
              background: isCorrection ? G(0.05) : R(0.08),
              padding: "20px 28px",
              boxShadow: isCorrection ? `0 0 40px ${G(0.2)}` : `0 0 40px ${R(0.3)}`,
              transition: "border-color 0.5s, background 0.5s, box-shadow 0.5s",
            }}>
              <div style={{
                fontFamily: MONO, fontSize: 11, fontWeight: 700,
                color: isCorrection ? COLOR_GREEN : COLOR_RED,
                letterSpacing: "0.14em", marginBottom: 14,
              }}>
                {isCorrection ? "◈ CROSS-REFERENCE IN PROGRESS" : "⚠ LATENT SPACE ANOMALY DETECTED"}
              </div>
              <div style={{ display: "flex", gap: 48, alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.28), letterSpacing: "0.1em", marginBottom: 6 }}>AGENT 09 OUTPUT</div>
                  <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 800, color: COLOR_RED, letterSpacing: "-0.02em" }}>
                    SETBACK_FT: 50
                  </div>
                  <div style={{ fontFamily: MONO, fontSize: 11, color: R(0.7), marginTop: 4 }}>HALLUCINATED VALUE</div>
                </div>
                {isCorrection && (
                  <div>
                    <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.28), letterSpacing: "0.1em", marginBottom: 6 }}>CORRECTED VALUE</div>
                    <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 800, color: COLOR_GREEN, letterSpacing: "-0.02em" }}>
                      SETBACK_FT: 150
                    </div>
                    <div style={{ fontFamily: MONO, fontSize: 11, color: G(0.7), marginTop: 4 }}>§ 12.4.3 VERIFIED ✓</div>
                  </div>
                )}
              </div>
              {isCorrection && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontFamily: MONO, fontSize: 10, color: W(0.25), letterSpacing: "0.1em", marginBottom: 6 }}>
                    TOKEN CROSS-REFERENCE PROGRESS
                  </div>
                  <div style={{ width: "100%", height: 6, background: W(0.08), borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${correctionProg * 100}%`, background: COLOR_GREEN, borderRadius: 3 }}/>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Consensus metrics panel (right side) ───────────────── */}
          {isConsensus && (
            <div style={{
              position: "absolute", right: 60, top: "50%",
              transform: `translate(${panelX}px, -50%)`,
              opacity: panelOp,
              width: 320,
              border: `1px solid ${G(0.25)}`,
              borderRadius: 6,
              background: "rgba(5,5,7,0.92)",
              padding: "24px 28px",
              boxShadow: `0 0 60px ${G(0.08)}`,
            }}>
              <div style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, color: COLOR_GREEN, letterSpacing: "0.14em", marginBottom: 18, paddingBottom: 12, borderBottom: `1px solid ${G(0.15)}` }}>
                SITE CONSENSUS · WHEELER COUNTY
              </div>
              {[
                { label: "SATELLITE SCORE",  value: "91 / 100",    color: COLOR_GREEN },
                { label: "P50 IRR",          value: "17.8%",       color: COLOR_GREEN },
                { label: "P90 IRR",          value: "14.2%",       color: COLOR_BLUE  },
                { label: "IRA CREDIT",       value: "$28.2M",      color: COLOR_AMBER },
                { label: "NET CAPEX",        value: "$66M",        color: COLOR_WHITE },
                { label: "P50 YIELD",        value: "24,000 MWh/yr", color: COLOR_WHITE },
                { label: "SETBACK",          value: "150 ft ✓",    color: COLOR_GREEN },
                { label: "CUP REQUIRED",     value: "No",          color: COLOR_GREEN },
                { label: "GRID DISTANCE",    value: "12.4 mi",     color: COLOR_WHITE },
                { label: "GENERATED IN",     value: "11.2 s",      color: COLOR_GREEN },
              ].map((r, i) => {
                const rOp = ci(frame, fps * (consensusSec + 1.5 + i * 0.18), fps * (consensusSec + 2.5 + i * 0.18), 0, 1);
                return (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, opacity: rOp }}>
                    <span style={{ fontFamily: MONO, fontSize: 11, color: W(0.35), letterSpacing: "0.08em" }}>{r.label}</span>
                    <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, color: r.color }}>{r.value}</span>
                  </div>
                );
              })}
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* Act label */}
      <div style={{
        position: "absolute", bottom: 32, left: 48,
        fontFamily: MONO, fontSize: 10, color: W(0.15),
        letterSpacing: "0.14em",
      }}>
        HOW IT WORKS — arcline · 10 AGENTS
      </div>
    </AbsoluteFill>
  );
};
