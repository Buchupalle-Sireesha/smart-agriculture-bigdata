"""Dataset acquisition, validation, preview, and summary utilities."""

from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
import requests

from backend.utils.config import (
    DATASET_METADATA_PATH,
    FEATURE_COLUMNS,
    PROCESSED_DATA_PATH,
    RAW_DATA_PATH,
    SPARK_REPORT_PATH,
    TARGET_COLUMN,
)

# Public mirrors of the Kaggle Crop Recommendation Dataset (Atharva Ingle, 2200 rows, 22 crops)
PUBLIC_DATASET_URLS = [
    "https://raw.githubusercontent.com/Gladiator07/Harvestify/master/Data-processed/crop_recommendation.csv",
    "https://raw.githubusercontent.com/atharvaingle/Crop-Recommendation-Dataset/master/Crop_recommendation.csv",
    "https://raw.githubusercontent.com/dphi-official/Datasets/master/crop_recommendation/train_dataset.csv",
]

REQUIRED_COLUMNS = FEATURE_COLUMNS + [TARGET_COLUMN]


def _validate_dataframe_schema(df: pd.DataFrame) -> None:
    missing_cols = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing_cols:
        raise ValueError(f"Dataset missing required columns: {missing_cols}")
    if len(df) < 50:
        raise ValueError(f"Dataset has too few rows ({len(df)})")


