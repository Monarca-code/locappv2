import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { vendorsQuery } from "@/lib/queries";
import { GoogleMapsPreview } from "@/components/map/GoogleMapsPreview";

export const Route = createFileRoute("/mapa-google-preview")({
  loader: async ({ context }) => ({ vendors: await context.queryClient.ensureQueryData(vendorsQuery()) }),
  head: () => ({
    meta: [
      { title: "OpenStreetMap · Protótipo | Locapp" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: GoogleMapsPreviewPage,
});

function GoogleMapsPreviewPage() {
  const { vendors } = Route.useLoaderData();
  return <GoogleMapsPreview vendors={vendors} />;
}
