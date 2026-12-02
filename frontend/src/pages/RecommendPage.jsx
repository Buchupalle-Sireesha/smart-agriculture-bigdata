import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Sparkles,
  Sprout,
} from "lucide-react";
import { apiClient } from "../api/client";
import { ErrorAlert, SuccessToast } from "../components/FeedbackBanner";

const FIELD_CONFIG = [
  {
    name: "nitrogen",
    label: "Nitrogen (N)",
    unit: "kg/ha",
    min: 0,
    max: 300,
    step: "1",
    placeholder: "e.g., 90",
  },
  {
    name: "phosphorus",
    label: "Phosphorus (P)",
    unit: "kg/ha",
    min: 0,
    max: 300,
    step: "1",
    placeholder: "e.g., 42",
  },
  {
    name: "potassium",
    label: "Potassium (K)",
    unit: "kg/ha",
    min: 0,
    max: 350,
    step: "1",
    placeholder: "e.g., 43",
  },
  {
    name: "temperature",
    label: "Temperature",
    unit: "°C",
    min: -10,
    max: 60,
    step: "0.1",
    placeholder: "e.g., 21.5",
  },
  {
    name: "humidity",
    label: "Humidity",
    unit: "%",
    min: 0,
    max: 100,
    step: "0.1",
    placeholder: "e.g., 82.0",
  },
  {
    name: "ph",
    label: "Soil pH",
    unit: "0.5–14",
    min: 0.5,
    max: 14,
    step: "0.1",
    placeholder: "e.g., 6.5",
  },
  {
    name: "rainfall",
    label: "Rainfall",
    unit: "mm",
    min: 0,
    max: 3000,
    step: "0.1",
    placeholder: "e.g., 202.9",
  },
];

const SAMPLE_PRESETS = [
  {
    label: "Paddy / High-Moisture Profile",
    values: {
      nitrogen: "90",
      phosphorus: "42",
      potassium: "43",
      temperature: "20.9",
      humidity: "82.0",
      ph: "6.5",
      rainfall: "202.9",
    },
  },
  {
    label: "Highland / Plantation Profile",
    values: {
      nitrogen: "105",
      phosphorus: "28",
      potassium: "30",
      temperature: "25.5",
      humidity: "59.0",
      ph: "6.8",
      rainfall: "158.0",
    },
  },
  {
    label: "Orchard / Cool Climate Profile",
    values: {
      nitrogen: "22",
      phosphorus: "134",
      potassium: "200",
      temperature: "22.6",
      humidity: "92.3",
      ph: "5.9",
      rainfall: "112.7",
    },
  },
];

