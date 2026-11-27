import { useEffect } from "react";
import { LayersControl, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const CARACAS = [10.49, -66.88];

// [south, west], [north, east]
const VENEZUELA = [[0.6, -73.4], [12.3, -59.8]];
const LOWEST_ZOOM = 5;

const esriTiles = (service) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`;

const BASE_MAPS = [
  {
    name: "Satélite",
    url: esriTiles("World_Imagery"),
    attribution: "Imágenes © Esri, Maxar, Earthstar Geographics",
  },
  { name: "Calles", url: esriTiles("World_Street_Map"), attribution: "Mapa © Esri" },
];

// Routes and stops come from OpenStreetMap, whatever the background is.
const DATA_CREDIT =
  ' · Rutas © <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>';

/** Stops zooming out once the whole country fits, which depends on the size of the map. */
function KeepInVenezuela() {
  const map = useMap();
  useEffect(() => {
    const limit = () => map.setMinZoom(Math.max(LOWEST_ZOOM, map.getBoundsZoom(VENEZUELA)));
    limit();
    map.on("resize", limit);
    return () => map.off("resize", limit);
  }, [map]);
  return null;
}

/** Zooming moves every marker at once: they must jump there, not slide. */
function NoGlideWhileZooming() {
  const map = useMapEvents({
    zoomstart: () => map.getContainer().classList.add("zooming"),
    // Next frames: by then the markers are already in their new places.
    zoomend: () => requestAnimationFrame(() => requestAnimationFrame(
      () => map.getContainer().classList.remove("zooming"))),
  });
  return null;
}

export default function TransitMap({ children }) {
  return (
    <MapContainer center={CARACAS} zoom={12} minZoom={LOWEST_ZOOM} maxZoom={18}
                  maxBounds={VENEZUELA} maxBoundsViscosity={1} className="map">
      <KeepInVenezuela />
      <NoGlideWhileZooming />
      <LayersControl position="topright" collapsed={false}>
        {BASE_MAPS.map((base, index) => (
          <LayersControl.BaseLayer key={base.name} name={base.name} checked={base.name === "Calles"}>
            <TileLayer url={base.url} attribution={base.attribution + DATA_CREDIT} />
          </LayersControl.BaseLayer>
        ))}
      </LayersControl>
      {children}
    </MapContainer>
  );
}
