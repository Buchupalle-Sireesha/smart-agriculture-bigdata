const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail =
      data?.detail ||
      (Array.isArray(data?.detail) ? data.detail.map((d) => d.msg).join(", ") : null) ||
      `Request failed with status ${response.status}`;
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }

  return data;
}

export const apiClient = {
  getHealth: () => request("/api/health"),
  getDashboard: () => request("/api/dashboard"),
  recommendCrop: (payload) =>
    request("/api/recommend", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getPredictionHistory: (limit = 15, offset = 0) =>
    request(`/api/predictions/history?limit=${limit}&offset=${offset}`),
  getAnalytics: (crop = "all") =>
    request(
      crop && crop !== "all"
        ? `/api/analytics?crop=${encodeURIComponent(crop)}`
        : "/api/analytics"
    ),
  getDatasetPreview: ({ page = 1, pageSize = 15, search = "", crop = "all" } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (search.trim()) params.set("search", search.trim());
    if (crop && crop !== "all") params.set("crop", crop);
    return request(`/api/dataset/preview?${params.toString()}`);
  },
  getDatasetSummary: () => request("/api/dataset/summary"),
  getModelPerformance: () => request("/api/model/performance"),
  getFeatureImportance: () => request("/api/model/feature-importance"),
};
