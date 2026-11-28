/**
 * OPTIC — drop-in optical scale for any CSS value.
 *
 *   fontSize: responsive(16)
 *   padding:  responsive("10px", "20px")
 *   border:   responsive("1px solid #e2e8f0")   // 1px stays 1px
 *   hero:     responsive.display(72)
 *   card:     responsive.container(18)          // needs .optic-box > .optic-fit
 *
 * Requires `optic.css` once, on the document. The heavy math runs in two
 * custom properties on :root. Every call below is a short calc() against
 * those properties — nothing listens for resize.
 *
 * Numbers are CSS reference pixels (16px = 1rem). Strings without a length
 * unit pass through, so line-height `responsive("1.5")` stays unitless.
 * `em` is never rewritten: it belongs to the parent, not the viewport.
 */
import { BLEND_HI, BLEND_LO, displayWeight, HAIRLINE_PX, ROOT_PX } from "./model.ts";

const ABSOLUTE_TO_PX: Record<string, number> = {
  px: 1,
  pt: 96 / 72,
  pc: 16,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  q: 96 / 101.6,
};

const PASS_THROUGH =
  /^(?:clamp|calc|min|max|pow|sqrt|hypot|sign|abs|round|mod|rem|progress|color-mix|oklch|lch|lab|hsl|hsla|rgb|rgba|hwb|color|var|env|attr|url)\s*\(/i;

const EMBEDDED_FN = /\b(?:var|url|env|attr|expression)\s*\(/i;

type Scope = "viewport" | "container";
type Lane = "auto" | "ui" | "display" | "lock";

export type ResponsiveMap = Record<string, number | string | null | undefined>;

type ResponsiveCall = {
  (value: number | string): string;
  (...values: Array<number | string>): string;
  (map: ResponsiveMap): Record<string, string>;
};

export type ResponsiveFn = ResponsiveCall & {
  ui: ResponsiveCall;
  display: ResponsiveCall;
  lock: ResponsiveCall;
  container: ResponsiveCall;
};

function trimNum(n: number): string {
  if (Object.is(n, -0) || n === 0) return "0";
  const rounded = Math.round(n * 10000) / 10000;
  return String(rounded);
}

function isMap(value: unknown): value is ResponsiveMap {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function factorExpression(weight: number, scope: Scope): string {
  const ui = scope === "container" ? "var(--optic-c-ui)" : "var(--optic-ui)";
  const display = scope === "container" ? "var(--optic-c-display)" : "var(--optic-display)";
  const blend =
    weight <= 0
      ? ui
      : weight >= 1
        ? display
        : `(${trimNum(Math.round((1 - weight) * 10000) / 10000)} * ${ui} + ${trimNum(weight)} * ${display})`;
  return `max(0.35, 1 + (${blend} - 1) * var(--optic-distance))`;
}

function fluidPx(px: number, scope: Scope, lane: Lane): string {
  if (px === 0) return "0";
  const mag = Math.abs(px);
  if (mag <= HAIRLINE_PX) return `${trimNum(px)}px`;
  const weight = lane === "lock" ? null : lane === "ui" ? 0 : lane === "display" ? 1 : displayWeight(mag);
  const signed = trimNum(px);
  if (weight === null) {
    return `calc((${signed} / var(--optic-root)) * 1rem)`;
  }
  return `calc((${signed} / var(--optic-root)) * 1rem * ${factorExpression(weight, scope)})`;
}

function fluidRem(rem: number, scope: Scope, lane: Lane): string {
  if (rem === 0) return "0";
  const px = rem * ROOT_PX;
  const mag = Math.abs(px);
  if (mag <= HAIRLINE_PX) return `${trimNum(px)}px`;
  const weight = lane === "lock" ? null : lane === "ui" ? 0 : lane === "display" ? 1 : displayWeight(mag);
  if (weight === null) return `${trimNum(rem)}rem`;
  return `calc(${trimNum(rem)}rem * ${factorExpression(weight, scope)})`;
}

function transformToken(numeric: number, unit: string, scope: Scope, lane: Lane): string {
  const u = unit.toLowerCase();
  if (u === "rem") return fluidRem(numeric, scope, lane);
  const scale = ABSOLUTE_TO_PX[u];
  if (scale === undefined) return `${trimNum(numeric)}${unit}`;
  return fluidPx(numeric * scale, scope, lane);
}

function transformString(input: string, scope: Scope, lane: Lane): string {
  const trimmed = input.trim();
  if (!trimmed) return trimmed;

  const important = trimmed.match(/^(.*?)(\s*!important)\s*$/i);
  if (important?.[1] && important[2]) {
    return `${transformString(important[1], scope, lane)}${important[2]}`;
  }

  if (PASS_THROUGH.test(trimmed) || EMBEDDED_FN.test(trimmed)) return trimmed;

  return trimmed.replace(
    /(?<![\w.-])(-?(?:\d+\.?\d*|\.\d+))(px|rem|pt|pc|in|cm|mm|q)(?![\w-])/gi,
    (full, numStr: string, unitStr: string) => {
      const numeric = Number.parseFloat(numStr);
      if (!Number.isFinite(numeric)) return full;
      return transformToken(numeric, unitStr, scope, lane);
    },
  );
}

function transformValue(
  input: number | string | null | undefined,
  scope: Scope,
  lane: Lane,
): string {
  if (typeof input === "number" && Number.isFinite(input)) return fluidPx(input, scope, lane);
  if (typeof input !== "string") return "";
  return transformString(input, scope, lane);
}

function emit(
  values: Array<number | string | ResponsiveMap | null | undefined>,
  scope: Scope,
  lane: Lane,
): string | Record<string, string> {
  if (values.length === 1 && isMap(values[0])) {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(values[0])) {
      out[key] = transformValue(value, scope, lane);
    }
    return out;
  }
  if (values.length === 0) return "0";
  return values
    .map((value) => (isMap(value) ? "" : transformValue(value, scope, lane)))
    .join(" ");
}

function create(scope: Scope, lane: Lane): ResponsiveCall {
  function fn(...values: Array<number | string>): string;
  function fn(map: ResponsiveMap): Record<string, string>;
  function fn(
    ...values: Array<number | string | ResponsiveMap>
  ): string | Record<string, string> {
    return emit(values, scope, lane);
  }
  return fn as ResponsiveCall;
}

export const responsive: ResponsiveFn = Object.assign(create("viewport", "auto"), {
  ui: create("viewport", "ui"),
  display: create("viewport", "display"),
  lock: create("viewport", "lock"),
  container: create("container", "auto"),
});

export { BLEND_HI, BLEND_LO };
