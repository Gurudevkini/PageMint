# PageMint

A full-stack AI website builder with a React frontend and Express/MongoDB backend.

## Project structure

- `client/` — React + Vite frontend
- `server/` — Express backend with MongoDB, auth, and payment integration

## Local setup

1. Copy environment examples:
   - `client/.env.example` → `client/.env`
   - `server/.env.example` → `server/.env`

2. Install dependencies:
   - `cd client && npm install`
   - `cd server && npm install`

3. Start the app:
   - `cd server && npm run dev`
   - `cd client && npm run dev`

## Environment variables

Use the `.env.example` files as the source of truth. Do not commit real secrets.

- `client/.env` should contain Firebase and frontend-related keys.
- `server/.env` should contain MongoDB, JWT, payment, and API keys.

## Notes

- Backend runs on `http://localhost:8000`
- Frontend runs on `http://localhost:5173` (or another available port)
- `.env` files and `node_modules/` are excluded from Git

## GitHub

Repository: `https://github.com/Gurudevkini/PageMint.git`
