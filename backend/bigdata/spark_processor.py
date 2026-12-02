"""PySpark Big Data processing pipeline for Smart Agriculture analytics."""

from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pyspark.sql import DataFrame, SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import DoubleType, StringType, StructField, StructType

from backend.utils.config import (
    FEATURE_COLUMNS,
    PROCESSED_DATA_PATH,
    RAW_DATA_PATH,
    SPARK_APP_NAME,
    SPARK_MASTER,
    SPARK_REPORT_PATH,
    TARGET_COLUMN,
    configure_spark_env,
)

CROP_SCHEMA = StructType(
    [
        StructField("N", DoubleType(), True),
        StructField("P", DoubleType(), True),
        StructField("K", DoubleType(), True),
        StructField("temperature", DoubleType(), True),
        StructField("humidity", DoubleType(), True),
        StructField("ph", DoubleType(), True),
        StructField("rainfall", DoubleType(), True),
        StructField("label", StringType(), True),
    ]
)


def create_spark_session(
    app_name: str = SPARK_APP_NAME,
    master: str = SPARK_MASTER,
) -> SparkSession:
    """Initialize and return a local or cluster SparkSession."""
    configure_spark_env()
    spark = (
        SparkSession.builder.appName(app_name)
        .master(master)
        .config("spark.sql.execution.arrow.pyspark.enabled", "false")
        .config("spark.driver.memory", "2g")
        .config("spark.ui.showConsoleProgress", "false")
        .getOrCreate()
    )
    spark.sparkContext.setLogLevel("ERROR")
    return spark


def load_crop_dataframe(
    spark: SparkSession,
    csv_path: Path | str = RAW_DATA_PATH,
) -> DataFrame:
    """Load agricultural CSV dataset into a Spark DataFrame."""
    path = Path(csv_path)
    if not path.exists():
        raise FileNotFoundError(f"Dataset file not found at {path}")

    df = spark.read.csv(
        str(path),
        header=True,
        inferSchema=True,
    )
    # Normalize column names and cast numeric feature columns to double
    for col_name in FEATURE_COLUMNS:
        if col_name in df.columns:
            df = df.withColumn(col_name, F.col(col_name).cast(DoubleType()))
    if TARGET_COLUMN in df.columns:
        df = df.withColumn(
            TARGET_COLUMN,
            F.lower(F.trim(F.col(TARGET_COLUMN).cast(StringType()))),
        )
    return df


def _round(val: Any, digits: int = 2) -> float:
    return round(float(val), digits) if val is not None else 0.0


