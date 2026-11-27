import L from "leaflet";
import { Marker, Popup } from "react-leaflet";
import { headingOnPath } from "../geo.js";
import { vehicleName, vehicleSvg } from "../vehicles.js";

const icons = new Map(); // building an icon on every update would redraw the whole marker

/** A train or a bus drawing, with a small arrow around it pointing where it goes. */
function unitIcon(type, color, heading) {
  const key = `${type}-${color}-${heading}`;
  if (!icons.has(key)) {
    icons.set(key, L.divIcon({
      className: "unit-icon glide", // slides between reports, see styles.css
      iconSize: [34, 34],
      html: `<span class="unit ${type === "METRO" ? "train" : "bus"}" style="background:${color};color:${color}">
               <i class="heading" style="transform:rotate(${heading}deg)"><b></b></i>
               ${vehicleSvg(type)}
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
        title={`${vehicleName(line.type)} de ${line.name} hacia ${direction.headsign}`}
      >
        <Popup autoPan={false}>
          <strong>{vehicleName(line.type)} · {unit.unit_id}</strong>
          <br />
          {line.name}<br />Va hacia <strong>{direction.headsign}</strong>
          <br />
          {unit.speed_kmh === 0 ? "Detenido en parada" : `${Math.round(unit.speed_kmh)} km/h`}
        </Popup>
      </Marker>
    );
  });
}
