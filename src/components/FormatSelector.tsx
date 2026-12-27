import { useState } from 'react';
import { ChevronDown, ChevronUp, Sliders, Zap } from 'lucide-react';
import type {
  ConversionOptions,
  OutputFormat,
  QualityPreset,
} from '../services/converter/types';

interface FormatSelectorProps {
  options: ConversionOptions;
  autoUploadToDrive: boolean;
  autoDownloadLocally: boolean;
  onOptionsChange: (next: ConversionOptions) => void;
  onAutoUploadChange: (val: boolean) => void;
  onAutoDownloadChange: (val: boolean) => void;
}

const FORMATS: { id: OutputFormat; label: string; sub: string }[] = [
  { id: 'mp4', label: 'MP4', sub: 'H.264 / AAC' },
  { id: 'mov', label: 'MOV', sub: 'QuickTime' },
  { id: 'mkv', label: 'MKV', sub: 'Matroska' },
  { id: 'mp3', label: 'MP3', sub: 'Audio Only' },
];

const PRESETS: { id: QualityPreset; label: string; desc: string }[] = [
  { id: 'auto', label: 'Auto / Remux', desc: 'Instant container swap when possible' },
  { id: 'high', label: 'High Quality', desc: 'Minimal loss, larger file' },
  { id: 'balanced', label: 'Balanced', desc: 'Fast & sharp for web/Drive' },
  { id: 'compact', label: 'Compact 720p', desc: 'Smaller size, faster upload' },
];

export function FormatSelector({
  options,
  autoUploadToDrive,
  autoDownloadLocally,
  onOptionsChange,
  onAutoUploadChange,
  onAutoDownloadChange,
}: FormatSelectorProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const adv = options.advanced ?? {};

  const updateAdvanced = (patch: Partial<NonNullable<ConversionOptions['advanced']>>) => {
    onOptionsChange({
      ...options,
      advanced: { ...adv, ...patch },
    });
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Output Format Pills */}
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Target Format
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {FORMATS.map((fmt) => {
              const active = options.format === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onOptionsChange({ ...options, format: fmt.id })}
                  className={`flex items-baseline gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100'
                  }`}
                >
                  <span>{fmt.label}</span>
                  <span className="text-[11px] font-normal text-zinc-400">{fmt.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quality Presets */}
        {options.format !== 'mp3' && (
          <div>
            <span className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-zinc-400">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              Speed &amp; Quality Preset
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESETS.map((preset) => {
                const active = options.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.desc}
                    onClick={() => onOptionsChange({ ...options, preset: preset.id })}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Drive Output & Advanced Toggle */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800/80 pt-4">
        <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-300">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={autoUploadToDrive}
              onChange={(e) => onAutoUploadChange(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-indigo-500"
            />
            Save converted file to same Google Drive folder
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={autoDownloadLocally}
              onChange={(e) => onAutoDownloadChange(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-indigo-500"
            />
            Also download to computer
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-200"
        >
          <Sliders className="h-3.5 w-3.5" />
          Advanced Settings
          {showAdvanced ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Expandable Advanced Drawer */}
      {showAdvanced && (
        <div className="mt-4 grid gap-4 border-t border-zinc-800/60 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {options.format !== 'mp3' && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-400">Video Codec</label>
                <select
                  value={adv.videoCodec ?? 'auto'}
                  onChange={(e) =>
                    updateAdvanced({
                      videoCodec: e.target.value as NonNullable<
                        ConversionOptions['advanced']
                      >['videoCodec'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="auto">Auto (Prefer Remux)</option>
                  <option value="avc">H.264 (AVC)</option>
                  <option value="hevc">H.265 (HEVC)</option>
                  <option value="vp9">VP9</option>
                  <option value="av1">AV1</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Max Resolution</label>
                <select
                  value={adv.maxHeight ?? ''}
                  onChange={(e) =>
                    updateAdvanced({
                      maxHeight: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Original</option>
                  <option value="2160">4K (2160p)</option>
                  <option value="1080">1080p</option>
                  <option value="720">720p</option>
                  <option value="480">480p</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Frame Rate (FPS)</label>
                <select
                  value={adv.fps ?? ''}
                  onChange={(e) =>
                    updateAdvanced({
                      fps: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Original</option>
                  <option value="60">60 fps</option>
                  <option value="30">30 fps</option>
                  <option value="24">24 fps</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-400">Audio Bitrate</label>
            <select
              value={adv.audioBitrateKbps ?? ''}
              onChange={(e) =>
                updateAdvanced({
                  audioBitrateKbps: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Auto</option>
              <option value="320">320 kbps</option>
              <option value="192">192 kbps</option>
              <option value="128">128 kbps</option>
              <option value="96">96 kbps</option>
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
