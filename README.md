# AETHER — Autonomous Emergency Response & Supply Chain Logistics Swarm

> **"When disaster strikes, intelligence delivers hope."**

AETHER is a **strictly ₹0 / 100% free & open-source** multi-agent emergency response and disaster logistics coordination platform. It runs completely locally without any API keys or paid services, while supporting optional Google Gemini free-tier reasoning, optional Firebase Spark persistence, and free-tier deployment on Netlify + Render.

---

## Prerequisites

- **Node.js** `20+` and **npm** `10+`
- **Python** `3.11+` (verified on Python `3.14.0`) and `pip`
- **Git**

---

## Local Setup (Fresh Clone — ₹0, No API Keys Required)

### 1. Clone & Install Dependencies
```bash
git clone <your-repo-url>
cd promptwars

# Frontend dependencies
npm install

# Backend virtual environment & dependencies
python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Start the FastAPI Backend
```bash
# Windows (PowerShell):
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 3001
# macOS / Linux:
# uvicorn backend.main:app --reload --port 3001
```
Health check: `http://localhost:3001/api/health`

### 3. Start the React + Vite Frontend
In a second terminal:
```bash
npm run dev
```
Open `http://localhost:5173` (or the port printed by Vite). Vite automatically proxies `/api/*` to `http://localhost:3001`.

---

## Environment Variables

Copy `.env.example` to `.env` if you want to customize settings or enable optional cloud services. **All variables are optional for local demo mode.**

| Variable | Side | Default | Description |
|---|---|---|---|
| `PORT` | Backend | `3001` | FastAPI listening port |
| `ALLOWED_ORIGIN` | Backend | `http://localhost:5173,http://localhost:5174` | Comma-separated CORS allowlist |
| `ROUTING_PROVIDER` | Backend | `astar` | Road-graph solver: `astar` or `dijkstra` |
| `GEMINI_API_KEY` | Backend only | *(empty)* | Optional Google Gemini API key (free tier). Never exposed to browser. |
| `FIREBASE_PROJECT_ID` | Backend only | *(empty)* | Optional Firebase Spark project ID |
| `FIREBASE_API_KEY` | Backend only | *(empty)* | Optional Firebase Web API key |
| `VITE_API_BASE_URL` | Frontend | *(empty)* | Leave empty locally (uses Vite proxy). Set on Netlify to your Render backend URL. |

---

## Optional Cloud Services (₹0 Free Tiers)

### Optional Google Gemini API Setup
1. Create a free API key in Google AI Studio.
2. Add `GEMINI_API_KEY=your_key` to `.env` (server-side only).
3. Restart FastAPI. `/api/health` will report `"mode": "gemini"`. If the key is missing, invalid, or hits a `429` quota limit, AETHER automatically falls back to `deterministic-fallback`.

### Optional Firebase Firestore (Spark Plan) Setup
1. Create a Firebase project on the **Spark (Free)** plan — do **not** upgrade to Blaze.
2. Deploy [firestore.rules](file:///c:/Users/ADITYA/OneDrive/Documents/promptwars/firestore.rules) (`request.auth != null` least-privilege rules; never publicly writable).
3. Add `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY` to `.env`.
4. If unconfigured or unreachable, AETHER persists locally to `backend/data/local_state.json`.

---

## Public Deployment (Render Free + Netlify Free)

### 1. Deploy Backend on Render (Free)
1. Push repository to GitHub (`.gitignore` excludes `.env`, `.venv`, `node_modules`).
2. Create a new Web Service on Render connected to the repo — Render reads [render.yaml](file:///c:/Users/ADITYA/OneDrive/Documents/promptwars/render.yaml):
   - Build: `pip install -r requirements.txt`
   - Start: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
3. Set `ALLOWED_ORIGIN` in Render to your Netlify URL (e.g., `https://your-aether-site.netlify.app`), and optionally `GEMINI_API_KEY`.

### 2. Deploy Frontend on Netlify (Free)
1. Connect the same GitHub repo on Netlify — Netlify reads [netlify.toml](file:///c:/Users/ADITYA/OneDrive/Documents/promptwars/netlify.toml) (`npm run build` → `dist/`).
2. Add environment variable `VITE_API_BASE_URL=https://your-render-service.onrender.com` in Netlify Site Settings.
3. Trigger deploy. The SPA will communicate with your Render FastAPI backend over CORS.

---

## Testing & Verification

```bash
# Backend Pytest suite
.\.venv\Scripts\python.exe -m pytest backend/tests -v

# Frontend Vitest + React Testing Library suite
npm test

# Linter & production build
npm run lint
npm run build
```

---

## Free-Tier Limitations & Troubleshooting

- **Render Free Spin-Down**: Render free web services sleep after 15 minutes of inactivity; the first request after sleep may take ~30–50 seconds. During that window, AETHER automatically uses its local deterministic fallback and notifies the user.
- **Gemini Free Tier Quotas**: Subject to Google AI Studio RPM/RPD limits (`429` responses fall back to `deterministic-fallback`).
- **Open-Meteo Weather**: Free for non-commercial use (`CC BY 4.0`); cached for 10 minutes with deterministic fallback when offline.
- **Port Already In Use**: If port `3001` or `5173` is busy, run `uvicorn` on another port or let Vite pick the next available port and add it to `ALLOWED_ORIGIN`.

## Disclaimer
All incidents, telemetry, warehouse inventories, and dispatches in AETHER are **simulated** for demonstration and evaluation purposes. AETHER does not contact or dispatch real-world emergency services.
