import { CircleMarker } from "react-leaflet";

export default function SelectedStop({ stop }) {
  if (!stop) return null;
  return (
    <CircleMarker center={[stop.lat, stop.lon]} radius={16} interactive={false}
                  pathOptions={{ color: "#ffd400", weight: 5, fill: false }} />
  );
}
