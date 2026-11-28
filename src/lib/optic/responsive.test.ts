import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  BASIS,
  DEVICES,
  applyDistance,
  combinedFactor,
  displayWeight,
  laneFactor,
  legacyFactor,
  ratioFromViewport,
} from "./model.ts";
import { responsive } from "./responsive.ts";

const UI16 = "calc((16 / var(--optic-root)) * 1rem * max(0.35, 1 + (var(--optic-ui) - 1) * var(--optic-distance)))";

describe("ratio", () => {
  it("is 1 on the 1440×900 identity frame", () => {
    assert.ok(Math.abs(ratioFromViewport(1440, 900) - 1) < 1e-4);
  });

  it("is orientation-invariant", () => {
    assert.equal(ratioFromViewport(390, 844), ratioFromViewport(844, 390));
  });

  it("uses area, so a thinner strip is smaller than a square of more area", () => {
    const strip = ratioFromViewport(5000, 120);
    const square = ratioFromViewport(1000, 1000);
    assert.ok(strip < square);
  });
});

describe("curve", () => {
  it("passes through 1 at the identity ratio", () => {
    assert.ok(Math.abs(laneFactor(1, "ui") - 1) < 1e-12);
    assert.ok(Math.abs(laneFactor(1, "display") - 1) < 1e-12);
  });

  it("keeps phone body text near the token and above the old engine", () => {
    const phone = ratioFromViewport(390, 844);
    const optic = laneFactor(phone, "ui");
    const legacy = legacyFactor(phone);
    assert.ok(optic > 0.93, `phone ui factor ${optic}`);
    assert.ok(optic < 1);
    assert.ok(optic > legacy);
    assert.ok(16 * optic > 14.8);
    assert.ok(16 * legacy < 14);
  });

  it("grows on a display wall and then soft-limits an extreme canvas", () => {
    const wall = laneFactor(ratioFromViewport(5120, 2160), "ui");
    const extreme = laneFactor(ratioFromViewport(12000, 6000), "ui");
    assert.ok(wall > 1.25 && wall < 1.5, `wall ${wall}`);
    assert.ok(extreme < 1.5);
    assert.ok(extreme > wall);
  });

  it("stays inside the WCAG 2.5× end-to-end heuristic on both lanes", () => {
    const ratios = [100, 184, 320, 390, 834, 1280, 1440, 1920, 2560, 3440, 5120, 8000].map(
      (w) => ratioFromViewport(w, w < 700 ? w * 2 : w * 0.625),
    );
    for (const lane of ["ui", "display"] as const) {
      const factors = ratios.map((r) => laneFactor(r, lane));
      const span = Math.max(...factors) / Math.min(...factors);
      assert.ok(span <= 2.5, `${lane} span ${span}`);
    }
  });

  it("shrinks a hero on a phone without crushing body text", () => {
    const phone = ratioFromViewport(390, 844);
    const body = combinedFactor(16, phone);
    const hero = combinedFactor(72, phone);
    assert.ok(body > hero);
    assert.ok(72 * hero > 52 && 72 * hero < 64);
    assert.equal(displayWeight(16), 0);
    assert.equal(displayWeight(72), 1);
    assert.equal(displayWeight(28), 0);
  });

  it("matches the published basis", () => {
    assert.equal(BASIS, 11.3842);
  });
});

describe("legacy comparison across devices", () => {
  it("keeps phone-sized body text clearly above the old engine", () => {
    for (const device of DEVICES) {
      if (device.width > 430) continue;
      const ratio = ratioFromViewport(device.width, device.height);
      const optic = combinedFactor(16, ratio) * 16;
      const legacy = legacyFactor(ratio) * 16;
      assert.ok(optic > legacy + 1, `${device.id} ${optic} vs ${legacy}`);
    }
  });
});

describe("responsive()", () => {
  it("locks hairlines and zero", () => {
    assert.equal(responsive(0), "0");
    assert.equal(responsive(1), "1px");
    assert.equal(responsive(2), "2px");
    assert.equal(responsive(-1.5), "-1.5px");
    assert.equal(responsive("1px solid #e2e8f0"), "1px solid #e2e8f0");
  });

  it("emits the shared UI factor for body tokens", () => {
    assert.equal(responsive(16), UI16);
    assert.equal(responsive("16px"), UI16);
    assert.equal(responsive("1rem"), "calc(1rem * max(0.35, 1 + (var(--optic-ui) - 1) * var(--optic-distance)))");
  });

  it("sends heroes down the display lane", () => {
    assert.match(responsive.display(72), /var\(--optic-display\)/);
    assert.doesNotMatch(responsive.display(72), /var\(--optic-ui\)/);
    assert.match(responsive(80), /var\(--optic-display\)/);
    assert.doesNotMatch(responsive(80), /var\(--optic-ui\)/);
  });

  it("leaves em, unitless numbers, functions, and var() alone", () => {
    assert.equal(responsive("1.5em"), "1.5em");
    assert.equal(responsive("1.5"), "1.5");
    assert.equal(responsive("auto"), "auto");
    assert.equal(responsive("clamp(1rem, 2vw, 3rem)"), "clamp(1rem, 2vw, 3rem)");
    assert.equal(responsive("var(--space, 16px)"), "var(--space, 16px)");
    assert.equal(responsive("10px !important"), `${responsive("10px")} !important`);
  });

  it("preserves shorthand, color, and maps", () => {
    const shorthand = responsive("10px", "20px");
    assert.equal(shorthand.split("calc(").length - 1, 2);
    const border = responsive("3px solid oklch(0.7 0.1 40)");
    assert.match(border, /^calc\(/);
    assert.match(border, /oklch\(0\.7 0\.1 40\)$/);
    const map = responsive({ md: "16px", xl: 80 });
    assert.equal(map.md, UI16);
    assert.match(map.xl, /var\(--optic-display\)/);
  });

  it("converts absolute units through reference pixels", () => {
    assert.equal(responsive("12pt"), responsive(16));
    assert.equal(responsive("1pc"), responsive(16));
  });

  it("locks without a viewport factor and can target a container", () => {
    assert.equal(responsive.lock(16), "calc((16 / var(--optic-root)) * 1rem)");
    assert.match(responsive.container(16), /var\(--optic-c-ui\)/);
    assert.match(responsive.container(80), /var\(--optic-c-display\)/);
  });

  it("keeps the distance floor from going non-positive", () => {
    assert.ok(applyDistance(0.9, 20) >= 0.35);
  });
});

describe("stylesheet lockstep", () => {
  const css = readFileSync(new URL("./optic.css", import.meta.url), "utf8");

  it("carries the same lane constants the model uses", () => {
    assert.match(css, /11\.3842/);
    assert.match(css, /\/ 14\.4/);
    for (const snippet of ["0.09", "0.46", "0.26", "0.62", "0.22", "0.36", "0.38", "0.52"]) {
      assert.ok(css.includes(snippet), snippet);
    }
    const products = [1.15, 1.05, 0.72, 0.8, 3].map((n) => String(Math.round(n * 2 * 1000) / 1000));
    for (const product of products) {
      assert.ok(css.includes(`${product} * var(--optic`), product);
    }
  });
});
