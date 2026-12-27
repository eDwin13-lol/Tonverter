import { useCallback, useState } from 'react';
import { DriveAuthBar } from './components/DriveAuthBar';
import { SourcePicker } from './components/SourcePicker';
import { FormatSelector } from './components/FormatSelector';
import { JobList } from './components/JobList';
import { useConversionQueue } from './hooks/useConversionQueue';
import { getGoogleCredentials, type GoogleCredentials } from './services/drive/credentials';
import {
  isSessionValid,
  requestDriveAccessToken,
  revokeDriveAccessToken,
  type AuthSession,
} from './services/drive/googleAuth';
import { pickDriveVideos } from './services/drive/googlePicker';
import type { ConversionOptions } from './services/converter/types';

export function App() {
  const [credentials, setCredentials] = useState<GoogleCredentials>(() => getGoogleCredentials());
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPickingDrive, setIsPickingDrive] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [options, setOptions] = useState<ConversionOptions>({
    format: 'mp4',
    preset: 'auto',
  });
  const [autoUploadToDrive, setAutoUploadToDrive] = useState(true);
  const [autoDownloadLocally, setAutoDownloadLocally] = useState(false);

  const validToken = isSessionValid(session) ? session.accessToken : null;
  const { jobs, enqueueDriveFiles, enqueueLocalFiles, retryJob, removeJob, clearCompleted } =
    useConversionQueue(validToken);

  const handleConnect = useCallback(async () => {
    setAuthError(null);
    setIsConnecting(true);
    try {
      const nextSession = await requestDriveAccessToken(credentials.clientId);
      setSession(nextSession);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to connect to Google Drive');
    } finally {
      setIsConnecting(false);
    }
  }, [credentials.clientId]);

  const handleDisconnect = useCallback(async () => {
    if (session?.accessToken) {
      await revokeDriveAccessToken(session.accessToken);
    }
    setSession(null);
    setAuthError(null);
  }, [session]);

  const handlePickFromDrive = useCallback(async () => {
    setAuthError(null);
    setIsPickingDrive(true);
    try {
      let token = validToken;
      if (!token) {
        const refreshed = await requestDriveAccessToken(credentials.clientId);
        setSession(refreshed);
        token = refreshed.accessToken;
      }

      const picked = await pickDriveVideos(token, credentials);
      if (picked.length > 0) {
        enqueueDriveFiles(picked, options, autoUploadToDrive, autoDownloadLocally);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Picker failed');
    } finally {
      setIsPickingDrive(false);
    }
  }, [
    autoDownloadLocally,
    autoUploadToDrive,
    credentials,
    enqueueDriveFiles,
    options,
    validToken,
  ]);

  const handleLocalFiles = useCallback(
    (files: File[]) => {
      enqueueLocalFiles(files, options);
    },
    [enqueueLocalFiles, options],
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <DriveAuthBar
          isConnected={Boolean(validToken)}
          isConnecting={isConnecting}
          authError={authError}
          credentials={credentials}
          onConnect={handleConnect}
          onDisconnect={handleDisconnect}
          onCredentialsChange={setCredentials}
        />

        <FormatSelector
          options={options}
          autoUploadToDrive={autoUploadToDrive}
          autoDownloadLocally={autoDownloadLocally}
          onOptionsChange={setOptions}
          onAutoUploadChange={setAutoUploadToDrive}
          onAutoDownloadChange={setAutoDownloadLocally}
        />

        <SourcePicker
          isDriveConnected={Boolean(validToken)}
          isPickingDrive={isPickingDrive}
          onPickFromDrive={handlePickFromDrive}
          onLocalFilesSelected={handleLocalFiles}
        />

        <JobList
          jobs={jobs}
          onRetry={retryJob}
          onRemove={removeJob}
          onClearCompleted={clearCompleted}
        />
      </div>
    </div>
  );
}

export default App;
