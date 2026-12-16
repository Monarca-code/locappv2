import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { vendorsQuery } from "@/lib/queries";
import { GoogleMapsPreview } from "@/components/map/GoogleMapsPreview";

export const Route = createFileRoute("/mapa-google-preview")({
  loader: ({ context }) => context.queryClient.ensureQueryData(vendorsQuery()),
  head: () => ({
    meta: [
      { title: "OpenStreetMap · Protótipo | Locapp" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: GoogleMapsPreviewPage,
});

function GoogleMapsPreviewPage() {
  useSuspenseQuery(vendorsQuery());
  return <GoogleMapsPreview />;
}
