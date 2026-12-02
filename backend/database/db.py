"""SQLite persistence layer for crop recommendation prediction history."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from backend.utils.config import DATABASE_PATH


def _get_connection(db_path: Path | str | None = None) -> sqlite3.Connection:
    target = Path(db_path) if db_path else DATABASE_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path | str | None = None) -> None:
    """Initialize SQLite tables if they do not exist."""
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS prediction_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nitrogen REAL NOT NULL,
                phosphorus REAL NOT NULL,
                potassium REAL NOT NULL,
                temperature REAL NOT NULL,
                humidity REAL NOT NULL,
                ph REAL NOT NULL,
                rainfall REAL NOT NULL,
                recommended_crop TEXT NOT NULL,
                confidence REAL NOT NULL,
                top_recommendations TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_prediction(
    *,
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    temperature: float,
    humidity: float,
    ph: float,
    rainfall: float,
    recommended_crop: str,
    confidence: float,
    top_recommendations: list[dict[str, Any]],
    db_path: Path | str | None = None,
) -> dict[str, Any]:
    """Persist a prediction record to SQLite and return the saved entry."""
    init_db(db_path)
    created_at = datetime.now(timezone.utc).isoformat()
    serialized_top = json.dumps(top_recommendations)

    with _get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO prediction_history (
                nitrogen, phosphorus, potassium, temperature, humidity, ph, rainfall,
                recommended_crop, confidence, top_recommendations, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                nitrogen,
                phosphorus,
                potassium,
                temperature,
                humidity,
                ph,
                rainfall,
                recommended_crop,
                confidence,
                serialized_top,
                created_at,
            ),
        )
        conn.commit()
        record_id = cursor.lastrowid

    return {
        "id": record_id,
        "nitrogen": nitrogen,
        "phosphorus": phosphorus,
        "potassium": potassium,
        "temperature": temperature,
        "humidity": humidity,
        "ph": ph,
        "rainfall": rainfall,
        "recommended_crop": recommended_crop,
        "confidence": confidence,
        "top_recommendations": top_recommendations,
        "created_at": created_at,
    }


def get_prediction_history(
    limit: int = 25,
    offset: int = 0,
    db_path: Path | str | None = None,
) -> dict[str, Any]:
    """Fetch paginated prediction history ordered from newest to oldest."""
    init_db(db_path)
    with _get_connection(db_path) as conn:
        total_row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM prediction_history"
        ).fetchone()
        total = int(total_row["cnt"]) if total_row else 0

        rows = conn.execute(
            """
            SELECT id, nitrogen, phosphorus, potassium, temperature, humidity,
                   ph, rainfall, recommended_crop, confidence, top_recommendations, created_at
            FROM prediction_history
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            (limit, offset),
        ).fetchall()

    items: list[dict[str, Any]] = []
    for row in rows:
        try:
            top_recs = json.loads(row["top_recommendations"])
        except json.JSONDecodeError:
            top_recs = []
        items.append(
            {
                "id": row["id"],
                "nitrogen": row["nitrogen"],
                "phosphorus": row["phosphorus"],
                "potassium": row["potassium"],
                "temperature": row["temperature"],
                "humidity": row["humidity"],
                "ph": row["ph"],
                "rainfall": row["rainfall"],
                "recommended_crop": row["recommended_crop"],
                "confidence": row["confidence"],
                "top_recommendations": top_recs,
                "created_at": row["created_at"],
            }
        )

    return {"items": items, "total": total, "limit": limit, "offset": offset}
