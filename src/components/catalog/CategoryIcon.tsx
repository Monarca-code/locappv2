import { Banknote, BedDouble, Cross, Ellipsis, HeartPulse, Package, Pill, ShoppingBag, ShoppingCart, Truck, UtensilsCrossed } from "lucide-react";
import { PRODUCT_CATEGORIES, type CategoryKey } from "@/lib/locapp";

const ICONS: Record<CategoryKey, typeof Cross> = {
  farmacia: Cross,
  restaurante: UtensilsCrossed,
  supermercado: ShoppingCart,
  loja: ShoppingBag,
  reboque: Truck,
  hotel: BedDouble,
  hospital: HeartPulse,
  atm: Banknote,
  outros: Ellipsis,
};

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = ICONS[(category as CategoryKey) in ICONS ? (category as CategoryKey) : "outros"];
  return <Icon className={className} />;
}

/** Placeholder icon for a product without photos, chosen from its category. */
export function ProductIcon({ category, className }: { category: string | null | undefined; className?: string }) {
  const cat = category ?? "";
  const Icon =
    PRODUCT_CATEGORIES.restaurante.includes(cat) && cat !== "Outros"
      ? UtensilsCrossed
      : PRODUCT_CATEGORIES.farmacia.includes(cat)
        ? Pill
        : Package;
  return <Icon className={className} />;
}
