import { cn } from "@/lib/utils";

/**
 * Locapp brand mark.
 * Uses the favicon shipped in /public so the logo does not depend on
 * the former Lovable asset proxy.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/favicon.png"
      alt=""
      aria-hidden="true"
      className={cn("h-8 w-8 shrink-0 object-contain sm:h-9 sm:w-9", className)}
      width={48}
      height={48}
    />
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-8 w-8 sm:h-9 sm:w-9" />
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
