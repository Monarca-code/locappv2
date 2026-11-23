import { useCallback, useEffect, useState } from "react";
import { applyTheme, nextTheme, readTheme, type Theme } from "@/lib/theme";

/** Current appearance; starts as "claro" on the server and syncs after hydration. */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("claro");

  useEffect(() => {
    setThemeState(readTheme());
    const onChange = () => setThemeState(readTheme());
    window.addEventListener("locapp:tema", onChange);
    return () => window.removeEventListener("locapp:tema", onChange);
  }, []);

  const setTheme = useCallback((t: Theme) => applyTheme(t), []);
  const toggle = useCallback(() => applyTheme(nextTheme(readTheme())), []);

  return { theme, setTheme, toggle };
}
