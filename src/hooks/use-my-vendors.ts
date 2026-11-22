import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { VendorRow } from "@/lib/locapp";

/** Every establishment owned by the signed-in account, oldest first. */
export function useMyVendors(userId: string | null | undefined) {
  return useQuery({
    queryKey: ["my-vendors", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendors")
        .select("*")
        .eq("owner_id", userId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as VendorRow[];
    },
  });
}
