/**
 * Act 3 — The Data Avalanche  (40s / 1200 frames)
 *
 * Full-screen density. You are speaking over this.
 * Every beat fills the frame — no dead air.
 *
 * Beat 1  0– 7s   Stat: 2.3 billion acres. Background: coordinate grid.
 * Beat 2  7–15s   Stat: 0.4% viable. Background: shrinking bar chart.
 * Beat 3 15–24s   Data stream: full-screen satellite table + side ticker.
 * Beat 4 24–32s   Stat: 6–8 weeks per site. Background: timeline diagram.
 * Beat 5 32–40s   Zoning blizzard: 33,000 pages. Full-screen legal fragments.
 */
import React from "react";
import {
  AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring,
} from "remotion";
import {
  COLOR_VOID, COLOR_GREEN, COLOR_WHITE, COLOR_GHOST,
  COLOR_AMBER, COLOR_BLUE, COLOR_RED, BRAND_NAME,
} from "../constants";

const G = (o: number) => `rgba(52,211,153,${o})`;
const W = (o: number) => `rgba(255,255,255,${o})`;

// ── Real satellite data ───────────────────────────────────────────────────
const ROWS = [
  { lat:"35.8420",lon:"-100.2740",ghi:"5.81",slope:"2.1°",lc:"Cropland",  grid:"12.4mi",score:"91",pass:true  },
  { lat:"35.5610",lon:"-100.8120",ghi:"5.73",slope:"1.8°",lc:"Grassland", grid:"18.7mi",score:"89",pass:true  },
  { lat:"35.7340",lon:"-100.5420",ghi:"5.66",slope:"3.2°",lc:"Cropland",  grid:"9.1mi", score:"86",pass:true  },
  { lat:"35.4130",lon:"-100.1020",ghi:"5.58",slope:"4.1°",lc:"Shrubland", grid:"22.3mi",score:"83",pass:true  },
  { lat:"35.1230",lon:"-100.3110",ghi:"5.49",slope:"2.9°",lc:"Grassland", grid:"14.8mi",score:"82",pass:true  },
  { lat:"34.9820",lon:"-101.2340",ghi:"5.44",slope:"5.2°",lc:"Cropland",  grid:"31.0mi",score:"74",pass:false },
  { lat:"36.1050",lon:"-101.8870",ghi:"5.38",slope:"1.4°",lc:"Grassland", grid:"27.6mi",score:"71",pass:false },
  { lat:"34.7290",lon:"-100.9910",ghi:"5.29",slope:"6.8°",lc:"Shrubland", grid:"44.2mi",score:"63",pass:false },
  { lat:"35.3340",lon:"-102.1120",ghi:"5.21",slope:"3.7°",lc:"Cropland",  grid:"38.9mi",score:"59",pass:false },
  { lat:"36.2780",lon:"-100.4430",ghi:"5.17",slope:"2.2°",lc:"Grassland", grid:"51.1mi",score:"56",pass:false },
  { lat:"34.4910",lon:"-101.5570",ghi:"5.09",slope:"8.1°",lc:"Shrubland", grid:"67.4mi",score:"48",pass:false },
  { lat:"35.8820",lon:"-102.3340",ghi:"5.01",slope:"4.9°",lc:"Grassland", grid:"72.2mi",score:"44",pass:false },
  { lat:"33.9120",lon:"-101.0080",ghi:"4.92",slope:"9.3°",lc:"Shrubland", grid:"88.1mi",score:"38",pass:false },
  { lat:"36.5440",lon:"-102.7760",ghi:"4.84",slope:"11.2°",lc:"Grassland",grid:"103mi", score:"31",pass:false },
  { lat:"34.1230",lon:"-103.4420",ghi:"4.71",slope:"13.8°",lc:"Forest",   grid:"124mi", score:"22",pass:false },
];

