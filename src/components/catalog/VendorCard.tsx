import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock3, MapPin, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "./CategoryIcon";
import { mediaUrl, type PublicVendor, businessTypeLabel } from "@/lib/locapp";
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
        "group bg-panel shadow-card relative flex flex-col overflow-hidden rounded-3xl border border-border p-4 transition sm:p-5 duration-300 hover:-translate-y-1 hover:border-highlight/50",
        className,
      )}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-highlight/30 bg-accent/60 text-highlight">
          {img ? <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" /> : <CategoryIcon category={vendor.category} className="h-6 w-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {vendor.is_demo && <Badge variant="demo">Demonstração</Badge>}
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
          <span className="shrink-0 rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs font-semibold text-foreground">
            {distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}
          </span>
        )}
      </div>

      <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
        {(vendor.address || vendor.municipality) && (
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-highlight" />
            <span className="line-clamp-1">{[vendor.address, vendor.municipality].filter(Boolean).join(" — ")}</span>
          </p>
        )}
        <p className="flex items-center gap-2">
          <Package className="h-4 w-4 shrink-0 text-highlight" />
          {vendor.product_count ?? 0} produtos publicados
        </p>
      </div>

      <div className="mt-4 flex gap-2 sm:mt-5">
        {onShowOnMap && (
          <button
            type="button"
            onClick={onShowOnMap}
            className="flex-1 whitespace-nowrap rounded-xl border border-highlight/40 px-2.5 py-2.5 text-sm font-semibold text-highlight transition hover:bg-accent/50"
          >
            Ver no mapa
          </button>
        )}
        <Link
          to="/empresa/$id"
          params={{ id: vendor.id }}
          className="bg-brand inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
        >
          Ver detalhes <ArrowUpRight className="hidden h-4 w-4 min-[400px]:block" />
        </Link>
      </div>
    </article>
  );
}
