from typing import List, Dict, Any, Optional
import re
from app.utils.config import settings
from app.utils.logger import logger
from app.utils.haversine import haversine_distance

class DatabaseManager:
    def __init__(self):
        self.client = None
        self.db = None

    def connect(self):
        if not self.client:
            try:
                from motor.motor_asyncio import AsyncIOMotorClient
                logger.info(f"Connecting to MongoDB Atlas at {settings.MONGODB_URI[:30]}...")
                self.client = AsyncIOMotorClient(settings.MONGODB_URI)
                # Ensure connection uses correct database name
                self.db = self.client.get_default_database()
                if self.db is None or self.db.name == 'test':
                    self.db = self.client[settings.DB_NAME]
                logger.info(f"MongoDB client initialized on database '{self.db.name}'.")
            except Exception as e:
                logger.error(f"Failed to connect to MongoDB: {e}")

    def close(self):
        if self.client:
            self.client.close()
            self.client = None
            logger.info("MongoDB connection closed.")

db_manager = DatabaseManager()

async def get_nearby_candidates(
    latitude: float,
    longitude: float,
    category: str,
    exclude_id: Optional[str] = None,
    max_distance_meters: float = 200.0
) -> List[Dict[str, Any]]:
    """
    Retrieves issues within `max_distance_meters` matching `category`.
    Tries 2dsphere $near query first; falls back to category query with Python Haversine filtering.
    """
    if db_manager.db is None:
        db_manager.connect()

    if db_manager.db is None:
        logger.error("MongoDB database is not available.")
        return []

    # Category regex for flexible matching (e.g., 'garbage' vs 'Garbage')
    category_filter = {"$regex": f"^{re.escape(category)}$", "$options": "i"}

    exclude_filter = {}
    if exclude_id:
        try:
            from bson import ObjectId
            exclude_filter["_id"] = {"$ne": ObjectId(exclude_id)}
        except Exception:
            exclude_filter["_id"] = {"$ne": str(exclude_id)}

    # Attempt 1: 2dsphere $near query
    near_query: Dict[str, Any] = {
        "isDeleted": {"$ne": True},
        "category": category_filter,
        "location": {
            "$near": {
                "$geometry": {
                    "type": "Point",
                    "coordinates": [longitude, latitude]  # MongoDB [lng, lat]
                },
                "$maxDistance": max_distance_meters
            }
        },
        **exclude_filter
    }

    candidates = []
    try:
        cursor = db_manager.db.issues.find(near_query).limit(50)
        async for doc in cursor:
            doc["_id"] = str(doc["_id"])
            candidates.append(doc)
        logger.info(f"$near query returned {len(candidates)} candidates.")
        return candidates
    except Exception as e:
        logger.warning(f"MongoDB $near query failed ({e}). Falling back to manual distance calculation...")

    # Fallback: Query by category & active status, then compute Haversine distance in Python
    fallback_query: Dict[str, Any] = {
        "isDeleted": {"$ne": True},
        "category": category_filter,
        **exclude_filter
    }

    try:
        cursor = db_manager.db.issues.find(fallback_query).sort("createdAt", -1).limit(100)
        async for doc in cursor:
            loc = doc.get("location", {})
            coords = loc.get("coordinates", []) if isinstance(loc, dict) else []
            if len(coords) >= 2:
                cand_lng, cand_lat = coords[0], coords[1]
                dist = haversine_distance(latitude, longitude, cand_lat, cand_lng)
                if dist <= max_distance_meters:
                    doc["_id"] = str(doc["_id"])
                    candidates.append(doc)
        logger.info(f"Fallback candidate search returned {len(candidates)} candidates within {max_distance_meters}m.")
    except Exception as e:
        logger.error(f"Fallback MongoDB query failed: {e}")

    return candidates
