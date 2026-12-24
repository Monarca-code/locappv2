import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock3, MapPin, Package, ShieldCheck, Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "./CategoryIcon";
import { atmCashStatusLabel, formatDateTime, mediaUrl, type PublicVendor, businessTypeLabel } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { cn } from "@/lib/utils";

export function VendorCard({
  vendor,
  distance,
  className,
  onShowOnMap,
}: {
  vendor: PublicVendor;
  distance?: number | null | undefined;
  className?: string | undefined;
  onShowOnMap?: (() => void) | undefined;
}) {
  const img = mediaUrl(vendor.image_url);
  return (
    <article
      className={cn(
        "group bg-panel shadow-card relative flex flex-col overflow-hidden rounded-3xl border border-border p-4 transition-colors duration-150 hover:border-highlight/40 sm:p-5",
        className,
      )}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface-raised text-highlight">
          {img ? <img src={img} alt={vendor.business_name} className="h-full w-full object-cover" loading="lazy" /> : <CategoryIcon category={vendor.category} className="h-6 w-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {vendor.is_demo && <Badge variant="demo">Demonstração</Badge>}
            {vendor.business_presence === "virtual" && <Badge variant="outline"><Globe className="h-3 w-3" /> Online</Badge>}
            {vendor.owner_email_verified && <Badge variant="success"><ShieldCheck className="h-3 w-3" /> E-mail verificado</Badge>}
            {businessProfile(vendor.category).key === "atm" && (
              <Badge variant={vendor.atm_cash_status === "has_money" ? "success" : vendor.atm_cash_status === "no_money" ? "soon" : "outline"}>
                {atmCashStatusLabel(vendor.atm_cash_status)}
              </Badge>
            )}
            {vendor.open_24h && (
              <Badge variant="success">
                <Clock3 className="h-3 w-3" /> 24/24
              </Badge>
            )}
          </div>
          <h3 className="mt-1.5 line-clamp-2 font-display text-base font-semibold leading-snug sm:text-lg text-foreground">{vendor.business_name}</h3>
          {vendor.business_type && <p className="truncate text-sm text-highlight/90">{businessTypeLabel(vendor.business_type)}</p>}
        </div>
        {distance != null && (
          <span className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground">
            {distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}
          </span>
        )}
      </div>

      <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
        {vendor.business_presence === "virtual" && vendor.website_url && <p className="flex items-center gap-2"><Globe className="h-4 w-4 shrink-0 text-highlight" /><a href={vendor.website_url} target="_blank" rel="noreferrer" className="truncate text-highlight hover:underline">Visitar website</a></p>}
        {vendor.business_presence !== "virtual" && (vendor.address || vendor.municipality) && (
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-highlight" />
            <span className="line-clamp-1">{[vendor.address, vendor.municipality, vendor.province, vendor.country_name].filter(Boolean).join(" — ")}</span>
          </p>
        )}
        {businessProfile(vendor.category).key === "atm" && (
          <p className="text-xs text-muted-foreground">
            {vendor.atm_cash_checked_at ? `Confirmado em ${formatDateTime(vendor.atm_cash_checked_at, vendor.timezone)}` : "Sem confirmação de disponibilidade"}
          </p>
        )}
        {businessProfile(vendor.category).canPublishItems && (
          <p className="flex items-center gap-2">
            <Package className="h-4 w-4 shrink-0 text-highlight" />
            {vendor.product_count ?? 0} produtos publicados
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 sm:mt-5">
        {onShowOnMap && (
          <button
            type="button"
            onClick={onShowOnMap}
            className="min-w-0 flex-1 whitespace-normal rounded-xl border border-border px-2 py-2.5 text-center text-xs font-semibold leading-tight text-foreground transition-colors hover:border-highlight/50 hover:bg-surface-raised sm:text-sm"
          >
            Ver no mapa
          </button>
        )}
        <Link
          to="/empresa/$id"
          params={{ id: vendor.id }}
          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-normal rounded-xl bg-primary px-2 py-2.5 text-center text-xs font-semibold leading-tight text-primary-foreground transition-colors hover:bg-primary/90 sm:gap-1.5 sm:text-sm"
        >
          Ver detalhes <ArrowUpRight className="hidden h-4 w-4 min-[400px]:block" />
        </Link>
      </div>
    </article>
  );
}
