import { useRef, useState } from 'react';
import { FolderOpen, Upload, Film } from 'lucide-react';

interface SourcePickerProps {
  isDriveConnected: boolean;
  isPickingDrive: boolean;
  onPickFromDrive: () => void;
  onLocalFilesSelected: (files: File[]) => void;
}

export function SourcePicker({
  isDriveConnected,
  isPickingDrive,
  onPickFromDrive,
  onLocalFilesSelected,
}: SourcePickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onLocalFilesSelected(Array.from(fileList));
  };

  return (
    <section className="grid gap-4 md:grid-cols-2">
      {/* Google Drive Primary Card */}
      <div className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <FolderOpen className="h-4 w-4 text-indigo-400" />
            Google Drive Videos
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            Select one or more videos directly from your Google Drive. Converted files are
            automatically uploaded back into the same Drive folder.
          </p>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={onPickFromDrive}
            disabled={!isDriveConnected || isPickingDrive}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            <FolderOpen className="h-4 w-4" />
            {isPickingDrive
              ? 'Opening Google Picker…'
              : isDriveConnected
                ? 'Pick Videos from Google Drive'
                : 'Connect Google Drive First'}
          </button>
        </div>
      </div>

      {/* Local Drag & Drop Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border border-dashed p-5 text-center transition ${
          isDragging
            ? 'border-indigo-400 bg-indigo-500/10'
            : 'border-zinc-700/80 bg-zinc-900/30 hover:border-zinc-600'
        }`}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-zinc-300">
          <Film className="h-5 w-5" />
        </div>
        <p className="mt-2.5 text-sm font-medium text-zinc-200">
          Drop local video files here
        </p>
        <p className="mt-0.5 text-xs text-zinc-500">
          MP4, MKV, MOV, WebM, AVI, FLV — converted 100% locally
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*,.mkv,.mov,.avi,.flv,.wmv,.webm,.mp4"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
        >
          <Upload className="h-3.5 w-3.5" />
          Browse Local Files
        </button>
      </div>
    </section>
  );
}
