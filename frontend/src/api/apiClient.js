import axios from "axios";

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(
    /\/+$/,
    ""
  );

export const STANDARD_TIMEOUT_MS = 20000;
export const AI_TIMEOUT_MS = 120000;
export const AUTH_TOKEN_STORAGE_KEY = "continuity_access_token";

export function getStoredAccessToken() {
  return (
    localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) ||
    sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY) ||
    ""
  );
}

export function setStoredAccessToken(token, rememberMe = false) {
  localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  if (token) {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  }
}

export function clearStoredAccessToken() {
  localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: STANDARD_TIMEOUT_MS,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Extracts a clean, human-readable error message from an Axios/FastAPI error.
 */
export function extractApiError(error, fallback = "An unexpected error occurred.") {
  if (!error) return fallback;

  if (error.code === "ECONNABORTED") {
    return "The request timed out while waiting for the server. AI or OCR processing may still be running or took longer than expected.";
  }

  if (!error.response) {
    return `Unable to reach the Continuity Engine API at ${API_BASE_URL}. Ensure the FastAPI backend is running.`;
  }

  const { status, data } = error.response;

  if (data) {
    if (typeof data.detail === "string") {
      return data.detail;
    }

    if (Array.isArray(data.detail) && data.detail.length > 0) {
      return data.detail
        .map((item) => {
          const loc = Array.isArray(item.loc)
            ? item.loc.filter((part) => part !== "body").join(".")
            : "";
          return loc ? `${loc}: ${item.msg}` : item.msg;
        })
        .join("; ");
    }

    if (typeof data.message === "string") {
      return data.message;
    }
  }

  return `Request failed with status ${status}.`;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    error.friendlyMessage = extractApiError(error);
    return Promise.reject(error);
  }
);

export default apiClient;
