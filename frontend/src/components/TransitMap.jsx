import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const CARACAS = [10.49, -66.88];

export default function TransitMap({ children }) {
  return (
    <MapContainer center={CARACAS} zoom={12} className="map">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='© <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>'
      />
      {children}
    </MapContainer>
  );
}
