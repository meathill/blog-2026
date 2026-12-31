import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetCloudflareContext = vi.fn();

vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: (...args: unknown[]) => mockGetCloudflareContext(...args),
}));

import { GET } from '@/app/feed/[[...path]]/route';

describe('/feed/[[...path]] route', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', mockFetch);
    mockGetCloudflareContext.mockResolvedValue({
      env: {
        WORDPRESS_API_URL: 'https://blog.meathill.com/wp-json/wp/v2',
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('缺少 WORDPRESS_API_URL 环境变量时返回 500', async () => {
    mockGetCloudflareContext.mockResolvedValue({ env: {} });

    const res = await GET(new NextRequest('https://meathill.com/feed'), {
      params: Promise.resolve({}),
    });

    expect(res.status).toBe(500);
    expect(await res.text()).toContain('Missing WORDPRESS_API_URL');
  });

  it('根路径 /feed 代理到源站无尾斜杠 /feed 并附带缓存头', async () => {
    mockFetch.mockResolvedValue(new Response('<rss><channel></channel></rss>', { status: 200 }));

    const res = await GET(new NextRequest('https://meathill.com/feed'), {
      params: Promise.resolve({}),
    });

    expect(mockFetch).toHaveBeenCalledWith(
      'https://blog.meathill.com/feed',
      expect.objectContaining({
        headers: { Accept: 'application/rss+xml, application/xml' },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/xml; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toContain('s-maxage=3600');
    expect(await res.text()).toContain('<rss>');
  });

  it('子路径按段编码并构造无尾斜杠嵌套 feed 地址', async () => {
    mockFetch.mockResolvedValue(new Response('<rss/>', { status: 200 }));

    const res = await GET(new NextRequest('https://meathill.com/feed/tag/父亲节'), {
      params: Promise.resolve({ path: ['tag', '父亲节'] }),
    });

    expect(mockFetch).toHaveBeenCalledWith(
      `https://blog.meathill.com/tag/${encodeURIComponent('父亲节')}/feed`,
      expect.anything(),
    );
    expect(res.status).toBe(200);
  });

  it('源站返回非 2xx 时透传状态码，请求异常时返回 500', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockFetch.mockResolvedValueOnce(new Response('Not Found', { status: 404 }));

    const res404 = await GET(new NextRequest('https://meathill.com/feed/tag/none'), {
      params: Promise.resolve({ path: ['tag', 'none'] }),
    });
    expect(res404.status).toBe(404);

    mockFetch.mockRejectedValueOnce(new Error('origin timeout'));
    const res500 = await GET(new NextRequest('https://meathill.com/feed'), {
      params: Promise.resolve({}),
    });
    expect(res500.status).toBe(500);
    expect(await res500.text()).toContain('origin timeout');

    errorSpy.mockRestore();
  });
});
