import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetCloudflareContext = vi.fn();

vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: (...args: unknown[]) => mockGetCloudflareContext(...args),
}));

import { fetchRemoteImage, MAX_UPLOAD_BYTES, UploadError, uploadToR2 } from '@/lib/mcp/upload';

describe('mcp/upload', () => {
  const mockFetch = vi.fn();
  const mockPut = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', mockFetch);
    mockPut.mockResolvedValue(undefined);
    mockGetCloudflareContext.mockResolvedValue({
      env: {
        BUCKET: { put: mockPut },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  describe('uploadToR2', () => {
    it('拒绝不在白名单中的 MIME 类型（415）', async () => {
      await expect(
        uploadToR2({
          bytes: new Uint8Array([1, 2, 3]),
          byteLength: 3,
          contentType: 'application/pdf',
        }),
      ).rejects.toEqual(expect.objectContaining({ name: 'UploadError', status: 415 }));
    });

    it('拒绝超过 8MB 上限的文件（413）', async () => {
      await expect(
        uploadToR2({
          bytes: new Uint8Array(1),
          byteLength: MAX_UPLOAD_BYTES + 1,
          contentType: 'image/png',
        }),
      ).rejects.toEqual(expect.objectContaining({ status: 413 }));
    });

    it('未配置 R2 BUCKET 绑定时抛出 500', async () => {
      mockGetCloudflareContext.mockResolvedValue({ env: {} });

      await expect(
        uploadToR2({
          bytes: new Uint8Array([1]),
          byteLength: 1,
          contentType: 'image/png',
        }),
      ).rejects.toEqual(expect.objectContaining({ message: 'R2 bucket not configured', status: 500 }));
    });

    it('无文件名时按 MIME 生成默认文件名，有文件名时净化特殊字符并剥离资源域名尾斜杠', async () => {
      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('00000000-0000-0000-0000-000000000001');
      vi.stubEnv('NEXT_PUBLIC_ASSETS_URL', 'https://assets.example.com/');

      const resDefault = await uploadToR2({
        bytes: new Uint8Array([1, 2]),
        byteLength: 2,
        contentType: 'image/webp',
      });
      expect(resDefault).toEqual({
        key: '00000000-0000-0000-0000-000000000001-upload.webp',
        url: 'https://assets.example.com/00000000-0000-0000-0000-000000000001-upload.webp',
      });
      expect(mockPut).toHaveBeenCalledWith('00000000-0000-0000-0000-000000000001-upload.webp', expect.any(Uint8Array), {
        httpMetadata: { contentType: 'image/webp' },
      });

      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('00000000-0000-0000-0000-000000000002');
      const resNamed = await uploadToR2({
        bytes: new Uint8Array([3, 4]),
        byteLength: 2,
        contentType: 'image/jpeg',
        filename: 'my cover@2026!.JPG',
      });
      expect(resNamed.key).toBe('00000000-0000-0000-0000-000000000002-my-cover-2026-.JPG');
    });
  });

  describe('fetchRemoteImage', () => {
    it('拒绝非法 URL 或非 https 协议（400）', async () => {
      await expect(fetchRemoteImage('not a url')).rejects.toThrow(UploadError);
      await expect(fetchRemoteImage('http://example.com/a.png')).rejects.toEqual(
        expect.objectContaining({ message: 'sourceUrl must use https', status: 400 }),
      );
    });

    it('上游请求非 2xx 时抛出 400', async () => {
      mockFetch.mockResolvedValue(new Response('Not Found', { status: 404 }));

      await expect(fetchRemoteImage('https://example.com/missing.png')).rejects.toEqual(
        expect.objectContaining({ message: 'Fetch failed: 404', status: 400 }),
      );
    });

    it('上游 Content-Type 不允许时抛出 415', async () => {
      mockFetch.mockResolvedValue(
        new Response('<html></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        }),
      );

      await expect(fetchRemoteImage('https://example.com/page')).rejects.toEqual(
        expect.objectContaining({ status: 415 }),
      );
    });

    it('Content-Length 头或实际字节数超过上限时抛出 413', async () => {
      mockFetch.mockResolvedValueOnce(
        new Response('x', {
          status: 200,
          headers: {
            'Content-Type': 'image/png',
            'Content-Length': String(MAX_UPLOAD_BYTES + 100),
          },
        }),
      );
      await expect(fetchRemoteImage('https://example.com/huge-header.png')).rejects.toEqual(
        expect.objectContaining({ status: 413 }),
      );

      const bigBuffer = new Uint8Array(MAX_UPLOAD_BYTES + 1);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'image/png' }),
        arrayBuffer: async () => bigBuffer.buffer,
      });
      await expect(fetchRemoteImage('https://example.com/huge-body.png')).rejects.toEqual(
        expect.objectContaining({ status: 413 }),
      );
    });

    it('合法远程图片拉取成功并归一化 contentType', async () => {
      const payload = new Uint8Array([137, 80, 78, 71]);
      mockFetch.mockResolvedValue(
        new Response(payload, {
          status: 200,
          headers: { 'Content-Type': 'IMAGE/PNG; charset=binary' },
        }),
      );

      const result = await fetchRemoteImage('https://example.com/ok.png');

      expect(result.contentType).toBe('image/png');
      expect(result.byteLength).toBe(4);
      expect(new Uint8Array(result.bytes)).toEqual(payload);
    });
  });
});
