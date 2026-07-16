# CSVAPI by LogarithmicLeap

CSVAPI turns an uploaded CSV file into REST, GraphQL, WebSocket, and MCP-compatible data endpoints. The backend and frontend in this repository are developed and owned by LogarithmicLeap.

## Architecture

- `backend/app/main.py` assembles the FastAPI application and preserves every existing `/api` endpoint.
- `backend/app/core/` owns environment configuration and the shared MongoDB connection.
- `backend/app/security.py` owns password hashing, JWT validation, and browser cookies.
- `backend/app/schemas.py` owns request validation models.
- `frontend/src/` contains the React dashboard and public landing experience.
- `compose.yaml` runs the local MongoDB database with persistent storage.

## Run locally

Prerequisites: Docker, Python 3.11+, Node.js, and Corepack.

```bash
docker compose up -d mongodb

cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload

cd ../frontend
corepack yarn install
corepack yarn start
```

Open `http://localhost:3000`. The API health endpoint is `http://localhost:8001/api/`.

The local administrator defaults to `admin@csvapi.dev` with password `admin123`. Change these values in `backend/.env` outside local development.

## Local database

MongoDB listens on `localhost:27017` and stores data in the named Docker volume `logarithmicleap_csvapi_data`. Stop the database with `docker compose down`; add `-v` only when you intentionally want to delete local data.
