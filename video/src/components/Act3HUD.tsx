/**
 * Act 3 HUD — Overlays on top of the real app screen recording.
 * The recording shows the map fly-through + ProjectPacket loading.
 *
 * HUD elements fire at specific seconds relative to Act 3 local frame (0-based):
 *   0–4s:   "PHASE 2 — INTELLIGENCE" label fades in
 *   4–10s:  Grid connection metrics snap in (left)
 *   10–16s: Financial metrics snap in (right)
 *   16–24s: IRR / NPV callouts flash
 *   24–32s: All HUD fades, site name + score centered
 *   32–40s: Fade to white (act 4 transition prep)
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import {
  COLOR_GREEN, COLOR_WHITE, COLOR_GHOST, COLOR_AMBER,
  COLOR_BLUE, COLOR_DIM, FPS,
} from "../constants";

// Metric data — matches actual TerraLink output for Wheeler County Site A
const GRID_METRICS = [
  { label: "SUBSTATION",    value: "Panhandle 345kV",  unit: ""     },
  { label: "DISTANCE",      value: "12.4",             unit: "mi"   },
  { label: "INTERCONNECT",  value: "$500K–$1.2M",      unit: ""     },
  { label: "QUEUE REGION",  value: "ERCOT South",      unit: ""     },
];

const FINANCIAL_METRICS = [
  { label: "P50 IRR",       value: "17.8%",            color: COLOR_GREEN },
  { label: "P90 IRR",       value: "14.2%",            color: COLOR_BLUE  },
  { label: "IRA CREDIT",    value: "$28.2M",           color: COLOR_AMBER },
  { label: "NET CAPEX",     value: "$66M",             color: COLOR_WHITE },
  { label: "PAYBACK",       value: "7 yrs",            color: COLOR_WHITE },
];

export const Act3HUD: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  // Phase label
  const phaseOpacity = interpolate(sec, [0.5, 2], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Grid panel: slides in from left at 4s
  const gridX = interpolate(sec, [4, 5.5], [-340, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const gridOpacity = interpolate(sec, [4, 5.5, 28, 31], [0, 1, 1, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Financial panel: slides in from right at 10s
  const finX = interpolate(sec, [10, 11.5], [340, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const finOpacity = interpolate(sec, [10, 11.5, 28, 31], [0, 1, 1, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Big IRR callout: flashes at 16–22s
  const irrOpacity = interpolate(sec, [16, 17, 22, 24], [0, 1, 1, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Site name card: 24–32s
  const siteOpacity = interpolate(sec, [24, 25.5, 34, 37], [0, 1, 1, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>

      {/* ── Phase label (top-center) ── */}
      <div style={{
        position: "absolute",
        top: 44, left: "50%",
        transform: "translateX(-50%)",
        opacity: phaseOpacity,
        fontFamily: "JetBrains Mono",
        fontSize: 11,
        color: COLOR_GHOST,
        letterSpacing: "0.14em",
      }}>
        ACT III — CONVERGENCE
      </div>

      {/* ── Grid connection panel (left) ── */}
      <div style={{
        position: "absolute",
        left: 48, top: "50%",
        transform: `translateY(-50%) translateX(${gridX}px)`,
        opacity: gridOpacity,
        width: 280,
      }}>
        <MetricPanel
          title="GRID CONNECTION"
          metrics={GRID_METRICS.map(m => ({
            label: m.label,
            value: m.unit ? `${m.value} ${m.unit}` : m.value,
            color: COLOR_WHITE,
          }))}
          accentColor={COLOR_BLUE}
        />
      </div>

      {/* ── Financial panel (right) ── */}
      <div style={{
        position: "absolute",
        right: 48, top: "50%",
        transform: `translateY(-50%) translateX(${finX}px)`,
        opacity: finOpacity,
        width: 280,
      }}>
        <MetricPanel
          title="FINANCIAL MODEL"
          metrics={FINANCIAL_METRICS.map(m => ({
            label: m.label,
            value: m.value,
            color: m.color,
          }))}
          accentColor={COLOR_GREEN}
        />
      </div>

      {/* ── Big IRR callout (center-bottom) ── */}
      {irrOpacity > 0 && (
        <div style={{
          position: "absolute",
          bottom: 80, left: "50%",
          transform: "translateX(-50%)",
          opacity: irrOpacity,
          textAlign: "center",
        }}>
          <div style={{
            fontFamily: "JetBrains Mono",
            fontSize: 9,
            color: COLOR_GHOST,
            letterSpacing: "0.14em",
            marginBottom: 6,
          }}>
            P50 INTERNAL RATE OF RETURN
          </div>
          <div style={{
            fontFamily: "JetBrains Mono",
            fontSize: 72,
            fontWeight: 900,
            color: COLOR_GREEN,
            letterSpacing: "-0.04em",
            lineHeight: 1,
            textShadow: `0 0 40px rgba(52,211,153,0.4)`,
          }}>
            17.8%
          </div>
          <div style={{
            fontFamily: "JetBrains Mono",
            fontSize: 13,
            color: COLOR_AMBER,
            marginTop: 8,
            letterSpacing: "0.06em",
          }}>
            IRA ENERGY COMMUNITY — +10% ADDER CONFIRMED
          </div>
        </div>
      )}

      {/* ── Site name card ── */}
      {siteOpacity > 0 && (
        <div style={{
          position: "absolute",
          top: 44, left: 48,
          opacity: siteOpacity,
        }}>
          <div style={{
            fontFamily: "JetBrains Mono",
            fontSize: 9,
            color: COLOR_GHOST,
            letterSpacing: "0.12em",
            marginBottom: 5,
          }}>
            SELECTED SITE
          </div>
          <div style={{
            fontFamily: "JetBrains Mono",
            fontSize: 20,
            fontWeight: 700,
            color: COLOR_WHITE,
            letterSpacing: "-0.01em",
          }}>
            Wheeler County Site A
          </div>
          <div style={{
            fontFamily: "JetBrains Mono",
            fontSize: 11,
            color: COLOR_GREEN,
            marginTop: 4,
            letterSpacing: "0.04em",
          }}>
            35.8420°N · 100.2740°W · Score: 91/100
          </div>
        </div>
      )}

      {/* ── Bottom: generation time (appears at 28s) ── */}
      <div style={{
        position: "absolute",
        bottom: 36, right: 52,
        opacity: interpolate(sec, [28, 30], [0, 1], {
          extrapolateLeft: "clamp", extrapolateRight: "clamp",
        }),
        fontFamily: "JetBrains Mono",
        fontSize: 11,
        color: COLOR_GREEN,
        letterSpacing: "0.06em",
      }}>
        Generated in <strong style={{ color: COLOR_AMBER }}>11.2s</strong>
      </div>

    </AbsoluteFill>
  );
};

