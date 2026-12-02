"""End-to-end data acquisition, PySpark Big Data processing, and ML training runner."""

from __future__ import annotations

from backend.bigdata.spark_processor import analyze_and_clean_with_spark
from backend.database.db import init_db
from backend.ml.dataset import fetch_real_dataset
from backend.ml.train import train_and_evaluate_model


def run_all() -> None:
    print("[1/4] Fetching agricultural dataset...")
    meta = fetch_real_dataset()
    print(f"      Dataset ready: {meta.get('dataset_name')} ({meta.get('raw_rows')} rows)")

    print("[2/4] Running Apache Spark (PySpark) Big Data pipeline...")
    spark_report = analyze_and_clean_with_spark()
    counts = spark_report["record_counts"]
    print(
        f"      Spark {spark_report['spark_version']} processed "
        f"{counts['raw_records']} -> {counts['cleaned_records']} cleaned records "
        f"across {counts['crop_categories']} crops in "
        f"{spark_report['processing_time_seconds']}s."
    )

    print("[3/4] Training and evaluating Random Forest Classifier...")
    metrics_report = train_and_evaluate_model()
    m = metrics_report["metrics"]
    print(
        f"      Model trained: Accuracy={m['accuracy_pct']}%, "
        f"Precision={m['precision_weighted']}, Recall={m['recall_weighted']}, "
        f"F1={m['f1_weighted']}"
    )

    print("[4/4] Initializing SQLite database...")
    init_db()
    print("      Pipeline completed successfully.")


if __name__ == "__main__":
    run_all()
