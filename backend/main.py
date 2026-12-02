"""FastAPI application entry point for Smart Agri Analytics."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.api.routes import router as api_router
from backend.database.db import init_db
from backend.utils.config import APP_NAME, CORS_ORIGINS, REPORTS_DIR


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title=f"{APP_NAME} API",
    description=(
        "REST API for Smart Agriculture Big Data Analytics (PySpark) and "
        "AI-Based Crop Recommendation (Random Forest Classifier)."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

if REPORTS_DIR.exists():
    app.mount("/reports", StaticFiles(directory=str(REPORTS_DIR)), name="reports")


@app.get("/", tags=["Root"])
def root() -> dict[str, str]:
    return {
        "application": APP_NAME,
        "docs": "/docs",
        "health": "/api/health",
    }
