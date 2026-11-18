import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-9 w-9", className)} aria-hidden="true">
      <defs>
        <linearGradient id="locapp-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary-glow)" />
          <stop offset="1" stopColor="var(--primary)" />
        </linearGradient>
      </defs>
      <path d="M32 5C19 5 9 15 9 28c0 17 23 31 23 31s23-14 23-31C55 15 45 5 32 5Z" fill="url(#locapp-g)" />
      <circle cx="32" cy="27" r="9" fill="var(--background)" />
      <path d="m46 6 2.6 6 6 2.6-6 2.6L46 23l-2.6-5.8-6-2.6 6-2.6z" fill="var(--foreground)" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-9 w-9 drop-shadow-[0_6px_14px_var(--primary)]" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-bold tracking-tight text-foreground">
          Locapp<span className="text-highlight">.</span>
        </span>
        {!compact && <span className="mt-1 text-[11px] font-medium text-muted-foreground">Descubra perto de si</span>}
      </span>
    </span>
  );
}
