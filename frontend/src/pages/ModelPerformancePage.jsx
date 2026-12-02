import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, CheckCircle2, Cpu, Target } from "lucide-react";
import { apiClient } from "../api/client";
import { ErrorAlert, LoadingState } from "../components/FeedbackBanner";
import { StatCard } from "../components/StatCard";

export function ModelPerformancePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPerformance = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.getModelPerformance();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load model evaluation metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerformance();
  }, []);

  if (loading) return <LoadingState message="Loading model evaluation metrics..." />;
  if (error) return <ErrorAlert message={error} onRetry={fetchPerformance} />;
  if (!data) return null;

  const { metrics, feature_importance, per_class_metrics, confusion_matrix, algorithm_params } =
    data;

  const cmLabels = confusion_matrix?.labels || [];
  const cmMatrix = confusion_matrix?.matrix || [];
  const maxCell = Math.max(
    1,
    ...cmMatrix.flat().map((v) => Number(v) || 0)
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Test Accuracy"
          value={`${metrics.accuracy_pct}%`}
          subtitle={`5-Fold CV: ${(metrics.cv_5fold_mean * 100).toFixed(2)}% (±${(
            metrics.cv_5fold_std * 100
          ).toFixed(2)}%)`}
          icon={Award}
          accent="green"
        />
        <StatCard
          title="Weighted Precision"
          value={(metrics.precision_weighted * 100).toFixed(2) + "%"}
          subtitle={`Macro: ${(metrics.precision_macro * 100).toFixed(2)}%`}
          icon={Target}
          accent="sky"
        />
        <StatCard
          title="Weighted Recall"
          value={(metrics.recall_weighted * 100).toFixed(2) + "%"}
          subtitle={`Macro: ${(metrics.recall_macro * 100).toFixed(2)}%`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Weighted F1-Score"
          value={(metrics.f1_weighted * 100).toFixed(2) + "%"}
          subtitle={`Train: ${data.train_samples} | Test: ${data.test_samples}`}
          icon={Cpu}
          accent="amber"
        />
      </div>

      {/* Feature Importance + Model Configuration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Feature Importance (Random Forest Gini Importance)
          </h4>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Relative contribution of each soil and climate parameter to crop classification
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[...(feature_importance || [])].reverse()}
                layout="vertical"
                margin={{ left: 30, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" unit="%" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="display_name"
                  width={120}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(val) => `${val}%`} />
                <Bar
                  dataKey="percentage"
                  name="Importance"
                  fill="#16a34a"
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Training Configuration
          </h4>
          <div className="mt-4 space-y-2.5 text-xs">
            {[
              ["Algorithm", data.model_name],
              ["Trees (n_estimators)", algorithm_params?.n_estimators],
              ["Split Criterion", algorithm_params?.criterion],
              ["Scaler", algorithm_params?.preprocessing],
              ["Test Split", `${(algorithm_params?.test_size || 0.2) * 100}%`],
              ["Total Samples", data.total_samples],
              ["Crop Classes", data.num_classes],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800"
              >
                <span className="text-slate-500 dark:text-slate-400">{k}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {v}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Confusion Matrix */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          Test Set Confusion Matrix ({data.test_samples} Evaluation Samples)
        </h4>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Rows = Actual Crop, Columns = Predicted Crop. Darker green indicates higher counts.
        </p>
        <div className="overflow-x-auto">
          <table className="border-collapse text-[10px]">
            <thead>
              <tr>
                <th className="p-1.5 text-left font-bold text-slate-500">
                  Actual \ Pred
                </th>
                {cmLabels.map((label) => (
                  <th
                    key={label}
                    className="p-1 text-center font-semibold capitalize text-slate-600 dark:text-slate-300"
                    title={label}
                  >
                    {label.slice(0, 5)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cmMatrix.map((row, rIdx) => (
                <tr key={cmLabels[rIdx]}>
                  <td className="pr-2 py-0.5 font-semibold capitalize text-slate-700 dark:text-slate-200">
                    {cmLabels[rIdx]}
                  </td>
                  {row.map((val, cIdx) => {
                    const intensity = val / maxCell;
                    const bgStyle =
                      val === 0
                        ? undefined
                        : {
                            backgroundColor: `rgba(22, 163, 74, ${
                              0.2 + intensity * 0.8
                            })`,
                            color: intensity > 0.5 ? "#ffffff" : undefined,
                          };
                    return (
                      <td
                        key={`${rIdx}-${cIdx}`}
                        style={bgStyle}
                        title={`Actual: ${cmLabels[rIdx]}, Predicted: ${cmLabels[cIdx]} → ${val}`}
                        className={`h-6 w-7 border border-slate-100 text-center font-medium dark:border-slate-800 ${
                          val === 0 ? "text-slate-300 dark:text-slate-700" : "font-bold"
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-Class Classification Report */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          Per-Crop Classification Report
        </h4>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Crop</th>
                <th className="py-2 pr-3 font-semibold">Precision</th>
                <th className="py-2 pr-3 font-semibold">Recall</th>
                <th className="py-2 pr-3 font-semibold">F1-Score</th>
                <th className="py-2 font-semibold">Test Support</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {per_class_metrics?.map((row) => (
                <tr key={row.crop}>
                  <td className="py-2 pr-3 font-bold capitalize text-agri-700 dark:text-agri-400">
                    {row.crop}
                  </td>
                  <td className="py-2 pr-3">{(row.precision * 100).toFixed(1)}%</td>
                  <td className="py-2 pr-3">{(row.recall * 100).toFixed(1)}%</td>
                  <td className="py-2 pr-3">{(row.f1_score * 100).toFixed(1)}%</td>
                  <td className="py-2">{row.support}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
