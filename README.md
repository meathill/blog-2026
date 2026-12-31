# 博客 2026

> Live: https://meathill.com

基于 `Next.js 16 + OpenNext + Cloudflare` 的个人博客项目。

## 项目目标

- 前端页面与交互使用 Next.js 重构
- 使用 WordPress 作为 Headless CMS 数据源
- 部分后台能力（如应用管理、同步备份）落在 Cloudflare D1
- 统一部署到 Cloudflare Workers

## 核心能力

- 文章列表、详情、分类、标签、搜索
- Admin 博客编辑器：集成 BlockNote 所见即所得编辑器，支持图文混排与自动保存
- AI 辅助创作：基于 OpenAI/Gemini 自动生成文章 slug、摘要、标签
- Open Graph 动态图片：基于 Satori 与边缘图片处理动态生成
- 后台搜索 + WordPress 老文章导入：`/admin/blog` 支持按标题/Slug/摘要搜索本地 D1 文章；
  有搜索词时联合搜索 WordPress，展示尚未导入本地的老文章，点「导入并编辑」写入 D1
- 应用（Apps）管理与标签管理
- 友情链接：`/friend`（英文 `/en/friend`），footer 固定入口；链接列表维护在 `src/app/[locale]/(public)/friend/page.tsx`

## 技术栈

- Next.js 16
- OpenNext (`@opennextjs/cloudflare`)
- Tailwind CSS v4
- Drizzle ORM + Cloudflare D1
- OpenAI & Google Generative AI SDKs
- Vitest + Testing Library

## 本地开发

```bash
pnpm install
pnpm dev
```

## 常用命令

```bash
# 生成 Workers 运行时类型（tsc 前置）
pnpm run cf-typegen

# 类型检查与格式化
pnpm typecheck
pnpm format

# 构建
pnpm build

# 预览（Cloudflare Workers 本地预览）
pnpm preview

# 测试
pnpm test
pnpm test:run
pnpm test:coverage

# 执行 D1 迁移（新增迁移请手写 migrations/NNNN_*.sql，勿运行 db:generate，详见 DEV_NOTE.md）
pnpm db:migrate:local
pnpm db:migrate:prod

# 部署
pnpm deploy
```

## 文档索引

- `TESTING.md`：测试策略与覆盖率
- `DEPLOYMENT.md`：部署流程
- `DEV_NOTE.md`：开发中长期约定与关键决策
- `WIP.md`：当前任务拆解
- `TODO.md`：长期维护事项
- `docs/tech-content-plan.md`：`/tech` 频道选题施工图（issue #6）
- `docs/seo-ahrefs-2026-09.md`：Ahrefs 全域 crawl 分组治理记录（issue #11）
- `docs/seo-sitemap-cleanup-2026-08.md`：历史 sitemap 清理盘点（issue #7）
- `docs/cache-isr-closeout-2026-10-22.md`：两层缓存与 R2 ISR 修复收尾记录（issue #17）
- `docs/blog-draft-*.md`：待发布博文草稿（含 Issue #12 的 `_rsc` prefetch 事故记录）
