/** Lower case without accents or punctuation, so "chacai" finds "Chacaíto". */
export function normalize(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

/** "350 m" or "2,4 km": long numbers of metres are hard to read. */
export function formatDistance(metres) {
  return metres < 1000 ? `${metres} m` : `${(metres / 1000).toFixed(1).replace(".", ",")} km`;
}
