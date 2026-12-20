import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  DEFAULT_THEME,
  INK,
  readableTextOn,
  themeToCssVars,
} from "@/lib/theme";

describe("contrastRatio", () => {
  it("matches the WCAG extremes", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });
});

describe("readableTextOn", () => {
  it("uses dark text on yellow and white text on dark blue", () => {
    expect(readableTextOn("#FFD60A")).toBe(INK);
    expect(readableTextOn("#1F3DFF")).toBe("#ffffff");
  });

  it("is always readable, whatever color the owner picks", () => {
    for (let r = 0; r <= 255; r += 51)
      for (let g = 0; g <= 255; g += 51)
        for (let b = 0; b <= 255; b += 51) {
          const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
          expect(contrastRatio(hex, readableTextOn(hex)), hex).toBeGreaterThanOrEqual(4.5);
        }
  });
});

describe("themeToCssVars", () => {
  it("uses the chosen accent and font", () => {
    const vars = themeToCssVars({ accent: "#1F3DFF", displayFont: "bricolage" });
    expect(vars["--accent"]).toBe("#1f3dff");
    expect(vars["--display-font"]).toContain("--font-bricolage");
  });

  it("falls back to the default for anything that is not a hex color", () => {
    for (const accent of ["red", "#fff", "#12345g", "#fff;} body{display:none", ""]) {
      const vars = themeToCssVars({ ...DEFAULT_THEME, accent });
      expect(vars["--accent"]).toBe(DEFAULT_THEME.accent);
    }
  });

  it("does not put a dark accent on the dark background as text", () => {
    expect(themeToCssVars({ ...DEFAULT_THEME, accent: "#101020" })["--accent-on-ink"]).toBe("#ffffff");
    expect(themeToCssVars(DEFAULT_THEME)["--accent-on-ink"]).toBe(DEFAULT_THEME.accent);
  });
});
