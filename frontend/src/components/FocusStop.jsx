import { useEffect } from "react";
import { useMap } from "react-leaflet";

/**
 * Centers the map once on a stop chosen from the search, also while the panel settles;
 * after that, or once the user drags, the map is not moved again.
 */
export default function FocusStop({ stop }) {
  const map = useMap();
  useEffect(() => {
    if (!stop) return undefined;
    const settled = Date.now() + 1500;
    let moved = false;
    const stopCentering = () => { moved = true; };
    map.on("dragstart", stopCentering);
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      if (!moved && Date.now() < settled) map.setView([stop.lat, stop.lon], 15, { animate: false });
    });
    observer.observe(map.getContainer()); // also fires once right away
    return () => {
      map.off("dragstart", stopCentering);
      observer.disconnect();
    };
  }, [map, stop]);
  return null;
}
