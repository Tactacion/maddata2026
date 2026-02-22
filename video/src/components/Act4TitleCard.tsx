/**
 * Act 4 — The Mic Drop (20 seconds / 600 frames)
 *
 * 0–3s:    Hard cut from black. Single green dot pulses.
 * 3–8s:    "10 Agents." stamps in with spring.
 * 8–11s:   "300,000 Data Points." stamps.
 * 11–14s:  "1 Investor-Ready Asset." stamps.
 * 14–17s:  "Generated in 11 seconds." stamps in amber.
 * 17–20s:  TerraLink logo fades in below. Slow breathe.
 */
import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import {
  COLOR_GREEN, COLOR_WHITE, COLOR_GHOST, COLOR_AMBER,
  COLOR_VOID, BRAND_NAME,
} from "../constants";

const LINES = [
  { startSec: 3,  text: "10 Agents.",                   size: 96,  color: COLOR_WHITE,  weight: 900 },
  { startSec: 8,  text: "300,000 Data Points.",          size: 72,  color: COLOR_WHITE,  weight: 900 },
  { startSec: 11, text: "1 Investor-Ready Asset.",       size: 72,  color: COLOR_WHITE,  weight: 900 },
  { startSec: 14, text: "Generated in 11 seconds.",      size: 52,  color: COLOR_AMBER,  weight: 700 },
];

export const Act4TitleCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  // Background pulse glow
  const glowOpacity = Math.sin(sec * 1.2) * 0.5 + 0.5;

  // Dot at center top
  const dotScale = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 200 },
    durationInFrames: fps * 1.5,
  });

  // Logo fade at 17s
  const logoOpacity = interpolate(sec, [17, 19], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{
      background: COLOR_VOID,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 0,
    }}>

      {/* Subtle green glow behind */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(ellipse 60% 40% at 50% 50%, rgba(52,211,153,${0.03 * glowOpacity}) 0%, transparent 70%)`,
        pointerEvents: "none",
      }} />

      {/* Opening dot */}
      {sec < 4 && (
        <div style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: COLOR_GREEN,
          boxShadow: `0 0 20px rgba(52,211,153,0.6)`,
          transform: `scale(${dotScale})`,
          marginBottom: 60,
        }} />
      )}

      {/* Stamp lines */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
      }}>
        {LINES.map((line, i) => (
          <StampLine
            key={i}
            line={line}
            frame={frame}
            fps={fps}
            sec={sec}
          />
        ))}
      </div>

      {/* TerraLink logo */}
      <div style={{
        marginTop: 52,
        opacity: logoOpacity,
        display: "flex",
        alignItems: "baseline",
        gap: 10,
      }}>
        <span style={{
          fontFamily: "JetBrains Mono",
          fontSize: 22,
          fontWeight: 700,
          color: COLOR_WHITE,
          letterSpacing: "-0.02em",
        }}>
          <span style={{ color: COLOR_GREEN }}>Solaris</span>Q
        </span>
        <span style={{
          fontFamily: "JetBrains Mono",
          fontSize: 10,
          color: COLOR_GHOST,
          letterSpacing: "0.1em",
          border: `1px solid rgba(52,211,153,0.2)`,
          padding: "2px 7px",
          borderRadius: 3,
        }}>
          v4.0
        </span>
      </div>

    </AbsoluteFill>
  );
};

// ── Individual stamp line ─────────────────────────────────────────────────────
const StampLine: React.FC<{
  line: { startSec: number; text: string; size: number; color: string; weight: number };
  frame: number;
  fps: number;
  sec: number;
}> = ({ line, frame, fps, sec }) => {
  if (sec < line.startSec - 0.1) return null;

  const localFrame = Math.max(0, frame - line.startSec * fps);

  const scale = spring({
    frame: localFrame,
    fps,
    config: { damping: 10, stiffness: 300 },
    durationInFrames: fps * 0.8,
  });

  const opacity = interpolate(localFrame, [0, fps * 0.3], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Slight glitch on entry: scale goes 1.06 → 1.0
  const displayScale = interpolate(scale, [0, 0.7, 1], [0.6, 1.06, 1]);

  return (
    <div style={{
      fontFamily: "JetBrains Mono",
      fontSize: line.size,
      fontWeight: line.weight,
      color: line.color,
      letterSpacing: "-0.03em",
      lineHeight: 1.05,
      opacity,
      transform: `scale(${displayScale})`,
      transformOrigin: "center center",
      textAlign: "center",
      textShadow: line.color === COLOR_AMBER
        ? `0 0 40px rgba(251,191,36,0.35)`
        : `0 0 40px rgba(52,211,153,0.15)`,
    }}>
      {line.text}
    </div>
  );
};
