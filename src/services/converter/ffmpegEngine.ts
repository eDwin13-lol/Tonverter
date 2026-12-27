import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { buildOutputFileName, getFileExtension, getMimeTypeForFormat } from './formatSupport';
import type { ConversionOptions, ConversionOutput } from './types';

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

// Single-threaded @ffmpeg/core avoids COOP/COEP headers so Google OAuth popups work cleanly.
const CORE_BASE_URL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance?.loaded) return ffmpegInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

function buildFFmpegArgs(
  inputName: string,
  outputName: string,
  options: ConversionOptions,
): string[] {
  const adv = options.advanced;

  if (options.format === 'mp3') {
    const audioBitrate = adv?.audioBitrateKbps ? `${adv.audioBitrateKbps}k` : '192k';
    return ['-i', inputName, '-vn', '-c:a', 'libmp3lame', '-b:a', audioBitrate, outputName];
  }

  const args: string[] = ['-i', inputName];

  // Video codec & preset
  if (options.preset === 'auto' && !adv?.forceTranscode && !adv?.maxHeight && !adv?.fps) {
    // Attempt stream copy if compatible, otherwise libx264
    args.push('-c:v', 'libx264', '-preset', 'veryfast');
  } else {
    args.push('-c:v', 'libx264', '-preset', 'veryfast');
  }

  const crf =
    options.preset === 'high' ? '18' : options.preset === 'compact' ? '28' : '23';
  args.push('-crf', crf);

  const maxHeight = adv?.maxHeight ?? (options.preset === 'compact' ? 720 : undefined);
  if (maxHeight) {
    args.push('-vf', `scale=-2:'min(${maxHeight},ih)'`);
  }

  if (adv?.fps) {
    args.push('-r', String(adv.fps));
  }

  const audioBitrate = adv?.audioBitrateKbps ? `${adv.audioBitrateKbps}k` : '128k';
  args.push('-c:a', 'aac', '-b:a', audioBitrate);

  if (options.format === 'mp4' || options.format === 'mov') {
    args.push('-movflags', '+faststart');
  }

  args.push(outputName);
  return args;
}

export async function convertWithFFmpeg(
  file: File,
  options: ConversionOptions,
  onProgress: (percent: number, message?: string) => void,
): Promise<ConversionOutput> {
  const start = performance.now();
  onProgress(0, 'Loading FFmpeg WebAssembly engine…');
  const ffmpeg = await getFFmpeg();

  const ext = getFileExtension(file.name) || 'mp4';
  const inputName = `input_${Date.now()}.${ext}`;
  const outputFileName = buildOutputFileName(file.name, options.format);
  const tempOutputName = `output_${Date.now()}.${options.format}`;

  const progressHandler = ({ progress }: { progress: number }) => {
    const pct = Math.min(99, Math.max(0, Math.round(progress * 100)));
    onProgress(pct, 'Transcoding with FFmpeg WASM…');
  };

  ffmpeg.on('progress', progressHandler);

  try {
    await ffmpeg.writeFile(inputName, await fetchFile(file));
    const args = buildFFmpegArgs(inputName, tempOutputName, options);
    const exitCode = await ffmpeg.exec(args);

    if (exitCode !== 0) {
      throw new Error(`FFmpeg exited with code ${exitCode}`);
    }

    const data = await ffmpeg.readFile(tempOutputName);
    if (!(data instanceof Uint8Array)) {
      throw new Error('FFmpeg returned unexpected output format.');
    }

    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    onProgress(100);

    return {
      buffer: copy.buffer,
      mimeType: getMimeTypeForFormat(options.format),
      outputFileName,
      engine: 'ffmpeg',
      mode: 'ffmpeg',
      elapsedMs: Math.round(performance.now() - start),
    };
  } finally {
    ffmpeg.off('progress', progressHandler);
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(tempOutputName).catch(() => {});
  }
}
