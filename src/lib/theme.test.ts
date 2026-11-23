import { describe, expect, it } from "vitest";
import { nextTheme, parseTheme } from "./theme";

describe("theme choice", () => {
  it("defaults to the light theme when nothing valid is saved", () => {
    expect(parseTheme(null)).toBe("claro");
    expect(parseTheme("dark")).toBe("claro");
  });
  it("keeps a saved dark choice", () => {
    expect(parseTheme("escuro")).toBe("escuro");
  });
  it("the button flips between light and dark", () => {
    expect(nextTheme("claro")).toBe("escuro");
    expect(nextTheme("escuro")).toBe("claro");
  });
});
