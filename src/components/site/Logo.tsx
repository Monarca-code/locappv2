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
      className={cn("h-9 w-9 shrink-0 object-contain", className)}
      width={48}
      height={48}
    />
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-10 w-10" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[1.55rem] font-extrabold tracking-tight text-foreground">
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
