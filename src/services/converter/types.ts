export type OutputFormat = 'mp4' | 'mov' | 'mkv' | 'mp3';

export type QualityPreset = 'auto' | 'high' | 'balanced' | 'compact';

export type ConversionEngineId = 'mediabunny' | 'ffmpeg';

export type ConversionMode = 'remux' | 'webcodecs' | 'ffmpeg';

export interface AdvancedConversionOptions {
  videoCodec?: 'auto' | 'avc' | 'hevc' | 'vp9' | 'av1';
  maxHeight?: number; // e.g. 1080, 720, 480, or undefined for original
  fps?: number;
  audioBitrateKbps?: number;
  forceTranscode?: boolean;
}

export interface ConversionOptions {
  format: OutputFormat;
  preset: QualityPreset;
  advanced?: AdvancedConversionOptions;
}

export interface ConversionProgressEvent {
  jobId: string;
  percent: number;
  engine: ConversionEngineId;
  mode: ConversionMode;
  message?: string;
}

export interface ConversionOutput {
  buffer: ArrayBuffer;
  mimeType: string;
  outputFileName: string;
  engine: ConversionEngineId;
  mode: ConversionMode;
  elapsedMs: number;
}

export interface WorkerRequest {
  type: 'convert';
  jobId: string;
  file: File;
  options: ConversionOptions;
}

export type WorkerResponse =
  | {
      type: 'progress';
      jobId: string;
      percent: number;
      engine: ConversionEngineId;
      mode: ConversionMode;
      message?: string;
    }
  | {
      type: 'done';
      jobId: string;
      result: ConversionOutput;
    }
  | {
      type: 'error';
      jobId: string;
      error: string;
    };
