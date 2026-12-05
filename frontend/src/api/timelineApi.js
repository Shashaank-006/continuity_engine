import apiClient from "./apiClient";

export async function getPatientTimeline(patientId, includeUnverified = false) {
  const response = await apiClient.get(
    `/api/patients/${patientId}/timeline`,
    {
      params: {
        include_unverified: Boolean(includeUnverified),
      },
    }
  );
  return response.data;
}
