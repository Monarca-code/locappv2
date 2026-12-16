import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { vendorsQuery } from "@/lib/queries";
import { FullscreenMap } from "@/components/map/FullscreenMap";

export const Route = createFileRoute("/mapa-google-preview")({
  loader: async ({ context }) => ({
    vendors: await context.queryClient.ensureQueryData(vendorsQuery()),
  }),
  head: () => ({
    meta: [
      { title: "Mapa completo · Protótipo | Locapp" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MapPreviewPage,
});

function MapPreviewPage() {
  const { vendors } = Route.useLoaderData();
  const navigate = useNavigate();

  return (
    <FullscreenMap
      open
      vendors={vendors}
      onClose={() => navigate({ to: "/" })}
    />
  );
}
