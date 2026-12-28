import { useCallback, useEffect, useRef, useState } from 'react';
import {
  downloadDriveFile,
  downloadPublicDriveFile,
  uploadDriveFileResumable,
  type UploadedDriveFile,
} from '../services/drive/driveTransfer';
import type { DriveVideoFile } from '../services/drive/googlePicker';
import type {
  ConversionEngineId,
  ConversionMode,
  ConversionOptions,
  ConversionOutput,
  WorkerRequest,
  WorkerResponse,
} from '../services/converter/types';

export type JobStatus =
  | 'queued'
  | 'downloading'
  | 'ready_to_convert'
  | 'converting'
  | 'ready_to_upload'
  | 'uploading'
  | 'completed'
  | 'failed';

export interface ConversionJob {
  id: string;
  source: 'drive' | 'local';
  fileName: string;
  mimeType: string;
  originalSizeBytes: number;
  driveFile?: DriveVideoFile;
  localFile?: File;
  options: ConversionOptions;
  autoUploadToDrive: boolean;
  autoDownloadLocally: boolean;
  status: JobStatus;
  stagePercent: number;
  statusMessage?: string;
  engine?: ConversionEngineId;
  mode?: ConversionMode;
  elapsedMs?: number;
  convertedBlob?: Blob;
  outputFileName?: string;
  convertedSizeBytes?: number;
  uploadedFile?: UploadedDriveFile;
  error?: string;
  failedStage?: 'download' | 'convert' | 'upload';
}

const MAX_PARALLEL_DOWNLOADS = 2;
const MAX_PARALLEL_UPLOADS = 2;

