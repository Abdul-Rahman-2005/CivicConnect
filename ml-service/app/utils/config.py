import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    MONGODB_URI: str = os.getenv("MONGODB_URI") or os.getenv("MONGO_URI") or "mongodb+srv://civicconnect:Rahman%402005@civicconnect.bnrwzza.mongodb.net/civicconnect?appName=CivicConnect"
    DB_NAME: str = os.getenv("DB_NAME", "civicconnect")
    SEARCH_RADIUS: float = float(os.getenv("SEARCH_RADIUS", "200.0"))
    TEXT_WEIGHT: float = float(os.getenv("TEXT_WEIGHT", "0.35"))
    IMAGE_WEIGHT: float = float(os.getenv("IMAGE_WEIGHT", "0.35"))
    DISTANCE_WEIGHT: float = float(os.getenv("DISTANCE_WEIGHT", "0.30"))
    DUPLICATE_THRESHOLD: float = float(os.getenv("DUPLICATE_THRESHOLD", "80.0"))
    POSSIBLE_THRESHOLD: float = float(os.getenv("POSSIBLE_THRESHOLD", "65.0"))
    MODEL_NAME: str = os.getenv("MODEL_NAME", "sentence-transformers/all-MiniLM-L6-v2")
    CLIP_MODEL: str = os.getenv("CLIP_MODEL", "openai/clip-vit-base-patch32")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
