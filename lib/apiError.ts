import { authEvents } from "@/app/utils/authEvent";

export function apiErrorMessage(status: number, responseText: string, url?: string) {
  let payload: { detail?: unknown; error?: unknown } | null = null;
  try {
    payload = JSON.parse(responseText);
  } catch {
    // Keep the response body in the diagnostic below when it is not JSON.
  }

  const expired = status === 401 || (status === 403 && payload?.detail === "token_expired");
  if (expired) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("token_type");
    localStorage.removeItem("user");
    authEvents.trigger();
    return "Your IITB login session has expired. Please sign in again.";
  }

  const locked = status === 409 && payload?.error === "application_locked";
  if (locked) {
    return "Your application has already been submitted and is locked. Wishlist changes are no longer allowed.";
  }

  const context = url ? ` for ${url}` : "";
  return `The server returned ${status}${context}. ${responseText.slice(0, 240)}`;
}
