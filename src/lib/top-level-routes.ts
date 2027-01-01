// 站点顶层路由单一数据源（保持零运行时依赖，供 middleware 与正文内链重写共用，避免单测拖入 next-intl）。
// 新增 src/app/[locale] 下的顶层页面路由时必须同步更新此处（由 tests/lib/top-level-routes.test.ts 自动守卫）。
export const TOP_LEVEL_ROUTES = [
  'about',
  'friend',
  'privacy',
  'terms',
  'app',
  'skills',
  'solutions',
  'posts',
  'category',
  'tag',
  'login',
  'search',
  'api',
  '_next',
  'admin',
  'tech',
  'cloudflare-billing-helper',
] as const;

export const TOP_LEVEL_ROUTE_SET: ReadonlySet<string> = new Set(TOP_LEVEL_ROUTES);

// 位于 src/app 根级（不走 [locale] 路由树，由 middleware matcher 排除）且不应被正文内链重写为 /posts/* 的路由前缀。
export const ROOT_NON_LOCALE_ROUTES = ['feed'] as const;
