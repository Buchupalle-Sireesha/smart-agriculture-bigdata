# Smart Agriculture: Big Data Analytics and AI-Based Crop Recommendation System

**Application Name:** `SMART AGRI ANALYTICS`  
**Domain:** Big Data Analytics, Machine Learning, Precision Agriculture  
**Academic Scope:** CSE (Artificial Intelligence) End-to-End Mini Project

---

## 1. Abstract

**Smart Agriculture: Big Data Analytics and AI-Based Crop Recommendation System** is an end-to-end data engineering and predictive analytics web platform built to assist farmers and agricultural analysts in selecting suitable crops based on soil nutrient composition and meteorological conditions. The platform ingests agricultural observations containing Nitrogen (`N`), Phosphorus (`P`), Potassium (`K`), Temperature, Relative Humidity, Soil `pH`, and Rainfall, processes and cleans the dataset using **Apache Spark (PySpark)** DataFrames, and trains a **Random Forest Classifier** in **Scikit-learn** to recommend top crop candidates with model probability scores. A **FastAPI** backend integrates the PySpark statistical reports, the trained `.joblib` model, and an **SQLite** prediction history database, serving a modern responsive **React + Vite + Tailwind CSS + Recharts** dashboard.

---

## 2. Problem Statement

Traditional crop selection often relies on generational intuition or static regional calendars without accounting for micro-level soil nutrient depletion (`N-P-K`), soil acidity/alkalinity (`pH`), or shifting rainfall and temperature patterns. Incorrect crop selection leads to poor yield, wasted fertilizer, soil degradation, and financial loss. There is a need for an accessible, data-driven decision support platform capable of processing large agricultural datasets and delivering interpretable crop recommendations.

---

## 3. Objectives

- Analyze seven core soil and environmental parameters (`N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`).
- Clean, validate, and aggregate agricultural datasets using **Apache Spark (PySpark)** DataFrames.
- Train, evaluate, and persist a **Random Forest Classifier** using **Scikit-learn** and **Joblib**.
- Provide top-3 model-supported crop recommendations with confidence scores and condition explanations.
- Persist prediction history locally using **SQLite** without storing unnecessary personal data.
- Deliver an interactive **SMART AGRI ANALYTICS** dashboard with real backend-computed analytics, dataset exploration, model metrics, light/dark mode, and deployment readiness for **Vercel** (frontend) and **Render** (backend).

---

## 4. Existing System

- **Manual / Heuristic Selection:** Relies on farmer experience or static agricultural pamphlets without quantitative soil-climate matching.
- **Disconnected Tools:** Soil testing labs provide raw N-P-K numbers on paper without interactive analytics or predictive modeling.
- **Lack of Scalability:** Spreadsheet-only workflows struggle to clean, deduplicate, detect outliers, and aggregate across larger agricultural datasets.

---

## 5. Proposed System

The proposed **SMART AGRI ANALYTICS** system unifies Big Data processing, Machine Learning, and interactive visualization:

1. **Automated Data Pipeline:** Acquires the public Crop Recommendation Dataset into `data/raw/`.
2. **PySpark Big Data Engine (`backend/bigdata/`):** Performs distributed DataFrame loading, null/duplicate removal, domain validation, IQR outlier quantification via `approxQuantile`, and crop/climate `groupBy` aggregations.
3. **Random Forest ML Engine (`backend/ml/`):** Trains a `StandardScaler + RandomForestClassifier(n_estimators=200)` pipeline, computes accuracy, precision, recall, F1-score, confusion matrix, and feature importance, and serves real-time top-3 predictions.
4. **FastAPI + SQLite Backend (`backend/api/`, `backend/database/`):** Exposes validated REST endpoints with Swagger documentation (`/docs`) and stores prediction logs.
5. **Interactive 6-Page Dashboard (`frontend/`):** Visualizes real backend KPIs, crop analytics, dataset explorer, model evaluation metrics, and live crop prediction.

---

