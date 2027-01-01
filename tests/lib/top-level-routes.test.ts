import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { ROOT_NON_LOCALE_ROUTES, TOP_LEVEL_ROUTE_SET, TOP_LEVEL_ROUTES } from '@/lib/top-level-routes';
import { processContent } from '@/lib/wordpress/content';

vi.mock('@/i18n/routing', () => ({
  routing: {
    locales: ['en', 'zh'],
    defaultLocale: 'zh',
  },
}));

const APP_DIR = resolve(process.cwd(), 'src/app');

function isRouteGroup(segment: string): boolean {
  return segment.startsWith('(') && segment.endsWith(')');
}

function isDynamicSegment(segment: string): boolean {
  return segment.startsWith('[') && segment.endsWith(']');
}

function hasFileExtension(segment: string): boolean {
  return /\.[a-z0-9]{2,5}$/i.test(segment);
}

// 递归穿过 (public) 等路由组目录，提取当前层级实际暴露在 URL 第一段的静态路由名
function collectFirstStaticSegments(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const segments: string[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const name = entry.name;
    if (name.startsWith('.') || name.startsWith('_')) continue;

    if (isRouteGroup(name)) {
      segments.push(...collectFirstStaticSegments(join(dir, name)));
      continue;
    }

    if (isDynamicSegment(name) || hasFileExtension(name)) {
      continue;
    }

    segments.push(name);
  }

  return [...new Set(segments)].sort();
}

describe('TOP_LEVEL_ROUTES 与 src/app 实际路由同步守卫', () => {
  const localeDir = join(APP_DIR, '[locale]');
  const localeTopRoutes = collectFirstStaticSegments(localeDir);
  const rootTopRoutes = collectFirstStaticSegments(APP_DIR);

  it('src/app/[locale] 下的所有顶层静态路由（含路由组内页面）均已在 TOP_LEVEL_ROUTES 注册', () => {
    const missing = localeTopRoutes.filter((route) => !TOP_LEVEL_ROUTE_SET.has(route));
    expect(missing).toEqual([]);
  });

  it('src/app 根级的所有非动态、无扩展名路由目录均已在 TOP_LEVEL_ROUTES 或 ROOT_NON_LOCALE_ROUTES 注册', () => {
    const rootNonLocaleSet = new Set<string>(ROOT_NON_LOCALE_ROUTES);
    const missing = rootTopRoutes.filter((route) => !TOP_LEVEL_ROUTE_SET.has(route) && !rootNonLocaleSet.has(route));
    expect(missing).toEqual([]);
  });

  it('middleware-helpers 复用同一份 TOP_LEVEL_ROUTES 定义', async () => {
    const helpers = await import('@/lib/middleware-helpers');
    expect(helpers.TOP_LEVEL_ROUTES).toBe(TOP_LEVEL_ROUTES);
    expect(helpers.TOP_LEVEL_ROUTE_SET).toBe(TOP_LEVEL_ROUTE_SET);
  });

  it('所有实际存在的站点顶层路由在正文内链中都不会被重写为 /posts/*', () => {
    const allSiteTopRoutes = [...new Set([...localeTopRoutes, ...rootTopRoutes])];

    for (const route of allSiteTopRoutes) {
      expect(processContent(`<a href="/${route}">link</a>`)).toBe(`<a href="/${route}">link</a>`);
      expect(processContent(`<a href="https://meathill.com/${route}">link</a>`)).toBe(
        `<a href="https://meathill.com/${route}">link</a>`,
      );
      expect(processContent(`<a href="https://www.meathill.com/${route}">link</a>`)).toBe(
        `<a href="/${route}">link</a>`,
      );
    }

    for (const route of localeTopRoutes) {
      expect(processContent(`<a href="/en/${route}">link</a>`)).toBe(`<a href="/en/${route}">link</a>`);
    }
  });
});
