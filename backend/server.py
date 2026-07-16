from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import io
import csv
import json
import uuid
import secrets
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

import bcrypt
import jwt
import pandas as pd
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, WebSocket, WebSocketDisconnect, Query, Header
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

# ---- DB ----
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("csvapi")

# ---- Password / JWT helpers ----
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "type": "access",
               "exp": datetime.now(timezone.utc) + timedelta(hours=24)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "type": "refresh",
               "exp": datetime.now(timezone.utc) + timedelta(days=7)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["id"] = str(user["_id"])
        user.pop("_id", None)
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def set_auth_cookies(response: Response, access: str, refresh: str):
    response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none", max_age=86400, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=True, samesite="none", max_age=604800, path="/")

# ---- Models ----
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = ""

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

# ---- App ----
app = FastAPI(title="CSVAPI")
api_router = APIRouter(prefix="/api")

# ---- Auth Routes ----
@api_router.post("/auth/register")
async def register(data: RegisterIn, response: Response):
    email = data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    doc = {
        "email": email,
        "password_hash": hash_password(data.password),
        "name": data.name,
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.users.insert_one(doc)
    uid = str(result.inserted_id)
    access = create_access_token(uid, email)
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return {"id": uid, "email": email, "name": data.name, "role": "user"}

@api_router.post("/auth/login")
async def login(data: LoginIn, response: Response):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    uid = str(user["_id"])
    access = create_access_token(uid, email)
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return {"id": uid, "email": email, "name": user.get("name"), "role": user.get("role", "user")}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"success": True}

@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

# ---- Projects ----
def new_api_key() -> str:
    return "csv_" + secrets.token_urlsafe(32)

