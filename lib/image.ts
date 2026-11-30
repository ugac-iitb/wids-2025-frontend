/**
 * Helper to parse Google Drive links and generate direct image preview URLs.
 */

export function extractDriveFileId(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Match /file/d/<id>
  const fileDMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileDMatch) return fileDMatch[1];

  // Match id=<id>
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch) return idParamMatch[1];

  // Match /d/<id>
  const dMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (dMatch) return dMatch[1];

  return null;
}

export function getDriveThumbnailUrl(url?: string | null, size: number = 1000): string | null {
  const fileId = extractDriveFileId(url);
  if (fileId) {
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${size}`;
  }
  return null;
}

export function getProjectImageUrl(
  project?: {
    project_image?: string | null;
    project_image_drive_link?: string | null;
    image?: string | null;
    id?: number;
  } | null,
  fallback: string = "/WiDS/images/placeholder.png"
): string {
  if (!project) return fallback;

  const rawUrl = project.project_image_drive_link || project.project_image || project.image;
  if (!rawUrl || typeof rawUrl !== "string") {
    return fallback;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  // If it's a Google Drive link, convert to thumbnail
  const driveThumb = getDriveThumbnailUrl(trimmed);
  if (driveThumb) return driveThumb;

  // If it's another http/https URL or relative path
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed;
  }

  return fallback;
}
