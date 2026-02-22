/**
 * Act 2 — Agent Consensus & The Hallucination  (60s / 1800 frames)
 *
 * A circular monitoring terminal. 10 agents orbit a central parcel target.
 * The dramatic flex: Agent 9 produces a hallucinated setback value.
 * The system detects the latent space anomaly, cross-references tokens,
 * and self-corrects. Live on screen.
 *
 * Structure:
 *   0–8s   HUD materialises. The 10 agent nodes appear around the ring.
 *   8–20s  Agents fire in sequence — data pulses travel to center.
 *           Text labels update as each agent completes.
 *  20–35s  THE HALLUCINATION: Agent 9 outputs wrong value. RED ALERT.
 *  35–48s  CORRECTION: System cross-references, corrects.
 *  48–60s  All agents green. Final consensus metrics display.
 */
import React from "react";
import {
  AbsoluteFill, useCurrentFrame, useVideoConfig,
  interpolate, spring,
} from "remotion";
import {
  COLOR_VOID, COLOR_GREEN, COLOR_WHITE, COLOR_GHOST,
  COLOR_AMBER, COLOR_BLUE, COLOR_RED, COLOR_PURPLE,
  BRAND_NAME, G, W,
} from "../constants";

// ── Agent definitions ─────────────────────────────────────────────────────
const AGENTS = [
  { id:  1, name: "Query Parser",      model: "Kimi k2.5",     phase: 1, completeSec:  3 },
  { id:  2, name: "Dataset Discovery", model: "GEE MCP",       phase: 1, completeSec:  5 },
  { id:  3, name: "GEE Scorer",        model: "Earth Engine",  phase: 1, completeSec:  8 },
  { id:  4, name: "Results Explainer", model: "Kimi k2.5",     phase: 1, completeSec: 10 },
  { id:  5, name: "Land Intelligence", model: "REGRID",        phase: 2, completeSec: 14 },
  { id:  6, name: "Grid Connection",   model: "Overpass API",  phase: 2, completeSec: 16 },
  { id:  7, name: "Financial Model",   model: "NREL + EIA",    phase: 2, completeSec: 18 },
  { id:  8, name: "Outreach",          model: "Claude Sonnet", phase: 2, completeSec: 20 },
  { id:  9, name: "Permitting",        model: "Kimi 200k ctx", phase: 3, completeSec: 23, hallucination: true },
  { id: 10, name: "Yield P50/P90",     model: "NSRDB + ML",    phase: 3, completeSec: 26 },
];

const PHASE_COLORS: Record<number, string> = { 1: COLOR_GREEN, 2: COLOR_BLUE, 3: COLOR_PURPLE };