## 6. Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js 18, Vite, Tailwind CSS, Recharts, Lucide React |
| **Backend API** | Python, FastAPI, Uvicorn, Pydantic |
| **Big Data Processing** | Apache Spark, PySpark, Pandas, NumPy |
| **Machine Learning** | Scikit-learn (Random Forest Classifier, StandardScaler), Joblib |
| **Database** | SQLite (`sqlite3`) |
| **Static Visualization** | Matplotlib, Seaborn |
| **Testing** | Pytest, FastAPI TestClient / HTTPX |
| **Deployment Readiness** | Vercel (`frontend/vercel.json`), Render (`render.yaml`) |

---

## 7. System Architecture

```
+---------------------------+       +----------------------------------------+
|  Agricultural Dataset     |       |     Apache Spark (PySpark) Engine      |
|  data/raw/*.csv           | ----> |  - Null & duplicate removal            |
+---------------------------+       |  - IQR outlier detection               |
                                    |  - Crop, NPK, pH, Rain, Temp groupBy   |
                                    +-------------------+--------------------+
                                                        |
                          +-----------------------------+-----------------------------+
                          v                                                           v
        +-----------------------------------+                       +----------------------------------+
        | Cleaned Data & Spark Report       |                       | Scikit-learn ML Training         |
        | data/processed/*.csv              | --------------------> | StandardScaler + RandomForest    |
        | reports/spark_analytics_report    |                       | backend/models/*.joblib & .json  |
        +-----------------+-----------------+                       +----------------+-----------------+
                          |                                                          |
                          +----------------------------+-----------------------------+
                                                       v
                                    +----------------------------------------+
                                    |          FastAPI REST Backend          |
                                    |  /api/health, /api/dashboard,          |
                                    |  /api/recommend, /api/analytics,       |
                                    |  /api/dataset/*, /api/model/*          |
                                    +-------------------+--------------------+
                                                        |
                          +-----------------------------+-----------------------------+
                          v                                                           v
        +-----------------------------------+                       +----------------------------------+
        | SQLite Prediction History         |                       | React + Vite + Tailwind UI       |
        | backend/database/smart_agri.db    |                       | SMART AGRI ANALYTICS (6 Pages)   |
        +-----------------------------------+                       +----------------------------------+
```

See [PROJECT_REPORT.md](reports/PROJECT_REPORT.md) for the full Mermaid architecture diagram, flowchart, software/hardware requirements, and methodology.

---

## 8. Project Folder Structure

```text
BDA_Mini_Project/
├── backend/
│   ├── api/                # Pydantic schemas and FastAPI routes
│   ├── bigdata/            # PySpark Big Data processing module
│   ├── database/           # SQLite initialization and prediction history queries
│   ├── ml/                 # Dataset loader, Random Forest trainer, and predictor
│   ├── models/             # Saved .joblib model and model_metrics.json
│   ├── utils/              # Configuration and Windows/Spark environment helpers
│   ├── main.py             # FastAPI application entry point
│   └── run_pipeline.py     # End-to-end dataset -> Spark -> ML pipeline runner
├── data/
│   ├── raw/                # Raw agricultural dataset CSV
│   └── processed/          # Spark-cleaned CSV and dataset_metadata.json
├── frontend/
│   ├── src/
│   │   ├── api/            # Fetch API client
│   │   ├── components/     # Sidebar Layout, StatCard, Feedback banners
│   │   └── pages/          # 6 dashboard pages
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── notebooks/              # Exploratory & pipeline notebook
├── reports/                # Spark JSON report, Matplotlib/Seaborn PNGs, Project Report
├── screenshots/            # Application UI screenshots
├── tests/                  # Pytest unit & integration tests
├── .env.example
├── .gitignore
├── render.yaml
├── requirements.txt
└── README.md
```

---

## 9. Module Descriptions

