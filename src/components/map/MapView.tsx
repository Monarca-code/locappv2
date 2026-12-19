import { lazy, Suspense } from "react";
import { ClientOnly } from "@tanstack/react-router";
import type { LeafletMapProps } from "./map-types";
import { cn } from "@/lib/utils";

const LeafletMap = lazy(() => import("./MapLibreMap"));

function MapSkeleton({ className }: { className?: string | undefined }) {
  return <div className={cn("grid-lines animate-pulse bg-surface", className)} aria-hidden="true" />;
}

export function MapView(props: LeafletMapProps) {
  return (
    <ClientOnly fallback={<MapSkeleton className={props.className} />}>
      <Suspense fallback={<MapSkeleton className={props.className} />}>
        <LeafletMap {...props} />
      </Suspense>
    </ClientOnly>
  );
}
