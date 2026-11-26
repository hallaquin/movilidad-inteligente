import { useEffect } from "react";
import { CircleMarker, Tooltip, useMap, useMapEvents } from "react-leaflet";

/** The user's place: set by clicking the map, or from the device location. */
export default function UserPoint({ point, nearest, onPick }) {
  const map = useMap();
  useMapEvents({ click: (event) => onPick([event.latlng.lat, event.latlng.lng]) });

  // Bring both the user and the closest stop into view, also when the panel below changes
  // size and leaves the map smaller.
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      if (point && nearest) {
        map.fitBounds([point, [nearest.lat, nearest.lon]], { padding: [45, 45], maxZoom: 15 });
      }
    });
    observer.observe(map.getContainer()); // also fires once right away
    return () => observer.disconnect();
  }, [map, point, nearest?.stop_id, nearest?.line_id]);

  if (!point) return null;
  return (
    <CircleMarker center={point} radius={8} bubblingMouseEvents={false}
                  pathOptions={{ color: "#fff", weight: 3, fillColor: "#111", fillOpacity: 1 }}>
      <Tooltip permanent direction="top" offset={[0, -8]}>Usted</Tooltip>
    </CircleMarker>
  );
}
