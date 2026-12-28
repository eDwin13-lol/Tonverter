import type { GoogleCredentials } from './credentials';
import { ensureGooglePickerLoaded } from './googleAuth';

export interface DriveVideoFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  parents?: string[];
  webViewLink?: string;
  /** True when added from a pasted public link and fetched via API key instead of OAuth. */
  isPublicLink?: boolean;
}

interface PickerDoc {
  id: string;
  name: string;
  mimeType?: string;
  sizeBytes?: number;
}

interface PickerResponse {
  action: string;
  docs?: PickerDoc[];
}

const VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-matroska',
  'video/webm',
  'video/x-msvideo',
  'video/x-flv',
  'video/x-ms-wmv',
  'video/mpeg',
  'video/ogg',
  'video/3gpp',
].join(',');

/**
 * Opens Google Picker in multi-select mode filtered to video files, then
 * fetches each picked file's `parents` metadata so converted outputs can be
 * uploaded back into the exact same folder.
 */
export async function pickDriveVideos(
  accessToken: string,
  credentials: GoogleCredentials,
): Promise<DriveVideoFile[]> {
  if (!credentials.apiKey) {
    throw new Error('Google API Key is required for Google Picker. Configure it in Settings.');
  }

  await ensureGooglePickerLoaded();

  const googleGlobal = (window as unknown as {
    google: {
      picker: {
        PickerBuilder: new () => {
          setOAuthToken: (token: string) => unknown;
          setDeveloperKey: (key: string) => unknown;
          setAppId: (id: string) => unknown;
          addView: (view: unknown) => unknown;
          enableFeature: (feature: unknown) => unknown;
          setCallback: (cb: (data: PickerResponse) => void) => unknown;
          setTitle: (title: string) => unknown;
          build: () => { setVisible: (visible: boolean) => void };
        };
        DocsView: new (viewId?: unknown) => {
          setMimeTypes: (mimes: string) => unknown;
          setIncludeFolders: (include: boolean) => unknown;
        };
        ViewId: { VIDEOS: unknown; DOCS_VIDEOS: unknown; DOCS: unknown };
        Feature: { MULTISELECT_ENABLED: unknown };
        Action: { PICKED: string; CANCEL: string };
      };
    };
  }).google;

  const pickedDocs = await new Promise<PickerDoc[]>((resolve) => {
    const pickerApi = googleGlobal.picker;
    const docsView = new pickerApi.DocsView(pickerApi.ViewId.DOCS);
    docsView.setMimeTypes(VIDEO_MIME_TYPES);
    docsView.setIncludeFolders(true);

    const builder = new pickerApi.PickerBuilder();
    builder.setTitle('Select videos from Google Drive');
    builder.setOAuthToken(accessToken);
    builder.setDeveloperKey(credentials.apiKey);
    if (credentials.appId) {
      builder.setAppId(credentials.appId);
    }
    builder.addView(docsView);
    builder.enableFeature(pickerApi.Feature.MULTISELECT_ENABLED);
    builder.setCallback((data: PickerResponse) => {
      if (data.action === pickerApi.Action.PICKED && data.docs) {
        resolve(data.docs);
      } else if (data.action === pickerApi.Action.CANCEL) {
        resolve([]);
      }
    });

    const picker = builder.build();
    picker.setVisible(true);
  });

  if (pickedDocs.length === 0) return [];

  // Fetch full metadata (including `parents` and exact `size`) via Drive API v3
  const files = await Promise.all(
    pickedDocs.map((doc) => fetchDriveFileMetadata(doc.id, accessToken, doc)),
  );
  return files;
}

async function fetchDriveFileMetadata(
  fileId: string,
  accessToken: string,
  fallback: PickerDoc,
): Promise<DriveVideoFile> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId,
  )}?fields=id,name,mimeType,size,parents,webViewLink&supportsAllDrives=true`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    return {
      id: fallback.id,
      name: fallback.name,
      mimeType: fallback.mimeType ?? 'video/mp4',
      sizeBytes: fallback.sizeBytes ?? 0,
    };
  }

  const data = (await res.json()) as {
    id: string;
    name: string;
    mimeType?: string;
    size?: string;
    parents?: string[];
    webViewLink?: string;
  };

  return {
    id: data.id,
    name: data.name,
    mimeType: data.mimeType ?? fallback.mimeType ?? 'video/mp4',
    sizeBytes: data.size ? Number(data.size) : fallback.sizeBytes ?? 0,
    parents: data.parents,
    webViewLink: data.webViewLink,
  };
}
