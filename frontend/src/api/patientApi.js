import apiClient from "./apiClient";

export async function getPatients() {
  const response = await apiClient.get("/api/patients/");
  return response.data;
}

export async function getPatient(patientId) {
  const response = await apiClient.get(`/api/patients/${patientId}`);
  return response.data;
}

export function generateUniquePatientReference() {
  const now = new Date();
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");

  const randomPart =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();

  return `CE-${datePart}-${randomPart}`;
}

export async function createPatient(payload) {
  const displayName = payload.display_name.trim();
  const explicitRef = payload.patient_reference?.trim();
  const preferredLanguage = payload.preferred_language || undefined;

  if (explicitRef) {
    const response = await apiClient.post("/api/patients/", {
      patient_reference: explicitRef,
      display_name: displayName,
      ...(preferredLanguage ? { preferred_language: preferredLanguage } : {}),
    });
    return response.data;
  }

  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const generatedRef = generateUniquePatientReference();
    try {
      const response = await apiClient.post("/api/patients/", {
        patient_reference: generatedRef,
        display_name: displayName,
        ...(preferredLanguage ? { preferred_language: preferredLanguage } : {}),
      });
      return response.data;
    } catch (err) {
      lastError = err;
      if (err?.response?.status !== 409) {
        throw err;
      }
    }
  }
  throw lastError;
}

export async function updatePatient(patientId, payload) {
  const body = {
    display_name: payload.display_name.trim(),
  };
  if (payload.preferred_language) {
    body.preferred_language = payload.preferred_language;
  }
  const response = await apiClient.put(`/api/patients/${patientId}`, body);
  return response.data;
}

export async function updatePatientLanguagePreference(
  patientId,
  preferredLanguage
) {
  const response = await apiClient.patch(
    `/api/patients/${patientId}/preferred-language`,
    { preferred_language: preferredLanguage }
  );
  return response.data;
}

export async function deletePatient(patientId) {
  const response = await apiClient.delete(`/api/patients/${patientId}`);
  return response.data;
}
