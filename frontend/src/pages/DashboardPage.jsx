import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  CloudRain,
  Database,
  Layers,
  Sparkles,
  Thermometer,
} from "lucide-react";
import { apiClient } from "../api/client";
import { ErrorAlert, LoadingState } from "../components/FeedbackBanner";
import { StatCard } from "../components/StatCard";

const PIE_COLORS = ["#16a34a", "#0ea5e9", "#f59e0b", "#10b981", "#8b5cf6"];

export function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <LoadingState message="Loading Big Data dashboard metrics..." />;
  if (error) return <ErrorAlert message={error} onRetry={fetchDashboard} />;
  if (!data) return null;

  const { kpis, dataset_info, most_represented_crops, crop_distribution, soil_nutrient_summary, rainfall_tiers, temperature_bands, crop_climate_comparison } =
    data;

  const nutrientChartData = [
    {
      nutrient: "Nitrogen (N)",
      Mean: soil_nutrient_summary?.N?.mean ?? 0,
      Min: soil_nutrient_summary?.N?.min ?? 0,
      Max: soil_nutrient_summary?.N?.max ?? 0,
    },
    {
      nutrient: "Phosphorus (P)",
      Mean: soil_nutrient_summary?.P?.mean ?? 0,
      Min: soil_nutrient_summary?.P?.min ?? 0,
      Max: soil_nutrient_summary?.P?.max ?? 0,
    },
    {
      nutrient: "Potassium (K)",
      Mean: soil_nutrient_summary?.K?.mean ?? 0,
      Min: soil_nutrient_summary?.K?.min ?? 0,
      Max: soil_nutrient_summary?.K?.max ?? 0,
    },
  ];

  const topRainfallCrops = [...(crop_climate_comparison || [])]
    .sort((a, b) => b.avg_rainfall - a.avg_rainfall)
    .slice(0, 10);

  const topTempCrops = [...(crop_climate_comparison || [])]
    .sort((a, b) => b.avg_temperature - a.avg_temperature)
    .slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-agri-700 via-agri-600 to-emerald-600 p-6 text-white shadow-md md:flex-row md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            Apache Spark {kpis.spark_version || ""} + Random Forest AI
          </span>
          <h3 className="mt-2 text-xl font-bold sm:text-2xl">
            Smart Agriculture Decision Intelligence
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-agri-50">
            Analyze soil NPK composition and weather conditions using PySpark Big Data
            pipelines and get AI-powered crop recommendations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("recommend")}
          className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-bold text-agri-800 shadow-sm transition hover:bg-agri-50"
        >
          Recommend Best Crop
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Records Analyzed"
          value={kpis.total_records_analyzed?.toLocaleString()}
          subtitle={`Raw: ${kpis.raw_records?.toLocaleString()} | Spark: ${kpis.processing_time_seconds ?? "-"}s`}
          icon={Database}
          accent="green"
        />
        <StatCard
          title="Crop Categories"
          value={kpis.crop_categories}
          subtitle="Distinct agricultural crops"
          icon={Layers}
          accent="emerald"
        />
        <StatCard
          title="Model Accuracy"
          value={kpis.model_accuracy_pct ? `${kpis.model_accuracy_pct}%` : "N/A"}
          subtitle={kpis.model_name}
          icon={Activity}
          accent="sky"
        />
        <StatCard
          title="Mean Rainfall"
          value={`${
            crop_climate_comparison?.length
              ? (
                  crop_climate_comparison.reduce((acc, c) => acc + c.avg_rainfall, 0) /
                  crop_climate_comparison.length
                ).toFixed(1)
              : "-"
          } mm`}
          subtitle="Across crop profiles"
          icon={CloudRain}
          accent="amber"
        />
      </div>

      {/* Dataset Metadata & Most Represented Crops */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Dataset Information
          </h4>
          <p className="mt-2 text-sm font-semibold text-agri-700 dark:text-agri-400">
            {dataset_info?.dataset_name}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {dataset_info?.description}
          </p>
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Source Type</span>
              <span className="font-medium">{dataset_info?.source_type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Data Authenticity</span>
              <span className="font-medium text-agri-600 dark:text-agri-400">
                {dataset_info?.is_synthetic ? "Sample / Synthetic" : "Public Real Dataset"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Features</span>
              <span className="font-medium">N, P, K, Temp, Humidity, pH, Rainfall</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Most Frequently Represented Crops (Top 10)
          </h4>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Computed via PySpark DataFrame groupBy aggregations
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {most_represented_crops?.map((item) => (
              <div
                key={item.crop}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <p className="truncate text-xs font-bold capitalize text-slate-800 dark:text-slate-100">
                  {item.crop}
                </p>
                <p className="mt-1 text-lg font-extrabold text-agri-600 dark:text-agri-400">
                  {item.count}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  samples
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 1: Crop Distribution + Soil Nutrient Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Crop Distribution Across Dataset
          </h4>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Sample count per crop category ({crop_distribution?.length || 0} crops)
          </p>
          <div className="w-full">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={crop_distribution}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="crop"
                  tick={{ fontSize: 10 }}
                  angle={-35}
                  textAnchor="end"
                  height={65}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Records" fill="#16a34a" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Soil Nutrient Analysis (N, P, K)
          </h4>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Global minimum, mean, and maximum nutrient levels (kg/ha)
          </p>
          <div className="w-full">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={nutrientChartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="nutrient" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Min" fill="#86efac" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Mean" fill="#16a34a" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Max" fill="#14532d" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Rainfall Analysis + Temperature Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Rainfall Analysis (Top 10 Water-Demanding Crops)
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Average rainfall (mm) by crop + PySpark tier breakdown
              </p>
            </div>
            <CloudRain className="h-5 w-5 text-sky-500" />
          </div>
          <div className="w-full">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={topRainfallCrops}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="crop"
                  tick={{ fontSize: 10 }}
                  angle={-30}
                  textAnchor="end"
                  height={55}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="avg_rainfall"
                  name="Avg Rainfall (mm)"
                  fill="#0ea5e9"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            {rainfall_tiers?.map((tier) => (
              <div
                key={tier.category}
                className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/70"
              >
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  {tier.category}
                </p>
                <p className="text-sky-600 dark:text-sky-400 font-bold">
                  {tier.count} rows
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Temperature Analysis
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Warmest crops (°C) and climate band distribution
              </p>
            </div>
            <Thermometer className="h-5 w-5 text-amber-500" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={topTempCrops}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis
                    dataKey="crop"
                    tick={{ fontSize: 9 }}
                    angle={-35}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar
                    dataKey="avg_temperature"
                    name="Avg Temp (°C)"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={temperature_bands}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {temperature_bands?.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