// Position agent on a ring — 10 agents, evenly spaced
function agentPos(index: number, total: number, cx: number, cy: number, r: number) {
  const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

export const Act2AgentConsensus: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const cx = width  / 2;
  const cy = height / 2;
  const ringR = 340;  // px

  // HUD fade-in
  const hudOp = interpolate(sec, [0, 1.2], [0, 1], { extrapolateLeft:"clamp", extrapolateRight:"clamp" });

  // Hallucination window: 20–35s
  const inHallucination = sec >= 20 && sec < 35;
  // Correction window: 35–48s
  const inCorrection    = sec >= 35 && sec < 48;
  // All green: 48s+
  const allGreen        = sec >= 48;

  // Background pulse when hallucination hits
  const alertOp = inHallucination
    ? interpolate(sec, [20, 21], [0, 1], { extrapolateLeft:"clamp", extrapolateRight:"clamp" })
      * (0.5 + 0.5 * Math.sin(sec * 12))
    : 0;

  return (
    <AbsoluteFill style={{ background: COLOR_VOID, overflow:"hidden" }}>

      {/* Alert background flash */}
      {alertOp > 0 && (
        <AbsoluteFill style={{
          background: `rgba(248,113,113,${alertOp * 0.07})`,
          pointerEvents: "none",
        }} />
      )}

      {/* Top label */}
      <div style={{
        position:"absolute", top:36, left:52,
        opacity: hudOp,
        fontFamily:"JetBrains Mono", fontSize:11,
        color: inHallucination ? COLOR_RED : inCorrection ? COLOR_AMBER : COLOR_GHOST,
        letterSpacing:"0.12em",
        transition:"none",
      }}>
        {inHallucination ? "⚠ ANOMALY DETECTED — DIFFUSION HALLUCINATION"
          : inCorrection  ? "◈ CROSS-REFERENCING TOKENS — CORRECTING..."
          : allGreen      ? "✓ AGENT CONSENSUS REACHED"
          : "ACT II — AGENT CONSENSUS TERMINAL"}
      </div>

      {/* Top-right: elapsed + brand */}
      <div style={{
        position:"absolute", top:36, right:52,
        opacity: hudOp,
        fontFamily:"JetBrains Mono", fontSize:11, color: COLOR_GHOST, letterSpacing:"0.06em",
      }}>
        {BRAND_NAME} · {sec.toFixed(1)}s
      </div>

      {/* Central target parcel */}
      <CentralParcel cx={cx} cy={cy} sec={sec} allGreen={allGreen} />

      {/* SVG overlay for ring arcs and pulse lines */}
      <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", overflow:"visible" }}>
        {/* Outer ring */}
        <circle cx={cx} cy={cy} r={ringR} fill="none"
          stroke={inHallucination ? COLOR_RED : G(0.15)} strokeWidth={1}
          opacity={hudOp} />
        {/* Tick marks every 36° */}
        {Array.from({length:10},(_,i)=>{
          const a = (i/10)*2*Math.PI - Math.PI/2;
          const x1 = cx + (ringR-8)*Math.cos(a); const y1 = cy + (ringR-8)*Math.sin(a);
          const x2 = cx + (ringR+8)*Math.cos(a); const y2 = cy + (ringR+8)*Math.sin(a);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={G(0.25)} strokeWidth={1} opacity={hudOp}/>;
        })}
        {/* Data pulse lines from agents to center */}
        {AGENTS.map((agent, i) => {
          const pos = agentPos(i, AGENTS.length, cx, cy, ringR);
          if (sec < agent.completeSec - 0.5) return null;
          const pulseProgress = Math.min(1, (sec - (agent.completeSec - 0.5)) * 1.5);
          const px = pos.x + (cx - pos.x) * pulseProgress;
          const py = pos.y + (cy - pos.y) * pulseProgress;
          const lineOp = interpolate(sec, [agent.completeSec - 0.5, agent.completeSec + 0.5], [0, 1], {
            extrapolateLeft:"clamp", extrapolateRight:"clamp"
          }) * (agent.hallucination && inHallucination ? 0 : 1);

          return (
            <g key={agent.id}>
              {/* Static line after completion */}
              {sec >= agent.completeSec && (
                <line x1={pos.x} y1={pos.y} x2={cx} y2={cy}
                  stroke={agent.hallucination && (inHallucination || inCorrection) ? COLOR_RED : PHASE_COLORS[agent.phase]}
                  strokeWidth={0.8} opacity={lineOp * 0.35} />
              )}
              {/* Animated pulse dot */}
              {pulseProgress < 1 && (
                <circle cx={px} cy={py} r={3}
                  fill={PHASE_COLORS[agent.phase]}
                  opacity={0.9} />
              )}
            </g>
          );
        })}
      </svg>

      {/* Agent nodes */}
      {AGENTS.map((agent, i) => {
        const pos = agentPos(i, AGENTS.length, cx, cy, ringR);
        return (
          <AgentNode
            key={agent.id}
            agent={agent}
            x={pos.x} y={pos.y}
            sec={sec}
            fps={fps}
            frame={frame}
            inHallucination={inHallucination}
            inCorrection={inCorrection}
            allGreen={allGreen}
            hudOp={hudOp}
          />
        );
      })}

      {/* Hallucination panel — bottom center */}
      {(inHallucination || inCorrection || (allGreen && sec < 55)) && (
        <HallucinationPanel sec={sec} fps={fps} frame={frame} inHallucination={inHallucination} inCorrection={inCorrection} allGreen={allGreen} />
      )}

      {/* Final consensus metrics — after 48s */}
      {allGreen && (
        <ConsensusMetrics sec={sec} fps={fps} frame={frame} />
      )}

      {/* Bottom: thin accent line */}
      <div style={{
        position:"absolute", bottom:0, left:0, right:0, height:1,
        background: `linear-gradient(90deg, transparent, ${inHallucination ? COLOR_RED : G(0.4)}, transparent)`,
        opacity: hudOp,
      }} />
    </AbsoluteFill>
  );
};