// ── Zoning fragments ──────────────────────────────────────────────────────
const ZONING = [
  "§ 12.4.3 — Setback from residential structures: 300 ft minimum",
  "§ 7.2.1 — Conditional Use Permit required for installations >5MW AC",
  "Exhibit B-4: Visual Screening Requirements along county roads",
  "Sec. 18.110.040 — Maximum panel height: 20 ft above grade",
  "§ 9.3.2 — Decommissioning financial assurance: 125% of estimated cost",
  "Planning Commission public hearing: 45-day advance notice required",
  "§ 6.1.8 — Agricultural land conversion: county commissioner review",
  "Appendix D — Noise ordinance: 45 dB(A) at nearest property line",
  "§ 14.2 — Federal land adjacency triggers NEPA environmental review",
  "Sec. 22.060 — Community benefit agreement required projects >10MW",
  "§ 11.5.1 — Stormwater management plan required 90 days prior to permit",
  "Wheeler County Ord. 2022-14: Solar energy overlay district established",
  "§ 8.4 — Wildlife corridor buffer: 500 ft from designated wetlands",
  "Sec. 31.2 — County road damage bond and impact study required",
  "§ 17.9.2 — FAA Form 7460 glare study if within 5 miles of any airport",
  "§ 20.1 — Title report and ALTA survey required prior to CUP filing",
  "Sec. 45.3 — Landowner notification: 300 ft radius certified mail",
  "§ 3.8.11 — Electrical interconnection study — 180-day queue process",
];

// ─────────────────────────────────────────────────────────────────────────────
export const Act3DataAvalanche: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  return (
    <AbsoluteFill style={{ background: COLOR_VOID, overflow: "hidden" }}>

      {/* Beat 1: 0–7s */}
      <BeatFade inAt={0} outAt={7} fps={fps} frame={frame}>
        <Beat1Haystack frame={frame} fps={fps} />
      </BeatFade>

      {/* Beat 2: 7–15s */}
      <BeatFade inAt={7} outAt={15} fps={fps} frame={frame}>
        <Beat2Needle frame={frame} fps={fps} localStart={7 * fps} />
      </BeatFade>

      {/* Beat 3: 15–24s */}
      <BeatFade inAt={15} outAt={24} fps={fps} frame={frame}>
        <Beat3DataStream frame={frame} fps={fps} localStart={15 * fps} />
      </BeatFade>

      {/* Beat 4: 24–32s */}
      <BeatFade inAt={24} outAt={32} fps={fps} frame={frame}>
        <Beat4Analyst frame={frame} fps={fps} localStart={24 * fps} />
      </BeatFade>

      {/* Beat 5: 32–40s */}
      <BeatFade inAt={32} outAt={40} fps={fps} frame={frame}>
        <Beat5ZoningBlizzard frame={frame} fps={fps} localStart={32 * fps} />
      </BeatFade>

      {/* Persistent act label */}
      <div style={{
        position:"absolute", bottom:28, left:52,
        fontFamily:"JetBrains Mono", fontSize:10, color:W(0.18), letterSpacing:"0.1em",
        opacity: interpolate(sec,[0.5,1.5],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}),
      }}>
        ACT III — THE SCALE OF THE PROBLEM — {BRAND_NAME}
      </div>

    </AbsoluteFill>
  );
};

// ── Fade container ────────────────────────────────────────────────────────
const BeatFade: React.FC<{
  inAt:number; outAt:number; fps:number; frame:number; children:React.ReactNode;
}> = ({ inAt, outAt, fps, frame, children }) => {
  const op = interpolate(
    frame,
    [inAt*fps, inAt*fps+18, outAt*fps-18, outAt*fps],
    [0,1,1,0],
    { extrapolateLeft:"clamp", extrapolateRight:"clamp" }
  );
  if (op <= 0.01) return null;
  return <AbsoluteFill style={{ opacity:op }}>{children}</AbsoluteFill>;
};

