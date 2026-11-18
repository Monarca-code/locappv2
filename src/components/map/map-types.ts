export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string | null | undefined;
};

export type LeafletMapProps = {
  markers?: MapMarker[] | undefined;
  center?: [number, number] | undefined;
  zoom?: number | undefined;
  interactive?: boolean | undefined;
  selectedId?: string | null | undefined;
  onMarkerClick?: (id: string) => void | undefined;
  userLocation?: [number, number] | null | undefined;
  fitToMarkers?: boolean | undefined;
  onMapClick?: (lat: number, lng: number) => void | undefined;
  className?: string | undefined;
};
