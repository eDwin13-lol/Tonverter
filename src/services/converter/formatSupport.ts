import type { ConversionEngineId, OutputFormat } from './types';

const MEDIABUNNY_INPUT_EXTS = new Set([
  'mp4',
  'm4v',
  'mov',
  'qt',
  'mkv',
  'webm',
  'ts',
  'mts',
  'm2ts',
  'mp3',
  'wav',
  'ogg',
  'flac',
  'aac',
]);

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx === -1 || idx === fileName.length - 1) return '';
  return fileName.slice(idx + 1).toLowerCase();
}

export function isWebCodecsAvailable(): boolean {
  return (
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoDecoder !== 'undefined' &&
    typeof AudioEncoder !== 'undefined'
  );
}

/**
 * Selects the optimal conversion engine:
 * - `mediabunny` for MP4/MOV/MKV when input container is supported and WebCodecs is available
 * - `ffmpeg` for MP3 audio extraction, exotic containers (AVI/FLV/WMV), or missing WebCodecs
 */
export function selectConversionEngine(
  inputFileName: string,
  outputFormat: OutputFormat,
  webCodecsSupported: boolean = isWebCodecsAvailable(),
): ConversionEngineId {
  if (outputFormat === 'mp3') {
    return 'ffmpeg';
  }
  if (!webCodecsSupported) {
    return 'ffmpeg';
  }
  const ext = getFileExtension(inputFileName);
  if (ext && !MEDIABUNNY_INPUT_EXTS.has(ext)) {
    return 'ffmpeg';
  }
  return 'mediabunny';
}

/**
 * Builds the output filename:
 * - `clip.mkv` -> `clip.mp4`
 * - `clip.mp4` -> `clip_converted.mp4` (when extension is unchanged)
 */
export function buildOutputFileName(inputFileName: string, outputFormat: OutputFormat): string {
  const currentExt = getFileExtension(inputFileName);
  const dotIdx = inputFileName.lastIndexOf('.');
  const baseName = dotIdx > 0 ? inputFileName.slice(0, dotIdx) : inputFileName;

  if (currentExt === outputFormat) {
    return `${baseName}_converted.${outputFormat}`;
  }
  return `${baseName}.${outputFormat}`;
}

export function getMimeTypeForFormat(format: OutputFormat): string {
  switch (format) {
    case 'mp4':
      return 'video/mp4';
    case 'mov':
      return 'video/quicktime';
    case 'mkv':
      return 'video/x-matroska';
    case 'mp3':
      return 'audio/mpeg';
  }
}
