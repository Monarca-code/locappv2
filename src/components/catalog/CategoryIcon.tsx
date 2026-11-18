import { Banknote, BedDouble, Cross, Ellipsis, HeartPulse, ShoppingBag, ShoppingCart, Truck, UtensilsCrossed } from "lucide-react";
import type { CategoryKey } from "@/lib/locapp";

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
