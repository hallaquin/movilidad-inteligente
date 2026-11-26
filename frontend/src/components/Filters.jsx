export const WHOLE_COUNTRY = "Todo el país";

const TYPES = [
  { value: "ALL", label: "Todos" },
  { value: "METRO", label: "Metro" },
  { value: "SURFACE", label: "Superficie" },
];

export default function Filters({ areas, area, onArea, type, onType }) {
  return (
    <div className="filters">
      <label>
        Ciudad{" "}
        <select value={area} onChange={(e) => onArea(e.target.value)}>
          <option value={WHOLE_COUNTRY}>{WHOLE_COUNTRY}</option>
          {areas.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <div role="group" aria-label="Tipo de transporte" className="segmented">
        {TYPES.map((option) => (
          <button key={option.value} type="button" aria-pressed={type === option.value}
                  onClick={() => onType(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
