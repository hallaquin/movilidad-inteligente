import { useEffect } from "react";
import { useMap } from "react-leaflet";

/** Centers the map on a stop chosen from the search, also after the panel resizes it. */
export default function FocusStop({ stop }) {
  const map = useMap();
  useEffect(() => {
    if (!stop) return undefined;
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      map.setView([stop.lat, stop.lon], 15, { animate: false });
    });
    observer.observe(map.getContainer()); // also fires once right away
    return () => observer.disconnect();
  }, [map, stop]);
  return null;
}
