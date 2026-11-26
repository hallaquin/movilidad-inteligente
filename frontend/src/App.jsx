import TransitMap from "./components/TransitMap.jsx";

export default function App() {
  return (
    <>
      <header className="topbar">
        <img src="/logo-gob-mincyt.png" className="gov-logo"
             alt="República Bolivariana de Venezuela · Ministerio del Poder Popular para Ciencia y Tecnología" />
        <span className="brand">Transporte Caracas</span>
      </header>
      <TransitMap />
    </>
  );
}
