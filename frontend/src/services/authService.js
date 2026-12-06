import apiClient from "../api/apiClient";

export const ACCOUNT_TYPES = {
  ADMIN: "admin",
  PATIENT: "patient",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mapBackendRole(backendRole) {
  if (backendRole === "hospital_admin") return ACCOUNT_TYPES.ADMIN;
  if (backendRole === "patient") return ACCOUNT_TYPES.PATIENT;
  return null;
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
 * Authenticates a Hospital Admin or Patient against POST /api/auth/login.
 */
export async function mockLogin({
  role,
  email,
  password,
  rememberMe = false,
}) {
  const errors = validateLoginForm({ role, email, password });
  if (Object.keys(errors).length > 0) {
    const err = new Error("Please fix the validation errors before continuing.");
    err.validationErrors = errors;
    throw err;
  }

  const response = await apiClient.post("/api/auth/login", {
    email: email.trim(),
    password,
  });

  const { access_token: accessToken, user } = response.data;
  const resolvedRole = mapBackendRole(user?.role);

  if (resolvedRole && role && resolvedRole !== role) {
    const expectedLabel =
      resolvedRole === ACCOUNT_TYPES.ADMIN ? "Hospital Admin" : "Patient";
    throw new Error(
      `This account is registered as a ${expectedLabel}. Please select ${expectedLabel} above to sign in.`
    );
  }

  return {
    role: resolvedRole || role,
    email: user?.email || email.trim(),
    fullName: user?.full_name || "",
    rememberMe: Boolean(rememberMe),
    accessToken,
    user,
    patientId: user?.patient_id ?? null,
    isDemoSession: false,
  };
}

/**
 * Registers a Hospital + Admin or Patient account via the FastAPI backend.
 */
export async function mockSignup({ role, values }) {
  const errors = validateSignupForm({ role, values });
  if (Object.keys(errors).length > 0) {
    const err = new Error("Please fix the validation errors before submitting.");
    err.validationErrors = errors;
    throw err;
  }

  if (role === ACCOUNT_TYPES.PATIENT) {
    const response = await apiClient.post("/api/auth/register-patient", {
      full_name: values.fullName.trim(),
      email: values.email.trim(),
      password: values.password,
      patient_reference: values.patientReference?.trim() || null,
    });

    const { access_token: accessToken, user } = response.data;
    let patientRecord = null;
    if (user?.patient_id && accessToken) {
      const patientResp = await apiClient.get(
        `/api/patients/${user.patient_id}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      patientRecord = patientResp.data;
    }

    return {
      role,
      fullName: user?.full_name || values.fullName.trim(),
      email: user?.email || values.email.trim(),
      hospitalName: null,
      designation: null,
      patientIdentifier: patientRecord?.patient_reference || null,
      patientId: user?.patient_id ?? null,
      patientRecordCreated: Boolean(user?.patient_id),
      accessToken,
      user,
      isDemo: false,
    };
  }

  const response = await apiClient.post("/api/auth/register-hospital", {
    hospital_name: values.hospitalName.trim(),
    hospital_email: (values.hospitalEmail || values.email).trim(),
    hospital_address: values.hospitalAddress?.trim() || null,
    hospital_phone: values.contactNumber?.trim() || null,
    admin_full_name: values.fullName.trim(),
    admin_email: values.email.trim(),
    password: values.password,
  });

  const { access_token: accessToken, user } = response.data;

  return {
    role,
    fullName: user?.full_name || values.fullName.trim(),
    email: user?.email || values.email.trim(),
    hospitalName: values.hospitalName.trim(),
    designation: values.designation?.trim() || null,
    patientIdentifier: null,
    patientId: null,
    patientRecordCreated: false,
    accessToken,
    user,
    isDemo: false,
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
