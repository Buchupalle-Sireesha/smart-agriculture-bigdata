import React from "react";

export function StatCard({ title, value, subtitle, icon: Icon, accent = "green" }) {
  const accentClasses = {
    green:
      "bg-agri-100 text-agri-700 dark:bg-agri-900/50 dark:text-agri-300",
    emerald:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300",
    amber:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300",
    sky:
      "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`rounded-xl p-2.5 ${accentClasses[accent] || accentClasses.green}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
