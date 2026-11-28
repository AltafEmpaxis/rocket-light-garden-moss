/**
 * OPTIC — the mathematical model.
 *
 * Must stay in lockstep with `optic.css`. The browser computes the same
 * curve; this module exists so tests, the chart, and device presets can
 * predict it without reading layout.
 *
 *   r = geometricMean(inline, block) / geometricMean(1440px, 900px)
 *   f = 1 + A(r) · tanh(B · ln r)
 *   A(r) eases from A− below the identity frame to A+ above it
 *
 * Identity is a 1440×900 design frame: tokens appear exactly as authored.
 * tanh soft-bounds both tails so a watch never collapses and a wall never
 * runs away. The UI lane is flat enough for body text; the display lane
 * is for heroes. Magnitude picks the lane.
 */

export const BASIS = 11.3842;
export const IDENTITY_WIDTH = 1440;
export const IDENTITY_HEIGHT = 900;
export const ROOT_PX = 16;
export const HAIRLINE_PX = 2;
export const BLEND_LO = 28;
export const BLEND_HI = 72;
export const SHARP = 3;
export const FACTOR_FLOOR = 0.35;

export type LaneName = "ui" | "display" | "containerUi" | "containerDisplay";

export const LANES: Record<
  LaneName,
  { readonly below: number; readonly above: number; readonly beta: number }
> = {
  ui: { below: 0.09, above: 0.46, beta: 1.15 },
  display: { below: 0.26, above: 0.62, beta: 1.05 },
  containerUi: { below: 0.22, above: 0.36, beta: 0.72 },
  containerDisplay: { below: 0.38, above: 0.52, beta: 0.8 },
};

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** CSS `tanh` via exp, so the model can't drift from the stylesheet. */
export function tanh(x: number): number {
  const e = Math.exp(2 * x);
  return (e - 1) / (e + 1);
}

export function ratioFromEdges(inlinePx: number, blockPx: number): number {
  const geo = Math.sqrt(Math.max(inlinePx, 0) * Math.max(blockPx, 0));
  return clamp(geo / BASIS, 0.02, 40);
}

/** Geometric mean of a viewport, using 1% edges the way `1vi` does. */
export function ratioFromViewport(width: number, height: number): number {
  return ratioFromEdges(width / 100, height / 100);
}

/** Container identity is the design-frame width (1440), inline axis only. */
export function ratioFromContainer(inlinePx: number): number {
  return clamp(inlinePx / 100 / 14.4, 0.02, 40);
}

export function laneFactor(ratio: number, lane: LaneName): number {
  const spec = LANES[lane];
  const rc = clamp(ratio, 0.02, 40);
  const u = Math.log(rc);
  const side = 0.5 + 0.5 * tanh(SHARP * u);
  const amp = spec.below + (spec.above - spec.below) * side;
  return 1 + amp * tanh(spec.beta * u);
}

/** 0 = pure UI lane, 1 = pure display lane. */
export function displayWeight(pixelValue: number): number {
  const mag = Math.abs(pixelValue);
  if (mag <= BLEND_LO) return 0;
  if (mag >= BLEND_HI) return 1;
  const t = Math.log(mag / BLEND_LO) / Math.log(BLEND_HI / BLEND_LO);
  const s = t * t * (3 - 2 * t);
  return Math.round(s * 10000) / 10000;
}

export function combinedFactor(
  pixelValue: number,
  ratio: number,
  scope: "viewport" | "container" = "viewport",
): number {
  const mag = Math.abs(pixelValue);
  if (mag === 0 || mag <= HAIRLINE_PX) return 1;
  const w = displayWeight(mag);
  const ui = laneFactor(ratio, scope === "container" ? "containerUi" : "ui");
  const display = laneFactor(ratio, scope === "container" ? "containerDisplay" : "display");
  return (1 - w) * ui + w * display;
}

export function applyDistance(factor: number, distance = 1): number {
  return Math.max(FACTOR_FLOOR, 1 + (factor - 1) * distance);
}

/** The previous engine: `0.45 + 0.55 · r^0.42`. Kept for the comparison. */
export function legacyFactor(ratio: number): number {
  return 0.45 + 0.55 * Math.pow(Math.max(ratio, 0), 0.42);
}

export function companionHeight(width: number): number {
  if (width <= 520) return Math.round(width * (844 / 390));
  if (width <= 900) return Math.round(width * (1112 / 834));
  return Math.round(width * (900 / 1440));
}

export type DevicePreset = {
  id: string;
  label: string;
  detail: string;
  width: number;
  height: number;
};

export const DEVICES: readonly DevicePreset[] = [
  { id: "watch", label: "Watch", detail: "184 × 224", width: 184, height: 224 },
  { id: "phone", label: "Phone", detail: "390 × 844", width: 390, height: 844 },
  { id: "tablet", label: "Tablet", detail: "834 × 1112", width: 834, height: 1112 },
  { id: "laptop", label: "Laptop", detail: "1280 × 800", width: 1280, height: 800 },
  { id: "desk", label: "Desk", detail: "1440 × 900", width: 1440, height: 900 },
  { id: "fhd", label: "Monitor", detail: "1920 × 1080", width: 1920, height: 1080 },
  { id: "qhd", label: "Studio", detail: "2560 × 1440", width: 2560, height: 1440 },
  { id: "wall", label: "Wall", detail: "5120 × 2160", width: 5120, height: 2160 },
];

export function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