export function RecommendPage() {
  const [formValues, setFormValues] = useState({
    nitrogen: "90",
    phosphorus: "42",
    potassium: "43",
    temperature: "20.9",
    humidity: "82.0",
    ph: "6.5",
    rainfall: "202.9",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);

  const loadHistory = async () => {
    try {
      const res = await apiClient.getPredictionHistory(10, 0);
      setHistory(res.items || []);
      setHistoryTotal(res.total || 0);
    } catch {
      // Non-blocking if history fetch fails
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const validate = () => {
    const errors = {};
    for (const field of FIELD_CONFIG) {
      const raw = formValues[field.name];
      if (raw === "" || raw === null || raw === undefined) {
        errors[field.name] = `${field.label} is required.`;
        continue;
      }
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors[field.name] = `${field.label} must be a valid number.`;
        continue;
      }
      if (num < field.min || num > field.max) {
        errors[field.name] = `Must be between ${field.min} and ${field.max}.`;
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (name, value) => {
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        nitrogen: Number(formValues.nitrogen),
        phosphorus: Number(formValues.phosphorus),
        potassium: Number(formValues.potassium),
        temperature: Number(formValues.temperature),
        humidity: Number(formValues.humidity),
        ph: Number(formValues.ph),
        rainfall: Number(formValues.rainfall),
      };
      const res = await apiClient.recommendCrop(payload);
      setResult(res);
      setSuccessMsg(
        `Model recommendation complete: ${res.recommended_crop.toUpperCase()} (${res.confidence}% confidence)`
      );
      await loadHistory();
    } catch (err) {
      setError(err.message || "Prediction request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && <ErrorAlert message={error} />}
      {successMsg && (
        <SuccessToast message={successMsg} onClose={() => setSuccessMsg("")} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Input Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-agri-100 p-2 text-agri-700 dark:bg-agri-900/50 dark:text-agri-300">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Soil & Climate Parameters
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter field measurements to run the trained Random Forest model
              </p>
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Sample Input Presets:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setFormValues(preset.values);
                    setFieldErrors({});
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-agri-400 hover:bg-agri-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {FIELD_CONFIG.map((field) => (
                <div
                  key={field.name}
                  className={field.name === "rainfall" ? "sm:col-span-2" : ""}
                >
                  <label
                    htmlFor={field.name}
                    className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <span>{field.label}</span>
                    <span className="text-[11px] font-normal text-slate-400">
                      {field.unit}
                    </span>
                  </label>
                  <input
                    id={field.name}
                    name={field.name}
                    type="number"
                    step={field.step}
                    min={field.min}
                    max={field.max}
                    placeholder={field.placeholder}
                    value={formValues[field.name]}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 dark:bg-slate-800 ${
                      fieldErrors[field.name]
                        ? "border-red-400 focus:ring-red-500/30"
                        : "border-slate-200 focus:border-agri-500 focus:ring-agri-500/20 dark:border-slate-700"
                    }`}
                  />
                  {fieldErrors[field.name] && (
                    <p className="mt-1 text-xs text-red-500">
                      {fieldErrors[field.name]}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-agri-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-agri-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running ML Inference...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Recommend Best Crop
                </>
              )}
            </button>
          </form>
        </div>

        {/* Results Panel */}
        <div className="space-y-6 lg:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <Award className="h-12 w-12 text-agri-500/60" />
              <h4 className="mt-3 text-base font-bold text-slate-800 dark:text-white">
                Ready for Crop Prediction
              </h4>
              <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Submit soil Nitrogen, Phosphorus, Potassium, pH, Temperature, Humidity,
                and Rainfall to view top 3 Random Forest recommendations and condition analysis.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Primary Recommendation Card */}
              <div className="rounded-2xl border border-agri-200 bg-gradient-to-br from-agri-50 to-emerald-50 p-6 shadow-sm dark:border-agri-800 dark:from-agri-950/60 dark:to-emerald-950/40">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-600 px-3 py-1 text-xs font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Top Recommended Crop
                    </span>
                    <h3 className="mt-2 text-3xl font-extrabold capitalize text-slate-900 dark:text-white">
                      {result.recommended_crop}
                    </h3>
                  </div>
                  <div className="rounded-2xl bg-white px-5 py-3 text-center shadow-sm dark:bg-slate-900">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Model Confidence
                    </p>
                    <p className="text-2xl font-extrabold text-agri-600 dark:text-agri-400">
                      {result.confidence}%
                    </p>
                  </div>
                </div>

                {/* Top 3 Candidates */}
                <div className="mt-5 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Top 3 Model-Supported Recommendations
                  </p>
                  {result.top_recommendations?.map((item) => (
                    <div
                      key={item.crop}
                      className="rounded-xl bg-white/85 p-3 shadow-sm dark:bg-slate-900/80"
                    >
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span className="capitalize text-slate-800 dark:text-slate-100">
                          #{item.rank} {item.crop}
                        </span>
                        <span className="text-agri-700 dark:text-agri-400">
                          {item.confidence_pct}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full bg-agri-600 transition-all"
                          style={{ width: `${Math.max(4, item.confidence_pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>{result.model_note}</p>
                </div>
              </div>

              {/* Input Condition Explanation */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-agri-600 dark:text-agri-400" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Input Conditions Analysis
                  </h4>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    result.explanation?.ph_status,
                    result.explanation?.rainfall_status,
                    result.explanation?.temperature_status,
                    result.explanation?.humidity_status,
                  ]
                    .filter(Boolean)
                    .map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {tag}
                      </span>
                    ))}
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {result.explanation?.summary_notes?.map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-agri-500" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Prediction History from SQLite */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-agri-600 dark:text-agri-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Prediction History (SQLite)
            </h4>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Total stored: {historyTotal}
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Crop</th>
                <th className="py-2 pr-3 font-semibold">Confidence</th>
                <th className="py-2 pr-3 font-semibold">N / P / K</th>
                <th className="py-2 pr-3 font-semibold">Temp (°C)</th>
                <th className="py-2 pr-3 font-semibold">Humidity (%)</th>
                <th className="py-2 pr-3 font-semibold">pH</th>
                <th className="py-2 pr-3 font-semibold">Rainfall (mm)</th>
                <th className="py-2 font-semibold">Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-6 text-center text-slate-500 dark:text-slate-400"
                  >
                    No predictions recorded yet. Submit the form above to save one.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-3 font-bold capitalize text-agri-700 dark:text-agri-400">
                      {item.recommended_crop}
                    </td>
                    <td className="py-2.5 pr-3 font-medium">{item.confidence}%</td>
                    <td className="py-2.5 pr-3">
                      {item.nitrogen} / {item.phosphorus} / {item.potassium}
                    </td>
                    <td className="py-2.5 pr-3">{item.temperature}</td>
                    <td className="py-2.5 pr-3">{item.humidity}</td>
                    <td className="py-2.5 pr-3">{item.ph}</td>
                    <td className="py-2.5 pr-3">{item.rainfall}</td>
                    <td className="py-2.5 text-slate-500 dark:text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
