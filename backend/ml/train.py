"""Random Forest model training, evaluation, and static report chart generation."""

from __future__ import annotations

import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

os.environ.setdefault("MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "smart_agri_mpl"))

import joblib
import matplotlib
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from backend.utils.config import (
    FEATURE_COLUMNS,
    MODEL_METRICS_PATH,
    MODEL_PATH,
    PROCESSED_DATA_PATH,
    RAW_DATA_PATH,
    REPORTS_DIR,
    TARGET_COLUMN,
)

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

FEATURE_DISPLAY_NAMES = {
    "N": "Nitrogen (N)",
    "P": "Phosphorus (P)",
    "K": "Potassium (K)",
    "temperature": "Temperature (°C)",
    "humidity": "Humidity (%)",
    "ph": "Soil pH",
    "rainfall": "Rainfall (mm)",
}


def _generate_visualizations(
    df: pd.DataFrame,
    cm: np.ndarray,
    class_labels: list[str],
    feature_importances: list[dict[str, Any]],
    reports_dir: Path,
) -> list[str]:
    """Generate Matplotlib/Seaborn analytical and evaluation charts."""
    reports_dir.mkdir(parents=True, exist_ok=True)
    generated_files: list[str] = []

    # 1. Feature Importance Bar Chart
    fig, ax = plt.subplots(figsize=(9, 5))
    sorted_fi = sorted(feature_importances, key=lambda x: x["importance"])
    names = [item["display_name"] for item in sorted_fi]
    scores = [item["importance"] * 100 for item in sorted_fi]
    colors = sns.color_palette("YlGn", n_colors=len(names))
    bars = ax.barh(names, scores, color=colors, edgecolor="#1b4332")
    ax.set_xlabel("Feature Importance (%)")
    ax.set_title("Random Forest Feature Importance for Crop Recommendation")
    ax.grid(axis="x", linestyle="--", alpha=0.4)
    for bar, val in zip(bars, scores):
        ax.text(val + 0.4, bar.get_y() + bar.get_height() / 2, f"{val:.1f}%", va="center")
    fig.tight_layout()
    fi_path = reports_dir / "feature_importance.png"
    fig.savefig(fi_path, dpi=150)
    plt.close(fig)
    generated_files.append(str(fi_path))

    # 2. Confusion Matrix Heatmap
    fig, ax = plt.subplots(figsize=(12, 10))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Greens",
        xticklabels=class_labels,
        yticklabels=class_labels,
        ax=ax,
    )
    ax.set_xlabel("Predicted Crop")
    ax.set_ylabel("Actual Crop")
    ax.set_title("Random Forest Test Set Confusion Matrix")
    plt.xticks(rotation=45, ha="right")
    plt.yticks(rotation=0)
    fig.tight_layout()
    cm_path = reports_dir / "confusion_matrix.png"
    fig.savefig(cm_path, dpi=150)
    plt.close(fig)
    generated_files.append(str(cm_path))

    # 3. Crop Distribution Chart
    fig, ax = plt.subplots(figsize=(11, 5.5))
    counts = df[TARGET_COLUMN].value_counts()
    sns.barplot(x=counts.index, y=counts.values, hue=counts.index, palette="viridis", legend=False, ax=ax)
    ax.set_xlabel("Crop Category")
    ax.set_ylabel("Number of Samples")
    ax.set_title("Agricultural Dataset Crop Distribution")
    plt.xticks(rotation=45, ha="right")
    fig.tight_layout()
    dist_path = reports_dir / "crop_distribution.png"
    fig.savefig(dist_path, dpi=150)
    plt.close(fig)
    generated_files.append(str(dist_path))

    # 4. Feature Correlation Heatmap
    fig, ax = plt.subplots(figsize=(8, 6.5))
    corr = df[FEATURE_COLUMNS].corr()
    sns.heatmap(corr, annot=True, fmt=".2f", cmap="YlGnBu", square=True, ax=ax)
    ax.set_title("Soil Nutrient & Climate Parameter Correlation Matrix")
    fig.tight_layout()
    corr_path = reports_dir / "nutrient_correlation.png"
    fig.savefig(corr_path, dpi=150)
    plt.close(fig)
    generated_files.append(str(corr_path))

    return generated_files


