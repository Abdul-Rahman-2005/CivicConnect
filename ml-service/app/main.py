from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.models.schemas import HealthResponse
from app.routes.detect_routes import router as detect_router
from app.services.similarity import model_manager
from app.services.db import db_manager
from app.utils.logger import logger

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing CivicConnect ML Microservice...")
    db_manager.connect()
    model_manager.load_models()
    logger.info("Startup complete. Microservice is ready to accept requests.")
    yield
    logger.info("Shutting down CivicConnect ML Microservice...")
    db_manager.close()

app = FastAPI(
    title="CivicConnect Duplicate Issue Detection ML Service",
    description="Microservice providing multi-modal duplicate civic issue detection using GPS Haversine distance, SentenceTransformers, and OpenAI CLIP.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(detect_router)

@app.get("/health", response_model=HealthResponse, summary="Service Health Check")
async def health_check():
    return HealthResponse(
        status="ok",
        modelsLoaded=model_manager.is_loaded
    )
