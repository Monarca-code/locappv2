import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Lightweight Locapp wordmark.
 * The original image assets were hosted by the Lovable asset proxy and returned
 * 404 after deployment on the standalone Vercel domain. Use a local icon and
 * text so the brand remains visible independently of that proxy.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground", className)}
    >
      <MapPin className="h-5 w-5" strokeWidth={2.4} />
    </span>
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
