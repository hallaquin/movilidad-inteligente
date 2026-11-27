// Own pictograms, seen from the front, so a unit is recognised without reading.
const BODY = {
  METRO: `<rect x="5" y="2" width="14" height="16" rx="5" fill="#fff"/>
          <rect x="7.5" y="5.5" width="9" height="5" rx="1" fill="currentColor"/>
          <circle cx="9" cy="14.5" r="1.5" fill="currentColor"/><circle cx="15" cy="14.5" r="1.5" fill="currentColor"/>
          <path d="M8.5 18 L6 22 M15.5 18 L18 22" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  SURFACE: `<rect x="3" y="3" width="18" height="15" rx="2.5" fill="#fff"/>
            <rect x="5" y="5.5" width="14" height="6" rx="0.5" fill="currentColor"/>
            <circle cx="7" cy="15" r="1.4" fill="currentColor"/><circle cx="17" cy="15" r="1.4" fill="currentColor"/>
            <rect x="5" y="18" width="3.5" height="3.5" rx="1" fill="#fff"/>
            <rect x="15.5" y="18" width="3.5" height="3.5" rx="1" fill="#fff"/>`,
};

export const vehicleName = (type) => (type === "METRO" ? "Tren" : "Autobús");

export function vehicleSvg(type) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${BODY[type]}</svg>`;
}