// ── Central target parcel ─────────────────────────────────────────────────
const CentralParcel: React.FC<{
  cx:number; cy:number; sec:number; allGreen:boolean;
}> = ({ cx, cy, sec, allGreen }) => {
  const enterOp = interpolate(sec, [0.5, 1.5], [0, 1], { extrapolateLeft:"clamp", extrapolateRight:"clamp" });
  const pulseScale = 1 + 0.04 * Math.sin(sec * 2.2);

  return (
    <div style={{
      position:"absolute",
      left: cx, top: cy,
      transform: "translate(-50%, -50%)",
      opacity: enterOp,
      display:"flex", flexDirection:"column", alignItems:"center",
    }}>
      {/* Outer glow ring */}
      <svg width={160} height={160} style={{ position:"absolute", left:"50%", top:"50%", transform:"translate(-50%,-50%)" }}>
        <circle cx={80} cy={80} r={72}
          fill="none"
          stroke={allGreen ? COLOR_GREEN : G(0.25)}
          strokeWidth={1.5}
          strokeDasharray="6 4"
          style={{ transform:`scale(${pulseScale})`, transformOrigin:"80px 80px" }}
        />
        <circle cx={80} cy={80} r={60} fill={G(0.04)} stroke={G(0.12)} strokeWidth={1} />
      </svg>

      {/* Parcel info */}
      <div style={{ textAlign:"center", position:"relative", zIndex:1 }}>
        <div style={{ fontFamily:"JetBrains Mono", fontSize:10, color:COLOR_GHOST, letterSpacing:"0.1em", marginBottom:4 }}>
          TARGET PARCEL
        </div>
        <div style={{ fontFamily:"JetBrains Mono", fontSize:14, fontWeight:700, color:COLOR_WHITE, letterSpacing:"-0.01em" }}>
          Wheeler County
        </div>
        <div style={{ fontFamily:"JetBrains Mono", fontSize:10, color:G(0.7), marginTop:3 }}>
          35.8420°N 100.2740°W
        </div>
        <div style={{ fontFamily:"JetBrains Mono", fontSize:20, fontWeight:900, color:allGreen ? COLOR_GREEN : COLOR_AMBER, marginTop:6, letterSpacing:"-0.03em" }}>
          91/100
        </div>
      </div>
    </div>
  );
};

// ── Individual agent node ─────────────────────────────────────────────────
const AgentNode: React.FC<{
  agent: typeof AGENTS[0];
  x:number; y:number; sec:number; fps:number; frame:number;
  inHallucination:boolean; inCorrection:boolean; allGreen:boolean; hudOp:number;
}> = ({ agent, x, y, sec, fps, frame, inHallucination, inCorrection, allGreen, hudOp }) => {
  const isDone    = sec >= agent.completeSec;
  const isActive  = sec >= agent.completeSec - 2 && !isDone;
  const isHalluc  = agent.hallucination && inHallucination;
  const isCorrected = agent.hallucination && (inCorrection || allGreen);

  const nodeColor = isHalluc ? COLOR_RED
    : isCorrected ? COLOR_GREEN
    : isDone      ? PHASE_COLORS[agent.phase]
    : isActive    ? COLOR_AMBER
    : W(0.18);

  const nodeOp = interpolate(sec, [0.8 + agent.id * 0.15, 1.8 + agent.id * 0.15], [0, 1], {
    extrapolateLeft:"clamp", extrapolateRight:"clamp"
  });

  // Spin ring when active
  const spinAngle = isActive ? (frame * 3) % 360 : 0;

  return (
    <div style={{
      position:"absolute",
      left: x, top: y,
      transform:"translate(-50%,-50%)",
      opacity: hudOp * nodeOp,
      display:"flex", flexDirection:"column", alignItems:"center",
      gap: 4,
    }}>
      {/* Node circle */}
      <div style={{
        width:38, height:38, borderRadius:"50%",
        background: `${nodeColor}15`,
        border: `1.5px solid ${nodeColor}`,
        display:"flex", alignItems:"center", justifyContent:"center",
        boxShadow: (isDone || isHalluc) ? `0 0 16px ${nodeColor}50` : "none",
        transition:"none",
      }}>
        {/* Spinning arc when active */}
        {isActive && (
          <svg width={38} height={38} style={{ position:"absolute", animation:"none", transform:`rotate(${spinAngle}deg)` }}>
            <circle cx={19} cy={19} r={16} fill="none" stroke={COLOR_AMBER} strokeWidth={1.5}
              strokeDasharray="20 30" />
          </svg>
        )}
        <span style={{ fontFamily:"JetBrains Mono", fontSize:9, fontWeight:700, color:nodeColor, lineHeight:1 }}>
          {String(agent.id).padStart(2,"0")}
        </span>
      </div>

      {/* Agent name */}
      <div style={{
        fontFamily:"JetBrains Mono", fontSize:9, fontWeight:600,
        color: isHalluc ? COLOR_RED : isDone ? W(0.75) : W(0.30),
        letterSpacing:"0.02em", textAlign:"center", maxWidth:90, lineHeight:1.3,
      }}>
        {agent.name}
      </div>

      {/* Model tag */}
      {(isActive || isDone) && (
        <div style={{
          fontFamily:"JetBrains Mono", fontSize:8, color:nodeColor,
          opacity:0.65, letterSpacing:"0.04em",
        }}>
          {agent.model}
        </div>
      )}
    </div>
  );
};

