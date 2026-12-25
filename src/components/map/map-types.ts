export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string | null | undefined;
  /** Establishment category — chooses the icon shown inside the map pin. */
  category?: string | null | undefined;
  atmCashStatus?: "has_money" | "no_money" | null | undefined;
  atmCashCheckedAt?: string | null | undefined;
  timezone?: string | null | undefined;
};

export type LeafletMapProps = {
  markers?: MapMarker[] | undefined;
  center?: [number, number] | undefined;
  zoom?: number | undefined;
  interactive?: boolean | undefined;
  selectedId?: string | null | undefined;
  onMarkerClick?: (id: string) => void | undefined;
  userLocation?: [number, number] | null | undefined;
  onOrientationMessage?: (message: string | null) => void | undefined;
  onLocateUser?: (() => void) | undefined;
  onStartRoute?: (() => void) | undefined;
  pinMode?: boolean | undefined;
  onTogglePin?: (() => void) | undefined;
  fitToMarkers?: boolean | undefined;
  onMapClick?: (lat: number, lng: number) => void | undefined;
  customPin?: [number, number] | null | undefined;
  className?: string | undefined;
  /** Draws a route inside the map (from → to) using the selected travel profile. */
  route?: { from: [number, number]; to: [number, number]; mode: "foot" | "driving" } | null | undefined;
  onRouteModeChange?: ((mode: "foot" | "driving") => void) | undefined;
  onRouteInfo?: ((info: RouteInfo | null, error?: string) => void) | undefined;
  routeSelectedIndex?: number | undefined;
  onRouteOptions?: ((routes: RouteOption[]) => void) | undefined;
};

export type RouteInfo = { distanceM: number; durationS: number };
export type RouteOption = RouteInfo & { coordinates: [number, number][] };
