import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Database, Search } from "lucide-react";
import { apiClient } from "../api/client";
import { ErrorAlert, LoadingState } from "../components/FeedbackBanner";
import { StatCard } from "../components/StatCard";

export function DatasetExplorerPage() {
  const [summary, setSummary] = useState(null);
  const [preview, setPreview] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [cropFilter, setCropFilter] = useState("all");
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingTable, setLoadingTable] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingSummary(true);
      try {
        const res = await apiClient.getDatasetSummary();
        if (active) setSummary(res);
      } catch (err) {
        if (active) setError(err.message || "Failed to load dataset summary.");
      } finally {
        if (active) setLoadingSummary(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingTable(true);
      try {
        const res = await apiClient.getDatasetPreview({
          page,
          pageSize,
          search: searchQuery,
          crop: cropFilter,
        });
        if (active) setPreview(res);
      } catch (err) {
        if (active) setError(err.message || "Failed to load dataset preview.");
      } finally {
        if (active) setLoadingTable(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, pageSize, searchQuery, cropFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  };

  if (loadingSummary && !summary) {
    return <LoadingState message="Loading agricultural dataset summary..." />;
  }
  if (error && !summary) return <ErrorAlert message={error} />;

  return (
    <div className="space-y-6">
      {error && <ErrorAlert message={error} />}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Number of Records"
          value={summary?.num_records?.toLocaleString()}
          subtitle="Cleaned rows ready for ML"
          icon={Database}
          accent="green"
        />
        <StatCard
          title="Number of Columns"
          value={summary?.num_columns}
          subtitle="7 features + 1 crop label"
          accent="sky"
        />
        <StatCard
          title="Missing Values"
          value={summary?.total_missing ?? 0}
          subtitle="After Spark cleaning"
          accent="emerald"
        />
        <StatCard
          title="Crop Categories"
          value={summary?.crop_categories?.length || 0}
          subtitle="Unique target classes"
          accent="amber"
        />
      </div>

      {/* Schema & Statistical Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Columns, Data Types & Missing Values
          </h4>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-2 font-semibold">Column</th>
                  <th className="py-2 pr-2 font-semibold">Type</th>
                  <th className="py-2 font-semibold">Missing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary?.columns?.map((col) => (
                  <tr key={col}>
                    <td className="py-2 pr-2 font-mono font-semibold text-agri-700 dark:text-agri-400">
                      {col}
                    </td>
                    <td className="py-2 pr-2 text-slate-600 dark:text-slate-300">
                      {summary.dtypes?.[col]}
                    </td>
                    <td className="py-2 font-medium">
                      {summary.missing_values?.[col] ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Statistical Summary (Numeric Features)
          </h4>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Feature</th>
                  <th className="py-2 pr-3 font-semibold">Mean</th>
                  <th className="py-2 pr-3 font-semibold">Std Dev</th>
                  <th className="py-2 pr-3 font-semibold">Min</th>
                  <th className="py-2 pr-3 font-semibold">50% (Median)</th>
                  <th className="py-2 font-semibold">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {Object.entries(summary?.statistical_summary || {}).map(
                  ([feature, stats]) => (
                    <tr key={feature}>
                      <td className="py-2 pr-3 font-mono font-bold text-slate-800 dark:text-slate-100">
                        {feature}
                      </td>
                      <td className="py-2 pr-3">{stats.mean}</td>
                      <td className="py-2 pr-3">{stats.std}</td>
                      <td className="py-2 pr-3">{stats.min}</td>
                      <td className="py-2 pr-3">{stats["50%"]}</td>
                      <td className="py-2">{stats.max}</td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dataset Preview Table with Search & Pagination */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Dataset Preview
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing {preview?.records?.length || 0} of{" "}
              {preview?.total?.toLocaleString() || 0} matching records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={cropFilter}
              onChange={(e) => {
                setCropFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium capitalize outline-none focus:border-agri-500 dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All Crops</option>
              {summary?.crop_categories?.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>

            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search crop or value..."
                  className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-agri-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-agri-600 px-3 py-2 text-xs font-semibold text-white hover:bg-agri-700"
              >
                Search
              </button>
            </form>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">#</th>
                <th className="py-2 pr-3 font-semibold">N</th>
                <th className="py-2 pr-3 font-semibold">P</th>
                <th className="py-2 pr-3 font-semibold">K</th>
                <th className="py-2 pr-3 font-semibold">Temp (°C)</th>
                <th className="py-2 pr-3 font-semibold">Humidity (%)</th>
                <th className="py-2 pr-3 font-semibold">pH</th>
                <th className="py-2 pr-3 font-semibold">Rainfall (mm)</th>
                <th className="py-2 font-semibold">Crop Label</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loadingTable ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Loading records...
                  </td>
                </tr>
              ) : preview?.records?.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No records match your search filter.
                  </td>
                </tr>
              ) : (
                preview?.records?.map((row) => (
                  <tr
                    key={row.row_id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-2 pr-3 text-slate-400">{row.row_id}</td>
                    <td className="py-2 pr-3">{row.N}</td>
                    <td className="py-2 pr-3">{row.P}</td>
                    <td className="py-2 pr-3">{row.K}</td>
                    <td className="py-2 pr-3">{row.temperature}</td>
                    <td className="py-2 pr-3">{row.humidity}</td>
                    <td className="py-2 pr-3">{row.ph}</td>
                    <td className="py-2 pr-3">{row.rainfall}</td>
                    <td className="py-2 font-bold capitalize text-agri-700 dark:text-agri-400">
                      {row.label}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">
            Page {preview?.page || 1} of {preview?.total_pages || 1}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={(preview?.page || 1) <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={(preview?.page || 1) >= (preview?.total_pages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
