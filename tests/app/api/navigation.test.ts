import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetCachedNavigationItems = vi.fn();

vi.mock('@/lib/public-navigation', () => ({
  getCachedNavigationItems: (...args: unknown[]) => mockGetCachedNavigationItems(...args),
}));

import { GET } from '@/app/api/navigation/route';

describe('/api/navigation route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCachedNavigationItems.mockResolvedValue([{ href: '/posts', label: '文章' }]);
  });

  it('无查询参数时回退到默认 zh + header', async () => {
    const res = await GET(new NextRequest('http://localhost/api/navigation'));
    const json = await res.json();

    expect(mockGetCachedNavigationItems).toHaveBeenCalledWith('zh', 'header');
    expect(json).toEqual({
      locale: 'zh',
      section: 'header',
      items: [{ href: '/posts', label: '文章' }],
    });
  });

  it('支持显式指定 locale=en 与 section=footer', async () => {
    mockGetCachedNavigationItems.mockResolvedValue([{ href: '/privacy', label: 'Privacy' }]);

    const res = await GET(new NextRequest('http://localhost/api/navigation?locale=en&section=footer'));
    const json = await res.json();

    expect(mockGetCachedNavigationItems).toHaveBeenCalledWith('en', 'footer');
    expect(json).toEqual({
      locale: 'en',
      section: 'footer',
      items: [{ href: '/privacy', label: 'Privacy' }],
    });
  });
});
