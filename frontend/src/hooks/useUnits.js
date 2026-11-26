import { useEffect, useState } from "react";

const RETRY_MS = 3000;

/** Live unit positions. Reconnects on its own and polls while the socket is down. */
export default function useUnits() {
  const [units, setUnits] = useState([]);
  const [live, setLive] = useState(true);

  useEffect(() => {
    let socket;
    let retry;
    let stopped = false;

    async function poll() {
      try {
        const response = await fetch("/api/units");
        if (response.ok) setUnits(await response.json());
      } catch {
        /* still offline: keep the last positions */
      }
    }

    function connect() {
      const protocol = window.location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(`${protocol}://${window.location.host}/ws/units`);
      socket.onmessage = (event) => {
        setLive(true);
        setUnits(JSON.parse(event.data));
      };
      socket.onclose = () => {
        if (stopped) return;
        setLive(false);
        poll();
        retry = setTimeout(connect, RETRY_MS);
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      socket.close();
    };
  }, []);

  return { units, live };
}
