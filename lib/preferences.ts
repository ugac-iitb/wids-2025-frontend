import { API_URL } from "./constants";
import { apiErrorMessage } from "./apiError";

const API = API_URL.replace(/\/+$/, "");

export interface PreferenceSubmitItem {
  project_id: number;
  sop: string;
  rank?: number;
}

/**
 * Builds request headers without sending ngrok-specific headers in production.
 */
export function buildApiHeaders(
  token?: string | null,
  extraHeaders?: HeadersInit
): HeadersInit {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (API.includes("ngrok")) {
    headers["ngrok-skip-browser-warning"] = "true";
  }
  if (extraHeaders) {
    if (extraHeaders instanceof Headers) {
      extraHeaders.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(extraHeaders)) {
      for (const [key, value] of extraHeaders) {
        headers[key] = value;
      }
    } else {
      Object.assign(headers, extraHeaders);
    }
  }
  return headers;
}

/**
 * Submits final project preferences with an automatic 405 fallback route.
 */
export async function submitPreferences(
  token: string,
  preferences: PreferenceSubmitItem[]
): Promise<{ ok: boolean; submitted: boolean }> {
  const primaryUrl = `${API}/api/project/preferences/submit`;
  const body = JSON.stringify({ preferences });
  const headers = buildApiHeaders(token, { "Content-Type": "application/json" });

  let res = await fetch(primaryUrl, {
    method: "POST",
    headers,
    body,
  });

  // Fallback to /api/project/application/submit if proxy/WAF blocks /preferences/submit with 405
  if (res.status === 405) {
    const fallbackUrl = `${API}/api/project/application/submit`;
    res = await fetch(fallbackUrl, {
      method: "POST",
      headers,
      body,
    });
    if (!res.ok) {
      const details = await res.text();
      throw new Error(apiErrorMessage(res.status, details, fallbackUrl));
    }
    return res.json();
  }

  if (!res.ok) {
    const details = await res.text();
    throw new Error(apiErrorMessage(res.status, details, primaryUrl));
  }

  return res.json();
}
