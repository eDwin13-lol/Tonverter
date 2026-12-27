import { selectConversionEngine } from './formatSupport';
import { convertWithMediabunny } from './mediabunnyEngine';
import { convertWithFFmpeg } from './ffmpegEngine';
import type { WorkerRequest, WorkerResponse } from './types';

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { type, jobId, file, options } = event.data;
  if (type !== 'convert') return;

  const post = (msg: WorkerResponse, transfer?: Transferable[]) => {
    if (transfer && transfer.length > 0) {
      self.postMessage(msg, { transfer });
    } else {
      self.postMessage(msg);
    }
  };

  try {
    const preferredEngine = selectConversionEngine(file.name, options.format);

    if (preferredEngine === 'mediabunny') {
      try {
        const result = await convertWithMediabunny(file, options, (percent, mode) => {
          post({
            type: 'progress',
            jobId,
            percent,
            engine: 'mediabunny',
            mode,
            message:
              mode === 'remux'
                ? 'Fast remuxing (zero re-encode)…'
                : 'Hardware-accelerated WebCodecs transcode…',
          });
        });

        post({ type: 'done', jobId, result }, [result.buffer]);
        return;
      } catch (mediabunnyErr) {
        // Automatic fallback to ffmpeg.wasm when WebCodecs or Mediabunny rejects a track/codec
        console.warn('Mediabunny fallback to FFmpeg:', mediabunnyErr);
      }
    }

    const result = await convertWithFFmpeg(file, options, (percent, message) => {
      post({
        type: 'progress',
        jobId,
        percent,
        engine: 'ffmpeg',
        mode: 'ffmpeg',
        message,
      });
    });

    post({ type: 'done', jobId, result }, [result.buffer]);
  } catch (err) {
    post({
      type: 'error',
      jobId,
      error: err instanceof Error ? err.message : 'Unknown conversion error',
    });
  }
};
