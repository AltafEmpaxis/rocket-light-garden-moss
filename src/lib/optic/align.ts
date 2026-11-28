/**
 * OPTIC align — component geometry, in the same numbers the browser uses.
 *
 * Scale (responsive.ts) decides how big a token is.
 * Align decides where the edges sit so the eye and the box agree.
 *
 *   inline padding     py + (1lh − 1cap) / 2
 *   icon outer inset   py − px          (negative half-leading)
 *   pill end           r² (1 − π/4) / pill
 *   shared corner      inner = outer − border − padding
 *   stop sharing       when the gap is 16px or more, or the inner radius would die
 *   first-line icon    (1lh − size) / 2
 *
 * The lengths that depend on the live font (lh, cap) stay in align.css.
 * This module is the part that can be tested without a browser.
 */
import { HAIRLINE_PX } from "./model.ts";
import { responsive } from "./responsive.ts";

/** 1 − π/4. Area of a corner square that a quarter-circle does not cover. */
export const PI_LOSS = 1 - Math.PI / 4;

/**
 * Past this gap, two rounded boxes are too far apart to share a center.
 * Forcing the formula either squares the inner corner or bows it the wrong way.
 */
export const BREAK_PX = 16;

export function opticalInline(py: number, linePx: number, capPx: number): number {
  return py + (linePx - capPx) / 2;
}

/** Half the line box: block padding plus half the line is the pill radius. */
export function pillRadius(py: number, linePx: number): number {
  return py + linePx / 2;
}

/**
 * Width a circular end is missing versus a square end of the same radius,
 * spread across the full pill height (2 × pill radius).
 *
 *   deficit area of both corners on one end = 2 r² (1 − π/4)
 *   height of the pill                         = 2 × pill
 *   edge                                       = r² (1 − π/4) / pill
 *
 * On a true pill, r = pill, so this is r (1 − π/4).
 */
export function curveEdge(radius: number, pill: number): number {
  if (!(pill > 0) || !(radius > 0)) return 0;
  return (PI_LOSS * radius * radius) / pill;
}

export function iconLineOffset(linePx: number, sizePx: number): number {
  return (linePx - sizePx) / 2;
}

export function shareCenter(outer: number, gap: number, breakAt = BREAK_PX): boolean {
  return gap > 0 && gap < breakAt && outer - gap > 0;
}

export function innerRadius(
  outer: number,
  border: number,
  pad: number,
  own: number,
  breakAt = BREAK_PX,
): number {
  const gap = border + pad;
  if (!shareCenter(outer, gap, breakAt)) return Math.max(0, own);
  return outer - gap;
}

/**
 * Whitespace thickness at the corner, along the 45° line between the two arcs.
 *
 *   flat gap G, outer radius Ro, inner radius Ri
 *   corner = G√2 + (Ri − Ro)(√2 − 1)
 *
 * Same radius → G√2 (8px becomes 11.31px).
 * Shared center (Ri = Ro − G) → G.
 */
export function cornerGap(outer: number, inner: number, gap: number): number {
  const root2 = Math.SQRT2;
  return gap * root2 + (inner - outer) * (root2 - 1);
}

export type OpticalOptions = {
  py?: number;
  radius?: number | "pill";
  border?: number;
  icon?: number | "lh";
  shape?: "rect" | "pill";
  scope?: "viewport" | "container";
};

function length(px: number, scope: "viewport" | "container"): string {
  if (px === 0) return "0px";
  if (Math.abs(px) <= HAIRLINE_PX) return `${px}px`;
  return scope === "container" ? responsive.container(px) : responsive.ui(px);
}

/** Variables for `.o-btn`. Pair with `data-shape="pill"` when the ends are round. */
export function optical(options: OpticalOptions = {}): Record<string, string> {
  const scope = options.scope ?? "viewport";
  const py = options.py ?? 8;
  const shape = options.shape ?? (options.radius === "pill" ? "pill" : "rect");
  const border = options.border ?? 0;
  const icon = options.icon ?? "lh";
  const vars: Record<string, string> = {
    "--o-py": length(py, scope),
    "--o-border": length(border, scope),
    "--o-icon": icon === "lh" ? "1lh" : length(icon, scope),
  };
  if (shape === "pill" || options.radius === "pill") {
    vars["--o-r"] = "var(--o-pill)";
  } else if (typeof options.radius === "number") {
    vars["--o-r"] = length(options.radius, scope);
  }
  return vars;
}

export type NestOptions = {
  radius: number;
  pad: number;
  border?: number;
  /** Used only when the gap is too wide to share a center. */
  own?: number;
  scope?: "viewport" | "container";
};

/**
 * Variables for `.o-nest`. The inner radius is computed in CSS from the
 * rendered lengths, so the corners stay concentric after the viewport scale.
 * `--o-share` is the authored decision (gap under 16px).
 */
export function nest(options: NestOptions): Record<string, string> {
  const scope = options.scope ?? "viewport";
  const border = options.border ?? 0;
  const own = options.own ?? 8;
  const gap = border + options.pad;
  return {
    "--o-outer": length(options.radius, scope),
    "--o-pad": length(options.pad, scope),
    "--o-border": length(border, scope),
    "--o-own": length(own, scope),
    "--o-share": shareCenter(options.radius, gap) ? "1" : "0",
  };
}
