import {
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  Trash2,
  XCircle,
  Zap,
  Cpu,
} from 'lucide-react';
import { triggerBrowserDownload, type ConversionJob } from '../hooks/useConversionQueue';

interface JobListProps {
  jobs: ConversionJob[];
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearCompleted: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatDuration(ms?: number): string {
  if (ms === undefined) return '';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function EngineBadge({ job }: { job: ConversionJob }) {
  if (!job.mode) return null;
  if (job.mode === 'remux') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/25">
        <Zap className="h-3 w-3" />
        Instant Remux
      </span>
    );
  }
  if (job.mode === 'webcodecs') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300 ring-1 ring-indigo-500/25">
        <Zap className="h-3 w-3" />
        WebCodecs HW
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300 ring-1 ring-amber-500/25">
      <Cpu className="h-3 w-3" />
      FFmpeg WASM
    </span>
  );
}

export function JobList({ jobs, onRetry, onRemove, onClearCompleted }: JobListProps) {
  if (jobs.length === 0) {
    return (
      <section className="rounded-2xl border border-zinc-800/70 bg-zinc-900/25 p-10 text-center">
        <p className="text-sm text-zinc-400">
          No videos in the queue yet. Pick files from Google Drive or drop local videos above.
        </p>
      </section>
    );
  }

  const hasCompleted = jobs.some((j) => j.status === 'completed');

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">
          Conversion Queue ({jobs.length})
        </h2>
        {hasCompleted && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="text-xs text-zinc-400 transition hover:text-zinc-200"
          >
            Clear completed
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {jobs.map((job) => {
          const isActive =
            job.status === 'downloading' ||
            job.status === 'converting' ||
            job.status === 'uploading';

          return (
            <div
              key={job.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 transition"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium text-zinc-100">
                      {job.fileName}
                    </span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-zinc-300">
                      → {job.options.format}
                    </span>
                    <EngineBadge job={job} />
                    <span className="rounded bg-zinc-800/70 px-1.5 py-0.5 text-[11px] text-zinc-400">
                      {job.source === 'drive' ? 'Google Drive' : 'Local'}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                    <span>{formatBytes(job.originalSizeBytes)}</span>
                    {job.convertedSizeBytes !== undefined && (
                      <span>→ {formatBytes(job.convertedSizeBytes)}</span>
                    )}
                    {job.elapsedMs !== undefined && (
                      <span>• Converted in {formatDuration(job.elapsedMs)}</span>
                    )}
                    {job.statusMessage && job.status !== 'failed' && (
                      <span className="text-zinc-300">• {job.statusMessage}</span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {job.status === 'completed' && (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      {job.uploadedFile?.webViewLink && (
                        <a
                          href={job.uploadedFile.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open in Drive
                        </a>
                      )}
                      {job.convertedBlob && job.outputFileName && (
                        <button
                          type="button"
                          onClick={() =>
                            triggerBrowserDownload(job.convertedBlob!, job.outputFileName!)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
                      )}
                    </>
                  )}

                  {job.status === 'failed' && (
                    <>
                      <XCircle className="h-4 w-4 text-red-400" />
                      <button
                        type="button"
                        onClick={() => onRetry(job.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onRemove(job.id)}
                    aria-label={`Remove ${job.fileName}`}
                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              {isActive && (
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                    <span className="capitalize">{job.status}</span>
                    <span>{job.stagePercent}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-200"
                      style={{ width: `${job.stagePercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error banner */}
              {job.status === 'failed' && job.error && (
                <p className="mt-2.5 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300 ring-1 ring-red-500/20">
                  {job.error}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
