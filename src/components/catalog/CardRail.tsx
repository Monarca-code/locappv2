import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function readEdges(el: HTMLDivElement) {
  const max = el.scrollWidth - el.clientWidth;
  return { atStart: el.scrollLeft <= 4, atEnd: el.scrollLeft >= max - 4 };
}

/**
 * Strip of cards that slides sideways and snaps, with arrow controls on larger screens.
 * Used by the establishment and product lists so both behave the same way.
 * Each child must carry its own `shrink-0 snap-start` width classes.
 */
export function CardRail({ children, className }: { children: ReactNode; className?: string }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    setEdges(readEdges(el));
    const observer = new ResizeObserver(() => setEdges(readEdges(el)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div className="relative">
      <div
        ref={rail}
        onScroll={(e) => setEdges(readEdges(e.currentTarget))}
        className={cn(
          "scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:gap-4 sm:px-6",
          className,
        )}
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label="Ver anteriores"
        className={cn(
          "bg-panel absolute left-1 top-[42%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-border shadow-card transition-opacity hover:border-highlight/50 sm:grid",
          edges.atStart && "pointer-events-none opacity-0",
        )}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label="Ver seguintes"
        className={cn(
          "bg-panel absolute right-1 top-[42%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-border shadow-card transition-opacity hover:border-highlight/50 sm:grid",
          edges.atEnd && "pointer-events-none opacity-0",
        )}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
