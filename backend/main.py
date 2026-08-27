"""
System Pulse — backend
-----------------------
A small FastAPI service that reads live system metrics with psutil
and streams them to the frontend over a WebSocket, once per second.

Run with:
    uvicorn main:app --reload --port 8000
"""

import asyncio
import platform
import socket
import time
from datetime import datetime

import psutil
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="System Pulse API")

# Allow the React dev server (default CRA/Vite ports) to talk to us.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# psutil needs one throwaway call before cpu_percent() gives real numbers.
psutil.cpu_percent(interval=None)

# Baseline for computing network throughput (bytes/sec) between ticks.
_last_net = psutil.net_io_counters()
_last_net_time = time.time()


def get_top_processes(limit: int = 6):
    """Return the top N processes sorted by CPU usage."""
    procs = []
    for p in psutil.process_iter(["pid", "name", "cpu_percent", "memory_percent"]):
        try:
            info = p.info
            if info["name"]:
                procs.append(info)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue

    procs.sort(key=lambda p: p.get("cpu_percent") or 0, reverse=True)
    return procs[:limit]


def snapshot():
    """Collect one full reading of system state."""
    global _last_net, _last_net_time

    now = time.time()
    elapsed = max(now - _last_net_time, 1e-6)

    net = psutil.net_io_counters()
    upload_bps = (net.bytes_sent - _last_net.bytes_sent) / elapsed
    download_bps = (net.bytes_recv - _last_net.bytes_recv) / elapsed
    _last_net, _last_net_time = net, now

    mem = psutil.virtual_memory()
    disk = psutil.disk_usage("/")

    return {
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "cpu": {
            "total": psutil.cpu_percent(interval=None),
            "per_core": psutil.cpu_percent(interval=None, percpu=True),
            "freq_mhz": round(psutil.cpu_freq().current) if psutil.cpu_freq() else None,
        },
        "memory": {
            "percent": mem.percent,
            "used_gb": round(mem.used / (1024 ** 3), 2),
            "total_gb": round(mem.total / (1024 ** 3), 2),
        },
        "disk": {
            "percent": disk.percent,
            "used_gb": round(disk.used / (1024 ** 3), 2),
            "total_gb": round(disk.total / (1024 ** 3), 2),
        },
        "network": {
            "upload_kbps": round(upload_bps / 1024, 1),
            "download_kbps": round(download_bps / 1024, 1),
        },
        "processes": get_top_processes(),
    }


@app.get("/api/system-info")
def system_info():
    """Static-ish info fetched once when the dashboard loads."""
    boot = datetime.fromtimestamp(psutil.boot_time())
    return {
        "hostname": socket.gethostname(),
        "os": f"{platform.system()} {platform.release()}",
        "cpu_cores_physical": psutil.cpu_count(logical=False),
        "cpu_cores_logical": psutil.cpu_count(logical=True),
        "boot_time": boot.strftime("%Y-%m-%d %H:%M:%S"),
    }


@app.websocket("/ws/stats")
async def stats_socket(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            await websocket.send_json(snapshot())
            await asyncio.sleep(1)
    except WebSocketDisconnect:
        pass
