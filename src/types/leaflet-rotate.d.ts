import "leaflet";

declare module "leaflet" {
  interface MapOptions {
    rotate?: boolean;
    touchRotate?: boolean;
    rotateControl?: boolean;
    shiftKeyRotate?: boolean;
  }
  interface Map {
    setBearing(degrees: number): this;
    getBearing(): number;
  }
}