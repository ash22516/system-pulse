import React, { useEffect, useRef, useState, useCallback } from "react";
import Header from "./components/Header";
import StatPanel from "./components/StatPanel";
import ProcessList from "./components/ProcessList";
import "./App.css";

const WS_URL = "ws://localhost:8000/ws/stats";
const API_URL = "http://localhost:8000/api/system-info";
const HISTORY_LENGTH = 30;
const RECONNECT_DELAY_MS = 2000;

function pushHistory(history, value) {
  const next = [...history, value];
  return next.length > HISTORY_LENGTH ? next.slice(next.length - HISTORY_LENGTH) : next;
}

export default function App() {
  const [connected, setConnected] = useState(false);
  const [systemInfo, setSystemInfo] = useState(null);
  const [clock, setClock] = useState("");
  const [snapshot, setSnapshot] = useState(null);

  const [cpuHistory, setCpuHistory] = useState([]);
  const [memHistory, setMemHistory] = useState([]);
  const [diskHistory, setDiskHistory] = useState([]);
  const [netHistory, setNetHistory] = useState([]);

  const socketRef = useRef(null);
  const reconnectTimer = useRef(null);

  // Static system info, fetched once.
  useEffect(() => {
    fetch(API_URL)
      .then((res) => res.json())
      .then(setSystemInfo)
      .catch(() => setSystemInfo(null));
  }, []);

  // Local clock in the header, independent of the data stream.
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const connect = useCallback(() => {
    const socket = new WebSocket(WS_URL);
    socketRef.current = socket;

    socket.onopen = () => setConnected(true);

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setSnapshot(data);
      setCpuHistory((h) => pushHistory(h, data.cpu.total));
      setMemHistory((h) => pushHistory(h, data.memory.percent));
      setDiskHistory((h) => pushHistory(h, data.disk.percent));
      setNetHistory((h) => pushHistory(h, data.network.download_kbps));
    };

    socket.onclose = () => {
      setConnected(false);
      reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY_MS);
    };

    socket.onerror = () => socket.close();
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      socketRef.current?.close();
    };
  }, [connect]);

  const netMax = Math.max(200, ...netHistory);

  return (
    <div className="app">
      <Header connected={connected} systemInfo={systemInfo} clock={clock} />

      <main className="app__grid">
        <StatPanel
          label="CPU load"
          value={snapshot?.cpu.total ?? 0}
          unit="%"
          footnote={
            snapshot?.cpu.freq_mhz
              ? `${snapshot.cpu.per_core.length} threads · ${snapshot.cpu.freq_mhz} MHz`
              : `${snapshot?.cpu.per_core.length ?? "—"} threads`
          }
          history={cpuHistory}
        />

        <StatPanel
          label="Memory"
          value={snapshot?.memory.percent ?? 0}
          unit="%"
          footnote={
            snapshot ? `${snapshot.memory.used_gb} GB / ${snapshot.memory.total_gb} GB` : "—"
          }
          history={memHistory}
        />

        <StatPanel
          label="Disk"
          value={snapshot?.disk.percent ?? 0}
          unit="%"
          footnote={snapshot ? `${snapshot.disk.used_gb} GB / ${snapshot.disk.total_gb} GB` : "—"}
          history={diskHistory}
        />

        <StatPanel
          label="Network in"
          value={snapshot?.network.download_kbps ?? 0}
          unit="KB/s"
          footnote={snapshot ? `${snapshot.network.upload_kbps} KB/s out` : "—"}
          history={netHistory}
          max={netMax}
        />
      </main>

      <section className="app__lower">
        <ProcessList processes={snapshot?.processes ?? []} />
      </section>

      <footer className="app__footer">
        Backend: FastAPI + psutil · Frontend: React + recharts · updates every 1s
      </footer>
    </div>
  );
}
