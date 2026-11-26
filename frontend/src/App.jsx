import { useEffect, useState } from "react";
import { fetchNetwork } from "./api.js";
import Legend from "./components/Legend.jsx";
import Lines from "./components/Lines.jsx";
import TransitMap from "./components/TransitMap.jsx";

export default function App() {
  const [lines, setLines] = useState([]);
  const [failed, setFailed] = useState(false);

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
      <TransitMap>
        <Lines lines={lines} />
      </TransitMap>
      <Legend lines={lines} />
    </>
  );
}
