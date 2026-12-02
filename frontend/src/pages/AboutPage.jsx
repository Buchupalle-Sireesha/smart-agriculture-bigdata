import React from "react";
import {
  ArrowRight,
  Cpu,
  Database,
  Layers,
  Leaf,
  Rocket,
  Server,
  Sparkles,
} from "lucide-react";

export function AboutPage() {
  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-agri-100 p-2.5 text-agri-700 dark:bg-agri-900/50 dark:text-agri-300">
            <Leaf className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Smart Agriculture: Big Data Analytics & AI-Based Crop Recommendation System
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              CSE (Artificial Intelligence) Mini Project — End-to-End Big Data & ML Platform
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          This platform assists farmers, agronomists, and students in selecting optimal
          crops based on seven key soil and environmental parameters: Nitrogen (N),
          Phosphorus (P), Potassium (K), Soil pH, Temperature, Relative Humidity, and
          Rainfall. By combining Apache Spark (PySpark) for scalable dataset cleaning and
          statistical aggregation with a Scikit-learn Random Forest Classifier, the
          application delivers both macro-level agricultural analytics and real-time AI
          crop recommendations.
        </p>
      </div>

      {/* System Architecture Flow */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          System Architecture
        </h4>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5">
          {[
            {
              title: "1. Agricultural Data",
              desc: "Raw CSV soil NPK & climate records in data/raw/",
              icon: Database,
            },
            {
              title: "2. PySpark Big Data",
              desc: "SparkSession cleaning, IQR outliers, groupBy aggregations",
              icon: Layers,
            },
            {
              title: "3. Random Forest ML",
              desc: "StandardScaler + 200-tree classifier saved via joblib",
              icon: Cpu,
            },
            {
              title: "4. FastAPI & SQLite",
              desc: "REST APIs, Pydantic validation, prediction logging",
              icon: Server,
            },
            {
              title: "5. React Dashboard",
              desc: "Vite + Tailwind + Recharts interactive analytics UI",
              icon: Sparkles,
            },
          ].map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <Icon className="h-5 w-5 text-agri-600 dark:text-agri-400" />
                <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                  {step.title}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                  {step.desc}
                </p>
                {idx < 4 && (
                  <ArrowRight className="mt-2 hidden h-4 w-4 text-agri-500 md:block" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tech & Modules */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Core Technologies
          </h4>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Big Data Engine:</strong>{" "}
              Apache Spark (PySpark) DataFrames for schema validation, missing value &
              duplicate removal, IQR outlier quantification, and multi-dimensional
              crop/climate aggregations.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Machine Learning:</strong>{" "}
              Scikit-learn Random Forest Classifier evaluated with stratified train/test
              split, 5-fold cross-validation, precision, recall, F1-score, and confusion
              matrix.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Backend & Storage:</strong>{" "}
              FastAPI with Pydantic validation, Swagger docs (/docs), and SQLite for
              prediction audit history.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Frontend & Charts:</strong>{" "}
              React.js, Vite, Tailwind CSS, Recharts, Matplotlib, and Seaborn.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-agri-600 dark:text-agri-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Future Enhancements
            </h4>
          </div>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li>Live IoT soil sensor (ESP32/MQTT) streaming into Spark Structured Streaming.</li>
            <li>Weather API integration for automated local rainfall and temperature forecasts.</li>
            <li>Regional crop yield & market price forecasting alongside soil suitability.</li>
            <li>Multi-language farmer-friendly mobile interface and voice assistance.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
