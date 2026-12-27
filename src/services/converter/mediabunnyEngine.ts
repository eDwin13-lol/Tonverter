import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  MkvOutputFormat,
  MovOutputFormat,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  QUALITY_LOW,
  QUALITY_MEDIUM,
  type ConversionAudioOptions,
  type ConversionVideoOptions,
  type OutputFormat as MediabunnyOutputFormat,
  type Quality,
} from 'mediabunny';
import { buildOutputFileName, getMimeTypeForFormat } from './formatSupport';
import type { ConversionMode, ConversionOptions, ConversionOutput, OutputFormat } from './types';

function createOutputFormat(format: OutputFormat): MediabunnyOutputFormat {
  switch (format) {
    case 'mp4':
      return new Mp4OutputFormat();
    case 'mov':
      return new MovOutputFormat();
    case 'mkv':
      return new MkvOutputFormat();
    case 'mp3':
      throw new Error('MP3 output is handled by the FFmpeg engine.');
  }
}

function resolveQuality(preset: ConversionOptions['preset']): Quality {
  switch (preset) {
    case 'high':
      return QUALITY_HIGH;
    case 'compact':
      return QUALITY_LOW;
    case 'balanced':
    case 'auto':
    default:
      return QUALITY_MEDIUM;
  }
}

function resolveMaxHeight(options: ConversionOptions): number | undefined {
  if (options.advanced?.maxHeight) return options.advanced.maxHeight;
  if (options.preset === 'compact') return 720;
  return undefined;
}

/**
 * Converts or remuxes a video file using Mediabunny (WebCodecs + zero-copy transmuxing).
 * Throws if the input cannot be processed by Mediabunny so the worker can fall back to FFmpeg.
 */
export async function convertWithMediabunny(
  file: File,
  options: ConversionOptions,
  onProgress: (percent: number, mode: ConversionMode) => void,
): Promise<ConversionOutput> {
  const start = performance.now();
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(file),
  });

  const target = new BufferTarget();
  const outputFormat = createOutputFormat(options.format);
  const output = new Output({
    format: outputFormat,
    target,
  });

  const adv = options.advanced;
  const forceTranscode =
    Boolean(adv?.forceTranscode) ||
    options.preset === 'compact' ||
    Boolean(adv?.maxHeight) ||
    Boolean(adv?.fps) ||
    (adv?.videoCodec !== undefined && adv.videoCodec !== 'auto');

  const maxHeight = resolveMaxHeight(options);
  const quality = resolveQuality(options.preset);

  const videoTrack = await input.getPrimaryVideoTrack();
  const canLikelyCopy =
    !forceTranscode &&
    options.preset === 'auto' &&
    videoTrack !== null &&
    outputFormat.getSupportedVideoCodecs().includes(videoTrack.codec as never);

  const initialMode: ConversionMode = canLikelyCopy ? 'remux' : 'webcodecs';

  const videoOptions: ConversionVideoOptions = {
    quality,
    hardwareAcceleration: 'prefer-hardware',
    forceTranscode: forceTranscode || undefined,
    codec: adv?.videoCodec && adv.videoCodec !== 'auto' ? adv.videoCodec : undefined,
    frameRate: adv?.fps,
    height:
      maxHeight && videoTrack && videoTrack.displayHeight > maxHeight ? maxHeight : undefined,
  };

  const audioOptions: ConversionAudioOptions = {
    quality,
    bitrate: adv?.audioBitrateKbps ? adv.audioBitrateKbps * 1000 : undefined,
    forceTranscode: forceTranscode || undefined,
  };

  const conversion = await Conversion.init({
    input,
    output,
    video: videoOptions,
    audio: audioOptions,
    copy: forceTranscode ? false : { mode: 'preferred' },
    showWarnings: false,
  });

  if (!conversion.isValid) {
    const reasons = conversion.discardedTracks.map((t) => t.reason).join(', ');
    throw new Error(`Mediabunny cannot convert this file (${reasons || 'incompatible tracks'})`);
  }

  onProgress(0, initialMode);
  conversion.onProgress = (progress) => {
    onProgress(Math.min(99, Math.round(progress * 100)), initialMode);
  };

  await conversion.execute();

  if (!target.buffer) {
    throw new Error('Mediabunny produced an empty output buffer.');
  }

  onProgress(100, initialMode);

  return {
    buffer: target.buffer,
    mimeType: getMimeTypeForFormat(options.format),
    outputFileName: buildOutputFileName(file.name, options.format),
    engine: 'mediabunny',
    mode: initialMode,
    elapsedMs: Math.round(performance.now() - start),
  };
}