- **`backend/ml/dataset.py`**: Downloads and validates the public Crop Recommendation Dataset, generates dataset metadata, and serves paginated/searchable previews and statistical summaries.
- **`backend/bigdata/spark_processor.py`**: Initializes `SparkSession`, casts schema, removes missing/duplicate/invalid rows, runs IQR outlier analysis (`approxQuantile`), engineers pH/rainfall/temperature/humidity bands, executes `groupBy` aggregations, and exports `reports/spark_analytics_report.json` and cleaned CSV.
- **`backend/ml/train.py`**: Performs stratified 80/20 split, fits `StandardScaler` + `RandomForestClassifier`, computes evaluation metrics & 5-fold cross-validation, saves Matplotlib/Seaborn plots (`reports/*.png`), and persists `crop_rf_model.joblib` and `model_metrics.json`.
- **`backend/ml/predictor.py`**: Validates inputs, loads the serialized Random Forest pipeline, returns top-3 crop recommendations with probabilities, and explains input soil/climate conditions.
- **`backend/database/db.py`**: Manages SQLite schema creation (`prediction_history`), inserts predictions, and retrieves paginated history.
- **`backend/api/routes.py`**: Implements all FastAPI REST endpoints with Pydantic validation and HTTP error handling.
- **`frontend/src/`**: Implements the 6-page **SMART AGRI ANALYTICS** dashboard (Home/Dashboard, Crop Recommendation, Agricultural Analytics, Dataset Explorer, Model Performance, About Project).

---

## 10. Dataset Details and Source

- **Dataset Name:** Crop Recommendation Dataset (Soil NPK & Climate Parameters)
- **Source:** Public Kaggle Crop Recommendation Dataset (`atharvaingle/crop-recommendation-dataset`), fetched from verified GitHub raw mirror (`Gladiator07/Harvestify`) into `data/raw/crop_recommendation.csv` with provenance logged in `data/processed/dataset_metadata.json`.
- **Size:** 2,200 observations across 22 crop categories (`rice`, `maize`, `chickpea`, `kidneybeans`, `pigeonpeas`, `mothbeans`, `mungbean`, `blackgram`, `lentil`, `pomegranate`, `banana`, `mango`, `grapes`, `watermelon`, `muskmelon`, `apple`, `orange`, `papaya`, `coconut`, `cotton`, `jute`, `coffee`).
- **Columns:** `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`, `label`.

---

## 11. Big Data Processing Explanation

Apache Spark (`PySpark`) is used in `backend/bigdata/spark_processor.py` rather than merely imported:
1. **SparkSession Initialization:** Configures `local[*]` execution (configurable for cluster execution via `SPARK_MASTER` in `.env`) and ensures `JAVA_HOME` and Python worker paths are aligned.
2. **Data Cleaning:** Counts missing/NaN values across all columns using Spark SQL `F.when` expressions, drops nulls (`dropna`), deduplicates (`dropDuplicates`), and filters invalid physical/chemical bounds (e.g., `0 <= humidity <= 100`, `0 < ph <= 14`).
3. **Outlier Analysis:** Uses Spark distributed `approxQuantile` to compute Q1, median, Q3, IQR, and outlier counts per feature.
4. **Feature Banding & Aggregations:** Categorizes observations into `soil_ph_category`, `rainfall_tier`, `temperature_band`, and `humidity_band`, then runs `groupBy` aggregations for crop-wise profiles and environmental distributions.

---

## 12. Machine Learning Explanation

- **Algorithm:** `RandomForestClassifier` (`n_estimators=200`, Gini impurity) wrapped in a Scikit-learn `Pipeline` with `StandardScaler`.
- **Why Random Forest?** Non-linear decision boundaries across multi-feature soil/climate interactions, robustness to variance/outliers, built-in Gini feature importance, and calibrated class-probability voting across 200 decision trees (`predict_proba`) to rank top-3 crops.
- **Evaluation:** 80/20 stratified train/test split (`1,760` train / `440` test) + 5-fold cross-validation, reporting Accuracy, Weighted/Macro Precision, Recall, F1-Score, per-class metrics, and Confusion Matrix.

---

## 13. Installation Instructions

### Prerequisites
- **Python 3.10+**
- **Java JDK 17 or 21** (required for Apache Spark)
- **Node.js 18+** and **npm**

### Backend Setup
```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
```

### Frontend Setup
```bash
cd frontend
npm install
cd ..
```

---

## 14. Execution Instructions

### 1. Run Data, PySpark Big Data, and ML Training Pipeline
```bash
python -m backend.run_pipeline
```

### 2. Start Backend API (FastAPI + Swagger)
```bash
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```
- Swagger UI: `http://127.0.0.1:8000/docs`

