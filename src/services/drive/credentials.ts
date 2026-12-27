export interface GoogleCredentials {
  clientId: string;
  apiKey: string;
  appId: string;
}

const STORAGE_KEY = 'tonverter.googleCredentials';

/**
 * Returns Google Cloud credentials by combining `.env` defaults with any
 * user-provided overrides stored in `localStorage`.
 */
export function getGoogleCredentials(): GoogleCredentials {
  const envDefaults: GoogleCredentials = {
    clientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '',
    apiKey: (import.meta.env.VITE_GOOGLE_API_KEY as string | undefined)?.trim() ?? '',
    appId: (import.meta.env.VITE_GOOGLE_APP_ID as string | undefined)?.trim() ?? '',
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return envDefaults;
    const saved = JSON.parse(raw) as Partial<GoogleCredentials>;
    return {
      clientId: saved.clientId?.trim() || envDefaults.clientId,
      apiKey: saved.apiKey?.trim() || envDefaults.apiKey,
      appId: saved.appId?.trim() || envDefaults.appId,
    };
  } catch {
    return envDefaults;
  }
}

export function saveGoogleCredentials(creds: GoogleCredentials): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      clientId: creds.clientId.trim(),
      apiKey: creds.apiKey.trim(),
      appId: creds.appId.trim(),
    }),
  );
}

export function clearSavedGoogleCredentials(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasRequiredDriveCredentials(creds: GoogleCredentials): boolean {
  return Boolean(creds.clientId && creds.apiKey);
}
