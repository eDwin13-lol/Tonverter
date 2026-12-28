import type { DriveVideoFile } from './googlePicker';

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,}$/;
const ALLOWED_HOSTS = new Set([
  'drive.google.com',
  'www.drive.google.com',
  'docs.google.com',
  'www.docs.google.com',
]);

/**
 * Extracts a Google Drive file ID from common share/view/download URLs.
 * Returns `null` if the input is not a recognized Google Drive file link.
 */
export function extractDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) return null;

  // Format: /file/d/<FILE_ID>/...
  const filePathMatch = url.pathname.match(/\/file\/d\/([^/]+)/);
  if (filePathMatch?.[1] && DRIVE_FILE_ID_REGEX.test(filePathMatch[1])) {
    return filePathMatch[1];
  }

  // Format: /open?id=<FILE_ID> or /uc?id=<FILE_ID>&export=download
  const idParam = url.searchParams.get('id');
  if (idParam && DRIVE_FILE_ID_REGEX.test(idParam)) {
    return idParam;
  }

  return null;
}

/**
 * Fetches metadata for a publicly shared ("Anyone with the link") Google Drive
 * file using a Drive v3 API key (no OAuth scope required).
 */
export async function fetchPublicDriveFileMetadata(
  fileId: string,
  apiKey: string,
): Promise<DriveVideoFile> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Google API Key is required to load public Drive links. Configure it in Settings.');
  }

  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId,
  )}?fields=id,name,mimeType,size,webViewLink&supportsAllDrives=true&key=${encodeURIComponent(
    trimmedKey,
  )}`;

  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 403 || res.status === 404) {
      throw new Error(
        'Cannot access this Drive link. Make sure it is shared as "Anyone with the link" (Viewer), or use Google Picker instead.',
      );
    }
    const errText = await safeReadText(res);
    throw new Error(
      `Failed to fetch Drive file info (${res.status}): ${errText || res.statusText}`,
    );
  }

  const data = (await res.json()) as {
    id: string;
    name: string;
    mimeType?: string;
    size?: string;
    webViewLink?: string;
  };

  if (data.mimeType?.startsWith('application/vnd.google-apps.')) {
    throw new Error(
      'This link points to a Google Workspace item or folder, not a video file.',
    );
  }

  return {
    id: data.id,
    name: data.name,
    mimeType: data.mimeType ?? 'video/mp4',
    sizeBytes: data.size ? Number(data.size) : 0,
    webViewLink: data.webViewLink,
    isPublicLink: true,
  };
}

async function safeReadText(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return '';
  }
}
