export async function fetchNetwork() {
  const response = await fetch("/api/network");
  if (!response.ok) throw new Error("network request failed");
  return response.json();
}
