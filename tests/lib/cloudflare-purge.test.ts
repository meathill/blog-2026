import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { purgeCloudflareCache } from '@/lib/cloudflare-purge';

describe('purgeCloudflareCache', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('缺少 CF_ZONE_ID 或 CLOUDFLARE_PURGE_TOKEN 时跳过清理并返回 warning', async () => {
    const noZone = await purgeCloudflareCache({ CLOUDFLARE_PURGE_TOKEN: 'tok' });
    expect(noZone).toEqual({
      success: false,
      warning: expect.stringContaining('未配置 CF_ZONE_ID / CLOUDFLARE_PURGE_TOKEN'),
    });

    const noToken = await purgeCloudflareCache({ CF_ZONE_ID: 'zone-1' });
    expect(noToken.success).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('Cloudflare API 返回 success: true 时成功完成', async () => {
    mockFetch.mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await purgeCloudflareCache({
      CF_ZONE_ID: 'zone-123',
      CLOUDFLARE_PURGE_TOKEN: 'secret-token',
    });

    expect(result).toEqual({ success: true });
    expect(mockFetch).toHaveBeenCalledWith('https://api.cloudflare.com/client/v4/zones/zone-123/purge_cache', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer secret-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ purge_everything: true }),
    });
  });

  it('Cloudflare API 返回 errors 列表时拼接错误详情到 warning', async () => {
    mockFetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          errors: [{ message: 'Invalid token' }, { message: 'Rate limited' }],
        }),
        { status: 403 },
      ),
    );

    const result = await purgeCloudflareCache({
      CF_ZONE_ID: 'zone-123',
      CLOUDFLARE_PURGE_TOKEN: 'bad-token',
    });

    expect(result).toEqual({
      success: false,
      warning: '边缘缓存清理失败:Invalid token; Rate limited',
    });
  });

  it('Cloudflare API 返回失败且无 errors 字段时回退显示 HTTP 状态码', async () => {
    mockFetch.mockResolvedValue(new Response(JSON.stringify({ success: false }), { status: 502 }));

    const result = await purgeCloudflareCache({
      CF_ZONE_ID: 'zone-123',
      CLOUDFLARE_PURGE_TOKEN: 'tok',
    });

    expect(result).toEqual({
      success: false,
      warning: '边缘缓存清理失败:502',
    });
  });

  it('网络异常或非 Error 抛错时捕获并返回 warning', async () => {
    mockFetch.mockRejectedValueOnce(new Error('socket hang up'));
    const errResult = await purgeCloudflareCache({
      CF_ZONE_ID: 'zone-123',
      CLOUDFLARE_PURGE_TOKEN: 'tok',
    });
    expect(errResult).toEqual({
      success: false,
      warning: '边缘缓存清理异常:socket hang up',
    });

    mockFetch.mockRejectedValueOnce('raw failure');
    const rawResult = await purgeCloudflareCache({
      CF_ZONE_ID: 'zone-123',
      CLOUDFLARE_PURGE_TOKEN: 'tok',
    });
    expect(rawResult).toEqual({
      success: false,
      warning: '边缘缓存清理异常:raw failure',
    });
  });
});
