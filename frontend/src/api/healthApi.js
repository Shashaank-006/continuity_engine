import apiClient from "./apiClient";

export async function checkHealth() {
  const response = await apiClient.get("/health", { timeout: 5000 });
  return response.data;
}

export async function checkDbHealth() {
  const response = await apiClient.get("/health/db", { timeout: 5000 });
  return response.data;
}
