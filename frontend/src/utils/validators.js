export function isRequired(val) {
  return val !== null && val !== undefined && String(val).trim().length > 0;
}

export function isValidEmail(val) {
  if (!val) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim());
}

export function isValidParticipantCode(val) {
  return /^[A-Za-z0-9_-]+$/.test(String(val || "").trim());
}

export function extractApiErrorMessage(err) {
  if (!err) return "An unexpected error occurred";
  if (err.fieldErrors && typeof err.fieldErrors === "object") {
    const firstKey = Object.keys(err.fieldErrors)[0];
    if (firstKey) {
      return `${firstKey}: ${err.fieldErrors[firstKey]}`;
    }
  }
  return err.message || "Request failed";
}

export function toIsoDateInput(value) {
  if (!value) return "";

  // If already in YYYY-MM-DD format
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  // Handle ISO date-time strings
  if (typeof value === "string" && value.includes("T")) {
    return value.slice(0, 10);
  }

  // Handle Date objects
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
