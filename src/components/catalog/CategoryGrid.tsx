import { Link } from "@tanstack/react-router";
import { CATEGORIES, type CategoryKey } from "@/lib/locapp";
import { CategoryIcon } from "./CategoryIcon";
import { cn } from "@/lib/utils";

/** Grid of every establishment area. Areas with registered establishments are highlighted. */
export function CategoryGrid({ counts, className }: { counts: Record<string, number>; className?: string }) {
  return (
    <div className={cn("grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5 lg:grid-cols-9", className)}>
      {CATEGORIES.filter((c) => c.key !== "farmacia" && (counts[c.key] ?? 0) > 0).map((c) => {
        const n = counts[c.key] ?? 0;
        return (
          <CategoryLink
            key={c.key}
            category={c.key}
            className={cn(
              "group bg-panel relative flex flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-1.5 py-2.5 text-center transition-colors duration-150",
              "border-highlight/35 hover:border-highlight/60",
            )}
          >
            <span
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center rounded-lg",
                "bg-primary text-primary-foreground",
              )}
            >
              <CategoryIcon category={c.key} className="h-4 w-4" />
            </span>
            <span className="w-full min-w-0">
              <span className="line-clamp-2 break-words font-display text-[0.68rem] font-semibold leading-tight text-foreground sm:text-xs">
                {c.label}
              </span>
              <span className="mt-0.5 block truncate text-[0.62rem] leading-tight text-muted-foreground">
                {`${n} ${n === 1 ? "estabelecimento" : "estabelecimentos"}`}
              </span>
            </span>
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
