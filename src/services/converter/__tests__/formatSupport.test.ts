import { describe, expect, it } from 'vitest';
import {
  buildOutputFileName,
  getFileExtension,
  getMimeTypeForFormat,
  selectConversionEngine,
} from '../formatSupport';

describe('formatSupport', () => {
  it('extracts lowercase file extensions', () => {
    expect(getFileExtension('vacation.MOV')).toBe('mov');
    expect(getFileExtension('archive.tar.mkv')).toBe('mkv');
    expect(getFileExtension('noext')).toBe('');
  });

  it('builds output filenames cleanly and avoids collisions when extension matches', () => {
    expect(buildOutputFileName('clip.mkv', 'mp4')).toBe('clip.mp4');
    expect(buildOutputFileName('clip.mp4', 'mp4')).toBe('clip_converted.mp4');
    expect(buildOutputFileName('my.video.mov', 'mp3')).toBe('my.video.mp3');
  });

  it('routes MP4/MOV/MKV to mediabunny when WebCodecs is available', () => {
    expect(selectConversionEngine('video.mkv', 'mp4', true)).toBe('mediabunny');
    expect(selectConversionEngine('video.mp4', 'mov', true)).toBe('mediabunny');
    expect(selectConversionEngine('video.webm', 'mkv', true)).toBe('mediabunny');
  });

  it('routes MP3, exotic containers, or missing WebCodecs to ffmpeg', () => {
    expect(selectConversionEngine('video.mp4', 'mp3', true)).toBe('ffmpeg');
    expect(selectConversionEngine('legacy.avi', 'mp4', true)).toBe('ffmpeg');
    expect(selectConversionEngine('stream.flv', 'mp4', true)).toBe('ffmpeg');
    expect(selectConversionEngine('video.mp4', 'mov', false)).toBe('ffmpeg');
  });

  it('returns correct MIME types', () => {
    expect(getMimeTypeForFormat('mp4')).toBe('video/mp4');
    expect(getMimeTypeForFormat('mov')).toBe('video/quicktime');
    expect(getMimeTypeForFormat('mkv')).toBe('video/x-matroska');
    expect(getMimeTypeForFormat('mp3')).toBe('audio/mpeg');
  });
});
