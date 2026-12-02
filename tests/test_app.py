"""Comprehensive backend, Big Data (PySpark), ML, SQLite, and FastAPI test suite."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backend.bigdata.spark_processor import analyze_and_clean_with_spark
from backend.database.db import get_prediction_history, init_db, save_prediction
from backend.main import app
from backend.ml.dataset import get_dataset_preview, get_dataset_summary
from backend.ml.predictor import recommend_crop, validate_inputs
from backend.ml.train import train_and_evaluate_model
from backend.utils.config import (
    FEATURE_COLUMNS,
    MODEL_METRICS_PATH,
    MODEL_PATH,
    PROCESSED_DATA_PATH,
    RAW_DATA_PATH,
    SPARK_REPORT_PATH,
    TARGET_COLUMN,
)


def test_datasets_exist_and_valid() -> None:
    assert RAW_DATA_PATH.exists(), "Raw dataset CSV must exist"
    assert PROCESSED_DATA_PATH.exists(), "Cleaned dataset CSV must exist"

    df = pd.read_csv(PROCESSED_DATA_PATH)
    for col in FEATURE_COLUMNS + [TARGET_COLUMN]:
        assert col in df.columns
    assert df.isna().sum().sum() == 0
    assert len(df) >= 2000
    assert df[TARGET_COLUMN].nunique() >= 20


def test_spark_processing_pipeline(tmp_path: Path) -> None:
    sample_csv = tmp_path / "sample_raw.csv"
    raw_df = pd.read_csv(RAW_DATA_PATH).head(120)
    # Inject a duplicate and a missing row to verify Spark cleaning
    dirty_df = pd.concat([raw_df, raw_df.iloc[[0]]], ignore_index=True)
    dirty_df.loc[len(dirty_df)] = [None, 40, 40, 22.0, 80.0, 6.5, 150.0, "rice"]
    dirty_df.to_csv(sample_csv, index=False)

    out_csv = tmp_path / "sample_cleaned.csv"
    out_report = tmp_path / "spark_report.json"

    report = analyze_and_clean_with_spark(
        raw_csv_path=sample_csv,
        processed_csv_path=out_csv,
        report_path=out_report,
    )

    assert out_csv.exists()
    assert out_report.exists()
    assert report["engine"] == "Apache Spark (PySpark)"
    assert report["record_counts"]["raw_records"] == 122
    assert report["record_counts"]["after_null_removal"] == 121
    assert report["record_counts"]["duplicates_removed"] == 1
    assert report["record_counts"]["cleaned_records"] == 120
    assert len(report["crop_wise_stats"]) >= 1
    assert "outlier_analysis" in report
    assert "rainfall_analysis" in report
    assert "temperature_analysis" in report
    assert "humidity_analysis" in report


def test_model_artifacts_and_metrics_exist() -> None:
    assert MODEL_PATH.exists(), "Trained joblib model must exist"
    assert MODEL_METRICS_PATH.exists(), "Model metrics JSON must exist"
    assert SPARK_REPORT_PATH.exists(), "Spark analytics report JSON must exist"


def test_model_training_on_subset(tmp_path: Path) -> None:
    model_file = tmp_path / "rf_test.joblib"
    metrics_file = tmp_path / "metrics_test.json"
    reports_dir = tmp_path / "reports"

    metrics = train_and_evaluate_model(
        data_path=PROCESSED_DATA_PATH,
        model_path=model_file,
        metrics_path=metrics_file,
        reports_dir=reports_dir,
    )
    assert model_file.exists()
    assert metrics_file.exists()
    assert metrics["metrics"]["accuracy"] > 0.90
    assert metrics["metrics"]["precision_weighted"] > 0.90
    assert metrics["metrics"]["recall_weighted"] > 0.90
    assert metrics["metrics"]["f1_weighted"] > 0.90
    assert len(metrics["feature_importance"]) == len(FEATURE_COLUMNS)
    assert len(metrics["generated_reports"]) == 4


def test_prediction_and_input_validation() -> None:
    result = recommend_crop(
        nitrogen=90,
        phosphorus=42,
        potassium=43,
        temperature=20.9,
        humidity=82.0,
        ph=6.5,
        rainfall=202.9,
    )
    assert isinstance(result["recommended_crop"], str)
    assert len(result["top_recommendations"]) == 3
    assert 0 <= result["confidence"] <= 100
    assert "not guaranteed" in result["model_note"].lower()
    assert len(result["explanation"]["summary_notes"]) >= 4

    with pytest.raises(ValueError):
        validate_inputs(
            {
                "N": -5,
                "P": 40,
                "K": 40,
                "temperature": 25,
                "humidity": 80,
                "ph": 6.5,
                "rainfall": 100,
            }
        )

    with pytest.raises(ValueError):
        validate_inputs(
            {
                "N": 50,
                "P": 40,
                "K": 40,
                "temperature": 25,
                "humidity": 120,
                "ph": 6.5,
                "rainfall": 100,
            }
        )


def test_sqlite_persistence(tmp_path: Path) -> None:
    db_file = tmp_path / "test_agri.db"
    init_db(db_file)
    saved = save_prediction(
        nitrogen=90,
        phosphorus=42,
        potassium=43,
        temperature=21.0,
        humidity=82.0,
        ph=6.5,
        rainfall=200.0,
        recommended_crop="rice",
        confidence=96.5,
        top_recommendations=[{"rank": 1, "crop": "rice", "probability": 0.965, "confidence_pct": 96.5}],
        db_path=db_file,
    )
    assert saved["id"] == 1
    history = get_prediction_history(limit=10, offset=0, db_path=db_file)
    assert history["total"] == 1
    assert history["items"][0]["recommended_crop"] == "rice"


def test_dataset_preview_and_summary() -> None:
    summary = get_dataset_summary()
    assert summary["num_records"] >= 2000
    assert summary["num_columns"] == 8

    preview = get_dataset_preview(page=1, page_size=10, search="rice")
    assert len(preview["records"]) <= 10
    assert preview["total"] >= 1


def test_fastapi_endpoints(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    test_db = tmp_path / "api_test.db"
    monkeypatch.setattr("backend.database.db.DATABASE_PATH", test_db)
    init_db(test_db)
    client = TestClient(app)

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    dashboard = client.get("/api/dashboard")
    assert dashboard.status_code == 200
    dash_json = dashboard.json()
    assert dash_json["kpis"]["total_records_analyzed"] >= 2000
    assert len(dash_json["crop_distribution"]) >= 20

    analytics = client.get("/api/analytics")
    assert analytics.status_code == 200
    assert len(analytics.json()["crop_wise_stats"]) >= 20

    analytics_rice = client.get("/api/analytics?crop=rice")
    assert analytics_rice.status_code == 200
    assert analytics_rice.json()["crop_wise_stats"][0]["crop"] == "rice"

    analytics_bad = client.get("/api/analytics?crop=nonexistent_crop_xyz")
    assert analytics_bad.status_code == 404

    preview = client.get("/api/dataset/preview?page=1&page_size=5")
    assert preview.status_code == 200
    assert len(preview.json()["records"]) == 5

    summary = client.get("/api/dataset/summary")
    assert summary.status_code == 200

    perf = client.get("/api/model/performance")
    assert perf.status_code == 200
    assert perf.json()["metrics"]["accuracy"] > 0.90

    fi = client.get("/api/model/feature-importance")
    assert fi.status_code == 200
    assert len(fi.json()["feature_importance"]) == 7

    rec = client.post(
        "/api/recommend",
        json={
            "nitrogen": 90,
            "phosphorus": 42,
            "potassium": 43,
            "temperature": 20.9,
            "humidity": 82.0,
            "ph": 6.5,
            "rainfall": 202.9,
        },
    )
    assert rec.status_code == 200
    rec_json = rec.json()
    assert rec_json["recommended_crop"]
    assert len(rec_json["top_recommendations"]) == 3

    bad_rec = client.post(
        "/api/recommend",
        json={
            "nitrogen": -10,
            "phosphorus": 42,
            "potassium": 43,
            "temperature": 20.9,
            "humidity": 82.0,
            "ph": 6.5,
            "rainfall": 202.9,
        },
    )
    assert bad_rec.status_code == 422

    history = client.get("/api/predictions/history?limit=5")
    assert history.status_code == 200
    assert history.json()["total"] >= 1
