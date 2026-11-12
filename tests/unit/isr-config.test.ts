import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PUBLIC_REVALIDATE_SECONDS } from '@/lib/cache-config';

function readText(name: string): string {
  return readFileSync(resolve(__dirname, '../../', name), 'utf-8');
}

describe('ISR 配置守卫', () => {
  it('wrangler.jsonc 必须有自引用、D1 tag cache 与 site-cache 增量缓存绑定，DO 队列已删除', () => {
    const raw = readText('wrangler.jsonc');
    // jsonc 带注释，只去掉整行注释（行内 // 可能是 URL，不能动）
    const json = raw.replace(/^\s*\/\/.*$/gm, '');
    const config = JSON.parse(json) as {
      name: string;
      services?: { binding: string; service: string }[];
      durable_objects?: { bindings: { name: string; class_name: string }[] };
      migrations?: { tag: string; new_sqlite_classes?: string[]; deleted_classes?: string[] }[];
      d1_databases?: { binding: string }[];
      r2_buckets?: { binding: string; bucket_name: string }[];
    };

    // memoryQueue 经自引用回打本 Worker 重验证
    expect(config.services ?? []).toEqual(
      expect.arrayContaining([{ binding: 'WORKER_SELF_REFERENCE', service: config.name }]),
    );
    expect(config.durable_objects).toBeUndefined();
    // 迁移历史只追加不改写
    expect(config.migrations).toEqual([
      { tag: 'v1', new_sqlite_classes: ['DOQueueHandler'] },
      { tag: 'v2', deleted_classes: ['DOQueueHandler'] },
    ]);
    expect((config.d1_databases ?? []).map((d) => d.binding)).toContain('NEXT_TAG_CACHE_D1');
    // Issue #17：恢复 ISR / fetch 增量缓存，复用已有 site-cache 桶。
    expect(config.r2_buckets ?? []).toEqual(
      expect.arrayContaining([{ binding: 'NEXT_INC_CACHE_R2_BUCKET', bucket_name: 'site-cache' }]),
    );
    expect((config.r2_buckets ?? []).map((b) => b.binding)).toContain('BUCKET');
  });

  it('自定义入口只包装缓存写入策略，Workers Cache 保留，不再导出 DO', () => {
    const json = readText('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, '');
    const config = JSON.parse(json) as {
      main: string;
      alias?: Record<string, string>;
      cache?: { enabled: boolean; cross_version_cache?: boolean };
    };
    expect(config.main).toBe('worker.ts');
    expect(config.alias?.['open-next-generated-worker']).toBe('./.open-next/worker.js');
    expect(config.cache?.enabled).toBe(true);
    expect(config.cache?.cross_version_cache).not.toBe(true);
    const worker = readText('worker.ts');
    expect(worker).toContain('runWithCacheWritePolicy(() => handler.fetch(request, env, ctx))');
    expect(worker).not.toContain('applyEdgeCachePolicy');
    expect(worker).not.toContain('DOQueueHandler');
    expect(readText('src/components/NotFoundContent.tsx')).toContain('data-blog-not-found="true"');
  });

  it('恢复 R2 增量缓存与 D1 tag cache，memoryQueue，不包 regional cache，关闭 cache interception', () => {
    const source = readText('open-next.config.ts');
    expect(source).toContain('createBlogIncrementalCache(r2IncrementalCache)');
    expect(source).toContain('tagCache: d1TagCache');
    expect(source).toContain('queue: memoryQueue');
    expect(source).toContain('overrides/queue/memory-queue');
    expect(source).not.toContain('do-queue');
    expect(readText('src/lib/blog-incremental-cache.ts')).not.toContain('withRegionalCache(');
    expect(source).toContain('enableCacheInterception: false');
    expect(source).toContain('edgeExternals');
    expect(source).not.toContain("incrementalCache: 'dummy'");
    expect(source).not.toContain("tagCache: 'dummy'");
    expect(source).not.toMatch(/kv-incremental-cache/);
    expect(readText('src/lib/blog-incremental-cache.ts')).toContain('withStoredRevalidate');
    expect(readText('src/lib/isr-freshness-cache.ts')).not.toContain('lastModified: now');
  });

  it('Issue #14：公开页数据源 TTL 与页面 ISR 对齐（>= 1h），不再有 300/900s 短 TTL', () => {
    const files = [
      'src/lib/wordpress/client.ts',
      'src/lib/wordpress/posts.ts',
      'src/lib/public-navigation.ts',
      'src/lib/public-apps.ts',
    ];
    for (const file of files) {
      const source = readText(file);
      expect(source, file).toContain('PUBLIC_REVALIDATE_SECONDS');
      expect(source, file).not.toMatch(/revalidate: [^,}]*\b(300|900)\b/);
      expect(source, file).not.toMatch(/_SECONDS = (300|900);/);
    }
    expect(readText('src/lib/wordpress/client.ts')).toContain('tags: [WP_CACHE_TAG]');
    expect(readText('src/lib/wordpress/posts.ts')).toContain('tags: [WP_CACHE_TAG]');
  });

  it('页面段 revalidate 字面量与 PUBLIC_REVALIDATE_SECONDS 一致（段配置不能引用常量）', () => {
    for (const page of ['src/app/[locale]/(public)/page.tsx', 'src/app/[locale]/(public)/posts/[...slug]/page.tsx']) {
      const match = readText(page).match(/^export const revalidate = (\d+);$/m);
      expect(match, page).not.toBeNull();
      expect(Number(match?.[1]), page).toBe(PUBLIC_REVALIDATE_SECONDS);
    }
  });

  // 全站 ISR（2026-09-27）：构建期 0 预渲染、0 次 WordPress 请求；页面首个请求渲染后进增量缓存
  const PUBLIC_DIR = resolve(__dirname, '../../src/app/[locale]/(public)');
  // 必须保持动态的页面：search 用 searchParams；app/* 显式 force-dynamic（D1 内容 + searchParams）；login 是客户端页
  const DYNAMIC_PAGES = ['search/page.tsx', 'app/page.tsx', 'app/[slug]/page.tsx', 'login/page.tsx'];

  function listPages(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) return listPages(full);
      return name === 'page.tsx' ? [relative(PUBLIC_DIR, full)] : [];
    });
  }

  it('公开页面（除显式动态页外）都以空 generateStaticParams 走按需 ISR，并注入 request locale', () => {
    const pages = listPages(PUBLIC_DIR).filter((page) => !DYNAMIC_PAGES.includes(page));
    expect(pages.length).toBeGreaterThan(10);
    for (const page of pages) {
      const source = readFileSync(join(PUBLIC_DIR, page), 'utf-8');
      expect(source, page).toMatch(/export async function generateStaticParams\(\) \{\s*return \[\];\s*\}/);
      expect(source, page).toContain('setRequestLocale(locale)');
      expect(source, page).not.toContain('force-dynamic');
    }
  });

  it('根 layout 不读请求头；[locale] layout 注入 locale；sitemap 请求时生成并缓存', () => {
    const root = readText('src/app/layout.tsx');
    expect(root).not.toContain('next-intl/server');
    expect(root).not.toContain('next/headers');
    expect(readText('src/app/[locale]/layout.tsx')).toContain('setRequestLocale(locale)');
    expect(readText('src/app/[locale]/(public)/layout.tsx')).toContain('setRequestLocale(locale)');
    const sitemap = readText('src/app/sitemap.ts');
    expect(sitemap).toContain("export const dynamic = 'force-dynamic'");
    expect(sitemap).toContain('unstable_cache');
    expect(sitemap).not.toMatch(/export const revalidate/);
  });
});
