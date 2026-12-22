import { Link } from "@tanstack/react-router";
import { Clock3, MapPin } from "lucide-react";
import { ProductIcon } from "./CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatPrice, mediaUrl, type PublicProduct } from "@/lib/locapp";
import { cn } from "@/lib/utils";

export function ProductCard({ product, cheapest, compact = false, className }: { product: PublicProduct; cheapest?: boolean | undefined; compact?: boolean; className?: string | undefined }) {
  const img = mediaUrl(product.image_urls?.[0]);
  return (
    <article
      className={cn(
        "group bg-panel shadow-card flex flex-col overflow-hidden border border-border transition-colors duration-150 hover:border-highlight/40",
        compact ? "rounded-2xl" : "rounded-3xl",
        className,
      )}
    >
      <Link to="/produto/$id" params={{ id: product.id }} className={cn("grid-lines relative block overflow-hidden bg-surface", compact ? "aspect-[16/10]" : "aspect-[4/3]")} tabIndex={-1}>
        {img ? (
          <img src={img} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl border border-border bg-surface-raised text-muted-foreground sm:h-16 sm:w-16">
              <ProductIcon category={product.category} className="h-7 w-7" />
            </div>
          </div>
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5 sm:left-3 sm:top-3">
          {product.is_demo && <Badge variant="demo">Demo</Badge>}
          {cheapest && <Badge variant="success">Melhor preço</Badge>}
          {!product.available && <Badge variant="soon">Indisponível</Badge>}
        </div>
      </Link>
      <div className={cn("flex min-w-0 flex-1 flex-col", compact ? "p-1.5" : "p-3 sm:p-4")}>
        {product.category && <p className={cn("truncate font-semibold uppercase tracking-wider text-highlight/90", compact ? "text-[9px] leading-tight" : "text-[11px] sm:text-xs")}>{product.category}</p>}
        <h3 className={cn("line-clamp-2 font-display font-semibold leading-snug text-foreground", compact ? "mt-0.5 text-xs leading-tight" : "mt-1 text-sm sm:text-base")}>
          <Link to="/produto/$id" params={{ id: product.id }} className="transition hover:text-highlight">
            {product.name}
          </Link>
        </h3>
        {product.brand && <p className={cn("truncate text-muted-foreground", compact ? "text-[10px] leading-tight" : "text-xs sm:text-sm")}>{product.brand}</p>}
        {product.price == null ? (
          <p className={cn("text-sm font-semibold text-foreground/75", compact ? "mt-1.5" : "mt-2.5 sm:mt-3")}>Preço sob consulta</p>
        ) : (
          <p className={cn("min-w-0 max-w-full whitespace-normal break-words [overflow-wrap:anywhere] font-display font-bold leading-tight text-foreground", compact ? "mt-1 text-[13px]" : "mt-2.5 text-[clamp(1rem,4.5vw,1.25rem)] sm:mt-3 sm:text-xl")}>{formatPrice(product.price, product.currency)}</p>
        )}
        {product.vendor && (
          <Link
            to="/empresa/$id"
            params={{ id: product.vendor.id }}
            className={cn("flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground transition hover:text-highlight", compact ? "mt-1 text-[10px] leading-tight" : "mt-2.5 sm:mt-3 sm:text-sm")}
          >
            <MapPin className={cn("shrink-0 text-highlight", compact ? "h-3 w-3" : "h-3.5 w-3.5")} />
            <span className="truncate">
              {product.vendor.business_name}
              {[product.vendor.municipality, product.vendor.country_name].filter(Boolean).length ? ` · ${[product.vendor.municipality, product.vendor.country_name].filter(Boolean).join(", ")}` : ""}
            </span>
          </Link>
        )}
        {formatDate(product.updated_at) && (
          <p className={cn("mt-auto flex items-center gap-1.5 text-muted-foreground/80", compact ? "pt-1 text-[9px] leading-tight" : "pt-3 text-[11px] sm:text-xs")} title="Data da última atualização">
            <Clock3 className="h-3 w-3 shrink-0" />
            <span className="truncate">
              <span className="hidden min-[400px]:inline">Atualizado a </span>
              {formatDate(product.updated_at)}
            </span>
          </p>
        )}
      </div>
    </article>
  );
}