def analyze_and_clean_with_spark(
    raw_csv_path: Path | str = RAW_DATA_PATH,
    processed_csv_path: Path | str = PROCESSED_DATA_PATH,
    report_path: Path | str = SPARK_REPORT_PATH,
    spark: SparkSession | None = None,
) -> dict[str, Any]:
    """Run full Big Data cleaning, outlier analysis, and statistical aggregations in PySpark."""
    start_time = time.perf_counter()
    owns_spark = spark is None
    if spark is None:
        spark = create_spark_session()

    try:
        raw_df = load_crop_dataframe(spark, raw_csv_path)
        raw_count = raw_df.count()
        columns = list(raw_df.columns)

        # Missing values count per column using Spark expressions
        missing_exprs = [
            F.sum(
                F.when(F.col(c).isNull() | F.isnan(F.col(c)), 1).otherwise(0)
                if c in FEATURE_COLUMNS
                else F.when(F.col(c).isNull() | (F.trim(F.col(c)) == ""), 1).otherwise(0)
            ).alias(c)
            for c in columns
        ]
        missing_row = raw_df.agg(*missing_exprs).collect()[0].asDict()
        missing_values = {k: int(v or 0) for k, v in missing_row.items()}

        # Drop missing rows and exact duplicates
        non_null_df = raw_df.dropna(subset=FEATURE_COLUMNS + [TARGET_COLUMN])
        non_null_count = non_null_df.count()
        cleaned_df = non_null_df.dropDuplicates()
        cleaned_count = cleaned_df.count()
        duplicates_removed = non_null_count - cleaned_count

        # Domain validity filter (positive nutrients, valid pH 0-14, valid humidity 0-100, non-negative rainfall)
        cleaned_df = cleaned_df.filter(
            (F.col("N") >= 0)
            & (F.col("P") >= 0)
            & (F.col("K") >= 0)
            & (F.col("humidity") >= 0)
            & (F.col("humidity") <= 100)
            & (F.col("ph") > 0)
            & (F.col("ph") <= 14)
            & (F.col("rainfall") >= 0)
        )
        valid_count = cleaned_df.count()
        invalid_domain_removed = cleaned_count - valid_count

        # Outlier analysis using Spark approxQuantile (IQR method)
        outlier_summary: dict[str, dict[str, Any]] = {}
        for col_name in FEATURE_COLUMNS:
            q1, median, q3 = cleaned_df.approxQuantile(col_name, [0.25, 0.5, 0.75], 0.01)
            iqr = q3 - q1
            lower_bound = q1 - 1.5 * iqr
            upper_bound = q3 + 1.5 * iqr
            outlier_count = cleaned_df.filter(
                (F.col(col_name) < lower_bound) | (F.col(col_name) > upper_bound)
            ).count()
            outlier_summary[col_name] = {
                "q1": _round(q1),
                "median": _round(median),
                "q3": _round(q3),
                "iqr": _round(iqr),
                "lower_bound": _round(lower_bound),
                "upper_bound": _round(upper_bound),
                "outlier_count": int(outlier_count),
            }

        # Feature engineering with Spark DataFrame columns
        enriched_df = (
            cleaned_df.withColumn("npk_total", F.col("N") + F.col("P") + F.col("K"))
            .withColumn(
                "soil_ph_category",
                F.when(F.col("ph") < 6.0, "Acidic (<6.0)")
                .when(F.col("ph") <= 7.5, "Neutral (6.0-7.5)")
                .otherwise("Alkaline (>7.5)"),
            )
            .withColumn(
                "rainfall_tier",
                F.when(F.col("rainfall") < 75.0, "Low (<75 mm)")
                .when(F.col("rainfall") <= 150.0, "Moderate (75-150 mm)")
                .otherwise("High (>150 mm)"),
            )
            .withColumn(
                "temperature_band",
                F.when(F.col("temperature") < 18.0, "Cool (<18 C)")
                .when(F.col("temperature") <= 28.0, "Moderate (18-28 C)")
                .otherwise("Warm (>28 C)"),
            )
            .withColumn(
                "humidity_band",
                F.when(F.col("humidity") < 40.0, "Dry (<40%)")
                .when(F.col("humidity") <= 70.0, "Moderate (40-70%)")
                .otherwise("Humid (>70%)"),
            )
        )
        enriched_df.cache()

        # Global feature summary stats via Spark
        feature_stats: dict[str, dict[str, float]] = {}
        for col_name in FEATURE_COLUMNS:
            row = enriched_df.agg(
                F.min(col_name).alias("min"),
                F.max(col_name).alias("max"),
                F.avg(col_name).alias("mean"),
                F.stddev(col_name).alias("std"),
            ).collect()[0]
            feature_stats[col_name] = {
                "min": _round(row["min"]),
                "max": _round(row["max"]),
                "mean": _round(row["mean"]),
                "std": _round(row["std"]),
            }

        # Crop-wise statistical aggregation via Spark groupBy
        crop_agg_rows = (
            enriched_df.groupBy(TARGET_COLUMN)
            .agg(
                F.count("*").alias("count"),
                F.avg("N").alias("avg_N"),
                F.avg("P").alias("avg_P"),
                F.avg("K").alias("avg_K"),
                F.avg("temperature").alias("avg_temperature"),
                F.avg("humidity").alias("avg_humidity"),
                F.avg("ph").alias("avg_ph"),
                F.avg("rainfall").alias("avg_rainfall"),
                F.min("rainfall").alias("min_rainfall"),
                F.max("rainfall").alias("max_rainfall"),
                F.min("temperature").alias("min_temperature"),
                F.max("temperature").alias("max_temperature"),
                F.stddev("N").alias("std_N"),
                F.stddev("P").alias("std_P"),
                F.stddev("K").alias("std_K"),
            )
            .orderBy(F.desc("count"), F.asc(TARGET_COLUMN))
            .collect()
        )

        crop_wise_stats = [
            {
                "crop": r[TARGET_COLUMN],
                "count": int(r["count"]),
                "avg_N": _round(r["avg_N"]),
                "avg_P": _round(r["avg_P"]),
                "avg_K": _round(r["avg_K"]),
                "avg_temperature": _round(r["avg_temperature"]),
                "avg_humidity": _round(r["avg_humidity"]),
                "avg_ph": _round(r["avg_ph"]),
                "avg_rainfall": _round(r["avg_rainfall"]),
                "min_rainfall": _round(r["min_rainfall"]),
                "max_rainfall": _round(r["max_rainfall"]),
                "min_temperature": _round(r["min_temperature"]),
                "max_temperature": _round(r["max_temperature"]),
                "std_N": _round(r["std_N"]),
                "std_P": _round(r["std_P"]),
                "std_K": _round(r["std_K"]),
            }
            for r in crop_agg_rows
        ]

        # Band distributions via Spark groupBy
        def _band_distribution(col_name: str) -> list[dict[str, Any]]:
            rows = (
                enriched_df.groupBy(col_name)
                .agg(
                    F.count("*").alias("count"),
                    F.avg("N").alias("avg_N"),
                    F.avg("P").alias("avg_P"),
                    F.avg("K").alias("avg_K"),
                    F.avg("rainfall").alias("avg_rainfall"),
                    F.avg("temperature").alias("avg_temperature"),
                    F.avg("humidity").alias("avg_humidity"),
                )
                .orderBy(F.desc("count"))
                .collect()
            )
            return [
                {
                    "category": r[col_name],
                    "count": int(r["count"]),
                    "avg_N": _round(r["avg_N"]),
                    "avg_P": _round(r["avg_P"]),
                    "avg_K": _round(r["avg_K"]),
                    "avg_rainfall": _round(r["avg_rainfall"]),
                    "avg_temperature": _round(r["avg_temperature"]),
                    "avg_humidity": _round(r["avg_humidity"]),
                }
                for r in rows
            ]

        ph_distribution = _band_distribution("soil_ph_category")
        rainfall_analysis = _band_distribution("rainfall_tier")
        temperature_analysis = _band_distribution("temperature_band")
        humidity_analysis = _band_distribution("humidity_band")

        # Save cleaned dataset (selected core columns) reliably on Windows & Linux
        out_csv = Path(processed_csv_path)
        out_csv.parent.mkdir(parents=True, exist_ok=True)
        cleaned_pdf = cleaned_df.select(*(FEATURE_COLUMNS + [TARGET_COLUMN])).toPandas()
        cleaned_pdf.to_csv(out_csv, index=False)

        elapsed_sec = round(time.perf_counter() - start_time, 3)

        report: dict[str, Any] = {
            "engine": "Apache Spark (PySpark)",
            "spark_version": spark.version,
            "spark_master": spark.sparkContext.master,
            "processed_at": datetime.now(timezone.utc).isoformat(),
            "processing_time_seconds": elapsed_sec,
            "source_file": str(raw_csv_path),
            "output_file": str(out_csv),
            "record_counts": {
                "raw_records": int(raw_count),
                "after_null_removal": int(non_null_count),
                "duplicates_removed": int(duplicates_removed),
                "invalid_domain_removed": int(invalid_domain_removed),
                "cleaned_records": int(valid_count),
                "crop_categories": len(crop_wise_stats),
            },
            "missing_values": missing_values,
            "outlier_analysis": outlier_summary,
            "feature_stats": feature_stats,
            "soil_nutrient_analysis": {
                "N": feature_stats["N"],
                "P": feature_stats["P"],
                "K": feature_stats["K"],
                "ph": feature_stats["ph"],
                "ph_distribution": ph_distribution,
            },
            "rainfall_analysis": {
                "summary": feature_stats["rainfall"],
                "tiers": rainfall_analysis,
            },
            "temperature_analysis": {
                "summary": feature_stats["temperature"],
                "bands": temperature_analysis,
            },
            "humidity_analysis": {
                "summary": feature_stats["humidity"],
                "bands": humidity_analysis,
            },
            "crop_wise_stats": crop_wise_stats,
        }

        out_report = Path(report_path)
        out_report.parent.mkdir(parents=True, exist_ok=True)
        out_report.write_text(json.dumps(report, indent=2), encoding="utf-8")

        enriched_df.unpersist()
        return report
    finally:
        if owns_spark:
            spark.stop()


if __name__ == "__main__":
    summary = analyze_and_clean_with_spark()
    print(
        f"Spark Big Data processing complete: "
        f"{summary['record_counts']['cleaned_records']} cleaned records across "
        f"{summary['record_counts']['crop_categories']} crops in "
        f"{summary['processing_time_seconds']}s."
    )
