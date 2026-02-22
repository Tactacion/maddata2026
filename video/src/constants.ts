// ── arcline Presentation — Timeline Constants ─────────────────────────────
// 2.5 minutes = 4500 frames @ 30fps
// Story arc: Problem → System → Proof (Sarah Chen persona)

export const FPS          = 30;
export const WIDTH        = 1920;
export const HEIGHT       = 1080;
export const BRAND_NAME   = "arcline";
export const TOTAL_FRAMES = 4500;
export const FADE_FRAMES  = 18;

// ── Act boundaries ────────────────────────────────────────────────────────
//  Hook     0– 600  (20s)  Sarah Chen. The problem is human.
//  Problem  600–1650 (35s)  The math of why it's impossible — by hand.
//  System  1650–3150 (50s)  arcline: 10 agents, live consensus + hallucination flex.
//  Proof   3150–3900 (25s)  The result. Real numbers. Wheeler County.
//  Close   3900–4500 (20s)  One equation. One line. arcline.

export const HOOK_START    =    0;
export const HOOK_END      =  600;

export const PROB_START    =  600;
export const PROB_END      = 1650;

export const SYS_START     = 1650;
export const SYS_END       = 3150;

export const PROOF_START   = 3150;
export const PROOF_END     = 3900;

export const CLOSE_START   = 3900;
export const CLOSE_END     = 4500;

// ── Palette ───────────────────────────────────────────────────────────────
export const COLOR_VOID    = "#050507";
export const COLOR_GREEN   = "#34d399";
export const COLOR_WHITE   = "#EAEAEA";
export const COLOR_DIM     = "rgba(255,255,255,0.42)";
export const COLOR_GHOST   = "rgba(255,255,255,0.18)";
export const COLOR_AMBER   = "#fbbf24";
export const COLOR_BLUE    = "#60a5fa";
export const COLOR_RED     = "#f87171";
export const COLOR_PURPLE  = "#a78bfa";

// ── Colour helpers ────────────────────────────────────────────────────────
export const G  = (o: number) => `rgba(52,211,153,${o})`;
export const W  = (o: number) => `rgba(255,255,255,${o})`;
export const A  = (o: number) => `rgba(251,191,36,${o})`;
export const R  = (o: number) => `rgba(248,113,113,${o})`;
export const B  = (o: number) => `rgba(96,165,250,${o})`;
