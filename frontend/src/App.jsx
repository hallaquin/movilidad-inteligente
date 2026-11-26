import { useEffect, useState } from "react";
import { fetchNetwork } from "./api.js";
import Legend from "./components/Legend.jsx";
import Lines from "./components/Lines.jsx";
import TransitMap from "./components/TransitMap.jsx";
import Units from "./components/Units.jsx";
import useUnits from "./hooks/useUnits.js";

export default function App() {
  const [lines, setLines] = useState([]);
  const [failed, setFailed] = useState(false);
  const { units, live } = useUnits();

  useEffect(() => {
    fetchNetwork().then((network) => setLines(network.lines), () => setFailed(true));
  }, []);

  return (
    <>
      <header className="topbar">
        <img src="/logo-gob-mincyt.png" className="gov-logo"
             alt="República Bolivariana de Venezuela · Ministerio del Poder Popular para Ciencia y Tecnología" />
        <span className="brand">Transporte Caracas</span>
      </header>
      {failed && <p className="error">No se pudieron cargar las rutas. Recargue la página.</p>}
      {!live && <p className="error">Sin conexión en vivo. Reintentando…</p>}
      <TransitMap>
        <Lines lines={lines} />
        <Units units={units} lines={lines} />
      </TransitMap>
      <Legend lines={lines} />
    </>
  );
}
