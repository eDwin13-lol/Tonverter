import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractDriveFileId, fetchPublicDriveFileMetadata } from '../driveLink';

describe('driveLink', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('extractDriveFileId', () => {
    it('extracts IDs from standard Google Drive share URLs', () => {
      expect(
        extractDriveFileId('https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view?usp=sharing'),
      ).toBe('1aBcDeFgHiJkLmNoPqRsTuVwXyZ');
      expect(
        extractDriveFileId('https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/edit'),
      ).toBe('1aBcDeFgHiJkLmNoPqRsTuVwXyZ');
      expect(
        extractDriveFileId('https://drive.google.com/open?id=1aBcDeFgHiJkLmNoPqRsTuVwXyZ'),
      ).toBe('1aBcDeFgHiJkLmNoPqRsTuVwXyZ');
      expect(
        extractDriveFileId('https://drive.google.com/uc?export=download&id=1aBcDeFgHiJkLmNoPqRsTuVwXyZ'),
      ).toBe('1aBcDeFgHiJkLmNoPqRsTuVwXyZ');
      expect(
        extractDriveFileId('https://docs.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view'),
      ).toBe('1aBcDeFgHiJkLmNoPqRsTuVwXyZ');
    });

    it('rejects non-Drive or invalid URLs', () => {
      expect(extractDriveFileId('')).toBeNull();
      expect(extractDriveFileId('not a url')).toBeNull();
      expect(extractDriveFileId('https://example.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view')).toBeNull();
      expect(extractDriveFileId('https://drive.google.com/drive/folders/1aBcDeFgHiJkLmNoPqRsTuVwXyZ')).toBeNull();
      expect(extractDriveFileId('https://drive.google.com/file/d/short/view')).toBeNull();
    });
  });

  describe('fetchPublicDriveFileMetadata', () => {
    it('fetches metadata using API key and marks the file as a public link', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: '1aBcDeFgHiJkLmNoPqRsTuVwXyZ',
            name: 'clip.mp4',
            mimeType: 'video/mp4',
            size: '2048',
            webViewLink: 'https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const file = await fetchPublicDriveFileMetadata('1aBcDeFgHiJkLmNoPqRsTuVwXyZ', 'test-api-key');

      expect(file).toEqual({
        id: '1aBcDeFgHiJkLmNoPqRsTuVwXyZ',
        name: 'clip.mp4',
        mimeType: 'video/mp4',
        sizeBytes: 2048,
        webViewLink: 'https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view',
        isPublicLink: true,
      });
      expect(fetchMock.mock.calls[0][0]).toContain('key=test-api-key');
    });

    it('returns a helpful error on 403/404 responses', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response('Forbidden', { status: 403 }),
      );

      await expect(
        fetchPublicDriveFileMetadata('1aBcDeFgHiJkLmNoPqRsTuVwXyZ', 'test-api-key'),
      ).rejects.toThrow('Anyone with the link');
    });

    it('rejects Google Workspace items or folders', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: '1aBcDeFgHiJkLmNoPqRsTuVwXyZ',
            name: 'My Folder',
            mimeType: 'application/vnd.google-apps.folder',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await expect(
        fetchPublicDriveFileMetadata('1aBcDeFgHiJkLmNoPqRsTuVwXyZ', 'test-api-key'),
      ).rejects.toThrow('Google Workspace item or folder');
    });

    it('throws when API key is missing', async () => {
      await expect(
        fetchPublicDriveFileMetadata('1aBcDeFgHiJkLmNoPqRsTuVwXyZ', '   '),
      ).rejects.toThrow('Google API Key is required');
    });
  });
});
