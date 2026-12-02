import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Filter } from "lucide-react";
import { apiClient } from "../api/client";
import { ErrorAlert, LoadingState } from "../components/FeedbackBanner";

const COLORS = ["#16a34a", "#0ea5e9", "#f59e0b", "#10b981", "#6366f1"];

export function AnalyticsPage() {
  const [selectedCrop, setSelectedCrop] = useState("all");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async (cropFilter) => {
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.getAnalytics(cropFilter);
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load agricultural analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(selectedCrop);
  }, [selectedCrop]);

  if (loading) return <LoadingState message="Loading PySpark Big Data analytics..." />;
  if (error) return <ErrorAlert message={error} onRetry={() => fetchAnalytics(selectedCrop)} />;
  if (!data) return null;

  const crops = data.crop_wise_stats || [];
  const allCrops = data.all_crop_wise_stats || crops;
  const phDist = data.soil_nutrient_analysis?.ph_distribution || [];
  const humidityBands = data.humidity_analysis?.bands || [];

  return (
    <div className="space-y-6">
      {/* Header + Crop Filter */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Agricultural Big Data Analytics ({data.engine})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Spark {data.spark_version} aggregations across{" "}
            {data.record_counts?.cleaned_records?.toLocaleString()} cleaned records
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-agri-600 dark:text-agri-400" />
          <label htmlFor="cropFilter" className="text-xs font-semibold">
            Filter Crop:
          </label>
          <select
            id="cropFilter"
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold capitalize outline-none focus:border-agri-500 dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Crops ({data.available_crops?.length})</option>
            {data.available_crops?.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Selected Crop Highlight if filtered */}
      {selectedCrop !== "all" && crops[0] && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-agri-200 bg-agri-50/70 p-4 dark:border-agri-800 dark:bg-agri-950/40 sm:grid-cols-4 lg:grid-cols-7">
          {[
            { label: "Samples", val: crops[0].count },
            { label: "Avg N", val: crops[0].avg_N },
            { label: "Avg P", val: crops[0].avg_P },
            { label: "Avg K", val: crops[0].avg_K },
            { label: "Avg pH", val: crops[0].avg_ph },
            { label: "Avg Temp", val: `${crops[0].avg_temperature} °C` },
            { label: "Avg Rain", val: `${crops[0].avg_rainfall} mm` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-white p-3 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</p>
              <p className="mt-0.5 text-base font-bold text-agri-700 dark:text-agri-400">
                {stat.val}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Crop Distribution & Average NPK */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Average NPK Values by Crop
          </h4>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Nitrogen (N), Phosphorus (P), Potassium (K) means per crop
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={crops}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="crop"
                  tick={{ fontSize: 10 }}
                  angle={-35}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="avg_N" name="Avg N" fill="#16a34a" isAnimationActive={false} />
                <Bar dataKey="avg_P" name="Avg P" fill="#0ea5e9" isAnimationActive={false} />
                <Bar dataKey="avg_K" name="Avg K" fill="#f59e0b" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Rainfall Comparison by Crop
          </h4>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Minimum, average, and maximum rainfall requirements (mm)
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={crops}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="crop"
                  tick={{ fontSize: 10 }}
                  angle={-35}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="min_rainfall" name="Min Rain (mm)" fill="#bae6fd" isAnimationActive={false} />
                <Bar dataKey="avg_rainfall" name="Avg Rain (mm)" fill="#0284c7" isAnimationActive={false} />
                <Bar dataKey="max_rainfall" name="Max Rain (mm)" fill="#1e3a8a" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Temperature Trends + Soil pH & Humidity Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Temperature & Humidity Trends Across Crops
          </h4>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Comparison of average temperature (°C) and relative humidity (%)
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={crops}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="crop"
                  tick={{ fontSize: 10 }}
                  angle={-35}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="avg_temperature"
                  name="Avg Temp (°C)"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="avg_humidity"
                  name="Avg Humidity (%)"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Soil pH Distribution
            </h4>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={phDist}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={60}
                    isAnimationActive={false}
                  >
                    {phDist.map((entry, idx) => (
                      <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Humidity Analysis Bands
            </h4>
            <div className="mt-3 space-y-2">
              {humidityBands.map((band) => (
                <div
                  key={band.category}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60"
                >
                  <span className="font-semibold">{band.category}</span>
                  <span className="font-bold text-agri-600 dark:text-agri-400">
                    {band.count} rows (avg {band.avg_humidity}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Crop-wise Statistical Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          Crop-Wise Statistical Summary (PySpark Aggregation)
        </h4>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Crop</th>
                <th className="py-2 pr-3 font-semibold">Count</th>
                <th className="py-2 pr-3 font-semibold">Avg N</th>
                <th className="py-2 pr-3 font-semibold">Avg P</th>
                <th className="py-2 pr-3 font-semibold">Avg K</th>
                <th className="py-2 pr-3 font-semibold">Avg Temp (°C)</th>
                <th className="py-2 pr-3 font-semibold">Avg Humidity (%)</th>
                <th className="py-2 pr-3 font-semibold">Avg pH</th>
                <th className="py-2 font-semibold">Avg Rainfall (mm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(selectedCrop === "all" ? allCrops : crops).map((row) => (
                <tr key={row.crop} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-3 font-bold capitalize text-agri-700 dark:text-agri-400">
                    {row.crop}
                  </td>
                  <td className="py-2.5 pr-3">{row.count}</td>
                  <td className="py-2.5 pr-3">{row.avg_N}</td>
                  <td className="py-2.5 pr-3">{row.avg_P}</td>
                  <td className="py-2.5 pr-3">{row.avg_K}</td>
                  <td className="py-2.5 pr-3">{row.avg_temperature}</td>
                  <td className="py-2.5 pr-3">{row.avg_humidity}</td>
                  <td className="py-2.5 pr-3">{row.avg_ph}</td>
                  <td className="py-2.5">{row.avg_rainfall}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
