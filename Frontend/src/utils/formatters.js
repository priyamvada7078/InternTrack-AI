export function pluralize(count, singular, plural) {
  const num = Number(count) || 0;
  return `${num} ${num === 1 ? singular : plural || `${singular}s`}`;
}

export function getCompanyName(company) {
  if (!company) return "Company";
  if (typeof company === "object") return company.name || "Company";
  return String(company);
}

export function normalizeStatus(status) {
  if (!status || typeof status !== "string") return "Applied";
  const trimmed = status.trim();
  if (trimmed === "Interviewing") return "Interview";
  return trimmed;
}

export function formatDateInput(dateValue) {
  if (!dateValue) return "";
  if (typeof dateValue === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim())) {
    return dateValue.trim();
  }
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateValue, fallback = "Recent") {
  if (!dateValue) return fallback;
  if (typeof dateValue === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim())) {
    const [year, month, day] = dateValue.trim().split("-").map(Number);
    const localDate = new Date(year, month - 1, day);
    return localDate.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatStipend(stipend) {
  if (stipend === undefined || stipend === null) return "N/A";
  const raw = String(stipend).trim();
  if (!raw || raw === "0") return "N/A";
  // If strictly numeric (e.g., "50000"), format as Indian Rupees for consistency
  if (/^\d+(\.\d+)?$/.test(raw)) {
    const num = Number(raw);
    if (num <= 0) return "N/A";
    return `₹${num.toLocaleString("en-IN")}/mo`;
  }
  return raw;
}