def train_and_evaluate_model(
    data_path: Path | str | None = None,
    model_path: Path | str = MODEL_PATH,
    metrics_path: Path | str = MODEL_METRICS_PATH,
    reports_dir: Path | str = REPORTS_DIR,
    test_size: float = 0.2,
    random_state: int = 42,
) -> dict[str, Any]:
    """Train Random Forest Classifier, evaluate metrics, save model & charts."""
    source_path = Path(data_path) if data_path else (
        PROCESSED_DATA_PATH if PROCESSED_DATA_PATH.exists() else RAW_DATA_PATH
    )
    if not source_path.exists():
        raise FileNotFoundError(f"Training dataset not found at {source_path}")

    df = pd.read_csv(source_path)
    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN].astype(str).str.strip().str.lower()

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=test_size,
        random_state=random_state,
        stratify=y,
    )

    pipeline = Pipeline(
        steps=[
            ("scaler", StandardScaler()),
            (
                "classifier",
                RandomForestClassifier(
                    n_estimators=200,
                    max_depth=None,
                    min_samples_split=2,
                    min_samples_leaf=1,
                    random_state=random_state,
                    n_jobs=-1,
                ),
            ),
        ]
    )

    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)

    accuracy = float(accuracy_score(y_test, y_pred))
    precision_weighted = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
    recall_weighted = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
    f1_weighted = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))
    precision_macro = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    recall_macro = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
    f1_macro = float(f1_score(y_test, y_pred, average="macro", zero_division=0))

    cv_scores = cross_val_score(pipeline, X, y, cv=5, scoring="accuracy", n_jobs=-1)

    class_labels = sorted(y.unique().tolist())
    cm = confusion_matrix(y_test, y_pred, labels=class_labels)
    report_dict = classification_report(
        y_test, y_pred, labels=class_labels, output_dict=True, zero_division=0
    )

    rf_clf: RandomForestClassifier = pipeline.named_steps["classifier"]
    importances = rf_clf.feature_importances_
    feature_importance_list = sorted(
        [
            {
                "feature": col,
                "display_name": FEATURE_DISPLAY_NAMES.get(col, col),
                "importance": round(float(imp), 6),
                "percentage": round(float(imp) * 100, 2),
            }
            for col, imp in zip(FEATURE_COLUMNS, importances)
        ],
        key=lambda item: item["importance"],
        reverse=True,
    )

    per_class_metrics = [
        {
            "crop": label,
            "precision": round(float(report_dict[label]["precision"]), 4),
            "recall": round(float(report_dict[label]["recall"]), 4),
            "f1_score": round(float(report_dict[label]["f1-score"]), 4),
            "support": int(report_dict[label]["support"]),
        }
        for label in class_labels
        if label in report_dict
    ]

    # Save trained artifact bundle
    out_model = Path(model_path)
    out_model.parent.mkdir(parents=True, exist_ok=True)
    artifact = {
        "pipeline": pipeline,
        "feature_columns": FEATURE_COLUMNS,
        "class_labels": class_labels,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_path": str(source_path),
    }
    joblib.dump(artifact, out_model)

    chart_paths = _generate_visualizations(
        df=df,
        cm=cm,
        class_labels=class_labels,
        feature_importances=feature_importance_list,
        reports_dir=Path(reports_dir),
    )

    metrics_payload: dict[str, Any] = {
        "model_name": "Random Forest Classifier",
        "algorithm_params": {
            "n_estimators": 200,
            "criterion": "gini",
            "preprocessing": "StandardScaler",
            "test_size": test_size,
            "random_state": random_state,
        },
        "trained_at": artifact["trained_at"],
        "dataset_path": str(source_path),
        "total_samples": int(len(df)),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "num_classes": len(class_labels),
        "class_labels": class_labels,
        "metrics": {
            "accuracy": round(accuracy, 4),
            "accuracy_pct": round(accuracy * 100, 2),
            "precision_weighted": round(precision_weighted, 4),
            "recall_weighted": round(recall_weighted, 4),
            "f1_weighted": round(f1_weighted, 4),
            "precision_macro": round(precision_macro, 4),
            "recall_macro": round(recall_macro, 4),
            "f1_macro": round(f1_macro, 4),
            "cv_5fold_mean": round(float(cv_scores.mean()), 4),
            "cv_5fold_std": round(float(cv_scores.std()), 4),
        },
        "feature_importance": feature_importance_list,
        "per_class_metrics": per_class_metrics,
        "confusion_matrix": {
            "labels": class_labels,
            "matrix": cm.tolist(),
        },
        "generated_reports": chart_paths,
    }

    out_metrics = Path(metrics_path)
    out_metrics.parent.mkdir(parents=True, exist_ok=True)
    out_metrics.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")

    return metrics_payload


if __name__ == "__main__":
    result = train_and_evaluate_model()
    m = result["metrics"]
    print(
        f"Trained RandomForestClassifier: accuracy={m['accuracy_pct']}%, "
        f"precision={m['precision_weighted']}, recall={m['recall_weighted']}, "
        f"f1={m['f1_weighted']}"
    )
