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
      className={cn("h-12 w-12 shrink-0 object-contain sm:h-13 sm:w-13", className)}
      width={52}
      height={52}
    />
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-12 w-12 sm:h-13 sm:w-13" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[1.25rem] font-extrabold tracking-tight text-foreground sm:text-[1.4rem]">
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
