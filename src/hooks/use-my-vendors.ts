import { useQuery } from "@tanstack/react-query";
import { createAccessToken } from "@/lib/appwrite-auth";
import { getMyVendors } from "@/lib/locapp-data.functions";
import type { VendorRow } from "@/lib/locapp";

/** Every establishment owned by the signed-in account, oldest first. */
export function useMyVendors(userId: string | null | undefined) {
  return useQuery({
    queryKey: ["my-vendors", userId],
    enabled: !!userId,
    queryFn: async () => {
      const jwt = await createAccessToken();
      return await getMyVendors({ data: { jwt } }) as VendorRow[];
    },
  });
}
