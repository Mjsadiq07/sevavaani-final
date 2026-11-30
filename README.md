# SevaVaani — Voice-First Health Companion

Responsive React + TypeScript application with full-stack API state management, 6-language support (English, Hindi, Telugu, Tamil, Malayalam, Kannada), Web Speech voice interaction, GPS clinic lookup, hospital indoor audio wayfinding, and caregiver alerts.

## Project Structure

- `src/` — Modular React frontend (`components/`, `hooks/`, `i18n/`, `services/`, `types/`)
- `server.ts` — Integrated Express + Vite full-stack server (port `3000`)
- `backend/main.py` — Standalone FastAPI backend (port `8000`) with identical `/api/*` endpoints for local IDE & GitHub deployment

## Running Locally in Your IDE

### Option A: React + FastAPI Backend (Recommended for Python/FastAPI workflow)

1. Install and start the FastAPI backend:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   pip install -r backend/requirements.txt
   uvicorn backend.main:app --reload --port 8000
   ```

2. In a second terminal, install Node dependencies and start Vite proxying `/api` to FastAPI:
   ```bash
   npm install
   VITE_API_TARGET=http://localhost:8000 npx vite --port=3000 --host=0.0.0.0
   ```

### Option B: Integrated Node/Express Full-Stack

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.
