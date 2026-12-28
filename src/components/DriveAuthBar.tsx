import { useEffect, useRef, useState } from 'react';
import { BookOpen, Cloud, LogOut, Settings, CheckCircle2, AlertCircle } from 'lucide-react';
import { TutorialModal } from './TutorialModal';
import {
  clearSavedGoogleCredentials,
  hasRequiredDriveCredentials,
  saveGoogleCredentials,
  type GoogleCredentials,
} from '../services/drive/credentials';

interface DriveAuthBarProps {
  isConnected: boolean;
  isConnecting: boolean;
  authError: string | null;
  credentials: GoogleCredentials;
  onConnect: () => void;
  onDisconnect: () => void;
  onCredentialsChange: (creds: GoogleCredentials) => void;
}

export function DriveAuthBar({
  isConnected,
  isConnecting,
  authError,
  credentials,
  onConnect,
  onDisconnect,
  onCredentialsChange,
}: DriveAuthBarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tutorialDialogRef = useRef<HTMLDialogElement>(null);
  const [formState, setFormState] = useState<GoogleCredentials>(credentials);

  useEffect(() => {
    setFormState(credentials);
  }, [credentials]);

  const openTutorial = () => {
    tutorialDialogRef.current?.showModal();
  };

  const openSettings = () => {
    setFormState(credentials);
    dialogRef.current?.showModal();
  };

  const closeSettings = () => {
    dialogRef.current?.close();
  };

  // Fallback light-dismiss for browsers without <dialog closedby="any">
  const pressedOutsideRef = useRef(false);
  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveGoogleCredentials(formState);
    onCredentialsChange({
      clientId: formState.clientId.trim(),
      apiKey: formState.apiKey.trim(),
      appId: formState.appId.trim(),
    });
    closeSettings();
  };

  const handleReset = () => {
    clearSavedGoogleCredentials();
    const envCreds: GoogleCredentials = {
      clientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '',
      apiKey: (import.meta.env.VITE_GOOGLE_API_KEY as string | undefined)?.trim() ?? '',
      appId: (import.meta.env.VITE_GOOGLE_APP_ID as string | undefined)?.trim() ?? '',
    };
    setFormState(envCreds);
    onCredentialsChange(envCreds);
  };

  const configured = hasRequiredDriveCredentials(credentials);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-100">Tonverter</h1>
            <p className="text-xs text-zinc-400">
              High-speed in-browser video converter for Google Drive
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {authError && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs text-red-400 ring-1 ring-red-500/20">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {authError}
            </span>
          )}

          <button
            type="button"
            onClick={openTutorial}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold tracking-wide text-zinc-200 transition hover:bg-zinc-800 hover:text-white"
          >
            <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
            TUTORIAL
          </button>

          {isConnected ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 ring-1 ring-emerald-500/25">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Google Drive Connected
              </span>
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Disconnect
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={configured ? onConnect : openSettings}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Cloud className="h-4 w-4" />
              {isConnecting
                ? 'Connecting…'
                : configured
                  ? 'Connect Google Drive'
                  : 'Configure Drive Keys'}
            </button>
          )}

          <button
            type="button"
            onClick={openSettings}
            aria-label="Google Drive API Settings"
            title="Google Drive API Settings"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      <dialog
        ref={dialogRef}
        aria-labelledby="drive-settings-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onPointerDown={(e) => {
          if (dialogRef.current) {
            pressedOutsideRef.current = isOutsideDialog(e, dialogRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (
            dialogRef.current &&
            pressedOutsideRef.current &&
            isOutsideDialog(e, dialogRef.current)
          ) {
            closeSettings();
          }
          pressedOutsideRef.current = false;
        }}
        className="m-auto w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-zinc-100 shadow-2xl"
      >
        <h1 id="drive-settings-title" className="text-base font-semibold text-zinc-100">
          Google Drive Credentials
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          Saved in <code className="rounded bg-zinc-800 px-1 py-0.5">localStorage</code> and
          merged with <code className="rounded bg-zinc-800 px-1 py-0.5">.env.local</code> defaults.
          Requires Drive API &amp; Picker API enabled in Google Cloud.
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="g-client-id" className="block text-xs font-medium text-zinc-300">
              OAuth 2.0 Client ID
            </label>
            <input
              id="g-client-id"
              type="text"
              autoFocus
              value={formState.clientId}
              onChange={(e) => setFormState((s) => ({ ...s, clientId: e.target.value }))}
              placeholder="1234567890-abc.apps.googleusercontent.com"
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="g-api-key" className="block text-xs font-medium text-zinc-300">
              Google Picker API Key
            </label>
            <input
              id="g-api-key"
              type="text"
              value={formState.apiKey}
              onChange={(e) => setFormState((s) => ({ ...s, apiKey: e.target.value }))}
              placeholder="AIzaSy..."
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="g-app-id" className="block text-xs font-medium text-zinc-300">
              Google Cloud Project Number (App ID, optional)
            </label>
            <input
              id="g-app-id"
              type="text"
              value={formState.appId}
              onChange={(e) => setFormState((s) => ({ ...s, appId: e.target.value }))}
              placeholder="123456789012"
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-zinc-400 underline-offset-2 hover:text-zinc-200 hover:underline"
            >
              Reset to .env
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeSettings}
                className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Save Credentials
              </button>
            </div>
          </div>
        </form>
      </dialog>

      <TutorialModal dialogRef={tutorialDialogRef} onOpenSettings={openSettings} />
    </>
  );
}
