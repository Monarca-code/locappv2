import { Link } from "@tanstack/react-router";
import { Clock3, MapPin } from "lucide-react";
import { ProductIcon } from "./CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatPrice, mediaUrl, type PublicProduct } from "@/lib/locapp";
import { cn } from "@/lib/utils";

export function ProductCard({ product, cheapest, className }: { product: PublicProduct; cheapest?: boolean | undefined; className?: string | undefined }) {
  const img = mediaUrl(product.image_urls?.[0]);
  return (
    <article
      className={cn(
        "group bg-panel shadow-card flex flex-col overflow-hidden rounded-3xl border border-border transition duration-300 hover:-translate-y-1 hover:border-highlight/50",
        className,
      )}
    >
      <Link to="/produto/$id" params={{ id: product.id }} className="grid-lines relative block aspect-[4/3] overflow-hidden bg-surface" tabIndex={-1}>
        {img ? (
          <img src={img} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl sm:h-16 sm:w-16 border border-highlight/30 bg-accent/60 text-highlight">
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
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        {product.category && <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-highlight/90 sm:text-xs">{product.category}</p>}
        <h3 className="mt-1 line-clamp-2 font-display text-sm font-semibold leading-snug text-foreground sm:text-base">
          <Link to="/produto/$id" params={{ id: product.id }} className="transition hover:text-highlight">
            {product.name}
          </Link>
        </h3>
        {product.brand && <p className="truncate text-xs text-muted-foreground sm:text-sm">{product.brand}</p>}
        {product.price == null ? (
          <p className="mt-2.5 text-sm font-semibold text-foreground/75 sm:mt-3">Preço sob consulta</p>
        ) : (
          <p className="mt-2.5 font-display text-lg font-bold text-foreground sm:mt-3 sm:text-xl">{formatPrice(product.price, product.currency)}</p>
        )}
        {product.vendor && (
          <Link
            to="/empresa/$id"
            params={{ id: product.vendor.id }}
            className="mt-2.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground transition hover:text-highlight sm:mt-3 sm:text-sm"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-highlight" />
            <span className="truncate">
              {product.vendor.business_name}
              {product.vendor.municipality ? ` · ${product.vendor.municipality}` : ""}
            </span>
          </Link>
        )}
        {formatDate(product.updated_at) && (
          <p className="mt-auto flex items-center gap-1.5 pt-3 text-[11px] text-muted-foreground/80 sm:text-xs" title="Data da última atualização">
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
