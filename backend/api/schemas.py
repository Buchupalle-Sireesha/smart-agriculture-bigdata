"""Pydantic request and response schemas for the Smart Agri Analytics API."""

from __future__ import annotations

from typing import Any
from pydantic import BaseModel, Field


class CropRecommendationRequest(BaseModel):
    nitrogen: float = Field(..., ge=0.0, le=300.0, description="Nitrogen (N) in kg/ha")
    phosphorus: float = Field(..., ge=0.0, le=300.0, description="Phosphorus (P) in kg/ha")
    potassium: float = Field(..., ge=0.0, le=350.0, description="Potassium (K) in kg/ha")
    temperature: float = Field(..., ge=-10.0, le=60.0, description="Temperature in °C")
    humidity: float = Field(..., ge=0.0, le=100.0, description="Relative humidity (%)")
    ph: float = Field(..., ge=0.5, le=14.0, description="Soil pH level")
    rainfall: float = Field(..., ge=0.0, le=3000.0, description="Rainfall in mm")


class CropCandidate(BaseModel):
    rank: int
    crop: str
    probability: float
    confidence_pct: float


class CropExplanation(BaseModel):
    ph_status: str
    rainfall_status: str
    temperature_status: str
    humidity_status: str
    summary_notes: list[str]
    crop_dataset_average: dict[str, Any] | None = None


class CropRecommendationResponse(BaseModel):
    id: int | None = None
    recommended_crop: str
    confidence: float
    top_recommendations: list[CropCandidate]
    input_parameters: dict[str, float]
    explanation: CropExplanation
    model_note: str
    created_at: str | None = None
