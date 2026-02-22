/**
 * arcline — "The Latent Cartographer"
 * 5-Act Cinematic Presentation — 4500 frames @ 30fps = 2.5 minutes
 *
 * Hook     0– 600  (20s)  Sarah Chen. The problem is human.
 * Problem  600–1650 (35s)  The math of why it's impossible by hand.
 * System  1650–3150 (50s)  arcline: 10 agents, live. Hallucination flex.
 * Proof   3150–3900 (25s)  The result. Wheeler County. Real numbers.
 * Close   3900–4500 (20s)  OT equation. One site. arcline.
 *
 * 100% React — no Manim video files needed.
 * Zero dead air between acts (fades are 18 frames = 0.6s).
 */
import React from "react";
import {
  AbsoluteFill, Sequence, useCurrentFrame,
  interpolate,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/JetBrainsMono";

import { ActHook }    from "./components/ActHook";
import { ActProblem } from "./components/ActProblem";
import { ActSystem }  from "./components/ActSystem";
import { ActProof }   from "./components/ActProof";
import { ActClose }   from "./components/ActClose";

import {
  HOOK_START as HOOK_START_F, HOOK_END,
  PROB_START, PROB_END,
  SYS_START, SYS_END,
  PROOF_START, PROOF_END,
  CLOSE_START, CLOSE_END,
  FADE_FRAMES, FPS, COLOR_VOID,
} from "./constants";

const { fontFamily } = loadFont();

export const ArclinePresentation: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: COLOR_VOID, fontFamily }}>

      {/* ── HOOK: Sarah Chen (0–600) ──────────────────────────────────── */}
      <Sequence from={HOOK_START_F} durationInFrames={HOOK_END} premountFor={FPS}>
        <ActHook />
      </Sequence>

      {/* ── PROBLEM: The Impossible Math (600–1650) ───────────────────── */}
      <Sequence from={PROB_START} durationInFrames={PROB_END - PROB_START} premountFor={FPS}>
        <ActProblem />
      </Sequence>

      {/* ── SYSTEM: 10 Agents, Live (1650–3150) ──────────────────────── */}
      <Sequence from={SYS_START} durationInFrames={SYS_END - SYS_START} premountFor={FPS}>
        <ActSystem />
      </Sequence>

      {/* ── PROOF: Wheeler County Result (3150–3900) ─────────────────── */}
      <Sequence from={PROOF_START} durationInFrames={PROOF_END - PROOF_START} premountFor={FPS}>
        <ActProof />
      </Sequence>

      {/* ── CLOSE: OT Equation + arcline brand (3900–4500) ──────────── */}
      <Sequence from={CLOSE_START} durationInFrames={CLOSE_END - CLOSE_START} premountFor={FPS}>
        <ActClose />
      </Sequence>

      {/* ── Black cross-fades (18 frames each) ───────────────────────── */}
      <FadeTransition atFrame={HOOK_END}   durationFrames={FADE_FRAMES} />
      <FadeTransition atFrame={PROB_END}   durationFrames={FADE_FRAMES} />
      <FadeTransition atFrame={SYS_END}    durationFrames={FADE_FRAMES} />
      <FadeTransition atFrame={PROOF_END}  durationFrames={FADE_FRAMES} />

    </AbsoluteFill>
  );
};

// ── Reusable fade-to-black transition ────────────────────────────────────
const FadeTransition: React.FC<{ atFrame: number; durationFrames: number }> = ({
  atFrame, durationFrames,
}) => {
  const frame = useCurrentFrame();
  const half  = durationFrames / 2;
  const opacity = frame < atFrame
    ? interpolate(frame, [atFrame - half, atFrame], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : interpolate(frame, [atFrame, atFrame + half], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (opacity <= 0) return null;
  return <AbsoluteFill style={{ background: COLOR_VOID, opacity, pointerEvents: "none" }} />;
};

// Keep old export name for backwards compat during transition
export const SolarisQPresentation = ArclinePresentation;
