export interface TransferProgress {
  loadedBytes: number;
  totalBytes: number;
  percent: number;
}

export interface UploadedDriveFile {
  id: string;
  name: string;
  webViewLink?: string;
}

const UPLOAD_CHUNK_SIZE = 8 * 1024 * 1024; // 8 MiB chunks (multiple of 256 KiB required by Drive)

/**
 * Streams a file from Google Drive via `alt=media` using an OAuth access token
 * and reports byte-level progress.
 */
export async function downloadDriveFile(
  fileId: string,
  fileName: string,
  mimeType: string,
  accessToken: string,
  expectedSizeBytes: number,
  onProgress?: (progress: TransferProgress) => void,
  signal?: AbortSignal,
): Promise<File> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId,
  )}?alt=media&supportsAllDrives=true`;

  return streamDriveDownload(
    url,
    { Authorization: `Bearer ${accessToken}` },
    fileName,
    mimeType,
    expectedSizeBytes,
    onProgress,
    signal,
  );
}

/**
 * Streams a publicly shared ("Anyone with the link") file from Google Drive
 * via `alt=media&key=API_KEY` without requiring OAuth.
 */
export async function downloadPublicDriveFile(
  fileId: string,
  fileName: string,
  mimeType: string,
  apiKey: string,
  expectedSizeBytes: number,
  onProgress?: (progress: TransferProgress) => void,
  signal?: AbortSignal,
): Promise<File> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId,
  )}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(apiKey.trim())}`;

  return streamDriveDownload(
    url,
    undefined,
    fileName,
    mimeType,
    expectedSizeBytes,
    onProgress,
    signal,
  );
}

async function streamDriveDownload(
  url: string,
  headers: HeadersInit | undefined,
  fileName: string,
  mimeType: string,
  expectedSizeBytes: number,
  onProgress?: (progress: TransferProgress) => void,
  signal?: AbortSignal,
): Promise<File> {
  const response = await fetch(url, {
    headers,
    signal,
  });

  if (!response.ok) {
    const errText = await safeReadText(response);
    throw new Error(`Drive download failed (${response.status}): ${errText || response.statusText}`);
  }

  const contentLengthHeader = response.headers.get('Content-Length');
  const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : expectedSizeBytes;

  if (!response.body) {
    const blob = await response.blob();
    onProgress?.({ loadedBytes: blob.size, totalBytes: blob.size, percent: 100 });
    return new File([blob], fileName, { type: mimeType || blob.type });
  }

  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let loadedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loadedBytes += value.byteLength;
      const effectiveTotal = totalBytes > 0 ? totalBytes : loadedBytes;
      const percent = Math.min(100, Math.round((loadedBytes / effectiveTotal) * 100));
      onProgress?.({ loadedBytes, totalBytes: effectiveTotal, percent });
    }
  }

  const blob = new Blob(chunks, { type: mimeType || 'application/octet-stream' });
  onProgress?.({ loadedBytes: blob.size, totalBytes: blob.size, percent: 100 });
  return new File([blob], fileName, { type: blob.type });
}

/**
 * Uploads a converted Blob to Google Drive using a resumable upload session,
 * placing it in the same parent folder(s) as the original file.
 */
export async function uploadDriveFileResumable(
  blob: Blob,
  outputFileName: string,
  targetMimeType: string,
  parentIds: string[] | undefined,
  accessToken: string,
  onProgress?: (progress: TransferProgress) => void,
  signal?: AbortSignal,
): Promise<UploadedDriveFile> {
  const initUrl =
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,webViewLink';

  const initRes = await fetch(initUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': targetMimeType,
      'X-Upload-Content-Length': String(blob.size),
    },
    body: JSON.stringify({
      name: outputFileName,
      parents: parentIds && parentIds.length > 0 ? parentIds : undefined,
    }),
    signal,
  });

  if (!initRes.ok) {
    const errText = await safeReadText(initRes);
    throw new Error(
      `Failed to initiate Drive upload (${initRes.status}): ${errText || initRes.statusText}`,
    );
  }

  const sessionUri = initRes.headers.get('Location');
  if (!sessionUri) {
    throw new Error('Google Drive did not return a resumable upload Location URL.');
  }

  const totalBytes = blob.size;
  if (totalBytes === 0) {
    throw new Error('Cannot upload an empty converted file.');
  }

  let offset = 0;
  let lastResponse: Response | null = null;

  while (offset < totalBytes) {
    const end = Math.min(offset + UPLOAD_CHUNK_SIZE, totalBytes);
    const chunk = blob.slice(offset, end);

    const chunkRes = await fetch(sessionUri, {
      method: 'PUT',
      headers: {
        'Content-Length': String(chunk.size),
        'Content-Range': `bytes ${offset}-${end - 1}/${totalBytes}`,
      },
      body: chunk,
      signal,
    });

    // 308 Resume Incomplete means chunk accepted and more chunks follow
    if (chunkRes.status !== 308 && !chunkRes.ok) {
      const errText = await safeReadText(chunkRes);
      throw new Error(
        `Drive chunk upload failed (${chunkRes.status}): ${errText || chunkRes.statusText}`,
      );
    }

    offset = end;
    onProgress?.({
      loadedBytes: offset,
      totalBytes,
      percent: Math.min(100, Math.round((offset / totalBytes) * 100)),
    });

    if (chunkRes.ok) {
      lastResponse = chunkRes;
    }
  }

  if (!lastResponse) {
    throw new Error('Drive upload completed without a final metadata response.');
  }

  const uploaded = (await lastResponse.json()) as UploadedDriveFile;
  return uploaded;
}

async function safeReadText(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return '';
  }
}
