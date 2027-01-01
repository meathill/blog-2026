import type { withRegionalCache } from '@opennextjs/cloudflare/overrides/incremental-cache/regional-cache';

export type IncrementalCache = Parameters<typeof withRegionalCache>[0];
type CacheEntryLike = { value?: unknown; lastModified?: number };
type RouteCacheControl = { revalidate: number | false; expire?: number };
export type RouteCacheControls = {
  get(key: string): RouteCacheControl | undefined;
  set(key: string, control: RouteCacheControl): void;
};

type SharedCacheControlsInstance = {
  constructor?: {
    cacheControls?: RouteCacheControls;
  };
};

// Next 16.3.8+ / 16.5 的 SharedCacheControls.get(route, owner) 需要 owner 计算 scoped key，
// 其底层静态 Map SharedCacheControls.cacheControls 直接以传给 CacheHandler 的 storageKey 为键。
// 从当前 Next 实例的 cacheControls.constructor 取底层 Map，既避免跨 bundle 副本错位，又无需反查 owner。
function getRouteCacheControls(): RouteCacheControls | undefined {
  const instance = (globalThis as { __incrementalCache?: { cacheControls?: SharedCacheControlsInstance } })
    .__incrementalCache?.cacheControls;
  return instance?.constructor?.cacheControls;
}

function normalizeCacheControlKey(key: string): string {
  if (key.startsWith('/route-cache/') || key.startsWith('route-cache/')) {
    return key.startsWith('/') ? key : `/${key}`;
  }
  return key.replace(/(?:\/index)?\/?$/, '') || '/';
}

export function restoreStoredRevalidate(
  key: string,
  entry: CacheEntryLike,
  controls: RouteCacheControls | undefined,
): void {
  if (!controls || !entry.value || typeof entry.value !== 'object') return;
  const value = entry.value as { type?: string; revalidate?: unknown };
  if (!['app', 'page', 'route', 'redirect'].includes(value.type ?? '')) return;
  const { revalidate } = value;
  if (revalidate !== false && (typeof revalidate !== 'number' || !Number.isFinite(revalidate) || revalidate < 0)) {
    return;
  }
  const controlKey = normalizeCacheControlKey(key);
  // 当前实例已记录的路由配置优先，保留 expire 等 Next 原生设置。
  if (controls.get(controlKey) === undefined) controls.set(controlKey, { revalidate });
}

export function withStoredRevalidate(
  store: IncrementalCache,
  getControls: () => RouteCacheControls | undefined = getRouteCacheControls,
): IncrementalCache {
  return {
    name: store.name,
    get: (async (key: string, cacheType?: 'cache' | 'fetch' | 'composable') => {
      const entry = await store.get(key, cacheType);
      if (entry && (cacheType === undefined || cacheType === 'cache')) {
        restoreStoredRevalidate(key, entry, getControls());
      }
      // 不修改时间戳或响应头；过期、tag 失效和剩余 TTL 由 Next / OpenNext 原生处理。
      return entry;
    }) as IncrementalCache['get'],
    set: (key, value, cacheType) => store.set(key, value, cacheType),
    delete: (key) => store.delete(key),
  };
}
