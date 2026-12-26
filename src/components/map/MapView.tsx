import { lazy, Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { ClientOnly } from "@tanstack/react-router";
import type { LeafletMapProps } from "./map-types";
import { cn } from "@/lib/utils";

const LeafletMap = lazy(() => import("./LeafletMap"));

function MapSkeleton({ className }: { className?: string | undefined }) {
  return <div className={cn("relative grid-lines bg-surface", className)} role="status" aria-label="A abrir o mapa"><div className="absolute inset-0 flex items-center justify-center"><LoaderCircle className="h-9 w-9 animate-spin text-primary" /></div></div>;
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