def fetch_real_dataset(
    raw_path: Path | str = RAW_DATA_PATH,
    metadata_path: Path | str = DATASET_METADATA_PATH,
    timeout_seconds: int = 30,
) -> dict[str, Any]:
    """Download the public Crop Recommendation Dataset if not already present."""
    target = Path(raw_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    meta_target = Path(metadata_path)
    meta_target.parent.mkdir(parents=True, exist_ok=True)

    if target.exists() and target.stat().st_size > 0:
        df = pd.read_csv(target)
        _validate_dataframe_schema(df)
        if meta_target.exists():
            return json.loads(meta_target.read_text(encoding="utf-8"))

    last_error: str | None = None
    for url in PUBLIC_DATASET_URLS:
        try:
            resp = requests.get(url, timeout=timeout_seconds)
            resp.raise_for_status()
            target.write_bytes(resp.content)
            df = pd.read_csv(target)
            _validate_dataframe_schema(df)

            metadata = {
                "dataset_name": "Crop Recommendation Dataset (Soil NPK & Climate Parameters)",
                "source_type": "Public Agricultural Dataset (Kaggle / GitHub Mirror)",
                "source_url": url,
                "kaggle_reference": "https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset",
                "is_synthetic": False,
                "downloaded_at": datetime.now(timezone.utc).isoformat(),
                "raw_rows": int(len(df)),
                "columns": list(df.columns),
                "crop_categories": int(df[TARGET_COLUMN].nunique()),
                "description": (
                    "2,200 soil and climate observations across 22 crop categories "
                    "with Nitrogen (N), Phosphorus (P), Potassium (K), temperature, "
                    "humidity, soil pH, and rainfall features."
                ),
            }
            meta_target.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
            return metadata
        except Exception as exc:
            last_error = f"{url}: {exc}"
            if target.exists():
                target.unlink(missing_ok=True)

    raise RuntimeError(
        "Failed to download the public Crop Recommendation Dataset from all mirrors. "
        f"Last error: {last_error}"
    )


def load_active_dataset() -> pd.DataFrame:
    """Load the cleaned dataset if available, otherwise fall back to raw dataset."""
    if PROCESSED_DATA_PATH.exists():
        return pd.read_csv(PROCESSED_DATA_PATH)
    if RAW_DATA_PATH.exists():
        return pd.read_csv(RAW_DATA_PATH)
    raise FileNotFoundError(
        "No dataset found. Run dataset download and Spark processing first."
    )


def get_dataset_metadata() -> dict[str, Any]:
    """Return dataset provenance metadata."""
    if DATASET_METADATA_PATH.exists():
        return json.loads(DATASET_METADATA_PATH.read_text(encoding="utf-8"))
    return {
        "dataset_name": "Crop Recommendation Dataset",
        "source_type": "Local CSV",
        "is_synthetic": False,
        "description": "Soil NPK and meteorological features for crop recommendation.",
    }


def get_dataset_preview(
    page: int = 1,
    page_size: int = 20,
    search: str | None = None,
    crop: str | None = None,
) -> dict[str, Any]:
    """Return paginated, searchable rows from the active dataset."""
    df = load_active_dataset()

    if crop and crop.lower() != "all":
        df = df[df[TARGET_COLUMN].str.lower() == crop.strip().lower()]

    if search and search.strip():
        q = search.strip().lower()
        mask = df[TARGET_COLUMN].astype(str).str.lower().str.contains(q, na=False)
        for col in FEATURE_COLUMNS:
            mask = mask | df[col].astype(str).str.contains(q, na=False)
        df = df[mask]

    total = int(len(df))
    total_pages = max(1, math.ceil(total / page_size))
    safe_page = max(1, min(page, total_pages))
    start = (safe_page - 1) * page_size
    end = start + page_size

    slice_df = df.iloc[start:end].copy()
    records = []
    for idx, row in slice_df.iterrows():
        records.append(
            {
                "row_id": int(idx) + 1,
                "N": round(float(row["N"]), 2),
                "P": round(float(row["P"]), 2),
                "K": round(float(row["K"]), 2),
                "temperature": round(float(row["temperature"]), 2),
                "humidity": round(float(row["humidity"]), 2),
                "ph": round(float(row["ph"]), 2),
                "rainfall": round(float(row["rainfall"]), 2),
                "label": str(row["label"]),
            }
        )

    return {
        "records": records,
        "total": total,
        "page": safe_page,
        "page_size": page_size,
        "total_pages": total_pages,
        "columns": list(df.columns),
    }


def get_dataset_summary() -> dict[str, Any]:
    """Return dataset schema, missing values, statistical summary, and metadata."""
    df = load_active_dataset()
    metadata = get_dataset_metadata()

    spark_report: dict[str, Any] = {}
    if SPARK_REPORT_PATH.exists():
        spark_report = json.loads(SPARK_REPORT_PATH.read_text(encoding="utf-8"))

    missing_values = {col: int(df[col].isna().sum()) for col in df.columns}
    dtypes = {col: str(df[col].dtype) for col in df.columns}

    describe_df = df[FEATURE_COLUMNS].describe().round(2)
    statistical_summary = {}
    for col in FEATURE_COLUMNS:
        statistical_summary[col] = {
            "count": int(describe_df.loc["count", col]),
            "mean": float(describe_df.loc["mean", col]),
            "std": float(describe_df.loc["std", col]),
            "min": float(describe_df.loc["min", col]),
            "25%": float(describe_df.loc["25%", col]),
            "50%": float(describe_df.loc["50%", col]),
            "75%": float(describe_df.loc["75%", col]),
            "max": float(describe_df.loc["max", col]),
        }

    crop_counts = (
        df[TARGET_COLUMN]
        .value_counts()
        .reset_index()
        .rename(columns={TARGET_COLUMN: "crop", "count": "count"})
        .to_dict(orient="records")
    )

    return {
        "metadata": metadata,
        "num_records": int(len(df)),
        "num_columns": int(len(df.columns)),
        "columns": list(df.columns),
        "dtypes": dtypes,
        "missing_values": missing_values,
        "total_missing": int(sum(missing_values.values())),
        "statistical_summary": statistical_summary,
        "crop_categories": sorted(df[TARGET_COLUMN].unique().tolist()),
        "crop_counts": crop_counts,
        "spark_cleaning_summary": spark_report.get("record_counts", {}),
        "outlier_analysis": spark_report.get("outlier_analysis", {}),
    }
