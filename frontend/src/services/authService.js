import { findPatientByIdOrReference } from "../utils/patientLookup";
import {
  createPatient,
  generateUniquePatientReference,
} from "../api/patientApi";

export const ACCOUNT_TYPES = {
  ADMIN: "admin",
  PATIENT: "patient",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function validateEmail(email) {
  const trimmed = (email || "").trim();
  if (!trimmed) {
    return "Email address is required.";
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Enter a valid email address (e.g., name@example.com).";
  }
  return "";
}

export function validatePassword(password, { isSignup = false } = {}) {
  const raw = password || "";
  if (!raw.trim()) {
    return "Password is required.";
  }
  if (isSignup) {
    if (raw.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
      return "Password must include at least one letter and one number.";
    }
  }
  return "";
}

export function validateLoginForm({ role, email, password }) {
  const errors = {};

  if (role !== ACCOUNT_TYPES.ADMIN && role !== ACCOUNT_TYPES.PATIENT) {
    errors.role = "Please select an account type.";
  }

  const emailErr = validateEmail(email);
  if (emailErr) errors.email = emailErr;

  const passwordErr = validatePassword(password, { isSignup: false });
  if (passwordErr) errors.password = passwordErr;

  return errors;
}

export function validateSignupForm({ role, values }) {
  const errors = {};

  if (role !== ACCOUNT_TYPES.ADMIN && role !== ACCOUNT_TYPES.PATIENT) {
    errors.role = "Please select an account type.";
  }

  if (!(values.fullName || "").trim() || values.fullName.trim().length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  }

  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;

  if (role === ACCOUNT_TYPES.ADMIN) {
    if (
      !(values.hospitalName || "").trim() ||
      values.hospitalName.trim().length < 2
    ) {
      errors.hospitalName = "Hospital name must be at least 2 characters.";
    }

    if (
      (values.contactNumber || "").trim() &&
      !PHONE_REGEX.test(values.contactNumber.trim())
    ) {
      errors.contactNumber = "Enter a valid contact number.";
    }
  }

  const passwordErr = validatePassword(values.password, { isSignup: true });
  if (passwordErr) errors.password = passwordErr;

  if (!(values.confirmPassword || "")) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

/**
 * TEMPORARY MOCK LOGIN — frontend demonstration only.
 * Replace with a backend POST /api/auth/login call once authentication is built.
 * Never persists raw passwords in browser storage.
 */
export async function mockLogin({
  role,
  email,
  password,
  rememberMe = false,
  patientIdentifier = "",
}) {
  const errors = validateLoginForm({ role, email, password });
  if (Object.keys(errors).length > 0) {
    const err = new Error("Please fix the validation errors before continuing.");
    err.validationErrors = errors;
    throw err;
  }

  await delay(350);

  let resolvedPatient = null;
  if (role === ACCOUNT_TYPES.PATIENT && patientIdentifier.trim()) {
    resolvedPatient = await findPatientByIdOrReference(patientIdentifier.trim());
  }

  return {
    role,
    email: email.trim(),
    rememberMe: Boolean(rememberMe),
    patient: resolvedPatient,
    isDemoSession: true,
  };
}

/**
 * TEMPORARY MOCK SIGNUP — frontend demonstration only.
 * Replace with a backend POST /api/auth/register call once authentication is built.
 * Does NOT create an actual user or medical patient record in PostgreSQL.
 */
export async function mockSignup({ role, values }) {
  const errors = validateSignupForm({ role, values });
  if (Object.keys(errors).length > 0) {
    const err = new Error("Please fix the validation errors before submitting.");
    err.validationErrors = errors;
    throw err;
  }

  await delay(300);

  let generatedIdentifier = null;
  let createdPatientRecord = null;

  if (role === ACCOUNT_TYPES.PATIENT) {
    try {
      createdPatientRecord = await createPatient({
        display_name: values.fullName.trim(),
      });
      generatedIdentifier = createdPatientRecord.patient_reference;
    } catch {
      generatedIdentifier = generateUniquePatientReference();
    }
  } else {
    generatedIdentifier = generateUniquePatientReference().replace("CE-", "ADM-");
  }

  return {
    role,
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    hospitalName:
      role === ACCOUNT_TYPES.ADMIN ? values.hospitalName.trim() : null,
    designation:
      role === ACCOUNT_TYPES.ADMIN && values.designation?.trim()
        ? values.designation.trim()
        : null,
    patientIdentifier: generatedIdentifier,
    patientId: createdPatientRecord?.id ?? null,
    patientRecordCreated: Boolean(createdPatientRecord),
    isDemo: true,
  };
}

/**
 * TEMPORARY MOCK PASSWORD RECOVERY — frontend placeholder only.
 * Replace with a backend password recovery endpoint when available.
 */
export async function mockForgotPassword({ email }) {
  const emailErr = validateEmail(email);
  if (emailErr) {
    const err = new Error(emailErr);
    err.validationErrors = { email: emailErr };
    throw err;
  }

  await delay(250);

  return {
    email: email.trim(),
    message:
      "Password recovery is not active yet because backend authentication has not been integrated. Contact your system administrator or retry once backend recovery endpoints are available.",
  };
}
