import { Link } from "@tanstack/react-router";
import { MapPin, Package, Pill, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PRODUCT_CATEGORIES, formatDate, formatPrice, mediaUrl, type PublicProduct } from "@/lib/locapp";
import { cn } from "@/lib/utils";

export function ProductCard({ product, cheapest, className }: { product: PublicProduct; cheapest?: boolean | undefined; className?: string | undefined }) {
  const img = mediaUrl(product.image_urls?.[0]);
  const cat = product.category ?? "";
  const Icon = PRODUCT_CATEGORIES.restaurante.includes(cat) && cat !== "Outros" ? UtensilsCrossed : PRODUCT_CATEGORIES.farmacia.includes(cat) ? Pill : Package;
  return (
    <article
      className={cn(
        "group bg-panel shadow-card flex flex-col overflow-hidden rounded-3xl border border-border transition duration-300 hover:-translate-y-1 hover:border-highlight/50",
        className,
      )}
    >
      <div className="grid-lines relative aspect-[4/3] overflow-hidden bg-surface">
        {img ? (
          <img src={img} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl border border-highlight/30 bg-accent/60 text-highlight">
              <Icon className="h-7 w-7" />
            </div>
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_demo && <Badge variant="demo">Demo</Badge>}
          {cheapest && <Badge variant="success">Melhor preço</Badge>}
          {!product.available && <Badge variant="soon">Indisponível</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        {product.category && <p className="text-xs font-semibold uppercase tracking-wider text-highlight/90">{product.category}</p>}
        <h3 className="mt-1 line-clamp-2 font-display text-base font-semibold text-foreground">{product.name}</h3>
        {product.brand && <p className="text-sm text-muted-foreground">{product.brand}</p>}
        <p className="mt-3 font-display text-xl font-bold text-foreground">{formatPrice(product.price, product.currency)}</p>
        {product.vendor && (
          <Link
            to="/empresa/$id"
            params={{ id: product.vendor.id }}
            className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-highlight"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-highlight" />
            <span className="truncate">
              {product.vendor.business_name}
              {product.vendor.municipality ? ` · ${product.vendor.municipality}` : ""}
            </span>
          </Link>
        )}
        {formatDate(product.updated_at) && (
          <p className="mt-auto pt-3 text-xs text-muted-foreground/80">Atualizado a {formatDate(product.updated_at)}</p>
        )}
      </div>
    </article>
  );
}