export function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function useConversionQueue(accessToken: string | null, apiKey: string | null = null) {
  const [jobs, setJobs] = useState<ConversionJob[]>([]);
  const jobsRef = useRef<ConversionJob[]>([]);
  const activeDownloadsRef = useRef(0);
  const activeConversionsRef = useRef(0);
  const activeUploadsRef = useRef(0);
  const workerRef = useRef<Worker | null>(null);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const accessTokenRef = useRef<string | null>(accessToken);
  const apiKeyRef = useRef<string | null>(apiKey);

  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  useEffect(() => {
    apiKeyRef.current = apiKey;
  }, [apiKey]);

  const updateJob = useCallback((id: string, patch: Partial<ConversionJob>) => {
    setJobs((prev) => {
      const next = prev.map((j) => (j.id === id ? { ...j, ...patch } : j));
      jobsRef.current = next;
      return next;
    });
  }, []);

  const getWorker = useCallback((): Worker => {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL('../services/converter/conversionWorker.ts', import.meta.url),
        { type: 'module' },
      );
    }
    return workerRef.current;
  }, []);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      abortControllersRef.current.forEach((ctrl) => ctrl.abort());
    };
  }, []);

  const runWorkerConversion = useCallback(
    (jobId: string, file: File, options: ConversionOptions): Promise<ConversionOutput> => {
      const worker = getWorker();
      return new Promise<ConversionOutput>((resolve, reject) => {
        const handleMessage = (e: MessageEvent<WorkerResponse>) => {
          const msg = e.data;
          if (msg.jobId !== jobId) return;

          if (msg.type === 'progress') {
            updateJob(jobId, {
              stagePercent: msg.percent,
              engine: msg.engine,
              mode: msg.mode,
              statusMessage: msg.message,
            });
          } else if (msg.type === 'done') {
            cleanup();
            resolve(msg.result);
          } else if (msg.type === 'error') {
            cleanup();
            reject(new Error(msg.error));
          }
        };

        const handleError = (err: ErrorEvent) => {
          cleanup();
          reject(new Error(err.message || 'Conversion worker crashed'));
        };

        const cleanup = () => {
          worker.removeEventListener('message', handleMessage);
          worker.removeEventListener('error', handleError);
        };

        worker.addEventListener('message', handleMessage);
        worker.addEventListener('error', handleError);

        const req: WorkerRequest = { type: 'convert', jobId, file, options };
        worker.postMessage(req);
      });
    },
    [getWorker, updateJob],
  );

  const pumpQueue = useCallback(() => {
    const current = jobsRef.current;

    // 1. Pump Drive downloads (up to MAX_PARALLEL_DOWNLOADS)
    for (const job of current) {
      if (activeDownloadsRef.current >= MAX_PARALLEL_DOWNLOADS) break;
      if (job.status !== 'queued') continue;

      if (job.source === 'local' && job.localFile) {
        updateJob(job.id, { status: 'ready_to_convert', stagePercent: 0 });
        continue;
      }

      if (job.source === 'drive' && job.driveFile) {
        const isPublicLink = Boolean(job.driveFile.isPublicLink);
        const token = accessTokenRef.current;
        const currentApiKey = apiKeyRef.current?.trim() || null;

        if (isPublicLink && !currentApiKey) {
          updateJob(job.id, {
            status: 'failed',
            failedStage: 'download',
            error: 'Google API Key is required to download public Drive links. Configure it in Settings.',
          });
          continue;
        }

        if (!isPublicLink && !token) {
          updateJob(job.id, {
            status: 'failed',
            failedStage: 'download',
            error: 'Google Drive session expired. Reconnect and retry.',
          });
          continue;
        }

        activeDownloadsRef.current += 1;
        const controller = new AbortController();
        abortControllersRef.current.set(job.id, controller);

        updateJob(job.id, {
          status: 'downloading',
          stagePercent: 0,
          statusMessage: isPublicLink
            ? 'Downloading public link from Google Drive…'
            : 'Downloading from Google Drive…',
          error: undefined,
        });

        const downloadPromise = isPublicLink
          ? downloadPublicDriveFile(
              job.driveFile.id,
              job.driveFile.name,
              job.driveFile.mimeType,
              currentApiKey!,
              job.driveFile.sizeBytes,
              (p) => updateJob(job.id, { stagePercent: p.percent }),
              controller.signal,
            )
          : downloadDriveFile(
              job.driveFile.id,
              job.driveFile.name,
              job.driveFile.mimeType,
              token!,
              job.driveFile.sizeBytes,
              (p) => updateJob(job.id, { stagePercent: p.percent }),
              controller.signal,
            );

        downloadPromise
          .then((downloadedFile) => {
            updateJob(job.id, {
              localFile: downloadedFile,
              status: 'ready_to_convert',
              stagePercent: 0,
              statusMessage: 'Waiting for converter…',
            });
          })
          .catch((err) => {
            updateJob(job.id, {
              status: 'failed',
              failedStage: 'download',
              error: err instanceof Error ? err.message : 'Download failed',
            });
          })
          .finally(() => {
            activeDownloadsRef.current -= 1;
            abortControllersRef.current.delete(job.id);
            pumpQueue();
          });
      }
    }

    // 2. Pump conversions (strictly 1 active at a time to protect RAM/GPU)
    if (activeConversionsRef.current === 0) {
      const nextConvert = jobsRef.current.find(
        (j) => j.status === 'ready_to_convert' && j.localFile,
      );
      if (nextConvert && nextConvert.localFile) {
        activeConversionsRef.current = 1;
        updateJob(nextConvert.id, {
          status: 'converting',
          stagePercent: 0,
          statusMessage: 'Starting conversion…',
          error: undefined,
        });

        runWorkerConversion(nextConvert.id, nextConvert.localFile, nextConvert.options)
          .then((output) => {
            const convertedBlob = new Blob([output.buffer], { type: output.mimeType });
            if (nextConvert.autoDownloadLocally) {
              triggerBrowserDownload(convertedBlob, output.outputFileName);
            }

            const isPublicLink = Boolean(nextConvert.driveFile?.isPublicLink);
            const shouldUpload =
              nextConvert.source === 'drive' &&
              nextConvert.autoUploadToDrive &&
              (!isPublicLink || Boolean(accessTokenRef.current));

            updateJob(nextConvert.id, {
              convertedBlob,
              outputFileName: output.outputFileName,
              convertedSizeBytes: convertedBlob.size,
              engine: output.engine,
              mode: output.mode,
              elapsedMs: output.elapsedMs,
              // Release source File reference once converted to free memory
              localFile: nextConvert.source === 'drive' ? undefined : nextConvert.localFile,
              status: shouldUpload ? 'ready_to_upload' : 'completed',
              stagePercent: shouldUpload ? 0 : 100,
              statusMessage: shouldUpload ? 'Queued for Drive upload…' : 'Completed',
            });
          })
          .catch((err) => {
            updateJob(nextConvert.id, {
              status: 'failed',
              failedStage: 'convert',
              error: err instanceof Error ? err.message : 'Conversion failed',
            });
          })
          .finally(() => {
            activeConversionsRef.current = 0;
            pumpQueue();
          });
      }
    }

    // 3. Pump Drive uploads (up to MAX_PARALLEL_UPLOADS)
    for (const job of jobsRef.current) {
      if (activeUploadsRef.current >= MAX_PARALLEL_UPLOADS) break;
      if (job.status !== 'ready_to_upload' || !job.convertedBlob || !job.outputFileName) {
        continue;
      }

      const token = accessTokenRef.current;
      if (!token) {
        updateJob(job.id, {
          status: 'failed',
          failedStage: 'upload',
          error: 'Google Drive session expired. Reconnect and retry upload.',
        });
        continue;
      }

      activeUploadsRef.current += 1;
      const controller = new AbortController();
      abortControllersRef.current.set(job.id, controller);

      updateJob(job.id, {
        status: 'uploading',
        stagePercent: 0,
        statusMessage: 'Uploading to Google Drive…',
        error: undefined,
      });

      uploadDriveFileResumable(
        job.convertedBlob,
        job.outputFileName,
        job.convertedBlob.type,
        job.driveFile?.parents,
        token,
        (p) => updateJob(job.id, { stagePercent: p.percent }),
        controller.signal,
      )
        .then((uploadedFile) => {
          updateJob(job.id, {
            uploadedFile,
            status: 'completed',
            stagePercent: 100,
            statusMessage: 'Saved to Google Drive',
          });
        })
        .catch((err) => {
          updateJob(job.id, {
            status: 'failed',
            failedStage: 'upload',
            error: err instanceof Error ? err.message : 'Upload failed',
          });
        })
        .finally(() => {
          activeUploadsRef.current -= 1;
          abortControllersRef.current.delete(job.id);
          pumpQueue();
        });
    }
  }, [runWorkerConversion, updateJob]);

  useEffect(() => {
    pumpQueue();
  }, [jobs.length, pumpQueue]);

  const enqueueDriveFiles = useCallback(
    (
      files: DriveVideoFile[],
      options: ConversionOptions,
      autoUploadToDrive: boolean,
      autoDownloadLocally: boolean,
    ) => {
      const newJobs: ConversionJob[] = files.map((df) => ({
        id: crypto.randomUUID(),
        source: 'drive',
        fileName: df.name,
        mimeType: df.mimeType,
        originalSizeBytes: df.sizeBytes,
        driveFile: df,
        options,
        autoUploadToDrive,
        autoDownloadLocally,
        status: 'queued',
        stagePercent: 0,
        statusMessage: 'Queued for download…',
      }));

      setJobs((prev) => {
        const next = [...newJobs, ...prev];
        jobsRef.current = next;
        return next;
      });
    },
    [],
  );

  const enqueueLocalFiles = useCallback((files: File[], options: ConversionOptions) => {
    const newJobs: ConversionJob[] = files.map((file) => ({
      id: crypto.randomUUID(),
      source: 'local',
      fileName: file.name,
      mimeType: file.type || 'video/mp4',
      originalSizeBytes: file.size,
      localFile: file,
      options,
      autoUploadToDrive: false,
      autoDownloadLocally: false,
      status: 'ready_to_convert',
      stagePercent: 0,
      statusMessage: 'Queued for conversion…',
    }));

    setJobs((prev) => {
      const next = [...newJobs, ...prev];
      jobsRef.current = next;
      return next;
    });
  }, []);

  const retryJob = useCallback(
    (id: string) => {
      const target = jobsRef.current.find((j) => j.id === id);
      if (!target || target.status !== 'failed') return;

      // Smart retry: if upload failed, reuse cached convertedBlob without re-converting
      let nextStatus: JobStatus = 'queued';
      if (target.failedStage === 'upload' && target.convertedBlob) {
        nextStatus = 'ready_to_upload';
      } else if (target.failedStage === 'convert' && target.localFile) {
        nextStatus = 'ready_to_convert';
      }

      updateJob(id, {
        status: nextStatus,
        stagePercent: 0,
        error: undefined,
        failedStage: undefined,
        statusMessage: 'Retrying…',
      });
      setTimeout(() => pumpQueue(), 0);
    },
    [pumpQueue, updateJob],
  );

  const removeJob = useCallback((id: string) => {
    abortControllersRef.current.get(id)?.abort();
    abortControllersRef.current.delete(id);
    setJobs((prev) => {
      const next = prev.filter((j) => j.id !== id);
      jobsRef.current = next;
      return next;
    });
  }, []);

  const clearCompleted = useCallback(() => {
    setJobs((prev) => {
      const next = prev.filter((j) => j.status !== 'completed');
      jobsRef.current = next;
      return next;
    });
  }, []);

  return {
    jobs,
    enqueueDriveFiles,
    enqueueLocalFiles,
    retryJob,
    removeJob,
    clearCompleted,
  };
}
