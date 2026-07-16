# CSVAPI by LogarithmicLeap — PRD

CSVAPI, including its backend and frontend, is developed and owned by LogarithmicLeap.

## Original Problem Statement
A simple backend-only product with a simple dashboard, where users can have their project space, upload their excel sheet in csv format, and get dedicated REST API, GraphQL and WebSocket for connecting that to either any web or mobile app. Also an MCP server for agentic workflow to consume.

## Architecture
- **Backend**: FastAPI (Python) on port 8001, all routes prefixed `/api`.
- **Frontend**: React (CRA + Tailwind + shadcn/ui + Phosphor icons + Sonner toasts) served on port 3000.
- **Database**: MongoDB (platform constraint — Postgres was requested; equivalent structure implemented: `datasets` collection for metadata + `records` collection where each row is a JSON document).
- **Auth**: JWT-based custom email/password, httpOnly cookies (secure, samesite=none), bcrypt password hashing, admin seeding on startup.
- **API surface per project/dataset**:
  - REST: `GET /api/v1/{project_id}/{dataset_slug}` (list, limit/offset) + `/{row_id}`
  - GraphQL: `POST /api/graphql/{project_id}/{dataset_slug}` (dynamic schema via graphql-core)
  - WebSocket: `wss://…/api/ws/{project_id}/{dataset_slug}?api_key=…` (streams meta + rows)
  - MCP: `POST /api/mcp/{project_id}` (JSON-RPC 2.0 with `tools/list` and `tools/call`)
- **API key access control**: per-project key sent as `x-api-key` header (or `?api_key=` query for WS).

## User Personas
- Solo developer / indie hacker: needs to expose CSV data to a mobile/web prototype without writing a backend.
- Data analyst: wants a shareable API for a dataset with zero DevOps.
- AI/agent builder: wants an MCP endpoint so Claude/Cursor can query domain data.

## Core Requirements
- Register / login / logout with JWT httpOnly cookies.
- Create/list/delete projects. Each project has a unique API key (rotate supported).
- Upload CSV → automatic schema inference → rows stored as JSON documents.
- Auto-generated REST, GraphQL, WebSocket, MCP endpoints per dataset.
- Request logging + basic per-kind analytics (rest / graphql / ws / mcp counts).
- Dashboard for managing projects, datasets, keys; project detail with copy-able endpoint URLs and code examples.

## What's Been Implemented (2026-02)
- Full JWT auth (register, login, me, logout) + admin seed (`admin@csvapi.dev` / `admin123`).
- Projects CRUD + API-key rotate.
- CSV upload with pandas parsing + column type inference.
- All four public data endpoints protected by `x-api-key`.
- Request logs + analytics endpoint.
- Landing page, Login, Register, Dashboard, Project Detail pages.
- Dark-mode brutalist UI (Outfit / IBM Plex Sans / JetBrains Mono, Electric Volt accent).
- Testing agent: 100% pass on backend + frontend flows.

## Prioritized Backlog
- **P1**: SDK snippets (JS/Python/curl) with syntax highlighting on project detail.
- **P1**: Search / filter query params on REST + GraphQL where-clauses.
- **P1**: Per-request rate limiting & per-project usage caps.
- **P2**: OpenAPI / Swagger auto-doc per project (`/docs/{project}`).
- **P2**: Row-level updates (POST/PATCH) with write API keys.
- **P2**: Team members, roles.
- **P2**: File hosting via object storage instead of only inline records.
- **P3**: Billing / Stripe subscription for higher limits.

## Test Credentials
See `/app/memory/test_credentials.md`.
