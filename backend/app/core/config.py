import os
from pathlib import Path

from dotenv import load_dotenv


# Load the backend's local environment before any connection or security setting is read.
BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@csvapi.dev")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")