// ── Reusable metric panel ─────────────────────────────────────────────────────
const MetricPanel: React.FC<{
  title: string;
  metrics: { label: string; value: string; color: string }[];
  accentColor: string;
}> = ({ title, metrics, accentColor }) => {
  return (
    <div style={{
      background: "rgba(5,5,7,0.88)",
      border: `1px solid ${accentColor}30`,
      borderRadius: 6,
      overflow: "hidden",
      backdropFilter: "blur(16px)",
    }}>
      <div style={{
        background: `${accentColor}08`,
        padding: "8px 14px",
        borderBottom: `1px solid ${accentColor}18`,
        fontFamily: "JetBrains Mono",
        fontSize: 9,
        fontWeight: 700,
        color: accentColor,
        letterSpacing: "0.1em",
      }}>
        {title}
      </div>
      <div style={{
        padding: "10px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}>
        {metrics.map((m, i) => (
          <div key={i} style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            gap: 12,
          }}>
            <span style={{
              fontFamily: "JetBrains Mono",
              fontSize: 9,
              color: "rgba(255,255,255,0.38)",
              letterSpacing: "0.06em",
              flexShrink: 0,
            }}>
              {m.label}
            </span>
            <span style={{
              fontFamily: "JetBrains Mono",
              fontSize: 13,
              fontWeight: 700,
              color: m.color,
              textAlign: "right",
            }}>
              {m.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
