import { useEffect } from "react";
import L from "leaflet";
import { Marker, Polyline, Tooltip, useMap, useMapEvents } from "react-leaflet";

// A person, drawn large: "you are here" without words.
const PERSON = L.divIcon({
  className: "unit-icon",
  iconSize: [40, 40],
  html: `<span class="person"><svg viewBox="0 0 24 24" aria-hidden="true" fill="#fff">
           <circle cx="12" cy="6" r="3.5"/><path d="M5 21 v-4 a7 7 0 0 1 14 0 v4 z"/></svg></span>`,
});

/** The user's place: set by clicking the map, or from the device location. */
export default function UserPoint({ point, nearest, onPick }) {
  const map = useMap();
  useMapEvents({ click: (event) => onPick([event.latlng.lat, event.latlng.lng]) });

  // Bring both the user and the closest stop into view. The panel below grows right after
  // choosing a point, so it is repeated for a moment; later the map stays where it is left.
  useEffect(() => {
    const settled = Date.now() + 1500;
    let moved = false;
    const stopFitting = () => { moved = true; };
    map.on("dragstart", stopFitting);
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      if (point && nearest && !moved && Date.now() < settled) {
        map.fitBounds([point, [nearest.lat, nearest.lon]], { padding: [45, 45], maxZoom: 15 });
      }
    });
    observer.observe(map.getContainer()); // also fires once right away
    return () => {
      map.off("dragstart", stopFitting);
      observer.disconnect();
    };
  }, [map, point, nearest?.stop_id, nearest?.line_id]);

  if (!point) return null;
  return (
    <>
      {nearest && (
        <Polyline positions={[point, [nearest.lat, nearest.lon]]} interactive={false}
                  pathOptions={{ color: "#111", weight: 4, dashArray: "2 10" }} />
      )}
      <Marker position={point} icon={PERSON} title="Usted está aquí" zIndexOffset={2000}>
        <Tooltip permanent direction="top" offset={[0, -18]}>Usted</Tooltip>
      </Marker>
    </>
  );
}
