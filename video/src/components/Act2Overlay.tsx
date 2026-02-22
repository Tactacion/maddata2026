/**
 * Act 2 Overlay — React terminal layer over the Manim token explosion.
 * Types out agent status messages in sync with the visual.
 * A blinking cursor appears. Token counter ticks up.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import {
  COLOR_GREEN, COLOR_WHITE, COLOR_GHOST, COLOR_AMBER,
  COLOR_VOID, COLOR_DIM, COLOR_BLUE,
} from "../constants";

// Each entry fires at a specific second within Act 2's local frame (0-based)
const AGENT_LINES: { second: number; agentId: string; text: string; color: string }[] = [
  { second:  1, agentId: "09", text: "Locating Wheeler County zoning ordinance...", color: COLOR_WHITE },
  { second:  3, agentId: "09", text: "PDF detected: 847 pages · 600,241 chars",     color: COLOR_GREEN },
  { second:  5, agentId: "09", text: "Ingesting into Kimi k2.5 200k context...",    color: COLOR_AMBER },
  { second:  9, agentId: "09", text: "[147,832 tokens processed]",                  color: COLOR_BLUE  },
  { second: 12, agentId: "09", text: "Extracting: setback_ft = 300",                color: COLOR_WHITE },
  { second: 14, agentId: "09", text: "Extracting: cup_required = False",            color: COLOR_WHITE },
  { second: 16, agentId: "09", text: "Extracting: risk_level = LOW",                color: COLOR_GREEN },
  { second: 18, agentId: "09", text: "Extracting: timeline = 2–4 months",          color: COLOR_GREEN },
  { second: 20, agentId: "09", text: "✓ PERMITTING RISK COMPLETE",                  color: COLOR_GREEN },
];

export const Act2Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  // Which lines are visible so far
  const visibleLines = AGENT_LINES.filter(l => l.second <= currentSec);

  // Token counter — ticks from 0 to 147832 between second 5 and 12
  const tokenCount = Math.floor(
    interpolate(currentSec, [5, 12], [0, 147832], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // Panel slide-in
  const panelX = interpolate(
    frame,
    [0, fps * 1.5],
    [-460, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Panel fade out near end
  const panelOpacity = interpolate(
    currentSec,
    [28, 31],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>

      {/* ── Agent Terminal Panel (bottom-left) ── */}
      <div style={{
        position: "absolute",
        bottom: 50, left: 48,
        width: 520,
        transform: `translateX(${panelX}px)`,
        opacity: panelOpacity,
        background: "rgba(5,5,7,0.88)",
        border: `1px solid ${COLOR_GREEN}30`,
        borderRadius: 6,
        padding: "14px 16px",
        backdropFilter: "blur(12px)",
      }}>

        {/* Terminal header */}
        <div style={{
          fontFamily: "JetBrains Mono",
          fontSize: 9,
          color: COLOR_GREEN,
          letterSpacing: "0.1em",
          marginBottom: 12,
          display: "flex",
          justifyContent: "space-between",
          borderBottom: `1px solid ${COLOR_GREEN}18`,
          paddingBottom: 8,
        }}>
          <span>AGENT TERMINAL</span>
          <span style={{ color: COLOR_GHOST }}>KIMI K2.5 · 200K CTX</span>
        </div>

        {/* Lines */}
        <div style={{
          display: "flex",
          flexDirection: "column",
          gap: 5,
          maxHeight: 220,
          overflow: "hidden",
        }}>
          {visibleLines.map((line, i) => (
            <TerminalLine
              key={i}
              line={line}
              isLatest={i === visibleLines.length - 1}
              localFrame={frame - line.second * fps}
            />
          ))}
        </div>
      </div>

      {/* ── Token counter (top-right) ── */}
      {currentSec > 5 && currentSec < 22 && (
        <div style={{
          position: "absolute",
          top: 44, right: 52,
          fontFamily: "JetBrains Mono",
          fontSize: 11,
          color: COLOR_AMBER,
          letterSpacing: "0.06em",
          opacity: interpolate(currentSec, [5, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}>
          {tokenCount.toLocaleString()} TOKENS INGESTED
        </div>
      )}

      {/* ── Act label ── */}
      <div style={{
        position: "absolute",
        top: 44, left: 52,
        fontFamily: "JetBrains Mono",
        fontSize: 10,
        color: COLOR_GHOST,
        letterSpacing: "0.12em",
        opacity: interpolate(frame, [0, fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      }}>
        ACT II — COGNITION
      </div>

    </AbsoluteFill>
  );
};

// ── Single terminal line with typewriter effect ────────────────────────────
const TerminalLine: React.FC<{
  line: typeof AGENT_LINES[0];
  isLatest: boolean;
  localFrame: number;
}> = ({ line, isLatest, localFrame }) => {
  const charsPerFrame = 2.5;
  const visibleChars = Math.floor(localFrame * charsPerFrame);
  const displayText = line.text.slice(0, visibleChars);
  const showCursor = isLatest && displayText.length < line.text.length;

  return (
    <div style={{
      fontFamily: "JetBrains Mono",
      fontSize: 12,
      display: "flex",
      gap: 8,
      alignItems: "flex-start",
      lineHeight: 1.5,
    }}>
      <span style={{ color: COLOR_GREEN, opacity: 0.6, flexShrink: 0 }}>
        [{line.agentId}]
      </span>
      <span style={{ color: line.color }}>
        {displayText}
        {showCursor && (
          <span style={{
            display: "inline-block",
            width: 7,
            height: 12,
            background: COLOR_GREEN,
            marginLeft: 2,
            verticalAlign: "text-bottom",
            opacity: Math.floor(localFrame / 8) % 2 === 0 ? 1 : 0,
          }} />
        )}
      </span>
    </div>
  );
};
