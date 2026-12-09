# AETHER — Autonomous Emergency Response & Supply Chain Logistics Swarm

> **"When disaster strikes, intelligence delivers hope."**

AETHER is a **strictly ₹0 / 100% free & open-source** multi-agent emergency response and disaster logistics coordination platform, configured for **Render Free deployment** (`aether-web` Static Site + `aether-api` Web Service) via [render.yaml](file:///c:/Users/ADITYA/OneDrive/Documents/promptwars/render.yaml), as well as 100% local development.

---

## Render Deployment Architecture (₹0 Free Tier)

| Render Service | Type | Build / Start |
|---|---|---|
| **`aether-api`** | Web Service (`runtime: python`, `plan: free`) | `pip install -r requirements.txt` → `uvicorn backend.main:app --host 0.0.0.0 --port $PORT` |
| **`aether-web`** | Static Site (`runtime: static`, `plan: free`) | `npm ci && npm run build` → `dist/` (SPA rewrite `/*` → `/index.html`) |

---

## Step-by-Step Render Dashboard Instructions

### Option A: Deploy via Render Blueprint (`render.yaml`)
1. Push your latest `main` branch to GitHub (`https://github.com/adityaaaaaw/Aether`).
2. In the Render Dashboard, click **New + → Blueprint** and connect your GitHub repository.
3. Render detects [render.yaml](file:///c:/Users/ADITYA/OneDrive/Documents/promptwars/render.yaml) and prompts for the `sync: false` environment variables:
   - **`aether-api`**:
     - `FIREBASE_PROJECT_ID` = `<your-firebase-project-id>`
     - `FIREBASE_API_KEY` = `<your-firebase-web-api-key>`
     - `ALLOWED_ORIGIN` = `https://aether-web.onrender.com` *(update with exact URL after creation)*
     - `GEMINI_API_KEY` = `<optional-gemini-api-key>`
   - **`aether-web`**:
     - `VITE_API_BASE_URL` = `https://aether-api.onrender.com` *(update with exact `aether-api` URL)*
     - `VITE_FIREBASE_API_KEY` = `<your-firebase-web-api-key>`
     - `VITE_FIREBASE_AUTH_DOMAIN` = `<your-project>.firebaseapp.com`
     - `VITE_FIREBASE_PROJECT_ID` = `<your-firebase-project-id>`
     - `VITE_FIREBASE_APP_ID` = `<your-firebase-app-id>`
4. Add your `aether-web` domain (`https://aether-web.onrender.com`) to **Firebase Console → Authentication → Settings → Authorized domains** and ensure `ALLOWED_ORIGIN` on `aether-api` matches it.

---

## Local Development (₹0)

```bash
# 1. Backend
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 3001

# 2. Frontend
npm run dev -- --port 5174
```

## Testing & Verification

```bash
.\.venv\Scripts\python.exe -m pytest backend/tests -v
npm test
npm run lint
npm run build
```
