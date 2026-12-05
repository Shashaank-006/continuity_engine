import apiClient from "./apiClient";

export async function getPatientFacts(patientId) {
  const response = await apiClient.get(`/api/patients/${patientId}/facts`);
  return response.data;
}

export async function verifyFact(factId, { verification_status, review_note }) {
  const payload = {
    verification_status,
    review_note: review_note?.trim() ? review_note.trim() : null,
  };
  const response = await apiClient.patch(`/api/facts/${factId}/verify`, payload);
  return response.data;
}

export async function correctFact(factId, payload) {
  try {
    const response = await apiClient.patch(
      `/api/facts/${factId}/correct`,
      payload
    );
    return response.data;
  } catch (error) {
    // Surface clear diagnostic if the backend route decorator bug routes /correct to verify_fact
    const detail = error?.response?.data?.detail;
    if (
      error?.response?.status === 422 &&
      Array.isArray(detail) &&
      detail.some(
        (d) =>
          Array.isArray(d.loc) && d.loc.includes("verification_status")
      )
    ) {
      error.friendlyMessage =
        "Correction could not be completed: the backend currently routes PATCH /api/facts/{fact_id}/correct to verify_fact instead of correct_fact (backend route decorator issue in clinical_facts.py).";
    }
    throw error;
  }
}