// ── Hallucination + Correction panel ─────────────────────────────────────
const HallucinationPanel: React.FC<{
  sec:number; fps:number; frame:number;
  inHallucination:boolean; inCorrection:boolean; allGreen:boolean;
}> = ({ sec, fps, frame, inHallucination, inCorrection, allGreen }) => {

  const panelOp = interpolate(sec, [20, 21], [0, 1], { extrapolateLeft:"clamp", extrapolateRight:"clamp" });
  const correctionOp = interpolate(sec, [35, 36], [0, 1], { extrapolateLeft:"clamp", extrapolateRight:"clamp" });

  // Typewriter for the hallucination line
  const hallucText = "SETBACK_FT: 50";
  const hallucChars = Math.floor(interpolate(sec, [20.5, 22.5], [0, hallucText.length], {
    extrapolateLeft:"clamp", extrapolateRight:"clamp"
  }));

  // Correction value types in
  const corrText = "SETBACK_FT: 150  ← CORRECTED";
  const corrChars = Math.floor(interpolate(sec, [36, 38.5], [0, corrText.length], {
    extrapolateLeft:"clamp", extrapolateRight:"clamp"
  }));

  return (
    <div style={{
      position:"absolute",
      bottom:60, left:"50%", transform:"translateX(-50%)",
      width:720,
      opacity: panelOp,
    }}>
      <div style={{
        background: inHallucination ? "rgba(248,113,113,0.07)" : inCorrection ? "rgba(251,191,36,0.05)" : "rgba(52,211,153,0.05)",
        border: `1px solid ${inHallucination ? "rgba(248,113,113,0.35)" : inCorrection ? "rgba(251,191,36,0.30)" : G(0.25)}`,
        borderRadius:6,
        padding:"14px 20px",
        backdropFilter:"blur(8px)",
      }}>
        {/* Header */}
        <div style={{
          fontFamily:"JetBrains Mono", fontSize:9, fontWeight:700,
          color: inHallucination ? COLOR_RED : inCorrection ? COLOR_AMBER : COLOR_GREEN,
          letterSpacing:"0.12em", marginBottom:12,
          display:"flex", justifyContent:"space-between",
        }}>
          <span>
            {inHallucination ? "⚠ AGENT 09 — PERMITTING — ANOMALY DETECTED"
              : inCorrection  ? "◈ TOKEN CROSS-REFERENCE — KIMI 200K CONTEXT"
              : "✓ AGENT 09 — PERMITTING — VERIFIED"}
          </span>
          <span style={{ color:W(0.25) }}>Wheeler County Ord. §12.4.3</span>
        </div>

        {/* Hallucinated output */}
        {sec >= 20.5 && (
          <div style={{ fontFamily:"JetBrains Mono", fontSize:13, marginBottom:8, display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ color:W(0.30) }}>AGENT OUTPUT:</span>
            <span style={{
              color: inCorrection || allGreen ? W(0.25) : COLOR_RED,
              textDecoration: inCorrection || allGreen ? "line-through" : "none",
              letterSpacing:"0.02em",
            }}>
              {hallucText.slice(0, hallucChars)}
              {hallucChars < hallucText.length && (
                <span style={{ display:"inline-block", width:7, height:12, background:COLOR_RED, marginLeft:2, verticalAlign:"text-bottom",
                  opacity: Math.floor(frame/8)%2===0 ? 1 : 0 }} />
              )}
            </span>
            {inHallucination && sec >= 22 && (
              <span style={{ fontFamily:"JetBrains Mono", fontSize:10, color:COLOR_RED, fontWeight:700,
                padding:"2px 8px", border:"1px solid rgba(248,113,113,0.4)", borderRadius:3, letterSpacing:"0.08em" }}>
                LATENT NOISE DETECTED
              </span>
            )}
          </div>
        )}

        {/* Correction sequence */}
        {sec >= 35 && (
          <>
            <div style={{ fontFamily:"JetBrains Mono", fontSize:11, color:W(0.30), marginBottom:6, letterSpacing:"0.04em" }}>
              Cross-referencing: 847 pages · token context [143,291 / 200,000]
            </div>
            {/* Progress bar for cross-reference */}
            <div style={{ height:3, background:W(0.06), borderRadius:2, marginBottom:8, overflow:"hidden" }}>
              <div style={{
                height:"100%", borderRadius:2,
                background:COLOR_AMBER,
                width:`${Math.min(100, interpolate(sec,[35,40],[0,100],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}))}%`,
              }}/>
            </div>
            <div style={{ fontFamily:"JetBrains Mono", fontSize:13, color:COLOR_GREEN, letterSpacing:"0.02em" }}>
              <span style={{ color:W(0.30) }}>CORRECTED: </span>
              {corrText.slice(0, corrChars)}
              {corrChars < corrText.length && (
                <span style={{ display:"inline-block", width:7, height:12, background:COLOR_GREEN, marginLeft:2, verticalAlign:"text-bottom",
                  opacity: Math.floor(frame/8)%2===0 ? 1 : 0 }} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ── Final consensus metrics after all agents complete ─────────────────────
const FINAL_METRICS = [
  { label:"SATELLITE SCORE",  value:"91/100",           color:COLOR_GREEN  },
  { label:"P50 IRR",          value:"17.8%",            color:COLOR_GREEN  },
  { label:"IRA CREDIT",       value:"$28.2M",           color:COLOR_AMBER  },
  { label:"SETBACK",          value:"150 ft (verified)", color:COLOR_GREEN  },
  { label:"CUP REQUIRED",     value:"No",               color:COLOR_GREEN  },
  { label:"GRID DIST",        value:"12.4 mi",          color:COLOR_BLUE   },
  { label:"P50 YIELD",        value:"24,000 MWh/yr",    color:COLOR_BLUE   },
  { label:"NET CAPEX",        value:"$66M post-IRA",    color:COLOR_AMBER  },
];

const ConsensusMetrics: React.FC<{ sec:number; fps:number; frame:number }> = ({ sec }) => {
  const localSec = sec - 48;

  return (
    <div style={{
      position:"absolute",
      top:36, right:52,
      width:320,
      display:"flex", flexDirection:"column", gap:5,
    }}>
      <div style={{ fontFamily:"JetBrains Mono", fontSize:9, color:COLOR_GREEN,
        letterSpacing:"0.1em", marginBottom:6, fontWeight:700 }}>
        CONSENSUS OUTPUT
      </div>
      {FINAL_METRICS.map((m, i) => {
        const op = interpolate(localSec, [i*0.35, i*0.35+0.8], [0,1], {
          extrapolateLeft:"clamp", extrapolateRight:"clamp"
        });
        const y = interpolate(localSec, [i*0.35, i*0.35+0.5], [6,0], {
          extrapolateLeft:"clamp", extrapolateRight:"clamp"
        });
        return (
          <div key={i} style={{ display:"flex", justifyContent:"space-between", opacity:op, transform:`translateY(${y}px)` }}>
            <span style={{ fontFamily:"JetBrains Mono", fontSize:10, color:W(0.35), letterSpacing:"0.04em" }}>{m.label}</span>
            <span style={{ fontFamily:"JetBrains Mono", fontSize:11, fontWeight:700, color:m.color }}>{m.value}</span>
          </div>
        );
      })}
    </div>
  );
};
