import { departureAdvice } from "../walk.js";

/** Large, coloured answer to "should I leave now?", readable at a glance. */
export default function DepartureAdvice({ distance, arrivals }) {
  const advice = departureAdvice(distance, arrivals);
  const text = {
    now: "¡Salga ya!",
    later: `Salga en ${advice.minutes} min`,
    none: "Espere el siguiente",
  }[advice.kind];

  return (
    <p className={`advice advice-${advice.kind}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4"
           strokeLinecap="round" strokeLinejoin="round">
        <circle cx="13" cy="4" r="1.8" fill="currentColor" />
        <path d="M12.5 8 L11 14 L14.5 17 L15 22 M11 14 L8 21 M12.5 8 L8.5 10.5 L8 13.5 M12.5 8 L15 11.5 L18 12.5" />
      </svg>
      {text}
    </p>
  );
}
