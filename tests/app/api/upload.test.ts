import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetSession = vi.fn();
const mockHeaders = vi.fn();
const mockUploadToR2 = vi.fn();

vi.mock('@/lib/auth', () => ({
  getAuth: () => ({
    api: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  }),
}));

vi.mock('next/headers', () => ({
  headers: (...args: unknown[]) => mockHeaders(...args),
}));

vi.mock('@/lib/mcp/upload', async () => {
  const actual = await vi.importActual<typeof import('@/lib/mcp/upload')>('@/lib/mcp/upload');
  return {
    ...actual,
    uploadToR2: (...args: unknown[]) => mockUploadToR2(...args),
  };
});

import { POST } from '@/app/api/upload/route';
import { UploadError } from '@/lib/mcp/upload';

function buildUploadRequest(file?: File): NextRequest {
  const formData = new FormData();
  if (file) {
    formData.set('file', file);
  }
  const req = new NextRequest('http://localhost/api/upload', {
    method: 'POST',
  });
  vi.spyOn(req, 'formData').mockResolvedValue(formData);
  return req;
}

describe('/api/upload route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers());
    mockGetSession.mockResolvedValue({ user: { id: 'admin-1' } });
  });

  it('未登录时返回 401', async () => {
    mockGetSession.mockResolvedValue(null);

    const res = await POST(buildUploadRequest(new File(['a'], 'a.png', { type: 'image/png' })));

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
    expect(mockUploadToR2).not.toHaveBeenCalled();
  });

  it('缺少上传文件时返回 400', async () => {
    const res = await POST(buildUploadRequest());

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'No file provided' });
  });

  it('上传成功时返回 R2 公开 URL', async () => {
    mockUploadToR2.mockResolvedValue({ key: 'k.png', url: 'https://i.meathill.com/k.png' });
    const file = new File(['hello'], 'cover.png', { type: 'image/png' });

    const res = await POST(buildUploadRequest(file));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: 'https://i.meathill.com/k.png' });
    expect(mockUploadToR2).toHaveBeenCalledWith(
      expect.objectContaining({
        byteLength: 5,
        contentType: 'image/png',
        filename: 'cover.png',
      }),
    );
  });

  it('UploadError 透传状态码，未知异常返回 500', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockUploadToR2.mockRejectedValueOnce(new UploadError('Unsupported content type', 415));

    const res415 = await POST(buildUploadRequest(new File(['x'], 'x.pdf', { type: 'application/pdf' })));
    expect(res415.status).toBe(415);
    expect(await res415.json()).toEqual({ error: 'Unsupported content type' });

    mockUploadToR2.mockRejectedValueOnce(new Error('R2 offline'));
    const res500 = await POST(buildUploadRequest(new File(['x'], 'x.png', { type: 'image/png' })));
    expect(res500.status).toBe(500);
    expect(await res500.json()).toEqual({ error: 'R2 offline' });

    errSpy.mockRestore();
  });
});
