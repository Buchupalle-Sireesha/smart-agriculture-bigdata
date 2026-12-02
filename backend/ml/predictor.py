"""Reusable ML inference and input-explanation module."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from backend.utils.config import (
    FEATURE_COLUMNS,
    MODEL_METRICS_PATH,
    MODEL_PATH,
    SPARK_REPORT_PATH,
)

# Agricultural parameter validation bounds (broad enough for real edge cases, rejects impossible input)
PARAMETER_BOUNDS = {
    "N": (0.0, 300.0),
    "P": (0.0, 300.0),
    "K": (0.0, 350.0),
    "temperature": (-10.0, 60.0),
    "humidity": (0.0, 100.0),
    "ph": (0.5, 14.0),
    "rainfall": (0.0, 3000.0),
}


@lru_cache(maxsize=2)
def load_model_artifact(model_path: str = str(MODEL_PATH)) -> dict[str, Any]:
    """Load the saved Random Forest pipeline artifact from disk."""
    path = Path(model_path)
    if not path.exists():
        raise FileNotFoundError(
            f"Trained model not found at {path}. Run backend/ml/train.py first."
        )
    return joblib.load(path)


def clear_model_cache() -> None:
    """Clear the cached model artifact (useful after retraining)."""
    load_model_artifact.cache_clear()


def load_model_metrics(metrics_path: Path | str = MODEL_METRICS_PATH) -> dict[str, Any]:
    """Load saved evaluation metrics JSON."""
    path = Path(metrics_path)
    if not path.exists():
        raise FileNotFoundError(
            f"Model metrics file not found at {path}. Run backend/ml/train.py first."
        )
    return json.loads(path.read_text(encoding="utf-8"))


def _load_crop_profile(crop_name: str) -> dict[str, Any] | None:
    if not SPARK_REPORT_PATH.exists():
        return None
    report = json.loads(SPARK_REPORT_PATH.read_text(encoding="utf-8"))
    for row in report.get("crop_wise_stats", []):
        if row.get("crop", "").lower() == crop_name.lower():
            return row
    return None


def _build_condition_explanation(
    inputs: dict[str, float],
    recommended_crop: str,
) -> dict[str, Any]:
    """Generate a factual interpretation of input soil & weather parameters."""
    notes: list[str] = []

    ph = inputs["ph"]
    if ph < 5.8:
        ph_status = "Acidic soil"
        notes.append(f"Soil pH ({ph:.1f}) is acidic (< 5.8).")
    elif ph <= 7.5:
        ph_status = "Neutral to slightly acidic/alkaline soil"
        notes.append(f"Soil pH ({ph:.1f}) is in the optimal neutral range (5.8–7.5).")
    else:
        ph_status = "Alkaline soil"
        notes.append(f"Soil pH ({ph:.1f}) is alkaline (> 7.5).")

    rain = inputs["rainfall"]
    if rain < 75:
        rain_status = "Low rainfall"
        notes.append(f"Rainfall ({rain:.1f} mm) indicates dry/low-moisture conditions.")
    elif rain <= 150:
        rain_status = "Moderate rainfall"
        notes.append(f"Rainfall ({rain:.1f} mm) supports moderate-moisture crops.")
    else:
        rain_status = "High rainfall"
        notes.append(f"High rainfall ({rain:.1f} mm) favors water-intensive crops.")

    temp = inputs["temperature"]
    if temp < 18:
        temp_status = "Cool climate"
    elif temp <= 28:
        temp_status = "Warm-temperate climate"
    else:
        temp_status = "Hot tropical climate"
    notes.append(f"Temperature ({temp:.1f} °C) reflects a {temp_status.lower()}.")

    hum = inputs["humidity"]
    if hum < 40:
        hum_status = "Low humidity"
    elif hum <= 70:
        hum_status = "Moderate humidity"
    else:
        hum_status = "High humidity"
    notes.append(f"Relative humidity ({hum:.1f}%) is {hum_status.lower()}.")

    npk_summary = (
        f"NPK profile: N={inputs['N']:.0f}, P={inputs['P']:.0f}, K={inputs['K']:.0f} kg/ha."
    )
    notes.append(npk_summary)

    crop_profile = _load_crop_profile(recommended_crop)
    if crop_profile:
        notes.append(
            f"In the dataset, {recommended_crop} averages N={crop_profile['avg_N']}, "
            f"P={crop_profile['avg_P']}, K={crop_profile['avg_K']}, "
            f"pH={crop_profile['avg_ph']}, temp={crop_profile['avg_temperature']} °C, "
            f"humidity={crop_profile['avg_humidity']}%, rainfall={crop_profile['avg_rainfall']} mm."
        )

    return {
        "ph_status": ph_status,
        "rainfall_status": rain_status,
        "temperature_status": temp_status,
        "humidity_status": hum_status,
        "summary_notes": notes,
        "crop_dataset_average": crop_profile,
    }


def validate_inputs(payload: dict[str, float]) -> dict[str, float]:
    """Validate and normalize numeric agricultural input parameters."""
    cleaned: dict[str, float] = {}
    for key in FEATURE_COLUMNS:
        if key not in payload:
            raise ValueError(f"Missing required parameter: {key}")
        try:
            val = float(payload[key])
        except (TypeError, ValueError) as exc:
            raise ValueError(f"Parameter '{key}' must be a valid number.") from exc

        low, high = PARAMETER_BOUNDS[key]
        if val < low or val > high:
            raise ValueError(
                f"Parameter '{key}' value {val} is outside supported range [{low}, {high}]."
            )
        cleaned[key] = val
    return cleaned


def recommend_crop(
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    temperature: float,
    humidity: float,
    ph: float,
    rainfall: float,
    model_path: Path | str = MODEL_PATH,
) -> dict[str, Any]:
    """Run Random Forest inference and return top-3 crops with model confidence scores."""
    inputs = validate_inputs(
        {
            "N": nitrogen,
            "P": phosphorus,
            "K": potassium,
            "temperature": temperature,
            "humidity": humidity,
            "ph": ph,
            "rainfall": rainfall,
        }
    )

    artifact = load_model_artifact(str(model_path))
    pipeline = artifact["pipeline"]
    feature_df = pd.DataFrame([[inputs[col] for col in FEATURE_COLUMNS]], columns=FEATURE_COLUMNS)

    probabilities = pipeline.predict_proba(feature_df)[0]
    classes = list(pipeline.classes_)

    ranked = sorted(
        zip(classes, probabilities),
        key=lambda pair: float(pair[1]),
        reverse=True,
    )

    top_three = [
        {
            "rank": idx + 1,
            "crop": str(crop),
            "probability": round(float(prob), 4),
            "confidence_pct": round(float(prob) * 100, 2),
        }
        for idx, (crop, prob) in enumerate(ranked[:3])
    ]

    best_crop = top_three[0]["crop"]
    best_confidence = top_three[0]["confidence_pct"]

    return {
        "recommended_crop": best_crop,
        "confidence": best_confidence,
        "top_recommendations": top_three,
        "input_parameters": inputs,
        "explanation": _build_condition_explanation(inputs, best_crop),
        "model_note": (
            "Confidence percentages represent Random Forest model class-probability scores "
            "derived from training dataset patterns, not guaranteed agricultural yield or "
            "farming success rates."
        ),
    }
