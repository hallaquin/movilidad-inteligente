import { vehicleName, vehicleSvg } from "../vehicles.js";

/** Train or bus drawing on the colour of its line. */
export default function VehicleIcon({ type, color }) {
  return (
    <span
      className={`vehicle ${type === "METRO" ? "train" : "bus"}`}
      style={{ background: color, color }}
      role="img"
      aria-label={vehicleName(type)}
      dangerouslySetInnerHTML={{ __html: vehicleSvg(type) }} // fixed drawings, no user data
    />
  );
}
