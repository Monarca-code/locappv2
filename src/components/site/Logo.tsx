import logo from "@/assets/locapp-logo.png.asset.json";
import logoDark from "@/assets/locapp-logo-dark.png.asset.json";
import mark from "@/assets/locapp-logo-mark.png.asset.json";
import { cn } from "@/lib/utils";

/** Pin + globe symbol from the official Locapp logo (no wordmark). */
export function LogoMark({ className }: { className?: string }) {
  return <img src={mark.url} alt="" aria-hidden="true" className={cn("h-9 w-9 object-contain", className)} />;
}

/** Official Locapp logo; the tagline is shown next to it on wider screens. */
export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <img src={logo.url} alt="Locapp" width={560} height={399} className="h-11 w-auto shrink-0 object-contain dark:hidden" />
      {/* Same logo with light lettering for the dark theme */}
      <img src={logoDark.url} alt="Locapp" width={560} height={399} className="hidden h-11 w-auto shrink-0 object-contain dark:block" />
      {!compact && (
        <span className="hidden max-w-[9rem] text-[12px] font-medium leading-tight text-brand-orange-text xl:block">
          Encontre o melhor, mais perto de si
        </span>
      )}
    </span>
  );
}
