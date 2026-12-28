import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  downloadDriveFile,
  downloadPublicDriveFile,
  uploadDriveFileResumable,
} from '../driveTransfer';

describe('driveTransfer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads a file from Google Drive and reports progress', async () => {
    const payload = new Uint8Array([1, 2, 3, 4, 5, 6]);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(payload.slice(0, 3));
        controller.enqueue(payload.slice(3));
        controller.close();
      },
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(stream, {
        status: 200,
        headers: { 'Content-Length': '6' },
      }),
    );

    const progressEvents: number[] = [];
    const file = await downloadDriveFile(
      'file-123',
      'sample.mkv',
      'video/x-matroska',
      'token-abc',
      6,
      (p) => progressEvents.push(p.percent),
    );

    expect(file.name).toBe('sample.mkv');
    expect(file.size).toBe(6);
    expect(progressEvents[progressEvents.length - 1]).toBe(100);
  });

  it('initiates a resumable upload preserving parent folder IDs', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(null, {
          status: 200,
          headers: { Location: 'https://www.googleapis.com/upload/session/xyz' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'uploaded-999',
            name: 'sample.mp4',
            webViewLink: 'https://drive.google.com/file/d/uploaded-999/view',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const blob = new Blob([new Uint8Array([10, 20, 30])], { type: 'video/mp4' });
    const uploaded = await uploadDriveFileResumable(
      blob,
      'sample.mp4',
      'video/mp4',
      ['folder-parent-1'],
      'token-abc',
    );

    expect(uploaded.id).toBe('uploaded-999');
    expect(uploaded.name).toBe('sample.mp4');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const initCallBody = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(initCallBody).toEqual({
      name: 'sample.mp4',
      parents: ['folder-parent-1'],
    });
  });

  it('throws a clear error when Drive download fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Unauthorized', { status: 401, statusText: 'Unauthorized' }),
    );

    await expect(
      downloadDriveFile('file-123', 'sample.mkv', 'video/x-matroska', 'bad-token', 100),
    ).rejects.toThrow('Drive download failed (401)');
  });

  it('downloads a public Drive file using an API key without an Authorization header', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(new Uint8Array([9, 8, 7]), {
        status: 200,
        headers: { 'Content-Length': '3' },
      }),
    );

    const file = await downloadPublicDriveFile(
      'public-123',
      'public.mp4',
      'video/mp4',
      'api-key-xyz',
      3,
    );

    expect(file.name).toBe('public.mp4');
    expect(file.size).toBe(3);
    expect(fetchMock.mock.calls[0][0]).toContain('key=api-key-xyz');
    expect(fetchMock.mock.calls[0][1]?.headers).toBeUndefined();
  });
});
