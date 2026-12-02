import { API_URL } from "./constants";
import { apiErrorMessage } from "./apiError";

const API = API_URL.replace(/\/+$/, "");

function buildHeaders(token: string): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  if (API.includes("ngrok")) {
    headers["ngrok-skip-browser-warning"] = "true";
  }
  return headers;
}

export async function toggleWishlistProject(
  projectId: number,
  token: string,
  action: "toggle" | "remove" = "toggle"
): Promise<{ ok: boolean; is_wishlisted: boolean; wish_count?: number }> {
  const primaryUrl = `${API}/api/project/${projectId}/wishlist`;
  const payload = JSON.stringify({ project_id: projectId, action });
  const headers = buildHeaders(token);

  let res = await fetch(primaryUrl, {
    method: "POST",
    headers,
    body: payload,
  });

  // Fallback to /api/project/wishlist/toggle if proxy/WAF blocks /api/project/<id>/wishlist with 405
  if (res.status === 405) {
    const fallbackUrl = `${API}/api/project/wishlist/toggle`;
    res = await fetch(fallbackUrl, {
      method: "POST",
      headers,
      body: payload,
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
