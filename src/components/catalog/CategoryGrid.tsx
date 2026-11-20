import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { CATEGORIES, type CategoryKey } from "@/lib/locapp";
import { CategoryIcon } from "./CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Grid of every establishment area. Areas with registered establishments are highlighted. */
export function CategoryGrid({ counts, className }: { counts: Record<string, number>; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3", className)}>
      {CATEGORIES.map((c) => {
        const n = counts[c.key] ?? 0;
        const live = n > 0;
        return (
          <CategoryLink
            key={c.key}
            category={c.key}
            className={cn(
              "group bg-panel relative flex flex-col items-start gap-2.5 overflow-hidden rounded-2xl border p-3.5 text-left transition-colors duration-150 sm:flex-row sm:items-center sm:gap-3 sm:p-4",
              live ? "border-highlight/35 hover:border-highlight/60" : "border-border hover:border-highlight/40",
            )}
          >
            <span
              className={cn(
                "grid h-10 w-10 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11",
                live ? "bg-primary text-primary-foreground" : "bg-surface-raised text-muted-foreground",
              )}
            >
              <CategoryIcon category={c.key} className="h-5 w-5" />
            </span>
            <span className="w-full min-w-0 flex-1">
              <span className={cn("block font-display text-[0.95rem] font-semibold leading-snug sm:truncate sm:text-base", live ? "text-foreground" : "text-foreground/80")}>
                {c.label}
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {live ? `${n} ${n === 1 ? "estabelecimento" : "estabelecimentos"}` : c.hint}
              </span>
            </span>
            {live ? (
              <ArrowUpRight className="absolute right-3 top-3 h-4 w-4 text-highlight transition group-hover:translate-x-0.5 sm:static" />
            ) : (
              <Badge variant="soon" className="hidden sm:inline-flex">
                Em breve
              </Badge>
            )}
          </CategoryLink>
        );
      })}
    </div>
  );
}

/** Links an area to its page: pharmacies have their own page, every other area uses the establishments explorer. */
export function CategoryLink({
  category,
  className,
  children,
  onClick,
  tabIndex,
}: {
  category: CategoryKey;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
  tabIndex?: number;
}) {
  if (category === "farmacia") {
    return (
      <Link to="/farmacias" className={className} onClick={onClick} tabIndex={tabIndex}>
        {children}
      </Link>
    );
  }
  return (
    <Link to="/estabelecimentos" search={{ categoria: category }} className={className} onClick={onClick} tabIndex={tabIndex}>
      {children}
    </Link>
  );
}
