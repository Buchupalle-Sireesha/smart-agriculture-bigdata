import React, { useState } from "react";
import {
  BarChart3,
  Cpu,
  Database,
  Home,
  Info,
  Leaf,
  Menu,
  Moon,
  Sprout,
  Sun,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Home / Dashboard", icon: Home },
  { id: "recommend", label: "Crop Recommendation", icon: Sprout },
  { id: "analytics", label: "Agricultural Analytics", icon: BarChart3 },
  { id: "explorer", label: "Dataset Explorer", icon: Database },
  { id: "performance", label: "Model Performance", icon: Cpu },
  { id: "about", label: "About Project", icon: Info },
];

export function Layout({
  activePage,
  onNavigate,
  darkMode,
  onToggleDarkMode,
  healthStatus,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-5 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-agri-600 to-emerald-700 text-white shadow-sm">
            <Leaf className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              SMART AGRI
            </h1>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-agri-600 dark:text-agri-400">
              ANALYTICS
            </p>
          </div>
        </div>

        <nav className="mt-4 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? "bg-agri-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-agri-50 hover:text-agri-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800/70">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Backend API
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                healthStatus?.status === "ok"
                  ? "text-agri-600 dark:text-agri-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  healthStatus?.status === "ok" ? "bg-agri-500" : "bg-amber-500"
                }`}
              />
              {healthStatus?.status === "ok" ? "Connected" : "Checking..."}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            PySpark + Random Forest + SQLite
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-xs bg-white shadow-xl dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {NAV_ITEMS.find((n) => n.id === activePage)?.label || "SMART AGRI ANALYTICS"}
              </h2>
              <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                Smart Agriculture: Big Data Analytics & AI-Based Crop Recommendation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            aria-label="Toggle color theme"
          >
            {darkMode ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span className="hidden sm:inline">Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-slate-600" />
                <span className="hidden sm:inline">Dark Mode</span>
              </>
            )}
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
