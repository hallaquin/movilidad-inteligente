import L from "leaflet";
import { Marker, Popup } from "react-leaflet";
import { headingOnPath } from "../geo.js";

const icons = new Map(); // building an icon on every update would redraw the whole marker

/** Trains are squares and buses are circles, both with an arrow pointing where they go. */
function unitIcon(type, color, heading) {
  const key = `${type}-${color}-${heading}`;
  if (!icons.has(key)) {
    icons.set(key, L.divIcon({
      className: "unit-icon",
      iconSize: [24, 24],
      html: `<span class="unit ${type === "METRO" ? "train" : "bus"}" style="background:${color}">
               <svg viewBox="0 0 24 24" style="transform:rotate(${heading}deg)">
                 <path d="M12 4 L18 18 L12 15 L6 18 Z" fill="#fff"/>
               </svg>
             </span>`,
    }));
  }
  return icons.get(key);
}

export default function Units({ units, lines }) {
  return units.map((unit) => {
    const line = lines.find((l) => l.id === unit.line_id);
    const direction = line?.directions[unit.direction];
    if (!direction) return null;
    const heading = Math.round(headingOnPath(direction.path, unit.lat, unit.lon) / 5) * 5;

    return (
      <Marker
        key={unit.unit_id}
        position={[unit.lat, unit.lon]}
        icon={unitIcon(line.type, line.color, heading)}
        zIndexOffset={1000}
      >
        <Popup>
          <strong>{line.type === "METRO" ? "Tren" : "Autobús"} {unit.unit_id}</strong>
          <br />
          {line.name} → {direction.headsign}
          <br />
          {unit.speed_kmh === 0 ? "Detenido en parada" : `${Math.round(unit.speed_kmh)} km/h`}
        </Popup>
      </Marker>
    );
  });
}
