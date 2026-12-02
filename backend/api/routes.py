"""REST API route handlers for Smart Agri Analytics."""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, HTTPException, Query

from backend.api.schemas import CropRecommendationRequest, CropRecommendationResponse
from backend.database.db import get_prediction_history, save_prediction
from backend.ml.dataset import (
    get_dataset_metadata,
    get_dataset_preview,
    get_dataset_summary,
)
from backend.ml.predictor import load_model_metrics, recommend_crop
from backend.utils.config import MODEL_PATH, SPARK_REPORT_PATH

router = APIRouter(prefix="/api", tags=["Smart Agriculture API"])


def _load_spark_report() -> dict[str, Any]:
    if not SPARK_REPORT_PATH.exists():
        raise HTTPException(
            status_code=503,
            detail="Spark analytics report not generated yet. Run the Big Data pipeline first.",
        )
    return json.loads(SPARK_REPORT_PATH.read_text(encoding="utf-8"))


@router.get("/health", summary="Health check")
def health_check() -> dict[str, Any]:
    """Verify API, model artifact, and Spark report availability."""
    return {
        "status": "ok",
        "service": "Smart Agri Analytics API",
        "model_loaded": MODEL_PATH.exists(),
        "spark_report_ready": SPARK_REPORT_PATH.exists(),
    }


@router.get("/dashboard", summary="Dashboard KPIs and summary charts")
def get_dashboard_data() -> dict[str, Any]:
    """Return real backend KPIs, Spark Big Data summaries, and model accuracy."""
    spark_report = _load_spark_report()
    dataset_meta = get_dataset_metadata()
    try:
        model_metrics = load_model_metrics()
        accuracy_pct = model_metrics["metrics"]["accuracy_pct"]
        model_name = model_metrics["model_name"]
    except FileNotFoundError:
        accuracy_pct = None
        model_name = "Random Forest Classifier"

    crop_stats = spark_report.get("crop_wise_stats", [])
    top_crops = crop_stats[:10]

    return {
        "kpis": {
            "total_records_analyzed": spark_report["record_counts"]["cleaned_records"],
            "raw_records": spark_report["record_counts"]["raw_records"],
            "crop_categories": spark_report["record_counts"]["crop_categories"],
            "model_accuracy_pct": accuracy_pct,
            "model_name": model_name,
            "spark_version": spark_report.get("spark_version"),
            "processing_time_seconds": spark_report.get("processing_time_seconds"),
        },
        "dataset_info": dataset_meta,
        "most_represented_crops": top_crops,
        "crop_distribution": [
            {"crop": row["crop"], "count": row["count"]} for row in crop_stats
        ],
        "soil_nutrient_summary": {
            "N": spark_report["soil_nutrient_analysis"]["N"],
            "P": spark_report["soil_nutrient_analysis"]["P"],
            "K": spark_report["soil_nutrient_analysis"]["K"],
            "ph_distribution": spark_report["soil_nutrient_analysis"]["ph_distribution"],
        },
        "rainfall_tiers": spark_report["rainfall_analysis"]["tiers"],
        "temperature_bands": spark_report["temperature_analysis"]["bands"],
        "crop_climate_comparison": [
            {
                "crop": row["crop"],
                "avg_N": row["avg_N"],
                "avg_P": row["avg_P"],
                "avg_K": row["avg_K"],
                "avg_rainfall": row["avg_rainfall"],
                "avg_temperature": row["avg_temperature"],
                "avg_humidity": row["avg_humidity"],
                "avg_ph": row["avg_ph"],
            }
            for row in crop_stats
        ],
    }


@router.post(
    "/recommend",
    response_model=CropRecommendationResponse,
    summary="Recommend best crop using Random Forest model",
)
def predict_crop(request: CropRecommendationRequest) -> dict[str, Any]:
    """Predict top 3 suitable crops from soil NPK and climate inputs and log to SQLite."""
    try:
        prediction = recommend_crop(
            nitrogen=request.nitrogen,
            phosphorus=request.phosphorus,
            potassium=request.potassium,
            temperature=request.temperature,
            humidity=request.humidity,
            ph=request.ph,
            rainfall=request.rainfall,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    saved = save_prediction(
        nitrogen=request.nitrogen,
        phosphorus=request.phosphorus,
        potassium=request.potassium,
        temperature=request.temperature,
        humidity=request.humidity,
        ph=request.ph,
        rainfall=request.rainfall,
        recommended_crop=prediction["recommended_crop"],
        confidence=prediction["confidence"],
        top_recommendations=prediction["top_recommendations"],
    )

    return {
        **prediction,
        "id": saved["id"],
        "created_at": saved["created_at"],
    }


@router.get("/predictions/history", summary="Get recent prediction history from SQLite")
def prediction_history(
    limit: int = Query(25, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> dict[str, Any]:
    """Return stored prediction records without personal user data."""
    return get_prediction_history(limit=limit, offset=offset)


@router.get("/analytics", summary="Agricultural Big Data analytics (PySpark computed)")
def get_analytics(
    crop: str | None = Query(None, description="Optional crop name filter"),
) -> dict[str, Any]:
    """Return Spark-computed agricultural analytics, optionally filtered by crop."""
    spark_report = _load_spark_report()
    all_crops = spark_report.get("crop_wise_stats", [])
    available_crops = sorted([row["crop"] for row in all_crops])

    selected_crop = crop.strip().lower() if crop and crop.strip().lower() != "all" else None
    if selected_crop:
        filtered = [row for row in all_crops if row["crop"].lower() == selected_crop]
        if not filtered:
            raise HTTPException(status_code=404, detail=f"Crop '{crop}' not found in dataset.")
    else:
        filtered = all_crops

    return {
        "engine": spark_report.get("engine"),
        "spark_version": spark_report.get("spark_version"),
        "processed_at": spark_report.get("processed_at"),
        "selected_crop": selected_crop or "all",
        "available_crops": available_crops,
        "record_counts": spark_report.get("record_counts", {}),
        "feature_stats": spark_report.get("feature_stats", {}),
        "soil_nutrient_analysis": spark_report.get("soil_nutrient_analysis", {}),
        "rainfall_analysis": spark_report.get("rainfall_analysis", {}),
        "temperature_analysis": spark_report.get("temperature_analysis", {}),
        "humidity_analysis": spark_report.get("humidity_analysis", {}),
        "crop_wise_stats": filtered,
        "all_crop_wise_stats": all_crops,
        "outlier_analysis": spark_report.get("outlier_analysis", {}),
    }


@router.get("/dataset/preview", summary="Paginated and searchable dataset preview")
def dataset_preview(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=5, le=100),
    search: str | None = Query(None),
    crop: str | None = Query(None),
) -> dict[str, Any]:
    """Return paginated agricultural dataset rows."""
    try:
        return get_dataset_preview(page=page, page_size=page_size, search=search, crop=crop)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/dataset/summary", summary="Dataset schema, missing values, and statistics")
def dataset_summary() -> dict[str, Any]:
    """Return dataset summary statistics, column types, and missing value report."""
    try:
        return get_dataset_summary()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/model/performance", summary="Model evaluation metrics and confusion matrix")
def model_performance() -> dict[str, Any]:
    """Return actual Random Forest model evaluation metrics."""
    try:
        return load_model_metrics()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/model/feature-importance", summary="Random Forest feature importance scores")
def model_feature_importance() -> dict[str, Any]:
    """Return ranked feature importance values from the trained Random Forest model."""
    try:
        metrics = load_model_metrics()
        return {
            "model_name": metrics.get("model_name"),
            "feature_importance": metrics.get("feature_importance", []),
        }
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
