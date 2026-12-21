import { cn } from "@/lib/utils";

/**
 * Locapp brand mark.
 * Uses the existing PNG brand asset from the public directory.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/locapp-logo.png"
      alt="Locapp"
      className={cn("h-10 w-10 shrink-0 object-contain sm:h-11 sm:w-11", className)}
      width={48}
      height={48}
    />
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-10 w-10 sm:h-11 sm:w-11" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[1.45rem] font-extrabold tracking-tight text-foreground sm:text-[1.65rem]">
          Locapp
        </span>
        {!compact && (
          <span className="mt-1 hidden text-[10px] font-medium tracking-wide text-muted-foreground sm:block">
            Encontre o melhor, mais perto de si
          </span>
        )}
      </span>
    </span>
  );
}
