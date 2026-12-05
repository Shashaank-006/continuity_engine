import apiClient, { AI_TIMEOUT_MS } from "./apiClient";

export async function getCrossDocumentReview(patientId) {
  const response = await apiClient.get(
    `/api/patients/${patientId}/cross-document-review`,
    { timeout: AI_TIMEOUT_MS }
  );
  return response.data;
}

export async function getAIComparison(patientId) {
  const response = await apiClient.get(
    `/api/patients/${patientId}/ai-comparison`,
    { timeout: AI_TIMEOUT_MS }
  );
  return response.data;
}

export async function getPatientBriefing(patientId) {
  const response = await apiClient.get(
    `/api/patients/${patientId}/briefing`,
    { timeout: AI_TIMEOUT_MS }
  );
  return response.data;
}
