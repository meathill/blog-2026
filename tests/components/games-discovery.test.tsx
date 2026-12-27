import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Products from '@/components/home/Products';

const page = vi.hoisted(() => ({ locale: 'zh' }));
vi.mock('next-intl/server', () => ({
  getLocale: async () => page.locale,
  getTranslations: async () => (key: string) => key,
}));
vi.mock('@/lib/public-apps', () => ({ getCachedFeaturedApps: async () => [] }));
vi.mock('@/components/ProductCard', () => ({ default: () => null }));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

describe('游戏厅入口', () => {
  it.each([
    ['zh', '肉山游戏厅'],
    ['en', 'Meathill Games'],
  ])('%s 首页无需后台推荐也能发现游戏厅', async (locale, title) => {
    page.locale = locale;
    render(await Products());
    const link = screen.getByRole('link', { name: new RegExp(title) });
    expect(link).toHaveAttribute('href', 'https://games.meathill.com/');
    expect(link).not.toHaveAttribute('rel', expect.stringContaining('nofollow'));
  });
});
