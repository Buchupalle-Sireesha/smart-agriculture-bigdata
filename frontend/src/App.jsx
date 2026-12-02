import React, { useEffect, useState } from "react";
import { apiClient } from "./api/client";
import { Layout } from "./components/Layout";
import { AboutPage } from "./pages/AboutPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DatasetExplorerPage } from "./pages/DatasetExplorerPage";
import { ModelPerformancePage } from "./pages/ModelPerformancePage";
import { RecommendPage } from "./pages/RecommendPage";

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("smart_agri_theme") === "dark";
    }
    return false;
  });
  const [healthStatus, setHealthStatus] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("smart_agri_theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("smart_agri_theme", "light");
    }
  }, [darkMode]);

  useEffect(() => {
    apiClient
      .getHealth()
      .then((res) => setHealthStatus(res))
      .catch(() => setHealthStatus({ status: "offline" }));
  }, []);

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <DashboardPage onNavigate={setActivePage} />;
      case "recommend":
        return <RecommendPage />;
      case "analytics":
        return <AnalyticsPage />;
      case "explorer":
        return <DatasetExplorerPage />;
      case "performance":
        return <ModelPerformancePage />;
      case "about":
        return <AboutPage />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      healthStatus={healthStatus}
    >
      {renderPage()}
    </Layout>
  );
}
