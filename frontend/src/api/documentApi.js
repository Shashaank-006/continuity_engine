import apiClient, { AI_TIMEOUT_MS } from "./apiClient";

export async function getPatientDocuments(patientId) {
  const response = await apiClient.get(`/api/patients/${patientId}/documents/`);
  return response.data;
}

export async function getDocument(documentId) {
  const response = await apiClient.get(`/api/documents/${documentId}`);
  return response.data;
}

export async function uploadDocument(patientId, file, onUploadProgress) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient.post(
    `/api/patients/${patientId}/documents/`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: AI_TIMEOUT_MS,
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onUploadProgress(percent);
        }
      },
    }
  );

  return response.data;
}

export async function deleteDocument(documentId) {
  const response = await apiClient.delete(`/api/documents/${documentId}`);
  return response.data;
}

export async function extractDocumentText(documentId) {
  const response = await apiClient.post(
    `/api/documents/${documentId}/extract`,
    null,
    { timeout: AI_TIMEOUT_MS }
  );
  return response.data;
}

export async function getExtractedText(documentId) {
  const response = await apiClient.get(
    `/api/documents/${documentId}/extracted-text`
  );
  return response.data;
}

export async function extractClinicalFacts(documentId) {
  const response = await apiClient.post(
    `/api/documents/${documentId}/extract-facts`,
    null,
    { timeout: AI_TIMEOUT_MS }
  );
  return response.data;
}

export async function explainPrescription(patientId, documentId, language) {
  const payload = language ? { language } : {};
  const response = await apiClient.post(
    `/api/patients/${patientId}/documents/${documentId}/explanation`,
    payload,
    { timeout: AI_TIMEOUT_MS }
  );
  return response.data;
}
