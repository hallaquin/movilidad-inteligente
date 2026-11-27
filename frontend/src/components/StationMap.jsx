import L from "leaflet";
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import useUnits from "../hooks/useUnits.js";
import Units from "./Units.jsx";

// Dark background, so lines and units stand out from across a platform.
const tiles = (service) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${service}/MapServer/tile/{z}/{y}/{x}`;

const HERE = L.divIcon({
  className: "unit-icon",
  iconSize: [34, 34],
  html: '<span class="station-pin"><i></i><i></i></span>',
});

/** Live map around the station: only to look at, so every control is off. */
export default function StationMap({ lines, station }) {
  const { units } = useUnits();
  const center = [station.lat, station.lon];

  return (
    <MapContainer center={center} zoom={15} className="map station-map" zoomControl={false} dragging={false}
                  scrollWheelZoom={false} doubleClickZoom={false} touchZoom={false} boxZoom={false} keyboard={false}>
      <TileLayer url={tiles("World_Dark_Gray_Base")} maxZoom={16} attribution="Mapa © Esri · Rutas © OpenStreetMap" />
      <TileLayer url={tiles("World_Dark_Gray_Reference")} maxZoom={16} />
      {lines.flatMap((line) =>
        line.directions.map((d) => (
          <Polyline key={`${line.id}-${d.id}-glow`} positions={d.path} interactive={false}
                    pathOptions={{ color: line.color, weight: 20, opacity: 0.28 }} />
        )))}
      {lines.flatMap((line) =>
        line.directions.map((d) => (
          <Polyline key={`${line.id}-${d.id}`} positions={d.path} interactive={false}
                    pathOptions={{ color: line.color, weight: 7 }} />
        )))}
      {lines.flatMap((line) =>
        line.directions[0].stops.map((s) => (
          <CircleMarker key={`${line.id}-${s.id}`} center={[s.lat, s.lon]} radius={6} interactive={false}
                        pathOptions={{ color: line.color, weight: 3, fillColor: "#fff", fillOpacity: 1 }} />
        )))}
      <Marker position={center} icon={HERE} interactive={false} />
      <Units units={units} lines={lines} />
    </MapContainer>
  );
}
