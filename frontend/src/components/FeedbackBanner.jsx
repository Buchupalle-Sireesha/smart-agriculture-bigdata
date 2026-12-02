import React from "react";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";

export function LoadingState({ message = "Loading agricultural analytics..." }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <Loader2 className="h-9 w-9 animate-spin text-agri-600 dark:text-agri-400" />
      <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
        {message}
      </p>
    </div>
  );
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
        <div>
          <p className="text-sm font-semibold">Error</p>
          <p className="mt-0.5 text-sm opacity-90">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function SuccessToast({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-agri-200 bg-agri-50 px-4 py-3 text-agri-900 shadow-sm dark:border-agri-800 dark:bg-agri-950/60 dark:text-agri-100">
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-agri-600 dark:text-agri-400" />
        <span className="text-sm font-medium">{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 hover:bg-agri-200/60 dark:hover:bg-agri-800/60"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
