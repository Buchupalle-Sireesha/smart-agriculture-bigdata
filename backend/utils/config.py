"""Application configuration and environment helpers."""

from __future__ import annotations

import os
import sys
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


def _resolve_path(env_key: str, default_relative: str) -> Path:
    raw = os.getenv(env_key, default_relative)
    path = Path(raw)
    return path if path.is_absolute() else (BASE_DIR / path)


APP_NAME = os.getenv("APP_NAME", "Smart Agri Analytics")
APP_ENV = os.getenv("APP_ENV", "development")

RAW_DATA_PATH = _resolve_path("RAW_DATA_PATH", "data/raw/crop_recommendation.csv")
PROCESSED_DATA_PATH = _resolve_path(
    "PROCESSED_DATA_PATH", "data/processed/crop_recommendation_cleaned.csv"
)
DATASET_METADATA_PATH = _resolve_path(
    "DATASET_METADATA_PATH", "data/processed/dataset_metadata.json"
)
SPARK_REPORT_PATH = _resolve_path(
    "SPARK_REPORT_PATH", "reports/spark_analytics_report.json"
)
MODEL_PATH = _resolve_path("MODEL_PATH", "backend/models/crop_rf_model.joblib")
MODEL_METRICS_PATH = _resolve_path(
    "MODEL_METRICS_PATH", "backend/models/model_metrics.json"
)
DATABASE_PATH = _resolve_path("DATABASE_PATH", "backend/database/smart_agri.db")
REPORTS_DIR = BASE_DIR / "reports"

SPARK_MASTER = os.getenv("SPARK_MASTER", "local[*]")
SPARK_APP_NAME = os.getenv("SPARK_APP_NAME", "SmartAgriBigData")

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]

FEATURE_COLUMNS = [
    "N",
    "P",
    "K",
    "temperature",
    "humidity",
    "ph",
    "rainfall",
]
TARGET_COLUMN = "label"


def configure_spark_env() -> str | None:
    """Ensure JAVA_HOME and PySpark Python executables are configured on Windows."""
    os.environ.setdefault("PYSPARK_PYTHON", sys.executable)
    os.environ.setdefault("PYSPARK_DRIVER_PYTHON", sys.executable)

    java_home = os.environ.get("JAVA_HOME")
    if java_home and Path(java_home, "bin", "java.exe").exists():
        return java_home

    candidate_roots = [
        Path(r"C:\Program Files\Java\jdk-21.0.12.1"),
        Path(r"C:\Program Files\Java\latest"),
    ]
    java_dir = Path(r"C:\Program Files\Java")
    if java_dir.exists():
        for child in sorted(java_dir.iterdir(), reverse=True):
            if child.is_dir():
                candidate_roots.append(child)

    for candidate in candidate_roots:
        if (candidate / "bin" / "java.exe").exists():
            os.environ["JAVA_HOME"] = str(candidate)
            bin_dir = str(candidate / "bin")
            if bin_dir not in os.environ.get("PATH", ""):
                os.environ["PATH"] = f"{bin_dir};{os.environ.get('PATH', '')}"
            return str(candidate)

    return java_home
