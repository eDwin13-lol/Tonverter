import { useCallback, useState } from 'react';
import { DriveAuthBar } from './components/DriveAuthBar';
import { SourcePicker } from './components/SourcePicker';
import { FormatSelector } from './components/FormatSelector';
import { JobList } from './components/JobList';
import { useConversionQueue } from './hooks/useConversionQueue';
import { getGoogleCredentials, type GoogleCredentials } from './services/drive/credentials';
import {
  extractDriveFileId,
  fetchPublicDriveFileMetadata,
} from './services/drive/driveLink';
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
  const [isAddingLink, setIsAddingLink] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [options, setOptions] = useState<ConversionOptions>({
    format: 'mp4',
    preset: 'auto',
  });
  const [autoUploadToDrive, setAutoUploadToDrive] = useState(true);
  const [autoDownloadLocally, setAutoDownloadLocally] = useState(false);

  const validToken = isSessionValid(session) ? session.accessToken : null;
  const { jobs, enqueueDriveFiles, enqueueLocalFiles, retryJob, removeJob, clearCompleted } =
    useConversionQueue(validToken, credentials.apiKey || null);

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

  const handleAddDriveLink = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      setLinkError(null);
      const fileId = extractDriveFileId(rawUrl);
      if (!fileId) {
        setLinkError(
          'Enter a valid Google Drive file link (e.g. https://drive.google.com/file/d/.../view).',
        );
        return false;
      }

      setIsAddingLink(true);
      try {
        const file = await fetchPublicDriveFileMetadata(fileId, credentials.apiKey);
        enqueueDriveFiles([file], options, autoUploadToDrive, autoDownloadLocally);
        return true;
      } catch (err) {
        setLinkError(err instanceof Error ? err.message : 'Failed to load public Drive link.');
        return false;
      } finally {
        setIsAddingLink(false);
      }
    },
    [autoDownloadLocally, autoUploadToDrive, credentials.apiKey, enqueueDriveFiles, options],
  );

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
          isAddingLink={isAddingLink}
          hasApiKey={Boolean(credentials.apiKey.trim())}
          linkError={linkError}
          onPickFromDrive={handlePickFromDrive}
          onAddDriveLink={handleAddDriveLink}
          onClearLinkError={() => setLinkError(null)}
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
