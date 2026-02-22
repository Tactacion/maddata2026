import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { COLOR_GREEN, COLOR_WHITE, COLOR_GHOST, BRAND_NAME } from "../constants";

const G = (o: number) => `rgba(52,211,153,${o})`;

export const Act1Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  const logoOp   = interpolate(sec, [0, 1, 22, 26], [0, 1, 1, 0], { extrapolateLeft:"clamp", extrapolateRight:"clamp" });
  const cornerOp = interpolate(sec, [2, 3], [0, 1],                { extrapolateLeft:"clamp", extrapolateRight:"clamp" });

  // Live parcel scan counter — makes the screen feel alive
  const parcelsScanned = Math.floor(interpolate(sec, [3, 26], [0, 300_000], { extrapolateLeft:"clamp", extrapolateRight:"clamp" }));

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>

      {/* Top-left: SolarisQ wordmark */}
      <div style={{
        position: "absolute", top: 44, left: 52,
        opacity: logoOp,
        display: "flex", alignItems: "baseline", gap: 10,
      }}>
        <span style={{ fontFamily: "JetBrains Mono", fontSize: 26, fontWeight: 700, color: COLOR_WHITE, letterSpacing: "-0.02em" }}>
          <span style={{ color: COLOR_GREEN }}>Solaris</span>Q
        </span>
        <span style={{ fontFamily: "JetBrains Mono", fontSize: 10, color: COLOR_GHOST, letterSpacing: "0.1em", border: `1px solid ${G(0.3)}`, padding: "2px 7px", borderRadius: 3 }}>
          v4.0
        </span>
      </div>

      {/* Top-right: Act label */}
      <div style={{
        position: "absolute", top: 48, right: 52,
        opacity: cornerOp,
        fontFamily: "JetBrains Mono", fontSize: 11, color: COLOR_GHOST, letterSpacing: "0.12em",
      }}>
        ACT I — SITE DISCOVERY
      </div>

      {/* Bottom-left: data sources */}
      <div style={{
        position: "absolute", bottom: 36, left: 52,
        opacity: cornerOp,
        fontFamily: "JetBrains Mono", fontSize: 10, color: COLOR_GHOST, letterSpacing: "0.06em",
      }}>
        Google Earth Engine · NSRDB · OpenStreetMap · REGRID
      </div>

      {/* Bottom-right: live parcel counter */}
      <div style={{
        position: "absolute", bottom: 36, right: 52,
        opacity: cornerOp,
        fontFamily: "JetBrains Mono", fontSize: 11,
        color: COLOR_GREEN, letterSpacing: "0.04em",
      }}>
        GEE:{parcelsScanned.toLocaleString()} parcels scored
      </div>

      {/* Thin top accent line */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 1,
        background: `linear-gradient(90deg, transparent 5%, ${G(0.4)} 50%, transparent 95%)`,
        opacity: interpolate(sec, [0, 2], [0, 1], { extrapolateLeft:"clamp", extrapolateRight:"clamp" }),
      }} />
    </AbsoluteFill>
  );
};