// ══════════════════════════════════════════════════════════════
//  BEAT 1 — "2.3 billion acres" — The Haystack
//  Background: animated coordinate grid that looks like the earth
// ══════════════════════════════════════════════════════════════
const Beat1Haystack: React.FC<{ frame:number; fps:number }> = ({ frame, fps }) => {
  const sec = frame / fps;

  const eyeOp  = interpolate(frame, [0, fps*0.5], [0,1], { extrapolateLeft:"clamp",extrapolateRight:"clamp" });
  const numSc  = spring({ frame, fps, config:{ damping:12, stiffness:150 }, durationInFrames:fps*1.4 });
  const numOp  = interpolate(frame, [fps*0.3, fps*1.0], [0,1], { extrapolateLeft:"clamp",extrapolateRight:"clamp" });
  const unitOp = interpolate(frame, [fps*1.0, fps*1.6], [0,1], { extrapolateLeft:"clamp",extrapolateRight:"clamp" });
  const subOp  = interpolate(frame, [fps*1.5, fps*2.2], [0,1], { extrapolateLeft:"clamp",extrapolateRight:"clamp" });
  const lineW  = interpolate(frame, [fps*1.2, fps*2.0], [0, 500], { extrapolateLeft:"clamp",extrapolateRight:"clamp" });

  // Grid scrolling behind — simulates flying over the earth
  const gridOffset = (sec * 28) % 60;

  // Side stats that appear staggered to fill screen
  const SIDE_STATS = [
    { label:"US STATES",      val:"50",    unit:"jurisdictions", delay:2.0 },
    { label:"COUNTIES",       val:"3,143", unit:"zoning systems", delay:2.4 },
    { label:"PARCELS",        val:"140M+", unit:"tracked by GEE",  delay:2.8 },
    { label:"CRITERIA",       val:"12",    unit:"scored per parcel",delay:3.2 },
  ];

  return (
    <AbsoluteFill>
      {/* Scrolling coordinate grid background */}
      <svg style={{ position:"absolute",inset:0,width:"100%",height:"100%",opacity:0.06 }}>
        {Array.from({length:28},(_,i)=>(
          <line key={`v${i}`}
            x1={(i*80 - gridOffset + 1920)%1920} y1={0}
            x2={(i*80 - gridOffset + 1920)%1920} y2={1080}
            stroke={COLOR_GREEN} strokeWidth={1}/>
        ))}
        {Array.from({length:18},(_,i)=>(
          <line key={`h${i}`}
            x1={0} y1={(i*70 - gridOffset*0.4 + 1080)%1080}
            x2={1920} y2={(i*70 - gridOffset*0.4 + 1080)%1080}
            stroke={COLOR_GREEN} strokeWidth={1}/>
        ))}
      </svg>

      {/* Center: the big stat */}
      <AbsoluteFill style={{ display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:0 }}>
        {/* Glow */}
        <div style={{
          position:"absolute",
          width:"70%",height:"60%",borderRadius:"50%",
          background:`radial-gradient(ellipse, ${G(0.06 * numOp)} 0%, transparent 70%)`,
          filter:"blur(60px)", pointerEvents:"none",
        }}/>

        <div style={{ fontFamily:"JetBrains Mono",fontSize:13,fontWeight:700,color:COLOR_GREEN,letterSpacing:"0.18em",opacity:eyeOp,marginBottom:20 }}>
          THE HAYSTACK
        </div>

        <div style={{
          fontFamily:"JetBrains Mono", fontSize:110, fontWeight:900,
          color:COLOR_WHITE, letterSpacing:"-0.04em", lineHeight:0.88,
          opacity:numOp,
          transform:`scale(${interpolate(numSc,[0,0.6,1],[0.6,1.06,1])})`,
          transformOrigin:"center",
          textShadow:`0 0 100px ${G(0.25)}`,
        }}>
          2,300,000,000
        </div>

        <div style={{ fontFamily:"JetBrains Mono",fontSize:24,fontWeight:400,color:W(0.55),letterSpacing:"0.04em",opacity:unitOp,marginTop:16 }}>
          acres of US land
        </div>

        <div style={{ width:lineW,height:1,background:`linear-gradient(90deg,transparent,${G(0.5)},transparent)`,marginTop:20,marginBottom:18 }}/>

        <div style={{ fontFamily:"JetBrains Mono",fontSize:17,color:W(0.32),letterSpacing:"0.02em",opacity:subOp,maxWidth:700,textAlign:"center",lineHeight:1.7 }}>
          Every parcel. Every county. Every zoning code. Every substation.
        </div>
      </AbsoluteFill>

      {/* Right column: side stats */}
      <div style={{
        position:"absolute", right:72, top:"50%",
        transform:"translateY(-50%)",
        display:"flex",flexDirection:"column",gap:20,
      }}>
        {SIDE_STATS.map((s,i)=>{
          const op = interpolate(sec,[s.delay,s.delay+0.6],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          const y  = interpolate(sec,[s.delay,s.delay+0.5],[16,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          return (
            <div key={i} style={{ opacity:op,transform:`translateY(${y}px)`,textAlign:"right" }}>
              <div style={{ fontFamily:"JetBrains Mono",fontSize:9,color:W(0.28),letterSpacing:"0.1em",marginBottom:3 }}>{s.label}</div>
              <div style={{ fontFamily:"JetBrains Mono",fontSize:28,fontWeight:800,color:COLOR_GREEN,letterSpacing:"-0.02em",lineHeight:1 }}>{s.val}</div>
              <div style={{ fontFamily:"JetBrains Mono",fontSize:11,color:W(0.28),marginTop:2 }}>{s.unit}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ══════════════════════════════════════════════════════════════
//  BEAT 2 — "0.4% viable" — The Needle
//  Background: bar draining to near-zero
// ══════════════════════════════════════════════════════════════
const Beat2Needle: React.FC<{ frame:number; fps:number; localStart:number }> = ({ frame, fps, localStart }) => {
  const local = frame - localStart;
  const sec   = local / fps;

  const eyeOp = interpolate(local,[0,fps*0.5],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const numSc = spring({frame:local,fps,config:{damping:10,stiffness:180},durationInFrames:fps*1.2});
  const numOp = interpolate(local,[fps*0.4,fps*1.0],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const subOp = interpolate(local,[fps*1.6,fps*2.4],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const lineW = interpolate(local,[fps*1.0,fps*2.0],[0,440],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});

  // Bar animates from 100% down to 0.4%
  const barWidth = interpolate(sec,[0.3,3.5],[100,0.4],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const barOp    = interpolate(local,[fps*0.3,fps*0.8],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});

  // Criteria list — things that must ALL be true
  const CRITERIA = [
    { icon:"◉", text:"GHI > 5.0 kWh/m²/day",              pass:true  },
    { icon:"◉", text:"Terrain slope < 5°",                   pass:true  },
    { icon:"◉", text:"No protected land within 0.5mi",       pass:true  },
    { icon:"◉", text:"Substation within 25mi",               pass:true  },
    { icon:"◉", text:"Agricultural or grassland cover",       pass:true  },
    { icon:"◉", text:"No federal land adjacent",             pass:true  },
    { icon:"◉", text:"Not in flood zone",                    pass:true  },
    { icon:"◉", text:"County zoning allows solar by-right",  pass:false },
  ];

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center" }}>
        <div style={{ position:"absolute",width:"70%",height:"60%",borderRadius:"50%",
          background:`radial-gradient(ellipse, ${G(0.07 * numOp)} 0%, transparent 70%)`,filter:"blur(60px)",pointerEvents:"none"}} />

        <div style={{ fontFamily:"JetBrains Mono",fontSize:13,fontWeight:700,color:COLOR_GREEN,letterSpacing:"0.18em",opacity:eyeOp,marginBottom:20 }}>
          THE NEEDLE
        </div>

        <div style={{
          fontFamily:"JetBrains Mono",fontSize:140,fontWeight:900,
          color:COLOR_GREEN,letterSpacing:"-0.04em",lineHeight:0.85,
          opacity:numOp,
          transform:`scale(${interpolate(numSc,[0,0.6,1],[0.5,1.06,1])})`,
          transformOrigin:"center",
          textShadow:`0 0 120px ${G(0.4)}`,
        }}>
          0.4%
        </div>

        <div style={{ fontFamily:"JetBrains Mono",fontSize:22,fontWeight:400,color:W(0.50),letterSpacing:"0.04em",opacity:numOp,marginTop:14 }}>
          of US land meets utility-scale solar criteria
        </div>

        <div style={{ width:lineW,height:1,background:`linear-gradient(90deg,transparent,${G(0.5)},transparent)`,marginTop:22,marginBottom:20 }}/>

        {/* The shrinking bar */}
        <div style={{ width:640,opacity:barOp }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
            <span style={{ fontFamily:"JetBrains Mono",fontSize:10,color:W(0.28),letterSpacing:"0.08em" }}>ALL LAND</span>
            <span style={{ fontFamily:"JetBrains Mono",fontSize:10,color:COLOR_GREEN,letterSpacing:"0.08em" }}>VIABLE SITES</span>
          </div>
          <div style={{ height:12,background:W(0.06),borderRadius:2,overflow:"hidden",position:"relative" }}>
            <div style={{
              position:"absolute",left:0,top:0,bottom:0,
              width:`${barWidth}%`,
              background:`linear-gradient(90deg,${COLOR_GREEN},${G(0.7)})`,
              borderRadius:2,
              transition:"none",
            }}/>
          </div>
          <div style={{ fontFamily:"JetBrains Mono",fontSize:11,color:COLOR_GREEN,marginTop:6,textAlign:"right" }}>
            {barWidth.toFixed(1)}%
          </div>
        </div>

        <div style={{ fontFamily:"JetBrains Mono",fontSize:16,color:W(0.28),letterSpacing:"0.02em",opacity:subOp,maxWidth:680,textAlign:"center",lineHeight:1.7,marginTop:16 }}>
          Flat terrain. High sun. Near a substation. No protected land.<br/>
          All eight criteria must be true simultaneously.
        </div>
      </AbsoluteFill>

      {/* Right: criteria list */}
      <div style={{
        position:"absolute",right:60,top:"50%",transform:"translateY(-50%)",
        display:"flex",flexDirection:"column",gap:10,
      }}>
        {CRITERIA.map((c,i)=>{
          const op = interpolate(sec,[1.0+i*0.3, 1.6+i*0.3],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          return (
            <div key={i} style={{ display:"flex",alignItems:"center",gap:10,opacity:op }}>
              <span style={{ fontFamily:"JetBrains Mono",fontSize:12,color:c.pass ? COLOR_GREEN : COLOR_RED }}>{c.icon}</span>
              <span style={{ fontFamily:"JetBrains Mono",fontSize:12,color:c.pass ? W(0.65) : W(0.30),letterSpacing:"0.01em" }}>{c.text}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ══════════════════════════════════════════════════════════════
//  BEAT 3 — Data stream — full-screen satellite table
// ══════════════════════════════════════════════════════════════
const Beat3DataStream: React.FC<{ frame:number; fps:number; localStart:number }> = ({ frame, fps, localStart }) => {
  const local = frame - localStart;
  const sec   = local / fps;

  const headerOp  = interpolate(local,[0,fps*0.5],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const rowsVis   = Math.floor(interpolate(sec,[0.4,8.0],[0,ROWS.length],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}));
  const parcelCnt = Math.floor(interpolate(sec,[0.2,8.5],[0,2_300_000_000],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}));
  const elimCnt   = Math.floor(interpolate(sec,[0.5,8.5],[0,2_299_999_988],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}));

  const COLS = [
    { label:"LATITUDE",   color:COLOR_GHOST,   w:"130px" },
    { label:"LONGITUDE",  color:COLOR_GHOST,   w:"140px" },
    { label:"GHI kWh/m²", color:COLOR_AMBER,   w:"130px" },
    { label:"SLOPE",      color:COLOR_BLUE,    w:"90px"  },
    { label:"LAND COVER", color:COLOR_GREEN,   w:"130px" },
    { label:"GRID DIST",  color:COLOR_BLUE,    w:"110px" },
    { label:"SCORE",      color:COLOR_GREEN,   w:"80px"  },
    { label:"STATUS",     color:COLOR_GHOST,   w:"90px"  },
  ];

  const gridCols = COLS.map(c=>c.w).join(" ");

  return (
    <AbsoluteFill style={{ padding:"52px 64px 44px", display:"flex",flexDirection:"column" }}>

      {/* Header row */}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",opacity:headerOp,marginBottom:6 }}>
        <div style={{ fontFamily:"JetBrains Mono",fontSize:12,color:COLOR_GREEN,letterSpacing:"0.1em",fontWeight:700 }}>
          SOLARISQ — SATELLITE SCORING ENGINE — LIVE OUTPUT
        </div>
        <div style={{ fontFamily:"JetBrains Mono",fontSize:12,color:COLOR_GREEN,letterSpacing:"0.04em" }}>
          {parcelCnt.toLocaleString()} parcels scanned
        </div>
      </div>

      {/* Top accent line */}
      <div style={{ height:1,background:`linear-gradient(90deg,${G(0.6)},transparent)`,opacity:headerOp,marginBottom:18 }}/>

      {/* Column headers */}
      <div style={{ display:"grid",gridTemplateColumns:gridCols,gap:0,marginBottom:8,opacity:headerOp }}>
        {COLS.map((c,i)=>(
          <div key={i} style={{ fontFamily:"JetBrains Mono",fontSize:9,fontWeight:700,color:c.color,letterSpacing:"0.1em",opacity:0.6,paddingBottom:6,borderBottom:`1px solid ${G(0.12)}` }}>{c.label}</div>
        ))}
      </div>

      {/* Data rows */}
      <div style={{ display:"flex",flexDirection:"column",gap:1,flex:1 }}>
        {ROWS.slice(0,rowsVis).map((row,i)=>{
          const rLocal = local - (i * fps * 0.48 + fps * 0.4);
          const rOp    = interpolate(rLocal,[0,fps*0.22],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          const rY     = interpolate(rLocal,[0,fps*0.25],[10,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          const isTop  = i < 5 && row.pass;
          const scoreN = parseInt(row.score);
          const scoreC = scoreN>=85 ? COLOR_GREEN : scoreN>=70 ? COLOR_BLUE : scoreN>=55 ? COLOR_AMBER : COLOR_RED;

          return (
            <div key={i} style={{
              display:"grid",gridTemplateColumns:gridCols,gap:0,
              opacity:rOp,transform:`translateY(${rY}px)`,
              background: isTop ? G(0.05) : i%2===0 ? W(0.01) : "transparent",
              borderLeft: isTop ? `2px solid ${COLOR_GREEN}` : `2px solid transparent`,
              padding:"5px 0 5px 6px",
            }}>
              {[row.lat,row.lon,row.ghi,row.slope,row.lc,row.grid].map((v,j)=>(
                <div key={j} style={{ fontFamily:"JetBrains Mono",fontSize:12.5,color:isTop?W(0.80):W(0.42),letterSpacing:"0.01em" }}>{v}</div>
              ))}
              <div style={{ fontFamily:"JetBrains Mono",fontSize:14,fontWeight:700,color:scoreC }}>{row.score}</div>
              <div style={{ fontFamily:"JetBrains Mono",fontSize:11,color:isTop?COLOR_GREEN:COLOR_RED,fontWeight:700 }}>
                {isTop ? "PASS ✓" : "ELIM"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom counter */}
      <div style={{ display:"flex",justifyContent:"space-between",marginTop:14,paddingTop:10,borderTop:`1px solid ${G(0.08)}` }}>
        <div style={{ fontFamily:"JetBrains Mono",fontSize:11,color:W(0.22),letterSpacing:"0.04em",
          opacity:interpolate(local,[fps*4,fps*5],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}) }}>
          + {elimCnt.toLocaleString()} parcels eliminated
        </div>
        <div style={{ fontFamily:"JetBrains Mono",fontSize:11,color:COLOR_GREEN,letterSpacing:"0.04em",
          opacity:interpolate(local,[fps*5,fps*6],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}) }}>
          5 candidates advanced
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ══════════════════════════════════════════════════════════════
//  BEAT 4 — "6–8 weeks per site" — The Analyst Problem
//  Background: timeline/gantt diagram
// ══════════════════════════════════════════════════════════════
const Beat4Analyst: React.FC<{ frame:number; fps:number; localStart:number }> = ({ frame, fps, localStart }) => {
  const local = frame - localStart;
  const sec   = local / fps;

  const eyeOp = interpolate(local,[0,fps*0.4],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const numSc = spring({frame:local,fps,config:{damping:12,stiffness:180},durationInFrames:fps*1.0});
  const numOp = interpolate(local,[fps*0.3,fps*0.9],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const lineW = interpolate(local,[fps*1.0,fps*1.8],[0,500],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const subOp = interpolate(local,[fps*1.5,fps*2.2],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});

  // Gantt tasks
  const TASKS = [
    { label:"GIS data collection",      weeks:[0,1.5], color:COLOR_BLUE   },
    { label:"Satellite imagery review", weeks:[1,2.5], color:COLOR_GREEN  },
    { label:"Zoning research",          weeks:[1.5,4], color:COLOR_AMBER  },
    { label:"Land ownership lookup",    weeks:[2,3.5], color:COLOR_BLUE   },
    { label:"Grid proximity analysis",  weeks:[2.5,4], color:COLOR_GREEN  },
    { label:"Financial modelling",      weeks:[3.5,6], color:COLOR_AMBER  },
    { label:"Report writing",           weeks:[5.5,8], color:COLOR_GHOST  },
  ];
  const TOTAL_WEEKS = 8;
  const ganttW = 580;

  return (
    <AbsoluteFill style={{ display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center" }}>
      <div style={{ position:"absolute",width:"70%",height:"60%",borderRadius:"50%",
        background:`radial-gradient(ellipse,rgba(251,191,36,0.05) 0%,transparent 70%)`,filter:"blur(60px)",pointerEvents:"none"}} />

      <div style={{ fontFamily:"JetBrains Mono",fontSize:13,fontWeight:700,color:COLOR_AMBER,letterSpacing:"0.18em",opacity:eyeOp,marginBottom:20 }}>
        THE ANALYST PROBLEM
      </div>

      <div style={{
        fontFamily:"JetBrains Mono",fontSize:130,fontWeight:900,
        color:COLOR_AMBER,letterSpacing:"-0.04em",lineHeight:0.85,
        opacity:numOp,
        transform:`scale(${interpolate(numSc,[0,0.6,1],[0.5,1.06,1])})`,
        transformOrigin:"center",
        textShadow:"0 0 120px rgba(251,191,36,0.35)",
      }}>
        6–8
      </div>

      <div style={{ fontFamily:"JetBrains Mono",fontSize:22,fontWeight:400,color:W(0.50),letterSpacing:"0.04em",opacity:numOp,marginTop:12 }}>
        weeks per site evaluation — by hand
      </div>

      <div style={{ width:lineW,height:1,background:"linear-gradient(90deg,transparent,rgba(251,191,36,0.5),transparent)",marginTop:22,marginBottom:28 }}/>

      {/* Mini Gantt chart */}
      <div style={{ width:ganttW,opacity:interpolate(local,[fps*1.2,fps*2.0],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}) }}>
        <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
          {Array.from({length:9},(_,i)=>(
            <span key={i} style={{ fontFamily:"JetBrains Mono",fontSize:9,color:W(0.22) }}>W{i}</span>
          ))}
        </div>
        {TASKS.map((t,i)=>{
          const taskOp = interpolate(sec,[1.5+i*0.25,2.0+i*0.25],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          const barFull = interpolate(local,[fps*(1.5+i*0.25),fps*(2.5+i*0.25)],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          const left = (t.weeks[0]/TOTAL_WEEKS)*ganttW;
          const width = ((t.weeks[1]-t.weeks[0])/TOTAL_WEEKS)*ganttW * barFull;
          return (
            <div key={i} style={{ display:"flex",alignItems:"center",gap:10,marginBottom:7,opacity:taskOp }}>
              <div style={{ fontFamily:"JetBrains Mono",fontSize:10,color:W(0.40),width:200,textAlign:"right",letterSpacing:"0.01em",flexShrink:0 }}>{t.label}</div>
              <div style={{ position:"relative",flex:1,height:16 }}>
                <div style={{ position:"absolute",left,width,height:"100%",background:t.color,borderRadius:2,opacity:0.75 }}/>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ fontFamily:"JetBrains Mono",fontSize:15,color:W(0.28),opacity:subOp,marginTop:22,maxWidth:640,textAlign:"center",lineHeight:1.7 }}>
        A developer screens 40–60 sites per project.<br/>
        That's <span style={{ color:COLOR_AMBER }}>up to a full year</span> of analyst time. Per deal.
      </div>
    </AbsoluteFill>
  );
};

// ══════════════════════════════════════════════════════════════
//  BEAT 5 — Zoning blizzard — full-screen legal fragment storm
// ══════════════════════════════════════════════════════════════
const Beat5ZoningBlizzard: React.FC<{ frame:number; fps:number; localStart:number }> = ({ frame, fps, localStart }) => {
  const local = frame - localStart;
  const sec   = local / fps;

  const headerSc = spring({frame:local,fps,config:{damping:14,stiffness:200},durationInFrames:fps*0.9});
  const headerOp = interpolate(local,[0,fps*0.6],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const pageCnt  = Math.floor(interpolate(sec,[0.5,7],[0,33000],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}));
  const fragVis  = Math.floor(interpolate(sec,[0.8,7.5],[0,ZONING.length],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}));
  const kickerOp = interpolate(local,[fps*6.5,fps*7.2],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});

  return (
    <AbsoluteFill style={{ padding:"48px 72px",display:"flex",flexDirection:"column" }}>

      {/* Header row */}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",opacity:headerOp,marginBottom:4 }}>
        <div>
          <div style={{ fontFamily:"JetBrains Mono",fontSize:13,fontWeight:700,color:COLOR_AMBER,letterSpacing:"0.16em",marginBottom:10 }}>
            THE LEGAL TEXT PROBLEM
          </div>
          <div style={{
            fontFamily:"JetBrains Mono",fontSize:96,fontWeight:900,
            color:COLOR_WHITE,letterSpacing:"-0.04em",lineHeight:0.88,
            transform:`scale(${interpolate(headerSc,[0,0.6,1],[0.7,1.04,1])})`,
            transformOrigin:"left center",
          }}>
            33,000
          </div>
          <div style={{ fontFamily:"JetBrains Mono",fontSize:20,color:W(0.42),letterSpacing:"0.03em",marginTop:8 }}>
            pages of county zoning law — per project
          </div>
        </div>

        {/* Live counter */}
        <div style={{ textAlign:"right",opacity:interpolate(local,[fps*0.3,fps*0.9],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}) }}>
          <div style={{ fontFamily:"JetBrains Mono",fontSize:10,color:W(0.25),letterSpacing:"0.1em",marginBottom:4 }}>
            PAGES READ BY KIMI K2.5
          </div>
          <div style={{ fontFamily:"JetBrains Mono",fontSize:48,fontWeight:800,color:COLOR_GREEN,letterSpacing:"-0.03em",textShadow:`0 0 40px ${G(0.4)}` }}>
            {pageCnt.toLocaleString()}
          </div>
          <div style={{ fontFamily:"JetBrains Mono",fontSize:11,color:W(0.22),marginTop:4 }}>
            200,000 token context window
          </div>
        </div>
      </div>

      {/* Accent line */}
      <div style={{ height:1,background:`linear-gradient(90deg,rgba(251,191,36,0.5),transparent)`,opacity:headerOp,marginBottom:20 }}/>

      {/* Fragment stream — two columns */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"4px 32px",flex:1 }}>
        {ZONING.slice(0,fragVis).map((frag,i)=>{
          const fLocal = local - (i*fps*0.32 + fps*0.8);
          const fOp = interpolate(fLocal,[0,fps*0.18],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          const fX  = interpolate(fLocal,[0,fps*0.22],[-14,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
          const isNew = i===fragVis-1;
          return (
            <div key={i} style={{ display:"flex",alignItems:"center",gap:8,opacity:fOp,transform:`translateX(${fX}px)` }}>
              <div style={{ width:4,height:4,borderRadius:"50%",flexShrink:0,
                background:isNew?COLOR_GREEN:W(0.18),
                boxShadow:isNew?`0 0 8px ${COLOR_GREEN}`:"none" }}/>
              <div style={{ fontFamily:"JetBrains Mono",fontSize:11.5,
                color:isNew?W(0.80):W(0.32),letterSpacing:"0.01em",lineHeight:1.4 }}>
                {frag}
              </div>
            </div>
          );
        })}
      </div>

      {/* Kicker */}
      <div style={{ marginTop:16,paddingTop:12,borderTop:`1px solid ${W(0.06)}`,opacity:kickerOp,
        display:"flex",justifyContent:"space-between",alignItems:"baseline" }}>
        <div style={{ fontFamily:"JetBrains Mono",fontSize:14,color:W(0.30),letterSpacing:"0.03em" }}>
          A human reads 50 pages/hour. That's{" "}
          <span style={{ color:COLOR_AMBER }}>660 hours.</span>
        </div>
        <div style={{ fontFamily:"JetBrains Mono",fontSize:14,color:W(0.30),letterSpacing:"0.03em" }}>
          Kimi k2.5 does it in{" "}
          <span style={{ color:COLOR_GREEN }}>11 seconds.</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