@api_router.post("/projects")
async def create_project(data: ProjectCreate, user: dict = Depends(get_current_user)):
    doc = {
        "user_id": user["id"],
        "name": data.name,
        "description": data.description or "",
        "api_key": new_api_key(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.projects.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@api_router.get("/projects")
async def list_projects(user: dict = Depends(get_current_user)):
    cursor = db.projects.find({"user_id": user["id"]}).sort("created_at", -1)
    out = []
    async for p in cursor:
        p["id"] = str(p["_id"])
        p.pop("_id", None)
        # attach dataset count
        p["dataset_count"] = await db.datasets.count_documents({"project_id": p["id"]})
        out.append(p)
    return out

@api_router.get("/projects/{project_id}")
async def get_project(project_id: str, user: dict = Depends(get_current_user)):
    try:
        p = await db.projects.find_one({"_id": ObjectId(project_id), "user_id": user["id"]})
    except Exception:
        raise HTTPException(status_code=404, detail="Project not found")
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    p["id"] = str(p["_id"])
    p.pop("_id", None)
    return p

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(project_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    p = await db.projects.find_one({"_id": oid, "user_id": user["id"]})
    if not p:
        raise HTTPException(status_code=404, detail="Not found")
    await db.projects.delete_one({"_id": oid})
    # cascade datasets + rows
    async for d in db.datasets.find({"project_id": project_id}):
        did = str(d["_id"])
        await db.records.delete_many({"dataset_id": did})
    await db.datasets.delete_many({"project_id": project_id})
    return {"success": True}

@api_router.post("/projects/{project_id}/rotate-key")
async def rotate_key(project_id: str, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(project_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    p = await db.projects.find_one({"_id": oid, "user_id": user["id"]})
    if not p:
        raise HTTPException(status_code=404, detail="Not found")
    key = new_api_key()
    await db.projects.update_one({"_id": oid}, {"$set": {"api_key": key}})
    return {"api_key": key}

# ---- Datasets (CSV upload) ----
def infer_column_types(df: pd.DataFrame) -> List[dict]:
    cols = []
    for c in df.columns:
        dtype = str(df[c].dtype)
        if "int" in dtype:
            t = "integer"
        elif "float" in dtype:
            t = "number"
        elif "bool" in dtype:
            t = "boolean"
        elif "datetime" in dtype:
            t = "datetime"
        else:
            t = "string"
        cols.append({"name": str(c), "type": t})
    return cols

@api_router.post("/projects/{project_id}/datasets")
async def upload_dataset(project_id: str, file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(project_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Project not found")
    p = await db.projects.find_one({"_id": oid, "user_id": user["id"]})
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported")
    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"CSV parse error: {e}")

    columns = infer_column_types(df)
    slug = "".join(c if c.isalnum() else "_" for c in file.filename.rsplit(".", 1)[0]).strip("_").lower() or "dataset"

    dataset_doc = {
        "project_id": project_id,
        "user_id": user["id"],
        "name": file.filename,
        "slug": slug,
        "columns": columns,
        "row_count": int(len(df)),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.datasets.insert_one(dataset_doc)
    dsid = str(res.inserted_id)

    # convert dataframe rows to json (handle NaN)
    df = df.where(pd.notnull(df), None)
    records = []
    for idx, row in df.iterrows():
        rec = {
            "dataset_id": dsid,
            "project_id": project_id,
            "row_index": int(idx),
            "data": {str(k): (v.item() if hasattr(v, "item") else v) for k, v in row.items()},
        }
        records.append(rec)
    if records:
        # chunk insert
        chunk = 500
        for i in range(0, len(records), chunk):
            await db.records.insert_many(records[i:i+chunk])

    dataset_doc["id"] = dsid
    dataset_doc.pop("_id", None)
    return dataset_doc

@api_router.get("/projects/{project_id}/datasets")
async def list_datasets(project_id: str, user: dict = Depends(get_current_user)):
    # validate ownership
    try:
        p = await db.projects.find_one({"_id": ObjectId(project_id), "user_id": user["id"]})
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    if not p:
        raise HTTPException(status_code=404, detail="Not found")
    out = []
    async for d in db.datasets.find({"project_id": project_id}).sort("created_at", -1):
        d["id"] = str(d["_id"])
        d.pop("_id", None)
        out.append(d)
    return out

@api_router.get("/datasets/{dataset_id}")
async def get_dataset(dataset_id: str, user: dict = Depends(get_current_user)):
    try:
        d = await db.datasets.find_one({"_id": ObjectId(dataset_id), "user_id": user["id"]})
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    if not d:
        raise HTTPException(status_code=404, detail="Not found")
    d["id"] = str(d["_id"])
    d.pop("_id", None)
    return d

@api_router.get("/datasets/{dataset_id}/preview")
async def preview_dataset(dataset_id: str, limit: int = 20, user: dict = Depends(get_current_user)):
    try:
        d = await db.datasets.find_one({"_id": ObjectId(dataset_id), "user_id": user["id"]})
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    if not d:
        raise HTTPException(status_code=404, detail="Not found")
    rows = []
    async for r in db.records.find({"dataset_id": dataset_id}).sort("row_index", 1).limit(limit):
        rows.append({"id": str(r["_id"]), "row_index": r["row_index"], **r["data"]})
    return {"columns": d.get("columns", []), "rows": rows}

@api_router.delete("/datasets/{dataset_id}")
async def delete_dataset(dataset_id: str, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(dataset_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    d = await db.datasets.find_one({"_id": oid, "user_id": user["id"]})
    if not d:
        raise HTTPException(status_code=404, detail="Not found")
    await db.records.delete_many({"dataset_id": dataset_id})
    await db.datasets.delete_one({"_id": oid})
    return {"success": True}

# ---- API-key protected data access ----
async def validate_api_key(project_id: str, api_key: Optional[str]) -> dict:
    if not api_key:
        raise HTTPException(status_code=401, detail="Missing API key (send x-api-key header or ?api_key=)")
    try:
        p = await db.projects.find_one({"_id": ObjectId(project_id), "api_key": api_key})
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid API key")
    if not p:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return p

async def log_request(project_id: str, dataset_id: Optional[str], kind: str):
    await db.request_logs.insert_one({
        "project_id": project_id,
        "dataset_id": dataset_id,
        "kind": kind,
        "ts": datetime.now(timezone.utc).isoformat(),
    })

# REST public API
@api_router.get("/v1/{project_id}/{dataset_slug}")
async def rest_list(
    project_id: str,
    dataset_slug: str,
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    x_api_key: Optional[str] = Header(default=None, alias="x-api-key"),
    api_key: Optional[str] = Query(default=None),
):
    key = x_api_key or api_key
    await validate_api_key(project_id, key)
    d = await db.datasets.find_one({"project_id": project_id, "slug": dataset_slug})
    if not d:
        raise HTTPException(status_code=404, detail="Dataset not found")
    dsid = str(d["_id"])
    await log_request(project_id, dsid, "rest")
    cursor = db.records.find({"dataset_id": dsid}).sort("row_index", 1).skip(offset).limit(limit)
    rows = []
    async for r in cursor:
        rows.append({"id": str(r["_id"]), "row_index": r["row_index"], **r["data"]})
    return {"dataset": dataset_slug, "total": d.get("row_count", 0), "offset": offset, "limit": limit, "data": rows}

@api_router.get("/v1/{project_id}/{dataset_slug}/{row_id}")
async def rest_get_one(
    project_id: str,
    dataset_slug: str,
    row_id: str,
    x_api_key: Optional[str] = Header(default=None, alias="x-api-key"),
    api_key: Optional[str] = Query(default=None),
):
    key = x_api_key or api_key
    await validate_api_key(project_id, key)
    d = await db.datasets.find_one({"project_id": project_id, "slug": dataset_slug})
    if not d:
        raise HTTPException(status_code=404, detail="Dataset not found")
    dsid = str(d["_id"])
    await log_request(project_id, dsid, "rest")
    try:
        r = await db.records.find_one({"_id": ObjectId(row_id), "dataset_id": dsid})
    except Exception:
        raise HTTPException(status_code=404, detail="Row not found")
    if not r:
        raise HTTPException(status_code=404, detail="Row not found")
    return {"id": str(r["_id"]), "row_index": r["row_index"], **r["data"]}

# GraphQL endpoint (simple dynamic implementation using graphql-core)
from graphql import graphql, GraphQLSchema, GraphQLObjectType, GraphQLField, GraphQLString, GraphQLInt, GraphQLList, GraphQLArgument, GraphQLNonNull

def build_dynamic_schema(dataset_slug: str):
    async def resolve_records(root, info, project_id, limit=50, offset=0):
        d = await db.datasets.find_one({"project_id": project_id, "slug": dataset_slug})
        if not d:
            return []
        dsid = str(d["_id"])
        out = []
        async for r in db.records.find({"dataset_id": dsid}).sort("row_index", 1).skip(offset).limit(limit):
            out.append(json.dumps({"id": str(r["_id"]), "row_index": r["row_index"], **r["data"]}))
        return out

    QueryType = GraphQLObjectType(
        "Query",
        {
            "records": GraphQLField(
                GraphQLList(GraphQLString),
                args={
                    "project_id": GraphQLArgument(GraphQLNonNull(GraphQLString)),
                    "limit": GraphQLArgument(GraphQLInt),
                    "offset": GraphQLArgument(GraphQLInt),
                },
                resolve=resolve_records,
            )
        },
    )
    return GraphQLSchema(query=QueryType)

@api_router.post("/graphql/{project_id}/{dataset_slug}")
async def graphql_endpoint(
    project_id: str,
    dataset_slug: str,
    body: dict,
    x_api_key: Optional[str] = Header(default=None, alias="x-api-key"),
    api_key: Optional[str] = Query(default=None),
):
    key = x_api_key or api_key
    await validate_api_key(project_id, key)
    d = await db.datasets.find_one({"project_id": project_id, "slug": dataset_slug})
    if not d:
        raise HTTPException(status_code=404, detail="Dataset not found")
    await log_request(project_id, str(d["_id"]), "graphql")
    schema = build_dynamic_schema(dataset_slug)
    query = body.get("query", "")
    variables = body.get("variables") or {}
    variables.setdefault("project_id", project_id)
    result = await graphql(schema, query, variable_values=variables)
    # parse embedded json rows
    data = result.data
    if data and "records" in data and data["records"] is not None:
        data["records"] = [json.loads(x) for x in data["records"]]
    errors = [str(e) for e in result.errors] if result.errors else None
    return {"data": data, "errors": errors}

# WebSocket streaming
@app.websocket("/api/ws/{project_id}/{dataset_slug}")
async def ws_dataset(websocket: WebSocket, project_id: str, dataset_slug: str):
    await websocket.accept()
    api_key = websocket.query_params.get("api_key")
    try:
        try:
            p = await db.projects.find_one({"_id": ObjectId(project_id), "api_key": api_key})
        except Exception:
            p = None
        if not p:
            await websocket.send_json({"type": "error", "message": "Invalid API key"})
            await websocket.close()
            return
        d = await db.datasets.find_one({"project_id": project_id, "slug": dataset_slug})
        if not d:
            await websocket.send_json({"type": "error", "message": "Dataset not found"})
            await websocket.close()
            return
        dsid = str(d["_id"])
        await log_request(project_id, dsid, "ws")
        await websocket.send_json({"type": "meta", "dataset": dataset_slug, "columns": d.get("columns", []), "total": d.get("row_count", 0)})
        # stream records
        async for r in db.records.find({"dataset_id": dsid}).sort("row_index", 1):
            await websocket.send_json({"type": "record", "data": {"id": str(r["_id"]), "row_index": r["row_index"], **r["data"]}})
        await websocket.send_json({"type": "complete"})
        # keep open for client requests
        while True:
            msg = await websocket.receive_json()
            if msg.get("action") == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        return
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass

# MCP-compatible JSON-RPC endpoint (simplified)
@api_router.post("/mcp/{project_id}")
async def mcp_endpoint(
    project_id: str,
    body: dict,
    x_api_key: Optional[str] = Header(default=None, alias="x-api-key"),
    api_key: Optional[str] = Query(default=None),
):
    key = x_api_key or api_key
    await validate_api_key(project_id, key)
    method = body.get("method", "")
    params = body.get("params", {}) or {}
    req_id = body.get("id", 1)

    async def datasets_list():
        out = []
        async for d in db.datasets.find({"project_id": project_id}):
            out.append({"name": d["slug"], "columns": d.get("columns", []), "row_count": d.get("row_count", 0)})
        return out

    if method == "initialize":
        result = {"protocolVersion": "2024-11-05", "serverInfo": {"name": "csvapi-mcp", "version": "1.0.0"}, "capabilities": {"tools": {}}}
    elif method == "tools/list":
        ds = await datasets_list()
        tools = [{
            "name": "list_datasets",
            "description": "List all datasets available in this project",
            "inputSchema": {"type": "object", "properties": {}},
        }, {
            "name": "query_dataset",
            "description": "Query records from a dataset. Available datasets: " + ", ".join([d["name"] for d in ds]),
            "inputSchema": {
                "type": "object",
                "properties": {
                    "dataset": {"type": "string", "description": "The dataset slug"},
                    "limit": {"type": "integer", "default": 50},
                    "offset": {"type": "integer", "default": 0},
                },
                "required": ["dataset"],
            },
        }]
        result = {"tools": tools}
    elif method == "tools/call":
        name = params.get("name")
        args = params.get("arguments", {}) or {}
        if name == "list_datasets":
            ds = await datasets_list()
            await log_request(project_id, None, "mcp")
            result = {"content": [{"type": "text", "text": json.dumps(ds, indent=2)}]}
        elif name == "query_dataset":
            slug = args.get("dataset")
            limit = int(args.get("limit", 50))
            offset = int(args.get("offset", 0))
            d = await db.datasets.find_one({"project_id": project_id, "slug": slug})
            if not d:
                return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32000, "message": "Dataset not found"}}
            dsid = str(d["_id"])
            await log_request(project_id, dsid, "mcp")
            rows = []
            async for r in db.records.find({"dataset_id": dsid}).sort("row_index", 1).skip(offset).limit(limit):
                rows.append({"id": str(r["_id"]), "row_index": r["row_index"], **r["data"]})
            result = {"content": [{"type": "text", "text": json.dumps({"dataset": slug, "total": d.get("row_count", 0), "rows": rows}, indent=2, default=str)}]}
        else:
            return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": "Unknown tool"}}
    else:
        return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Method not found: {method}"}}
    return {"jsonrpc": "2.0", "id": req_id, "result": result}

# ---- Analytics ----
@api_router.get("/projects/{project_id}/analytics")
async def project_analytics(project_id: str, user: dict = Depends(get_current_user)):
    try:
        p = await db.projects.find_one({"_id": ObjectId(project_id), "user_id": user["id"]})
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    if not p:
        raise HTTPException(status_code=404, detail="Not found")
    total = await db.request_logs.count_documents({"project_id": project_id})
    by_kind = {}
    for k in ["rest", "graphql", "ws", "mcp"]:
        by_kind[k] = await db.request_logs.count_documents({"project_id": project_id, "kind": k})
    recent = []
    async for r in db.request_logs.find({"project_id": project_id}).sort("ts", -1).limit(20):
        recent.append({"kind": r["kind"], "ts": r["ts"], "dataset_id": r.get("dataset_id")})
    return {"total_requests": total, "by_kind": by_kind, "recent": recent}

# ---- Health ----
@api_router.get("/")
async def root():
    return {"service": "csvapi", "status": "ok"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000"), "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.projects.create_index("user_id")
    await db.datasets.create_index("project_id")
    await db.datasets.create_index([("project_id", 1), ("slug", 1)], unique=True)
    await db.records.create_index("dataset_id")
    await db.request_logs.create_index([("project_id", 1), ("ts", -1)])

    admin_email = os.environ.get("ADMIN_EMAIL", "admin@csvapi.dev")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin user: {admin_email}")

@app.on_event("shutdown")
async def shutdown():
    client.close()
