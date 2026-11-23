/** Light/dark appearance. Light is the default Locapp look; the visitor's choice is kept in this browser. */
export type Theme = "claro" | "escuro";

export const THEME_KEY = "locapp:tema";
export const THEME_COLORS: Record<Theme, string> = { claro: "#ffffff", escuro: "#0f1729" };

/** Anything other than a saved "escuro" falls back to the light theme. */
export function parseTheme(value: string | null | undefined): Theme {
  return value === "escuro" ? "escuro" : "claro";
}

export function nextTheme(theme: Theme): Theme {
  return theme === "escuro" ? "claro" : "escuro";
}

/** Runs before the page paints so a saved dark choice never flashes white. */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="escuro"){document.documentElement.classList.add("dark");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",${JSON.stringify(THEME_COLORS.escuro)});}}catch(e){}})();`;

/** Browser only: call from event handlers or effects. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "escuro");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage blocked: the choice lasts for this visit only */
  }
  window.dispatchEvent(new CustomEvent("locapp:tema", { detail: theme }));
}

export function readTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "escuro" : "claro";
}
