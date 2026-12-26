const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
const TOKEN_STORAGE_KEY = "mama_esis_admin_tokens_v1";

function getStoredTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredTokens(tokens) {
  try {
    if (tokens) {
      localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function refreshAccessToken() {
  const tokens = getStoredTokens();
  if (!tokens?.refresh) return null;

  const resp = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: tokens.refresh }),
  });
  if (!resp.ok) {
    setStoredTokens(null);
    return null;
  }

  const data = await resp.json();
  const next = { ...tokens, access: data.access };
  setStoredTokens(next);
  return data.access;
}

async function adminBlobRequest(path) {
  const tokens = getStoredTokens();
  const makeHeaders = (accessToken) => ({
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  });

  let response = await fetch(`${API_BASE_URL}${path}`, {
    headers: makeHeaders(tokens?.access),
  });

  if (response.status === 401 && tokens?.refresh) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      response = await fetch(`${API_BASE_URL}${path}`, {
        headers: makeHeaders(newAccess),
      });
    }
  }

  if (!response.ok) {
    throw new Error("Could not export order history.");
  }

  return response.blob();
}

async function adminRequest(path, options = {}) {
  const tokens = getStoredTokens();
  const isFormData = options.body instanceof FormData;

  const makeHeaders = (accessToken) => ({
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(options.headers || {}),
  });

  let response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: makeHeaders(tokens?.access),
  });

  if (response.status === 401 && tokens?.refresh) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: makeHeaders(newAccess),
      });
    }
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data?.detail ||
      (typeof data === "object" && data !== null
        ? Object.values(data).flat().join(" ")
        : null) ||
      "Request failed.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const adminApi = {
  getOrders: (params = "") => adminRequest(`/admin/orders/${params}`),
  getCustomers: (q = "") =>
    adminRequest(`/admin/customers/${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  getCustomerMetrics: (phone) =>
    adminRequest(
      `/admin/orders/customer-metrics/?phone=${encodeURIComponent(phone)}`
    ),
  exportOrders: (params = "") =>
    adminBlobRequest(`/admin/orders/export/${params}`),
  getOrder: (id) => adminRequest(`/admin/orders/${id}/`),
  updateOrderStatus: (id, status) =>
    adminRequest(`/admin/orders/${id}/`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  getCategories: () => adminRequest("/admin/categories/"),
  getMenuItems: () => adminRequest("/admin/menu-items/"),
  getMenuItem: (id) => adminRequest(`/admin/menu-items/${id}/`),
  createMenuItem: (formData) =>
    adminRequest("/admin/menu-items/", {
      method: "POST",
      body: formData,
    }),
  updateMenuItem: (id, payload) =>
    adminRequest(`/admin/menu-items/${id}/`, {
      method: "PATCH",
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  deleteMenuItem: (id) =>
    adminRequest(`/admin/menu-items/${id}/`, { method: "DELETE" }),
  getSalesSummary: () => adminRequest("/admin/sales/summary/"),
  getSettings: () => adminRequest("/admin/settings/"),
  updateSettings: (payload) =>
    adminRequest("/admin/settings/", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
