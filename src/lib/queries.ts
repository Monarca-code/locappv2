import { queryOptions } from "@tanstack/react-query";
import { getProduct, getStats, getVendor, listProductCategories, listProducts, listVendors } from "./catalog.functions";

export type VendorFilters = { category?: string | undefined; q?: string | undefined; open24?: boolean | undefined; limit?: number | undefined };
export type ProductFilters = {
  q?: string | undefined;
  category?: string | undefined;
  vendorId?: string | undefined;
  sort?: "recent" | "price_asc" | "price_desc" | "name" | undefined;
  limit?: number | undefined;
};

export const vendorsQuery = (f: VendorFilters = {}) =>
  queryOptions({ queryKey: ["vendors", f], queryFn: () => listVendors({ data: f }), staleTime: 30_000 });

export const productsQuery = (f: ProductFilters = {}) =>
  queryOptions({ queryKey: ["products", f], queryFn: () => listProducts({ data: f }), staleTime: 30_000 });

export const productCategoriesQuery = () =>
  queryOptions({ queryKey: ["product-categories"], queryFn: () => listProductCategories(), staleTime: 60_000 });

export const vendorQuery = (id: string) =>
  queryOptions({ queryKey: ["vendor", id], queryFn: () => getVendor({ data: { id } }), staleTime: 30_000 });

export const statsQuery = () => queryOptions({ queryKey: ["stats"], queryFn: () => getStats(), staleTime: 60_000 });

export const productQuery = (id: string) =>
  queryOptions({ queryKey: ["product", id], queryFn: () => getProduct({ data: { id } }), staleTime: 30_000 });
