import { useEffect, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";

// Pixel sizes by zoom level: never too thin to see, never so big that they hide the map.
const SIZES = [
  { from: 15, line: 9, stripe: 5, stop: 7, unitScale: 1.15 },
  { from: 13, line: 8, stripe: 4.5, stop: 5, unitScale: 1 },
  { from: 11, line: 7, stripe: 4, stop: 3.5, unitScale: 0.85 },
  { from: 0, line: 5, stripe: 3, stop: 0, unitScale: 0.7 }, // stops would cover the lines
];

/** Current zoom and the sizes to draw with. Also scales the unit markers through CSS. */
export default function useMapSizes() {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const sizes = SIZES.find((size) => zoom >= size.from);

  useEffect(() => {
    map.getContainer().style.setProperty("--unit-scale", sizes.unitScale);
  }, [map, sizes]);

  return { zoom, ...sizes };
}
