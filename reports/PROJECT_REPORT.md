# Project Report Documentation: Smart Agriculture — Big Data Analytics & AI-Based Crop Recommendation System

## 1. Project Abstract

Agriculture remains the backbone of food security and rural livelihoods, yet crop selection decisions are frequently made using intuition or traditional habits rather than quantitative soil and climate evidence. **Smart Agriculture: Big Data Analytics and AI-Based Crop Recommendation System** is an end-to-end data engineering and machine learning platform designed to bridge this gap. The system ingests agricultural soil and meteorological observations (Nitrogen, Phosphorus, Potassium, Soil pH, Temperature, Relative Humidity, and Rainfall), processes and cleans the data at scale using **Apache Spark (PySpark)** DataFrames, and trains a **Random Forest Classifier** using **Scikit-learn** to recommend suitable crops along with model confidence scores. A **FastAPI** REST backend integrates the PySpark statistical reports, the serialized ML model, and an **SQLite** prediction audit database, powering an interactive **React + Vite + Tailwind CSS + Recharts** analytics dashboard (**SMART AGRI ANALYTICS**).

---

## 2. Software Requirements

| Component | Technology / Version | Purpose |
| :--- | :--- | :--- |
| Operating System | Windows 10/11, Linux, or macOS | Local development & deployment |
| Python | Python 3.10+ (tested on Python 3.14) | Backend, ML, and PySpark runtime |
| Java Runtime | JDK 17 or JDK 21 (LTS) | JVM execution engine for Apache Spark |
| Big Data Engine | Apache Spark (`pyspark >= 3.5.0`) | Distributed DataFrame cleaning, IQR outlier analysis, aggregations |
| Machine Learning | Scikit-learn, Joblib, Pandas, NumPy | Preprocessing, Random Forest training, evaluation, inference |
| Backend Framework | FastAPI, Uvicorn, Pydantic | REST APIs, request validation, Swagger OpenAPI docs |
| Database | SQLite3 | Lightweight prediction history persistence |
| Visualization (Python) | Matplotlib, Seaborn | Confusion matrix, feature importance, distribution plots |
| Frontend | React 18, Vite, Tailwind CSS, Recharts, Lucide React | Interactive web dashboard and charts |
| Version Control | Git & GitHub | Source control and repository hosting |

---

## 3. Hardware Requirements

| Tier | Specification |
| :--- | :--- |
| **Minimum (Development & Demo)** | Dual-core CPU (x86_64/ARM64), 4 GB RAM, 2 GB free disk space |
| **Recommended (Local Spark + Training)** | Quad-core CPU (Intel i5/Ryzen 5 or higher), 8–16 GB RAM, 5 GB free SSD space |

---

## 4. Project Methodology

1. **Requirement Analysis & Environment Setup:** Configure Python virtual environment, JDK for Apache Spark, and Node.js/Vite toolchain.
2. **Dataset Acquisition:** Acquire the public Crop Recommendation Dataset (2,200 soil and climate records across 22 crop classes) into `data/raw/`.
3. **Big Data Processing (PySpark):**
   - Initialize `SparkSession` (`local[*]`).
   - Load CSV with explicit numeric type casting and normalized labels.
   - Detect missing values and remove nulls, exact duplicates, and domain-invalid records.
   - Compute IQR bounds and outlier counts using Spark `approxQuantile`.
   - Perform `groupBy` aggregations across crops, soil pH categories, rainfall tiers, temperature bands, and humidity bands.
   - Persist cleaned dataset to `data/processed/` and statistical report to `reports/spark_analytics_report.json`.
4. **Machine Learning Pipeline:**
   - Perform stratified 80/20 train/test split (`random_state=42`).
   - Build a Scikit-learn `Pipeline` with `StandardScaler` and `RandomForestClassifier(n_estimators=200)`.
   - Evaluate Accuracy, Weighted/Macro Precision, Recall, F1-Score, 5-Fold Cross-Validation, Confusion Matrix, and Feature Importances.
   - Persist trained pipeline via `joblib` in `backend/models/`.
5. **Backend API & Database:** Expose REST endpoints in FastAPI with Pydantic validation, CORS, and SQLite prediction logging.
6. **Frontend Integration & Testing:** Build a 6-page responsive React dashboard with light/dark mode, run automated `pytest` tests and Vite production build, and verify live end-to-end integration.

---

## 5. System Architecture Diagram

```mermaid
flowchart LR
    A["Raw Agricultural CSV<br/>(data/raw/)"] --> B["PySpark Big Data Engine<br/>(backend/bigdata/spark_processor.py)"]
    B --> C["Cleaned Dataset<br/>(data/processed/)"]
    B --> D["Spark Statistical Report<br/>(reports/spark_analytics_report.json)"]
    C --> E["ML Training Pipeline<br/>(StandardScaler + RandomForest)"]
    E --> F["Saved Model & Metrics<br/>(backend/models/*.joblib, *.json)"]
    E --> G["Matplotlib/Seaborn Charts<br/>(reports/*.png)"]
    D --> H["FastAPI REST Backend<br/>(backend/main.py)"]
    F --> H
    H <--> I["SQLite Database<br/>(backend/database/smart_agri.db)"]
    H <--> J["React + Vite + Recharts UI<br/>(SMART AGRI ANALYTICS)"]
```

---

## 6. Processing & Prediction Flowchart

```mermaid
flowchart TD
    Start(["Start"]) --> Load["Load Agricultural Dataset in SparkSession"]
    Load --> Clean["Check Nulls, Remove Duplicates & Invalid Ranges"]
    Clean --> Agg["Compute IQR Outliers & GroupBy Crop/Climate Stats"]
    Agg --> Split["80/20 Stratified Train/Test Split"]
    Split --> Train["Train RandomForestClassifier (200 Trees)"]
    Train --> Eval["Evaluate Accuracy, Precision, Recall, F1 & Confusion Matrix"]
    Eval --> Save["Save Model (.joblib) & Metrics (.json)"]
    Save --> Serve["Start FastAPI Server & React Dashboard"]
    Serve --> UserIn["User Submits N, P, K, Temp, Humidity, pH, Rainfall"]
    UserIn --> Valid{"Pydantic Validation<br/>Passes?"}
    Valid -- No --> Err["Return 422 Validation Error"]
    Valid -- Yes --> Pred["Predict Top-3 Crops & Confidence Scores"]
    Pred --> Log["Store Prediction Record in SQLite"]
    Log --> Show["Display Recommendation, Probabilities & Analysis"]
    Show --> End(["End"])
```

---

## 7. Future Scope

- **IoT Sensor Integration:** Stream live soil moisture, NPK, and temperature telemetry from field sensors via MQTT/Kafka into Spark Structured Streaming.
- **Hyperlocal Weather APIs:** Auto-populate seasonal rainfall and temperature forecasts using GPS coordinates.
- **Yield & Price Analytics:** Combine crop suitability predictions with regional market demand and historical yield forecasting.
- **Multilingual Farmer Portal:** Add regional language support and voice-guided recommendations for rural accessibility.
