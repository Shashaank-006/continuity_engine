import { getPatient, getPatients } from "../api/patientApi";

/**
 * Resolves an existing patient record using either a numeric patient ID
 * (GET /api/patients/{patient_id}) or an exact patient_reference match
 * from GET /api/patients/.
 */
export async function findPatientByIdOrReference(query) {
  const trimmed = (query || "").trim();
  if (!trimmed) {
    throw new Error("Enter a Patient ID or Patient Reference.");
  }

  if (/^\d+$/.test(trimmed)) {
    try {
      const patient = await getPatient(Number(trimmed));
      return patient;
    } catch (err) {
      if (err?.response?.status !== 404) {
        throw err;
      }
    }
  }

  const allPatients = await getPatients();
  const normalized = trimmed.toLowerCase();
  const matched = allPatients.find(
    (p) => (p.patient_reference || "").trim().toLowerCase() === normalized
  );

  if (!matched) {
    throw new Error(
      `No patient found matching ID or reference "${trimmed}".`
    );
  }

  return matched;
}
