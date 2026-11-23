import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

/** Header button: switches between the light and dark look. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "escuro";
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-foreground transition hover:border-highlight/60",
        className,
      )}
      aria-label={dark ? "Mudar para modo claro" : "Mudar para modo escuro"}
      title={dark ? "Modo claro" : "Modo escuro"}
    >
      {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}

/** Side-menu setting: two clear options, Claro / Escuro. */
export function ThemeSetting({ tabIndex }: { tabIndex?: number }) {
  const { theme, setTheme } = useTheme();
  const options = [
    { value: "claro" as const, label: "Claro", icon: Sun },
    { value: "escuro" as const, label: "Escuro", icon: Moon },
  ];
  return (
    <div role="radiogroup" aria-label="Aparência" className="mx-3 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1">
      {options.map((o) => {
        const active = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={tabIndex}
            onClick={() => setTheme(o.value)}
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <o.icon className="h-4 w-4" />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
