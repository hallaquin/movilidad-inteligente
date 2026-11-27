import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import Station from "./Station.jsx";
import "./styles.css";

// Only in the built app: in development it would serve stale files.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js"));
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* A second screen, for a television at a station. */}
    {window.location.pathname === "/estacion" ? <Station /> : <App />}
  </React.StrictMode>,
);
