from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import DB_NAME, MONGO_URL


# One shared asynchronous client gives every route access to the same MongoDB connection pool.
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]


async def create_indexes() -> None:
    # These indexes enforce account and dataset uniqueness while keeping common lookups fast.
    await db.users.create_index("email", unique=True)
    await db.projects.create_index("user_id")
    await db.datasets.create_index("project_id")
    await db.datasets.create_index([("project_id", 1), ("slug", 1)], unique=True)
    await db.records.create_index("dataset_id")
    await db.request_logs.create_index([("project_id", 1), ("ts", -1)])


def close_database() -> None:
    client.close()
