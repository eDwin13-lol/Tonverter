export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export interface AuthSession {
  accessToken: string;
  expiresAt: number;
}

interface TokenClientResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenClientResponse) => void;
            error_callback?: (error: { type: string; message?: string }) => void;
          }) => TokenClient;
          revoke: (token: string, done?: () => void) => void;
        };
      };
    };
    gapi?: {
      load: (api: string, callback: () => void) => void;
      picker?: unknown;
    };
  }
}

const loadedScripts = new Map<string, Promise<void>>();

function loadExternalScript(src: string): Promise<void> {
  const existing = loadedScripts.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loadedScripts.delete(src);
      reject(new Error(`Failed to load Google script: ${src}`));
    };
    document.head.appendChild(script);
  });

  loadedScripts.set(src, promise);
  return promise;
}

export async function ensureGoogleIdentityLoaded(): Promise<void> {
  await loadExternalScript('https://accounts.google.com/gsi/client');
  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google Identity Services failed to initialize.');
  }
}

export async function ensureGooglePickerLoaded(): Promise<void> {
  await loadExternalScript('https://apis.google.com/js/api.js');
  if (!window.gapi) {
    throw new Error('Google API loader (gapi) failed to initialize.');
  }
  if (!window.gapi.picker) {
    await new Promise<void>((resolve) => {
      window.gapi!.load('picker', () => resolve());
    });
  }
}

export async function requestDriveAccessToken(
  clientId: string,
  prompt: '' | 'consent' = '',
): Promise<AuthSession> {
  if (!clientId) {
    throw new Error('Google OAuth Client ID is required. Configure it in Settings or .env.local.');
  }
  await ensureGoogleIdentityLoaded();

  return new Promise<AuthSession>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description || response.error || 'Google authentication failed.',
            ),
          );
          return;
        }
        const expiresInMs = (response.expires_in ?? 3600) * 1000;
        resolve({
          accessToken: response.access_token,
          // Subtract 60s safety margin before actual expiry
          expiresAt: Date.now() + expiresInMs - 60_000,
        });
      },
      error_callback: (err) => {
        reject(new Error(err.message || `OAuth popup error: ${err.type}`));
      },
    });

    client.requestAccessToken({ prompt });
  });
}

export function isSessionValid(session: AuthSession | null): session is AuthSession {
  return Boolean(session && session.accessToken && Date.now() < session.expiresAt);
}

export async function revokeDriveAccessToken(token: string): Promise<void> {
  if (!token || !window.google?.accounts?.oauth2) return;
  await new Promise<void>((resolve) => {
    window.google!.accounts.oauth2.revoke(token, () => resolve());
  });
}
