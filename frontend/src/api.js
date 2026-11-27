export async function fetchNetwork() {
  const response = await fetch("/api/network");
  if (!response.ok) throw new Error("network request failed");
  return response.json();
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`request failed: ${response.status}`);
  return response.json();
}

export const fetchNearest = ([lat, lon]) => getJson(`/api/stops/nearest?lat=${lat}&lon=${lon}`);

export const fetchArrivals = (lineId, stopId) => getJson(`/api/stops/${lineId}/${stopId}/arrivals`);