### 3. Start Frontend Dashboard (React + Vite)
```bash
cd frontend
npm run dev
```
- Web App: `http://localhost:5173`

### 4. Run Automated Tests & Production Build
```bash
pytest -v
cd frontend && npm run build
```

---

## 15. API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check (API, model, Spark report status) |
| `GET` | `/api/dashboard` | Dashboard KPIs, top crops, nutrient/rainfall/temp summaries |
| `POST` | `/api/recommend` | Validates 7 parameters, predicts top-3 crops, saves to SQLite |
| `GET` | `/api/predictions/history` | Paginated prediction history from SQLite |
| `GET` | `/api/analytics` | PySpark agricultural analytics (supports `?crop=<name>`) |
| `GET` | `/api/dataset/preview` | Paginated, searchable, crop-filterable dataset rows |
| `GET` | `/api/dataset/summary` | Schema, dtypes, missing values, statistical summary |
| `GET` | `/api/model/performance` | Actual Random Forest accuracy, precision, recall, F1, confusion matrix |
| `GET` | `/api/model/feature-importance` | Feature importance ranking |

---

## 16. Screenshots

### Web Application Dashboard (`SMART AGRI ANALYTICS`)

| Page | Preview |
| :--- | :--- |
| **1. Home / Dashboard** | ![Home Dashboard](screenshots/01_dashboard.png) |
| **2. Crop Recommendation** | ![Crop Recommendation](screenshots/02_crop_recommendation.png) |
| **3. Agricultural Data Analytics** | ![Agricultural Analytics](screenshots/03_agricultural_analytics.png) |
| **4. Dataset Explorer** | ![Dataset Explorer](screenshots/04_dataset_explorer.png) |
| **5. Model Performance** | ![Model Performance](screenshots/05_model_performance.png) |
| **6. About Project** | ![About Project](screenshots/06_about_project.png) |

### Generated Matplotlib & Seaborn Reports (`reports/`)
- `reports/confusion_matrix.png`
- `reports/feature_importance.png`
- `reports/crop_distribution.png`
- `reports/nutrient_correlation.png`

---

## 17. Results and Limitations

### Measured Results
- **Big Data Processing (`Apache Spark 4.0.1`):**
  - Raw records ingested: `2,200` | Cleaned records retained: `2,200` (`0` missing values, `0` duplicates, `0` invalid domain rows) across `22` crop categories.
  - Processing duration (local `local[*]`): `191.67` seconds (includes Spark JVM startup, IQR quantile outlier profiling, feature banding, and multi-dimensional `groupBy` aggregations).
- **Random Forest Classifier (`n_estimators=200`, 80/20 stratified split — 1,760 train / 440 test):**
  - **Test Accuracy:** `99.09%` (`0.9909`)
  - **5-Fold Cross-Validation Accuracy:** `99.55%` (`± 0.38%`)
  - **Weighted Precision:** `0.9919` (Macro: `0.9919`)
  - **Weighted Recall:** `0.9909` (Macro: `0.9909`)
  - **Weighted F1-Score:** `0.9909` (Macro: `0.9909`)
  - **Feature Importance Ranking:** Rainfall (`22.80%`), Humidity (`21.40%`), Potassium (`18.04%`), Phosphorus (`14.67%`), Nitrogen (`10.55%`), Temperature (`7.31%`), Soil pH (`5.23%`).
- **Verification:** `pytest -v` (`8/8` tests passing) and `vite build` production bundle succeeded.

### Limitations
1. Model probabilities reflect similarity to historical training observations (2,200 samples across 22 crops), **not** guaranteed real-world farming yield or economic profitability.
2. Soil micronutrient factors (e.g., zinc, boron, organic carbon), pest prevalence, and irrigation infrastructure are not modeled in the 7-feature dataset.
3. Local execution uses Spark `local[*]`; cluster deployment requires pointing `SPARK_MASTER` to a Spark cluster.

---

## 18. Future Enhancements

- Real-time IoT soil sensor ingestion using Spark Structured Streaming and MQTT/Kafka.
- Integration with live meteorological APIs for seasonal rainfall and temperature forecasts.
- Crop yield estimation and market price trend forecasting.
- Multi-language support and regional soil advisory integration.
