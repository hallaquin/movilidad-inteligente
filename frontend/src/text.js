/** Lower case without accents or punctuation, so "chacai" finds "Chacaíto". */
export function normalize(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}
