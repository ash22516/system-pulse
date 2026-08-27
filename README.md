# System Pulse

A live system resource monitor. A Python backend reads CPU, memory, disk,
and network stats off the machine with `psutil` and streams them over a
WebSocket; a React frontend renders them as a small bank of instrument
panels, updating once a second.

```
resource-monitor/
├── backend/          FastAPI + psutil, streams readings over WebSocket
│   ├── main.py
│   └── requirements.txt
└── frontend/          React dashboard
    ├── public/
    └── src/
        ├── App.js
        └── components/
```

## Running it

**1. Backend**

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**2. Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm start
```

The dashboard opens at `http://localhost:3000` and connects to the API at
`http://localhost:8000`.

## How it works

- `backend/main.py` polls `psutil` once a second, computes network
  throughput from the delta between ticks, and pushes a JSON snapshot to
  every connected client over `/ws/stats`. `/api/system-info` serves the
  static details (core count, boot time) once on load.
- The frontend opens the WebSocket in `App.js`, keeps a rolling 30-point
  history per metric for the sparklines, and auto-reconnects if the
  connection drops.
- Each `StatPanel` colors itself by threshold — cyan under 60%, amber
  60–85%, red above — so the state is readable at a glance, not just from
  the number.

## Ideas for extending it

- Point a Raspberry Pi at the same `main.py` and merge multiple hosts
  into one dashboard — the WebSocket payload already includes a place to
  add a `hostname` field.
- Persist snapshots to SQLite/InfluxDB for historical charts beyond the
  last 30 seconds.
- Add alert thresholds that trigger a browser notification when a panel
  goes critical.
