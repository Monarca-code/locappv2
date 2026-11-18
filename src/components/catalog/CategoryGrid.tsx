import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { CATEGORIES, type CategoryKey } from "@/lib/locapp";
import { CategoryIcon } from "./CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Grid of every establishment area. Areas with registered establishments are highlighted. */
export function CategoryGrid({ counts, className }: { counts: Record<string, number>; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3", className)}>
      {CATEGORIES.map((c) => {
        const n = counts[c.key] ?? 0;
        const live = n > 0;
        return (
          <CategoryLink
            key={c.key}
            category={c.key}
            className={cn(
              "group bg-panel relative flex items-center gap-3 overflow-hidden rounded-2xl border p-4 text-left transition duration-300 hover:-translate-y-0.5",
              live ? "border-highlight/50 shadow-ring" : "border-border hover:border-highlight/40",
            )}
          >
            <span
              className={cn(
                "grid h-11 w-11 shrink-0 place-items-center rounded-xl",
                live ? "bg-brand text-primary-foreground" : "bg-accent/50 text-highlight/80",
              )}
            >
              <CategoryIcon category={c.key} className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate font-display font-semibold", live ? "text-foreground" : "text-foreground/80")}>
                {c.label}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {live ? `${n} ${n === 1 ? "estabelecimento" : "estabelecimentos"}` : c.hint}
              </span>
            </span>
            {live ? (
              <ArrowUpRight className="hidden h-4 w-4 text-highlight transition group-hover:translate-x-0.5 sm:block" />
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
