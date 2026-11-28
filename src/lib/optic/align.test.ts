import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  BREAK_PX,
  PI_LOSS,
  cornerGap,
  curveEdge,
  iconLineOffset,
  innerRadius,
  nest,
  optical,
  opticalInline,
  pillRadius,
  shareCenter,
} from "./align.ts";

const css = readFileSync(new URL("./align.css", import.meta.url), "utf8");

describe("half-leading", () => {
  it("adds the leftover line box to the inline side", () => {
    assert.equal(opticalInline(8, 24, 12), 14);
    assert.equal(opticalInline(8, 32, 16), 16);
  });

  it("is the formula the stylesheet actually applies", () => {
    assert.match(css, /--o-px:\s*calc\(var\(--o-py\) \+ \(1lh - 1cap\) \/ 2\)/);
  });
});

describe("pill edge", () => {
  it("uses 1 − π/4, and collapses to r(1 − π/4) on a true pill", () => {
    assert.ok(Math.abs(PI_LOSS - (1 - Math.PI / 4)) < 1e-15);
    const full = curveEdge(20, 20);
    assert.ok(Math.abs(full - 20 * PI_LOSS) < 1e-12);
    const partial = curveEdge(8, 20);
    assert.ok(Math.abs(partial - (PI_LOSS * 64) / 20) < 1e-12);
    assert.equal(curveEdge(0, 20), 0);
  });

  it("sets the pill radius from block padding plus half the line", () => {
    assert.equal(pillRadius(8, 24), 20);
  });
});

describe("shared center", () => {
  it("turns 8px at the flat into 8√2 at a copied corner, and back into 8 when concentric", () => {
    assert.ok(Math.abs(cornerGap(24, 24, 8) - 8 * Math.SQRT2) < 1e-12);
    assert.ok(Math.abs(cornerGap(24, 16, 8) - 8) < 1e-12);
  });

  it("subtracts border and padding, and stops at the 16px break", () => {
    assert.equal(innerRadius(24, 0, 8, 8), 16);
    assert.equal(innerRadius(12, 1, 4, 8), 7);
    assert.equal(innerRadius(16, 1, 16, 8), 8);
    assert.equal(shareCenter(16, BREAK_PX), false);
    assert.equal(shareCenter(24, 8), true);
    assert.equal(innerRadius(10, 0, 12, 6), 6);
  });
});

describe("first line", () => {
  it("centers any icon size on the line box", () => {
    assert.equal(iconLineOffset(24, 16), 4);
    assert.equal(iconLineOffset(24, 24), 0);
    assert.equal(iconLineOffset(22, 20), 1);
  });
});

describe("drop-in variables", () => {
  it("keeps hairlines sharp and sends body space through the UI lane", () => {
    const button = optical({ py: 8, shape: "pill", icon: "lh" });
    assert.match(button["--o-py"] ?? "", /var\(--optic-ui\)/);
    assert.equal(button["--o-icon"], "1lh");
    assert.equal(button["--o-r"], "var(--o-pill)");
    assert.equal(optical({ border: 1 })["--o-border"], "1px");
  });

  it("marks a dialog as not shared and a card as shared", () => {
    const card = nest({ radius: 24, pad: 8 });
    const dialog = nest({ radius: 16, pad: 16, border: 1, own: 8 });
    const popover = nest({ radius: 12, pad: 4, border: 1 });
    assert.equal(card["--o-share"], "1");
    assert.equal(dialog["--o-share"], "0");
    assert.equal(popover["--o-border"], "1px");
    assert.match(css, /max\(0px, var\(--o-outer\) - var\(--o-pad\) - var\(--o-border\)\)/);
  });
});
