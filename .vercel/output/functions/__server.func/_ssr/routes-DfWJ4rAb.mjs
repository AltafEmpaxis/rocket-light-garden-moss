import { i as __toESM } from "../_runtime.mjs";
import { a as require_jsx_runtime, o as require_react } from "../_libs/@radix-ui/react-collection+[...].mjs";
import { n as Copy, r as Check } from "../_libs/lucide-react.mjs";
import { i as SliderTrack, n as SliderRange, r as SliderThumb, t as Slider } from "../_libs/@radix-ui/react-slider+[...].mjs";
import { a as CartesianGrid, i as Line, n as YAxis, o as ResponsiveContainer, r as XAxis, s as Tooltip, t as LineChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-DfWJ4rAb.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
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
var BASIS = 11.3842;
var FACTOR_FLOOR = .35;
var LANES = {
	ui: {
		below: .09,
		above: .46,
		beta: 1.15
	},
	display: {
		below: .26,
		above: .62,
		beta: 1.05
	},
	containerUi: {
		below: .22,
		above: .36,
		beta: .72
	},
	containerDisplay: {
		below: .38,
		above: .52,
		beta: .8
	}
};
function clamp(n, lo, hi) {
	return Math.min(hi, Math.max(lo, n));
}
/** CSS `tanh` via exp, so the model can't drift from the stylesheet. */
function tanh(x) {
	const e = Math.exp(2 * x);
	return (e - 1) / (e + 1);
}
function ratioFromEdges(inlinePx, blockPx) {
	return clamp(Math.sqrt(Math.max(inlinePx, 0) * Math.max(blockPx, 0)) / BASIS, .02, 40);
}
/** Geometric mean of a viewport, using 1% edges the way `1vi` does. */
function ratioFromViewport(width, height) {
	return ratioFromEdges(width / 100, height / 100);
}
function laneFactor(ratio, lane) {
	const spec = LANES[lane];
	const rc = clamp(ratio, .02, 40);
	const u = Math.log(rc);
	const side = .5 + .5 * tanh(3 * u);
	return 1 + (spec.below + (spec.above - spec.below) * side) * tanh(spec.beta * u);
}
/** 0 = pure UI lane, 1 = pure display lane. */
function displayWeight(pixelValue) {
	const mag = Math.abs(pixelValue);
	if (mag <= 28) return 0;
	if (mag >= 72) return 1;
	const t = Math.log(mag / 28) / Math.log(72 / 28);
	const s = t * t * (3 - 2 * t);
	return Math.round(s * 1e4) / 1e4;
}
function combinedFactor(pixelValue, ratio, scope = "viewport") {
	const mag = Math.abs(pixelValue);
	if (mag === 0 || mag <= 2) return 1;
	const w = displayWeight(mag);
	const ui = laneFactor(ratio, scope === "container" ? "containerUi" : "ui");
	const display = laneFactor(ratio, scope === "container" ? "containerDisplay" : "display");
	return (1 - w) * ui + w * display;
}
function applyDistance(factor, distance = 1) {
	return Math.max(FACTOR_FLOOR, 1 + (factor - 1) * distance);
}
/** The previous engine: `0.45 + 0.55 · r^0.42`. Kept for the comparison. */
function legacyFactor(ratio) {
	return .45 + .55 * Math.pow(Math.max(ratio, 0), .42);
}
function companionHeight(width) {
	if (width <= 520) return Math.round(width * (844 / 390));
	if (width <= 900) return Math.round(width * (1112 / 834));
	return Math.round(width * (900 / 1440));
}
var DEVICES = [
	{
		id: "watch",
		label: "Watch",
		detail: "184 × 224",
		width: 184,
		height: 224
	},
	{
		id: "phone",
		label: "Phone",
		detail: "390 × 844",
		width: 390,
		height: 844
	},
	{
		id: "tablet",
		label: "Tablet",
		detail: "834 × 1112",
		width: 834,
		height: 1112
	},
	{
		id: "laptop",
		label: "Laptop",
		detail: "1280 × 800",
		width: 1280,
		height: 800
	},
	{
		id: "desk",
		label: "Desk",
		detail: "1440 × 900",
		width: 1440,
		height: 900
	},
	{
		id: "fhd",
		label: "Monitor",
		detail: "1920 × 1080",
		width: 1920,
		height: 1080
	},
	{
		id: "qhd",
		label: "Studio",
		detail: "2560 × 1440",
		width: 2560,
		height: 1440
	},
	{
		id: "wall",
		label: "Wall",
		detail: "5120 × 2160",
		width: 5120,
		height: 2160
	}
];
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
var ABSOLUTE_TO_PX = {
	px: 1,
	pt: 96 / 72,
	pc: 16,
	in: 96,
	cm: 96 / 2.54,
	mm: 96 / 25.4,
	q: 96 / 101.6
};
var PASS_THROUGH = /^(?:clamp|calc|min|max|pow|sqrt|hypot|sign|abs|round|mod|rem|progress|color-mix|oklch|lch|lab|hsl|hsla|rgb|rgba|hwb|color|var|env|attr|url)\s*\(/i;
var EMBEDDED_FN = /\b(?:var|url|env|attr|expression)\s*\(/i;
function trimNum(n) {
	if (Object.is(n, -0) || n === 0) return "0";
	const rounded = Math.round(n * 1e4) / 1e4;
	return String(rounded);
}
function isMap(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function factorExpression(weight, scope) {
	const ui = scope === "container" ? "var(--optic-c-ui)" : "var(--optic-ui)";
	const display = scope === "container" ? "var(--optic-c-display)" : "var(--optic-display)";
	return `max(0.35, 1 + (${weight <= 0 ? ui : weight >= 1 ? display : `(${trimNum(Math.round((1 - weight) * 1e4) / 1e4)} * ${ui} + ${trimNum(weight)} * ${display})`} - 1) * var(--optic-distance))`;
}
function fluidPx(px, scope, lane) {
	if (px === 0) return "0";
	const mag = Math.abs(px);
	if (mag <= 2) return `${trimNum(px)}px`;
	const weight = lane === "lock" ? null : lane === "ui" ? 0 : lane === "display" ? 1 : displayWeight(mag);
	const signed = trimNum(px);
	if (weight === null) return `calc((${signed} / var(--optic-root)) * 1rem)`;
	return `calc((${signed} / var(--optic-root)) * 1rem * ${factorExpression(weight, scope)})`;
}
function fluidRem(rem, scope, lane) {
	if (rem === 0) return "0";
	const px = rem * 16;
	const mag = Math.abs(px);
	if (mag <= 2) return `${trimNum(px)}px`;
	const weight = lane === "lock" ? null : lane === "ui" ? 0 : lane === "display" ? 1 : displayWeight(mag);
	if (weight === null) return `${trimNum(rem)}rem`;
	return `calc(${trimNum(rem)}rem * ${factorExpression(weight, scope)})`;
}
function transformToken(numeric, unit, scope, lane) {
	const u = unit.toLowerCase();
	if (u === "rem") return fluidRem(numeric, scope, lane);
	const scale = ABSOLUTE_TO_PX[u];
	if (scale === void 0) return `${trimNum(numeric)}${unit}`;
	return fluidPx(numeric * scale, scope, lane);
}
function transformString(input, scope, lane) {
	const trimmed = input.trim();
	if (!trimmed) return trimmed;
	const important = trimmed.match(/^(.*?)(\s*!important)\s*$/i);
	if (important?.[1] && important[2]) return `${transformString(important[1], scope, lane)}${important[2]}`;
	if (PASS_THROUGH.test(trimmed) || EMBEDDED_FN.test(trimmed)) return trimmed;
	return trimmed.replace(/(?<![\w.-])(-?(?:\d+\.?\d*|\.\d+))(px|rem|pt|pc|in|cm|mm|q)(?![\w-])/gi, (full, numStr, unitStr) => {
		const numeric = Number.parseFloat(numStr);
		if (!Number.isFinite(numeric)) return full;
		return transformToken(numeric, unitStr, scope, lane);
	});
}
function transformValue(input, scope, lane) {
	if (typeof input === "number" && Number.isFinite(input)) return fluidPx(input, scope, lane);
	if (typeof input !== "string") return "";
	return transformString(input, scope, lane);
}
function emit(values, scope, lane) {
	if (values.length === 1 && isMap(values[0])) {
		const out = {};
		for (const [key, value] of Object.entries(values[0])) out[key] = transformValue(value, scope, lane);
		return out;
	}
	if (values.length === 0) return "0";
	return values.map((value) => isMap(value) ? "" : transformValue(value, scope, lane)).join(" ");
}
function create(scope, lane) {
	function fn(...values) {
		return emit(values, scope, lane);
	}
	return fn;
}
var responsive = Object.assign(create("viewport", "auto"), {
	ui: create("viewport", "ui"),
	display: create("viewport", "display"),
	lock: create("viewport", "lock"),
	container: create("container", "auto")
});
var optic_default = "/*\n * OPTIC — optical scale, computed once.\n *\n * r = sqrt(inline · block) / 11.3842\n *     inline = (svi + lvi) / 2,  block = (svb + lvb) / 2\n *     11.3842 = sqrt(14.4 × 9), the 1440×900 identity frame\n *\n * f = 1 + A(r) · tanh(B · ln r)\n *     A eases from A− (below the frame) to A+ (above it)\n *     tanh(x) = (exp(2x) − 1) / (exp(2x) + 1)\n *\n * Lanes (keep in sync with model.ts):\n *   UI       A− 0.09  A+ 0.46  B 1.15     body, space ≤ 28px\n *   Display  A− 0.26  A+ 0.62  B 1.05     heroes ≥ 72px\n *   C-UI     A− 0.22  A+ 0.36  B 0.72     container inline\n *   C-Disp   A− 0.38  A+ 0.52  B 0.80\n *\n * Typed length division (1vi / 1px) is Baseline Newly Available, late 2026.\n * Where it is missing the registered properties stay at 1, so every token\n * is just the authored rem size. No broken declarations, no resize listener.\n *\n * --optic-distance  multiplies the delta from 1. 1 = as designed.\n *                   0 flattens the scale. ~1.4 pushes a far-field wall.\n * --optic-root      reference pixels in 1rem. Default 16.\n * --optic-r-override  set on .optic-scope to preview another viewport.\n */\n\n@property --optic-r {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 1;\n}\n@property --optic-u {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 0;\n}\n@property --optic-ui {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 1;\n}\n@property --optic-display {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 1;\n}\n@property --optic-c-r {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 1;\n}\n@property --optic-c-u {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 0;\n}\n@property --optic-c-ui {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 1;\n}\n@property --optic-c-display {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 1;\n}\n@property --optic-distance {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 1;\n}\n@property --optic-root {\n  syntax: \"<number>\";\n  inherits: true;\n  initial-value: 16;\n}\n\n:root {\n  --optic-r: 1;\n  --optic-u: 0;\n  --optic-ui: 1;\n  --optic-display: 1;\n  --optic-c-r: 1;\n  --optic-c-u: 0;\n  --optic-c-ui: 1;\n  --optic-c-display: 1;\n  --optic-distance: 1;\n  --optic-root: 16;\n}\n\n@supports (opacity: calc(1px / 1px)) {\n  :root,\n  .optic-scope {\n    --optic-r: clamp(\n      0.02,\n      var(\n        --optic-r-override,\n        sqrt(((1svi + 1lvi) / 2 / 1px) * ((1svb + 1lvb) / 2 / 1px)) / 11.3842\n      ),\n      40\n    );\n    --optic-u: log(var(--optic-r));\n    --optic-ui: calc(\n      1 +\n        (\n          0.09 +\n            (0.46 - 0.09) *\n            (0.5 + 0.5 * ((exp(calc(6 * var(--optic-u))) - 1) / (exp(calc(6 * var(--optic-u))) + 1)))\n        ) *\n        ((exp(calc(2.3 * var(--optic-u))) - 1) / (exp(calc(2.3 * var(--optic-u))) + 1))\n    );\n    --optic-display: calc(\n      1 +\n        (\n          0.26 +\n            (0.62 - 0.26) *\n            (0.5 + 0.5 * ((exp(calc(6 * var(--optic-u))) - 1) / (exp(calc(6 * var(--optic-u))) + 1)))\n        ) *\n        ((exp(calc(2.1 * var(--optic-u))) - 1) / (exp(calc(2.1 * var(--optic-u))) + 1))\n    );\n    --optic-c-r: clamp(0.02, var(--optic-c-r-override, (1cqi / 1px) / 14.4), 40);\n    --optic-c-u: log(var(--optic-c-r));\n    --optic-c-ui: calc(\n      1 +\n        (\n          0.22 +\n            (0.36 - 0.22) *\n            (\n              0.5 +\n                0.5 *\n                ((exp(calc(6 * var(--optic-c-u))) - 1) / (exp(calc(6 * var(--optic-c-u))) + 1))\n            )\n        ) *\n        ((exp(calc(1.44 * var(--optic-c-u))) - 1) / (exp(calc(1.44 * var(--optic-c-u))) + 1))\n    );\n    --optic-c-display: calc(\n      1 +\n        (\n          0.38 +\n            (0.52 - 0.38) *\n            (\n              0.5 +\n                0.5 *\n                ((exp(calc(6 * var(--optic-c-u))) - 1) / (exp(calc(6 * var(--optic-c-u))) + 1))\n            )\n        ) *\n        ((exp(calc(1.6 * var(--optic-c-u))) - 1) / (exp(calc(1.6 * var(--optic-c-u))) + 1))\n    );\n  }\n\n  /* Recompute container lanes in the container's own context. */\n  .optic-fit {\n    --optic-c-r: clamp(0.02, var(--optic-c-r-override, (1cqi / 1px) / 14.4), 40);\n    --optic-c-u: log(var(--optic-c-r));\n    --optic-c-ui: calc(\n      1 +\n        (\n          0.22 +\n            (0.36 - 0.22) *\n            (\n              0.5 +\n                0.5 *\n                ((exp(calc(6 * var(--optic-c-u))) - 1) / (exp(calc(6 * var(--optic-c-u))) + 1))\n            )\n        ) *\n        ((exp(calc(1.44 * var(--optic-c-u))) - 1) / (exp(calc(1.44 * var(--optic-c-u))) + 1))\n    );\n    --optic-c-display: calc(\n      1 +\n        (\n          0.38 +\n            (0.52 - 0.38) *\n            (\n              0.5 +\n                0.5 *\n                ((exp(calc(6 * var(--optic-c-u))) - 1) / (exp(calc(6 * var(--optic-c-u))) + 1))\n            )\n        ) *\n        ((exp(calc(1.6 * var(--optic-c-u))) - 1) / (exp(calc(1.6 * var(--optic-c-u))) + 1))\n    );\n  }\n}\n\n.optic-box {\n  container-type: inline-size;\n}\n";
var model_default = "/**\n * OPTIC — the mathematical model.\n *\n * Must stay in lockstep with `optic.css`. The browser computes the same\n * curve; this module exists so tests, the chart, and device presets can\n * predict it without reading layout.\n *\n *   r = geometricMean(inline, block) / geometricMean(1440px, 900px)\n *   f = 1 + A(r) · tanh(B · ln r)\n *   A(r) eases from A− below the identity frame to A+ above it\n *\n * Identity is a 1440×900 design frame: tokens appear exactly as authored.\n * tanh soft-bounds both tails so a watch never collapses and a wall never\n * runs away. The UI lane is flat enough for body text; the display lane\n * is for heroes. Magnitude picks the lane.\n */\n\nexport const BASIS = 11.3842;\nexport const IDENTITY_WIDTH = 1440;\nexport const IDENTITY_HEIGHT = 900;\nexport const ROOT_PX = 16;\nexport const HAIRLINE_PX = 2;\nexport const BLEND_LO = 28;\nexport const BLEND_HI = 72;\nexport const SHARP = 3;\nexport const FACTOR_FLOOR = 0.35;\n\nexport type LaneName = \"ui\" | \"display\" | \"containerUi\" | \"containerDisplay\";\n\nexport const LANES: Record<\n  LaneName,\n  { readonly below: number; readonly above: number; readonly beta: number }\n> = {\n  ui: { below: 0.09, above: 0.46, beta: 1.15 },\n  display: { below: 0.26, above: 0.62, beta: 1.05 },\n  containerUi: { below: 0.22, above: 0.36, beta: 0.72 },\n  containerDisplay: { below: 0.38, above: 0.52, beta: 0.8 },\n};\n\nexport function clamp(n: number, lo: number, hi: number): number {\n  return Math.min(hi, Math.max(lo, n));\n}\n\n/** CSS `tanh` via exp, so the model can't drift from the stylesheet. */\nexport function tanh(x: number): number {\n  const e = Math.exp(2 * x);\n  return (e - 1) / (e + 1);\n}\n\nexport function ratioFromEdges(inlinePx: number, blockPx: number): number {\n  const geo = Math.sqrt(Math.max(inlinePx, 0) * Math.max(blockPx, 0));\n  return clamp(geo / BASIS, 0.02, 40);\n}\n\n/** Geometric mean of a viewport, using 1% edges the way `1vi` does. */\nexport function ratioFromViewport(width: number, height: number): number {\n  return ratioFromEdges(width / 100, height / 100);\n}\n\n/** Container identity is the design-frame width (1440), inline axis only. */\nexport function ratioFromContainer(inlinePx: number): number {\n  return clamp(inlinePx / 100 / 14.4, 0.02, 40);\n}\n\nexport function laneFactor(ratio: number, lane: LaneName): number {\n  const spec = LANES[lane];\n  const rc = clamp(ratio, 0.02, 40);\n  const u = Math.log(rc);\n  const side = 0.5 + 0.5 * tanh(SHARP * u);\n  const amp = spec.below + (spec.above - spec.below) * side;\n  return 1 + amp * tanh(spec.beta * u);\n}\n\n/** 0 = pure UI lane, 1 = pure display lane. */\nexport function displayWeight(pixelValue: number): number {\n  const mag = Math.abs(pixelValue);\n  if (mag <= BLEND_LO) return 0;\n  if (mag >= BLEND_HI) return 1;\n  const t = Math.log(mag / BLEND_LO) / Math.log(BLEND_HI / BLEND_LO);\n  const s = t * t * (3 - 2 * t);\n  return Math.round(s * 10000) / 10000;\n}\n\nexport function combinedFactor(\n  pixelValue: number,\n  ratio: number,\n  scope: \"viewport\" | \"container\" = \"viewport\",\n): number {\n  const mag = Math.abs(pixelValue);\n  if (mag === 0 || mag <= HAIRLINE_PX) return 1;\n  const w = displayWeight(mag);\n  const ui = laneFactor(ratio, scope === \"container\" ? \"containerUi\" : \"ui\");\n  const display = laneFactor(ratio, scope === \"container\" ? \"containerDisplay\" : \"display\");\n  return (1 - w) * ui + w * display;\n}\n\nexport function applyDistance(factor: number, distance = 1): number {\n  return Math.max(FACTOR_FLOOR, 1 + (factor - 1) * distance);\n}\n\n/** The previous engine: `0.45 + 0.55 · r^0.42`. Kept for the comparison. */\nexport function legacyFactor(ratio: number): number {\n  return 0.45 + 0.55 * Math.pow(Math.max(ratio, 0), 0.42);\n}\n\nexport function companionHeight(width: number): number {\n  if (width <= 520) return Math.round(width * (844 / 390));\n  if (width <= 900) return Math.round(width * (1112 / 834));\n  return Math.round(width * (900 / 1440));\n}\n\nexport type DevicePreset = {\n  id: string;\n  label: string;\n  detail: string;\n  width: number;\n  height: number;\n};\n\nexport const DEVICES: readonly DevicePreset[] = [\n  { id: \"watch\", label: \"Watch\", detail: \"184 × 224\", width: 184, height: 224 },\n  { id: \"phone\", label: \"Phone\", detail: \"390 × 844\", width: 390, height: 844 },\n  { id: \"tablet\", label: \"Tablet\", detail: \"834 × 1112\", width: 834, height: 1112 },\n  { id: \"laptop\", label: \"Laptop\", detail: \"1280 × 800\", width: 1280, height: 800 },\n  { id: \"desk\", label: \"Desk\", detail: \"1440 × 900\", width: 1440, height: 900 },\n  { id: \"fhd\", label: \"Monitor\", detail: \"1920 × 1080\", width: 1920, height: 1080 },\n  { id: \"qhd\", label: \"Studio\", detail: \"2560 × 1440\", width: 2560, height: 1440 },\n  { id: \"wall\", label: \"Wall\", detail: \"5120 × 2160\", width: 5120, height: 2160 },\n];\n\nexport function round4(n: number): number {\n  return Math.round(n * 10000) / 10000;\n}\n";
var responsive_default = "/**\n * OPTIC — drop-in optical scale for any CSS value.\n *\n *   fontSize: responsive(16)\n *   padding:  responsive(\"10px\", \"20px\")\n *   border:   responsive(\"1px solid #e2e8f0\")   // 1px stays 1px\n *   hero:     responsive.display(72)\n *   card:     responsive.container(18)          // needs .optic-box > .optic-fit\n *\n * Requires `optic.css` once, on the document. The heavy math runs in two\n * custom properties on :root. Every call below is a short calc() against\n * those properties — nothing listens for resize.\n *\n * Numbers are CSS reference pixels (16px = 1rem). Strings without a length\n * unit pass through, so line-height `responsive(\"1.5\")` stays unitless.\n * `em` is never rewritten: it belongs to the parent, not the viewport.\n */\nimport { BLEND_HI, BLEND_LO, displayWeight, HAIRLINE_PX, ROOT_PX } from \"./model.ts\";\n\nconst ABSOLUTE_TO_PX: Record<string, number> = {\n  px: 1,\n  pt: 96 / 72,\n  pc: 16,\n  in: 96,\n  cm: 96 / 2.54,\n  mm: 96 / 25.4,\n  q: 96 / 101.6,\n};\n\nconst PASS_THROUGH =\n  /^(?:clamp|calc|min|max|pow|sqrt|hypot|sign|abs|round|mod|rem|progress|color-mix|oklch|lch|lab|hsl|hsla|rgb|rgba|hwb|color|var|env|attr|url)\\s*\\(/i;\n\nconst EMBEDDED_FN = /\\b(?:var|url|env|attr|expression)\\s*\\(/i;\n\ntype Scope = \"viewport\" | \"container\";\ntype Lane = \"auto\" | \"ui\" | \"display\" | \"lock\";\n\nexport type ResponsiveMap = Record<string, number | string | null | undefined>;\n\ntype ResponsiveCall = {\n  (value: number | string): string;\n  (...values: Array<number | string>): string;\n  (map: ResponsiveMap): Record<string, string>;\n};\n\nexport type ResponsiveFn = ResponsiveCall & {\n  ui: ResponsiveCall;\n  display: ResponsiveCall;\n  lock: ResponsiveCall;\n  container: ResponsiveCall;\n};\n\nfunction trimNum(n: number): string {\n  if (Object.is(n, -0) || n === 0) return \"0\";\n  const rounded = Math.round(n * 10000) / 10000;\n  return String(rounded);\n}\n\nfunction isMap(value: unknown): value is ResponsiveMap {\n  return typeof value === \"object\" && value !== null && !Array.isArray(value);\n}\n\nfunction factorExpression(weight: number, scope: Scope): string {\n  const ui = scope === \"container\" ? \"var(--optic-c-ui)\" : \"var(--optic-ui)\";\n  const display = scope === \"container\" ? \"var(--optic-c-display)\" : \"var(--optic-display)\";\n  const blend =\n    weight <= 0\n      ? ui\n      : weight >= 1\n        ? display\n        : `(${trimNum(Math.round((1 - weight) * 10000) / 10000)} * ${ui} + ${trimNum(weight)} * ${display})`;\n  return `max(0.35, 1 + (${blend} - 1) * var(--optic-distance))`;\n}\n\nfunction fluidPx(px: number, scope: Scope, lane: Lane): string {\n  if (px === 0) return \"0\";\n  const mag = Math.abs(px);\n  if (mag <= HAIRLINE_PX) return `${trimNum(px)}px`;\n  const weight = lane === \"lock\" ? null : lane === \"ui\" ? 0 : lane === \"display\" ? 1 : displayWeight(mag);\n  const signed = trimNum(px);\n  if (weight === null) {\n    return `calc((${signed} / var(--optic-root)) * 1rem)`;\n  }\n  return `calc((${signed} / var(--optic-root)) * 1rem * ${factorExpression(weight, scope)})`;\n}\n\nfunction fluidRem(rem: number, scope: Scope, lane: Lane): string {\n  if (rem === 0) return \"0\";\n  const px = rem * ROOT_PX;\n  const mag = Math.abs(px);\n  if (mag <= HAIRLINE_PX) return `${trimNum(px)}px`;\n  const weight = lane === \"lock\" ? null : lane === \"ui\" ? 0 : lane === \"display\" ? 1 : displayWeight(mag);\n  if (weight === null) return `${trimNum(rem)}rem`;\n  return `calc(${trimNum(rem)}rem * ${factorExpression(weight, scope)})`;\n}\n\nfunction transformToken(numeric: number, unit: string, scope: Scope, lane: Lane): string {\n  const u = unit.toLowerCase();\n  if (u === \"rem\") return fluidRem(numeric, scope, lane);\n  const scale = ABSOLUTE_TO_PX[u];\n  if (scale === undefined) return `${trimNum(numeric)}${unit}`;\n  return fluidPx(numeric * scale, scope, lane);\n}\n\nfunction transformString(input: string, scope: Scope, lane: Lane): string {\n  const trimmed = input.trim();\n  if (!trimmed) return trimmed;\n\n  const important = trimmed.match(/^(.*?)(\\s*!important)\\s*$/i);\n  if (important?.[1] && important[2]) {\n    return `${transformString(important[1], scope, lane)}${important[2]}`;\n  }\n\n  if (PASS_THROUGH.test(trimmed) || EMBEDDED_FN.test(trimmed)) return trimmed;\n\n  return trimmed.replace(\n    /(?<![\\w.-])(-?(?:\\d+\\.?\\d*|\\.\\d+))(px|rem|pt|pc|in|cm|mm|q)(?![\\w-])/gi,\n    (full, numStr: string, unitStr: string) => {\n      const numeric = Number.parseFloat(numStr);\n      if (!Number.isFinite(numeric)) return full;\n      return transformToken(numeric, unitStr, scope, lane);\n    },\n  );\n}\n\nfunction transformValue(\n  input: number | string | null | undefined,\n  scope: Scope,\n  lane: Lane,\n): string {\n  if (typeof input === \"number\" && Number.isFinite(input)) return fluidPx(input, scope, lane);\n  if (typeof input !== \"string\") return \"\";\n  return transformString(input, scope, lane);\n}\n\nfunction emit(\n  values: Array<number | string | ResponsiveMap | null | undefined>,\n  scope: Scope,\n  lane: Lane,\n): string | Record<string, string> {\n  if (values.length === 1 && isMap(values[0])) {\n    const out: Record<string, string> = {};\n    for (const [key, value] of Object.entries(values[0])) {\n      out[key] = transformValue(value, scope, lane);\n    }\n    return out;\n  }\n  if (values.length === 0) return \"0\";\n  return values\n    .map((value) => (isMap(value) ? \"\" : transformValue(value, scope, lane)))\n    .join(\" \");\n}\n\nfunction create(scope: Scope, lane: Lane): ResponsiveCall {\n  function fn(...values: Array<number | string>): string;\n  function fn(map: ResponsiveMap): Record<string, string>;\n  function fn(\n    ...values: Array<number | string | ResponsiveMap>\n  ): string | Record<string, string> {\n    return emit(values, scope, lane);\n  }\n  return fn as ResponsiveCall;\n}\n\nexport const responsive: ResponsiveFn = Object.assign(create(\"viewport\", \"auto\"), {\n  ui: create(\"viewport\", \"ui\"),\n  display: create(\"viewport\", \"display\"),\n  lock: create(\"viewport\", \"lock\"),\n  container: create(\"container\", \"auto\"),\n});\n\nexport { BLEND_HI, BLEND_LO };\n";
var STAGES = [
	{
		id: "live",
		label: "This screen",
		detail: "Live viewport",
		width: null,
		height: null
	},
	{
		id: "watch",
		label: "Watch",
		detail: "184 × 224",
		width: 184,
		height: 224
	},
	{
		id: "phone",
		label: "Phone",
		detail: "390 × 844",
		width: 390,
		height: 844
	},
	{
		id: "desk",
		label: "Desk",
		detail: "1440 × 900",
		width: 1440,
		height: 900
	},
	{
		id: "wall",
		label: "Wall",
		detail: "5120 × 2160",
		width: 5120,
		height: 2160
	}
];
var USAGE = `import { responsive } from "./optic/responsive";

// canonical pixels. 1rem tracks the user's font size.
fontSize: responsive(16)
padding:  responsive("12px", "20px")
border:   responsive("1px solid currentColor")  // ≤2px stays sharp
hero:     responsive.display(64)
fixed:    responsive.lock(16)

// inside an element with .optic-fit, under .optic-box
pad:      responsive.container(18)

/* optic.css — once, globally */
:root { --optic-distance: 1; } /* 0 flattens, 1.4 pushes a far wall */`;
function readNumber(el, name) {
	const raw = getComputedStyle(el).getPropertyValue(name).trim();
	if (!raw || /[a-z(/]/i.test(raw)) return null;
	const value = Number(raw);
	return Number.isFinite(value) ? value : null;
}
function formatPx(value) {
	return value.toFixed(1).replace(/\.0$/, "");
}
function download(filename, contents) {
	const url = URL.createObjectURL(new Blob([contents], { type: "text/plain" }));
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	link.click();
	URL.revokeObjectURL(url);
}
var curve = Array.from({ length: 34 }, (_, index) => {
	const width = 240 + index * 160;
	const ratio = ratioFromViewport(width, companionHeight(width));
	return {
		width,
		optic: Math.round(combinedFactor(16, ratio) * 16 * 10) / 10,
		legacy: Math.round(legacyFactor(ratio) * 16 * 10) / 10
	};
});
function CurveTip({ active, label, payload }) {
	if (!active || !payload?.length) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "border border-line bg-raised px-3 py-2 font-mono text-xs text-ink",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "mb-1 text-muted",
			children: [label, "px wide"]
		}), payload.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			style: { color: row.color },
			children: [
				row.name,
				" ",
				row.value,
				"px"
			]
		}, row.name))]
	});
}
function OpticLab() {
	const [distance, setDistance] = (0, import_react.useState)(1);
	const [stageId, setStageId] = (0, import_react.useState)("live");
	const [meter, setMeter] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const scopeRef = (0, import_react.useRef)(null);
	const bodyProbe = (0, import_react.useRef)(null);
	const heroProbe = (0, import_react.useRef)(null);
	const stage = STAGES.find((item) => item.id === stageId) ?? STAGES[0];
	(0, import_react.useEffect)(() => {
		document.documentElement.style.setProperty("--optic-distance", String(distance));
	}, [distance]);
	(0, import_react.useEffect)(() => {
		const scope = scopeRef.current;
		const body = bodyProbe.current;
		const hero = heroProbe.current;
		if (!scope || !body || !hero) return;
		const read = () => {
			const ratio = readNumber(scope, "--optic-r");
			const ui = readNumber(scope, "--optic-ui");
			const display = readNumber(scope, "--optic-display");
			const rootPx = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
			const bodyPx = Number.parseFloat(getComputedStyle(body).fontSize);
			const heroPx = Number.parseFloat(getComputedStyle(hero).fontSize);
			if (ratio === null || ui === null || display === null || !Number.isFinite(rootPx) || !Number.isFinite(bodyPx)) {
				setMeter(null);
				return;
			}
			const expected = 1 * rootPx * applyDistance(laneFactor(ratio, "ui"), distance);
			setMeter({
				ratio,
				ui,
				display,
				bodyPx,
				heroPx,
				legacyPx: 16 * legacyFactor(ratio) * (rootPx / 16),
				agrees: Math.abs(bodyPx - expected) < .75 && Math.abs(ui - laneFactor(ratio, "ui")) < .02
			});
		};
		read();
		const observer = new ResizeObserver(read);
		observer.observe(document.documentElement);
		return () => observer.disconnect();
	}, [distance, stageId]);
	const overrideStyle = stage.width && stage.height ? { "--optic-r-override": ratioFromViewport(stage.width, stage.height).toFixed(6) } : void 0;
	const samples = (0, import_react.useMemo)(() => {
		return DEVICES.map((device) => {
			const ratio = ratioFromViewport(device.width, device.height);
			return {
				...device,
				body: 16 * laneFactor(ratio, "ui"),
				hero: 72 * laneFactor(ratio, "display"),
				legacy: 16 * legacyFactor(ratio)
			};
		});
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto max-w-3xl overflow-x-clip px-5 pt-8 pb-24 sm:px-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "border-t-2 border-brass pt-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-xs tracking-[0.22em] text-brass uppercase",
							children: "Optic"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-xs text-muted",
							"data-optic-status": meter ? meter.agrees ? "live" : "drift" : "wait",
							children: meter ? meter.agrees ? "CSS matches the formula" : "CSS drift — check the meter" : "Measuring"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-6 flex flex-wrap gap-2",
						role: "group",
						"aria-label": "Preview a viewport",
						children: STAGES.map((item) => {
							const selected = item.id === stage.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": selected,
								onClick: () => setStageId(item.id),
								className: "min-h-11 rounded-full border px-4 text-sm transition-colors " + (selected ? "border-brass bg-brass text-brass-ink" : "border-line bg-transparent text-ink hover:border-muted"),
								children: item.label
							}, item.id);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-1 flex items-baseline justify-between font-mono text-xs text-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Viewing distance" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-ink",
									children: distance.toFixed(2)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Slider, {
								className: "relative flex h-11 w-full touch-none items-center select-none",
								min: 0,
								max: 1.8,
								step: .01,
								value: [distance],
								onValueChange: (next) => {
									const value = next[0];
									if (value !== void 0) setDistance(value);
								},
								"aria-label": "Viewing distance gain",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderTrack, {
									className: "relative h-px grow bg-line",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderRange, { className: "absolute h-full bg-brass" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderThumb, { className: "optic-thumb" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between font-mono text-xs text-faint",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Flat" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "As designed" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Far field" })
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: scopeRef,
				className: "optic-scope relative mt-10",
				style: overrideStyle,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						ref: bodyProbe,
						className: "absolute h-px w-px overflow-hidden opacity-0",
						style: { fontSize: responsive(16) },
						children: "probe"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						ref: heroProbe,
						className: "absolute h-px w-px overflow-hidden opacity-0",
						style: { fontSize: responsive.display(72) },
						children: "probe"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
						className: "font-serif font-medium text-balance",
						style: {
							fontSize: responsive.display(56),
							lineHeight: .98,
							letterSpacing: "-0.03em"
						},
						children: [
							"The size of the ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", {
								className: "text-brass italic",
								children: "room"
							}),
							"."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-5 max-w-xl text-pretty text-muted",
						style: {
							fontSize: responsive(18),
							lineHeight: 1.5
						},
						children: "One token, from a watch face to a display wall. The scale follows the geometric mean of the screen — area, not width — and damps it so type stays readable instead of exploding."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "mt-8 border border-line bg-raised",
						style: {
							padding: responsive(24),
							borderRadius: responsive(20)
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono text-xs tracking-[0.18em] text-faint uppercase",
								children: ["Specimen · ", stage.detail]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mt-4 max-w-lg font-serif font-medium text-balance",
								style: {
									fontSize: responsive.display(40),
									lineHeight: 1.05
								},
								children: "Arm’s length, or the back row."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 max-w-lg text-pretty text-muted",
								style: {
									fontSize: responsive(16),
									lineHeight: 1.55
								},
								children: "Body text on a phone stays within a hair of the token you wrote. On a wall it grows, then the tanh ceiling holds it. Borders of one pixel never soften."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-6 flex flex-wrap gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setStageId("live");
										setDistance(1);
									},
									className: "min-h-11 bg-brass text-brass-ink",
									style: {
										fontSize: responsive(15),
										paddingInline: responsive(18),
										paddingBlock: responsive(12),
										borderRadius: responsive(999)
									},
									children: "Adopt the scale"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDistance(0),
									className: "min-h-11 border border-line text-ink",
									style: {
										fontSize: responsive(15),
										paddingInline: responsive(18),
										paddingBlock: responsive(12),
										borderRadius: responsive(999)
									},
									children: "Flatten"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
								className: "mt-8 grid grid-cols-3 gap-3 border-t border-line pt-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "font-mono text-xs text-faint",
										children: "16px body"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-serif",
										style: { fontSize: responsive.display(28) },
										children: meter ? formatPx(meter.bodyPx) : "—"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "font-mono text-xs text-faint",
										children: "72px hero"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-serif",
										style: { fontSize: responsive.display(28) },
										children: meter ? formatPx(meter.heroPx) : "—"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "font-mono text-xs text-faint",
										children: "Old engine"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-serif text-faint",
										style: { fontSize: responsive.display(28) },
										children: meter ? formatPx(meter.legacyPx) : "—"
									})] })
								]
							})
						]
					}),
					meter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-4 font-mono text-xs text-faint",
						children: [
							"r ",
							meter.ratio.toFixed(3),
							" · ui ",
							meter.ui.toFixed(3),
							" · display ",
							meter.display.toFixed(3),
							" · distance",
							" ",
							distance.toFixed(2)
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-16",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-serif text-3xl font-medium",
						children: "A 16px token, across the room"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 max-w-xl text-sm text-pretty text-muted",
						children: "Brass is OPTIC. The dashed line is the previous power curve, which pulled phone body text down to about 14px. Height is inferred: tall phones, then a 16:10 desk."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-6 h-64 w-full min-w-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: "100%",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LineChart, {
								data: curve,
								margin: {
									top: 8,
									right: 8,
									left: -8,
									bottom: 0
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										stroke: "var(--color-line)",
										vertical: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "width",
										tickFormatter: (value) => value >= 1e3 ? `${(value / 1e3).toFixed(1)}k` : String(value),
										minTickGap: 32,
										stroke: "var(--color-faint)",
										tick: {
											fill: "var(--color-muted)",
											fontSize: 11,
											fontFamily: "IBM Plex Mono, monospace"
										},
										axisLine: false,
										tickLine: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										domain: [12, 26],
										width: 32,
										stroke: "var(--color-faint)",
										tick: {
											fill: "var(--color-muted)",
											fontSize: 11,
											fontFamily: "IBM Plex Mono, monospace"
										},
										axisLine: false,
										tickLine: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { content: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CurveTip, {}) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
										type: "monotone",
										dataKey: "optic",
										name: "OPTIC",
										stroke: "var(--color-brass)",
										strokeWidth: 2,
										dot: false,
										isAnimationActive: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
										type: "monotone",
										dataKey: "legacy",
										name: "Previous",
										stroke: "var(--color-faint)",
										strokeWidth: 1.5,
										strokeDasharray: "4 4",
										dot: false,
										isAnimationActive: false
									})
								]
							})
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-14",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-serif text-3xl font-medium",
					children: "Same token, eight rooms"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 divide-y divide-line border-y border-line",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-[1.2fr_1fr_1fr_1fr] gap-2 py-2 font-mono text-xs text-faint",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Room" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-right",
								children: "16 body"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-right",
								children: "72 hero"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-right",
								children: "old 16"
							})
						]
					}), samples.map((device) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-[1.2fr_1fr_1fr_1fr] items-baseline gap-2 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-ink",
								children: device.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-xs text-faint",
								children: device.detail
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-right font-mono text-sm text-ink",
								children: formatPx(device.body)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-right font-mono text-sm text-ink",
								children: formatPx(device.hero)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-right font-mono text-sm text-faint",
								children: formatPx(device.legacy)
							})
						]
					}, device.id))]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-16",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-serif text-3xl font-medium",
					children: "What was wrong"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
					className: "mt-6 space-y-5",
					children: ERRATA.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "grid grid-cols-[2.5rem_1fr] gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-sm text-brass",
							children: ["0", index + 1]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-ink",
							children: item.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-pretty text-muted",
							children: item.body
						})] })]
					}, item.title))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-16",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-end justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-serif text-3xl font-medium",
							children: "Use it anywhere"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "inline-flex min-h-11 items-center gap-2 text-sm text-brass",
							onClick: () => {
								navigator.clipboard.writeText(USAGE).then(() => {
									setCopied(true);
									window.setTimeout(() => setCopied(false), 1600);
								});
							},
							children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
								className: "size-4",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
								className: "size-4",
								"aria-hidden": "true"
							}), copied ? "Copied" : "Copy"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
						className: "mt-5 overflow-x-auto border border-line bg-raised p-4 font-mono text-xs leading-relaxed text-ink",
						children: USAGE
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex flex-wrap gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DownloadButton, {
								label: "responsive.ts",
								filename: "responsive.ts",
								contents: responsive_default
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DownloadButton, {
								label: "model.ts",
								filename: "model.ts",
								contents: model_default
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DownloadButton, {
								label: "optic.css",
								filename: "optic.css",
								contents: optic_default
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-4 max-w-xl text-sm text-pretty text-muted",
						children: [
							"Don’t pass structural widths through it — a 1200px layout column is not an optical token. Use it for type, space, radius, icon size, and blur. ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
								className: "font-mono text-ink",
								children: "em"
							}),
							" is left alone on purpose."
						]
					})
				]
			})
		]
	});
}
function DownloadButton({ label, filename, contents }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick: () => download(filename, contents),
		className: "min-h-11 border border-line px-4 text-sm text-ink hover:border-brass hover:text-brass",
		children: label
	});
}
var ERRATA = [
	{
		title: "The old expression was invalid CSS.",
		body: "sqrt() only accepts a unitless number, and 1vw × 1svh is an area. Browsers drop the whole declaration. OPTIC divides by 1px first — typed arithmetic, Baseline as of late 2026 — and falls back to the authored size where that division doesn’t exist."
	},
	{
		title: "It was a geometric mean, not a diagonal.",
		body: "The diagonal is hypot(). The mean is the better signal: it tracks area, so turning a phone doesn’t change the scale, and a 5000×200 strip doesn’t pretend to be a cinema screen. The axes are now the stable average of small and large logical viewport edges, so mobile browser chrome doesn’t jump the type."
	},
	{
		title: "Phone body text fell to 13.8px.",
		body: "Identity sits on a 1440×900 frame, and the curve is asymmetric. Below that frame the amplitude is tiny, so a 16px token stays about 15px on a phone. Above it, growth is real — then tanh flattens it, so an extreme canvas cannot run away."
	},
	{
		title: "Hairlines, body, and heroes were one curve.",
		body: "Anything at or under 2px stays a device pixel. Up to 28px uses the UI lane. From 72px up uses the display lane. Between them, a smoothstep. End to end, both lanes stay inside the 2.5× WCAG zoom heuristic."
	},
	{
		title: "em was treated as root em.",
		body: "It isn’t — em belongs to the parent. It’s no longer rewritten. rem stays root-relative and is multiplied by the factor, so a reader who sets a larger default font size still gets it, on top of the optical scale."
	},
	{
		title: "The same pow() was pasted onto every property.",
		body: "The ratio and both lanes are registered numeric custom properties, computed once. Each value is a short calc() against them. There is still no resize listener. --optic-distance scales only the delta from 1, for a far-field wall or a locked layout."
	}
];
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OpticLab, {});
}
//#endregion
export { Home as component };
