# 开发笔记

记录需要长期关注的工程约定与关键设计。

## 运行时与部署

- 运行时：Node.js（Cloudflare `nodejs_compat`）
- 部署：OpenNext + Cloudflare Workers
- 数据：
  - WordPress（内容主源）
  - D1（后台数据与同步备份）

博文写作与发布链路（2026-07-25 起唯一）：

1. **后台编辑器**：使用 `/admin/blog` 内置的 BlockNote 编辑器。文章内容以 Block JSON 格式存储在 D1，同时生成 Markdown/HTML 快照，并同步至 WordPress。
2. ~~**Notion 同步（遗留）**~~：`Notion -> D1 备份 -> WordPress` 已随 `a540fec` 下线（同步接口与模块删除，`/api/sync-notion` 不存在）。
   `blog_posts` 等表的 `notion_post_backups` 备份表保留不动（历史数据，无迁移删除计划）；
   `content-processor` 仍兼容 `notion.so/image` 图片 URL（历史正文引用）。

时间规则：

- 当 `published_at` 为空时，视为待首次发布
- 仅当 `last_update_time > published_at + 60s` 才重新同步

## 代码组织

### WordPress 模块

`src/lib/wordpress/`：

- `client.ts`：请求与认证
- `posts.ts`：文章与媒体
- `taxonomies.ts`：分类与标签
- `types.ts`：类型定义
- `index.ts`：统一导出

### 测试

- 测试目录统一为 `tests/`
- 使用 `vitest.config.ts` 控制 include 与 coverage

## 已落地特性

- 动态 OG 图：`src/app/api/og/post/route.tsx`
- 旧链接重定向：`src/middleware.ts`
- 博客后台编辑器：`/admin/blog`，支持 AI 元数据生成。
- 博客后台搜索 + WordPress 老文章导入：`/admin/blog` 支持按标题/Slug/摘要搜索本地 D1 文章；
  有搜索词时联合搜索 WordPress，展示尚未导入本地的老文章，点「导入并编辑」写入 D1（`wpPostId` 已关联）
  后跳转编辑器；后续编辑发布走既有的 D1→WP 同步（`syncBlogPostToWordPress` 见 `wpPostId` 会走
  update 而非 create），不需要单独的"同步回 WordPress"逻辑。
- 性能优化：第三方脚本延迟加载、首页图片 loader 适配。
- 代码块编辑器增强：语言选择、文件名标注、mermaid 图表（编辑器内实时预览 + 发布页渲染成图），
  详见「已知限制与解法」的「代码块 codeBlock 是本地 fork」条目。

## 关键设计策略

### AI 服务

统一通过 `AI_MODEL` 环境变量控制 provider。
- `gemini*`：使用 `@google/genai`。
- 其他：使用 `openai` SDK（兼容 OpenAI 格式的代理）。

### WP 源站访问韧性（2026-10-05）

源站（Tunnel→Caddy→PHP-FPM→TiDB）偶发挂起，Cloudflare 要等满 100s 才回 524，冷渲染文章页会跟着挂起后 500。对策（`src/lib/wordpress/client.ts`）：

- `wpFetch` 每次请求带 `AbortSignal.timeout(30s)`：30s 快速失败远好于挂满 100s，同时给源站冷启动（15s+）留余量。
- 网络错误/5xx 对 **GET** 自动重试 1 次（间隔 1s）；写操作不重试（非幂等，避免重复创建）。4xx 确定失败不重试。
- 源站故障时文章页仍会 500，但 `src/app/[locale]/error.tsx` 提供友好错误页（重试 + 回首页）。**刻意保持 500 而不是 200 占位/404**：5xx 对 SEO 是"稍后重试"，不摘索引；边缘 Workers Cache 的 SWR（1h + stale 1d）兜住近期访问过的页面。
- 定性为瞬时抖动，未开启 observability、未改源站；若复发再按日志时间点查 TiDB 连接与 PHP-FPM。

### 性能优化 (Web Vitals)

- **第三方脚本**：Google Adsense/GA 等脚本在 `ThirdPartyScripts` 组件中延迟加载。在用户滚动超过首屏或空闲时才注入。
- **GDPR 同意（Issue #20）**：GA init 内联脚本里 `gtag('consent','default')`（四项 denied + `region` 国家码列表 + `wait_for_update: 500`，见 `src/lib/consent.ts`）须先于 `gtag('config')` 注入；命中区域由 Google 按访问 IP 判定。同意 UI 用 Google「隐私权和消息」CMP（认证 CMP，TCF）——在 AdSense 后台配置发布，它随 adsbygoogle.js 下发，因此只出现在投放广告的页面，并自动在页面上加「隐私和 Cookie 设置」撤回入口；如需手动触发可用 `googlefc.callbackQueue.push(googlefc.showRevocationMessage)`。**不要自己按同意状态拦截 AdSense 加载**——adsbygoogle.js 不加载，CMP 永远不会出现。
- **图片加载**：全站 `next/image` 使用自定义 `image-loader.ts`，对接 Cloudflare 的 `/cdn-cgi/image/` 路径，实现边缘裁剪与格式转换。
- **导航预取（Issue #16）**：`@/i18n/routing` 的 `Link` 默认 `prefetch={false}`。主导航和品牌链到 `/`、`/about`、`/skills`、`/app`（含 `/en`）的 RSC 预取占了 Workers CPU。需要预取时显式传 `prefetch={true}`。代码里没有 `router.prefetch`。
- **OG 边缘缓存（Issue #16）**：`next.config` 的 `Cloudflare-CDN-Cache-Control: no-store` 排除 `/api/og/*`（这条头优先于 `Cache-Control`）。成功图由 `ogImageHeaders` 写 `max-age=86400`；404 和 `?refresh=1` 为 `no-store`。Workers cache key 含查询串，不同 slug 不会撞车。
- **空 slug（Issue #16）**：`null` 进模板会变成路径段 `null`。`isPublicSlug` 拒绝空值以及字面量 `null` / `undefined`，链接、sitemap、搜索降级路径都不生成。
- **favicon**：浏览器会自己请求 `/favicon.ico`。文件在 `public/favicon.ico`，由静态资源返回，不走页面 404。

### 环境变量

- `NEXT_PUBLIC_` 变量：应在构建时提供，以便注入代码。同时在 `wrangler.jsonc` 的 `vars` 中保留一份记录，方便在 Cloudflare Dashboard 管理。
- **运行时变量/Secrets**：通过 `getCloudflareContext()` 获取。

## 维护约定

- 优先抽离重复业务逻辑，再考虑样式层重构
- 基础 UI 封装（`src/components/ui/*`）视为设计系统层，非必要不频繁改动
- 大改动前先补测试，再落代码

## 数据库迁移（D1 + Drizzle）

- **迁移以 `migrations/*.sql` 文件 + wrangler 为准，不是 drizzle journal**。历史上 journal
  （`migrations/meta/_journal.json`）只更新到 `0004`，但 `0005`/`0006` 等文件已通过
  `wrangler d1 migrations apply` 应用。因此**不要跑 `drizzle-kit generate`**（会按 0004 快照重新 diff，
  生成重复建表语句导致 apply 失败）。新增列时**手写下一个 `NNNN_xxx.sql`**（ALTER TABLE …，
  用 `--> statement-breakpoint` 分隔），再 `pnpm db:migrate:local` / `db:migrate:prod` 应用。
- `apps.featured`（boolean/integer）+ `apps.sort_order`（integer）于 `0006_app_featured.sql` 加入，
  用于首页「重点产品」：`getCachedFeaturedApps` 取 `featured=1` 按 `sort_order` 排序（缓存 15min，
  发布后用 `revalidateAfterAppMutation` 失效）。后台 `/admin/apps` 可勾选 Featured + 设排序。

## 已知限制与解法

### 代码块 codeBlock 是本地 fork（语言/文件名/高亮/mermaid，2026-07-20 起）

`src/lib/blog-code-block.ts` 整份 fork 自 `@blocknote/core` 的 `src/blocks/Code/block.ts`（用
`createBlockConfig`/`createBlockSpec`/`createExtension`/`getLanguageId` 这些公开导出搭的，不是碰内部私有
API）。原因：BlockNote 的 `createCodeBlockSpec()` propSchema 写死只有 `language`，没有扩展点，加不了
`filename` 字段，只能整份 fork 才能塞进文件名 UI + mermaid 实时预览面板。

- **BlockNote 已到 `0.52.1`（`a540fec`，2026-07-25），fork 无需迁移**：实测 0.52 的 block `content`
  类型是 `"inline" | "table" | "none" | "plain"`（见上游 `schema/blocks/internal.d.ts`），`'inline'`
  仍被完整支持，fork 的 inline-array 语义在 0.52.1 下照常工作（编辑器测试全过）。以后升级仍要
  重新对比上游 `Code/block.ts`（上游默认 codeBlock 已切 `plain`，fork 保持 `inline` 是有意为之，
  **不要"顺手"改成 `plain`**：prosemirror-highlight 只处理 `inlineContent` 节点，改了高亮会静默失效，
  `tests/lib/blog-code-block.test.ts` 有守卫）。
- 语言 id 直接对齐 highlight.js 自己的语言名（`src/config/code-block-languages.ts` 和
  `src/config/highlight-languages.json`/`CodeHighlight.tsx` 的 `ALIASES` 共用同一套词表），编辑器和
  前端高亮之间不设翻译层。默认语言 key 保留 BlockNote 自己的硬编码值 `'text'`（没有改成
  `'plaintext'`），避免历史草稿/文章重新打开编辑器时下拉选项错位。
- **`mermaid` 只在浏览器端动态 import**（`src/lib/mermaid-render.ts`，`import('mermaid')` 在
  `'use client'` 组件的 `useEffect`/DOM 事件回调里触发），不会被 Cloudflare Workers 运行时求值，不会
  踩 `turndown` 那种 CJS-under-Workers 的坑（见下面「HTML → Markdown 转换」条目）。
- 文件名走 `data-filename` 属性 + CSS `::before`（`pre[data-filename]::before`），复用了
  `.wp-block-code[title]::before` 已有的视觉方案（同一份声明块，只有 `content: attr(...)` 不同）。

#### 编辑器内语法高亮走 shiki（2026-10-13）

`src/lib/blog-code-block-highlight.ts`。上游的 `lazyShikiPlugin` **没有公开导出**（只内联在 dist 里），
所以按它的加载协议自己实现了一份，key 沿用上游的 `code-block-highlighter` 便于日后比对：

- shiki 用细粒度入口 `shiki/core` + `createJavaScriptRegexEngine({ forgiving: true })`
  （`shiki/engine/javascript`），**不引入 oniguruma 的 .wasm 资源**；主题 `one-dark-pro`，
  语言包按需 `import('@shikijs/langs/*')`。`bash` 在 shiki 里叫 `shellscript`（其 aliases 含
  bash/sh/zsh/shell），映射表见文件内 `SHIKI_LANGUAGE_LOADERS`；`text`/`mermaid`/词表外语言直接不产出装饰。
- 加载协议：parser 在加载期间返回 `Promise<void>`，prosemirror-highlight 会在 resolve 后重算，
  所以代码块是「先渲染、后上色」；装饰是 `Decoration`，不改文档内容，不影响编辑/撤销/复制。
- **shiki 只服务后台编辑器，不参与博客内容渲染**：公开文章页的代码高亮仍然是 highlight.js
  （`CodeHighlight.tsx` + `atom-one-dark`）。静态 import 图有守卫测试
  `tests/unit/editor-shiki-boundary.test.ts`（只有高亮模块能引 shiki，且高亮模块只被 fork 引用，
  fork 只被 `components/admin/` 引用）。构建产物层面实测：公开文章页的 13 个 chunk 里只有
  highlight.js、没有任何 shiki；chunk 级复算是遍历 `page_client-reference-manifest.js` +
  `react-loadable-manifest.json` 里的 `static/chunks/*.js` 再逐个 grep shiki 标记，
  **改完这条链路后建议重跑一次**。
- 体积：shiki 相关代码是**一个约 900KB 的异步 chunk + 每语言 40~60KB 的独立 chunk**，
  编辑器初始 chunk（15 个 / 0.38MB）里也没有它，只有真的出现代码块时才加载。
- 主题选 `one-dark-pro` 是因为它的背景色就是发布页 `.wp-block-code` 的 `#282c34`，编辑器与线上观感一致；
  编辑器代码块底色因此也在 `BlogBlockEditor.module.css` 里改成 `#282c34`、正文色 `#abb2bf`。
  发布页仍然是 highlight.js + `atom-one-dark`（两套引擎同属 One Dark 系，token 颜色会有细微差异）。
- **四个依赖都必须是直接依赖**：`shiki`、`@shikijs/langs`、`@shikijs/themes`（要 import 它们的子路径）、
  `prosemirror-highlight`（BlockNote 的传递依赖，pnpm 严格模式下不能直接 import）。`@shikijs/types` 只作
  类型出现在插件 d.ts 里，不用自己声明。
- `HighlighterCore` 实际是 `HighlighterGeneric<never, never>`，比 prosemirror-highlight 声明的
  `HighlighterGeneric<string, string>` 在 `loadTheme` 参数上更窄，传参处需要一次 `as`（运行时无差别）。

#### BlockNote 自带 CSS 会打乱 fork 的 toolbar（2026-10-13）

排查「文件名输入框和代码块并排、语言下拉点不到」时定位到的两条上游规则（core 与 shadcn 两份都有）：

- `.bn-block-content{display:flex}`（行方向）：fork 的 `[toolbar, pre, preview]` 变成三个并排的
  flex item，toolbar 里的文件名 input 被拉成整块高度。解法是在 `BlogBlockEditor.module.css` 里对
  `[data-content-type=codeBlock]` 单独设 `flex-direction: column`（选择器带 `.bn-block` 祖先是为了
  特异性压过 BlockNote 自己的 `background-color:#161616`，不依赖 CSS 加载顺序）。
- `.bn-block-content[data-content-type=codeBlock]>div>select{position:absolute;opacity:0}`：上游用它
  做「hover 才显示语言选择」的效果，正好命中 fork 的 `toolbar>select`——select 被绝对定位到左上角且
  透明，我们自己的样式因特异性更低全部失效。解法是给 select 外面多包一层
  `div.bn-code-block-language`，让子组合器失配；同一条规则也解释了为什么不能把 select 直接放进 toolbar。
- 词表外的语言（WordPress 导入、MCP 草稿可能带 `php` 等）会在下拉里补一个同名选项，避免显示错位。

#### 已知缺口：mermaid 预览只在编辑后显示（2026-10-13 排查确认，非本次引入）

打开已有文章时，mermaid 代码块下方只有空的预览面板；敲一下字（或把语言切走再切回来）才会出图。
原因是两段既有行为的叠加，改动前后（`228b925` 对照）完全相同：

1. `attachMermaidPreview` 在 block `render()`（node view 构造时）读 `contentDOM.textContent`，此刻
   ProseMirror 还没把内容填进去，读到空串直接返回；只有后续 `input` 事件（防抖 500ms）才会真正渲染。
2. 预览写进面板后，node view 会被 BlockNote/ProseMirror 重建（它不做增量更新），新的面板又是空的。

修的话给 `attachMermaidPreview` 加 MutationObserver 监听 `contentDOM` 就能自愈，但要同时确认
「渲染 → 重建 → 再渲染」不会形成循环（面板写入在 contentDOM 之外，PM 默认 `ignoreMutation` 会忽略，
仍需实测），暂未处理。

#### BlockNote 链接点击与原生跳转拦截（2026-10-14）

- **现象**：在编辑器内点击超链接时，即便在外层 DOM 拦截 `click`，依然会弹出新窗口跳走；鼠标经过相邻行链接时工具栏跳窜。
- **根因**：
  1. BlockNote 内部在 TipTap Link 扩展（`clickHandler.ts`）中注册了 ProseMirror 插件 `handleClickLink`。当未显式配置 `links.onClick` 时，内核会**直接执行 `window.open(href, target)`**。
  2. 官方 `LinkToolbarController` 默认在整个编辑器绑定了 `mouseover`，导致移动光标经过其他链接时工具栏被强行劫持。
- **解法**：
  1. 在 `useCreateBlockNote` 的配置中显式注入 `links: { onClick: (e) => { e.preventDefault(); return true; } }`。根据官方契约，传入 `onClick` 并返回 `true` 即可彻底禁用内置的 `window.open`。
  2. 自定义 `BlogLinkToolbarController` 移除 `mouseover` 监听，仅在明确点击或光标选区落入链接时激活浮层。
  3. 外层配合 `BlogBlockEditor.module.css` 覆盖暗黑模式链接对比度与 `:active` 样式。

### 动态 OG 图（next/og + Cloudflare IMAGES binding）

实现位置：`src/app/api/og/post/route.tsx`

两个关键约束需要在 Worker 内同时处理：

1. **Satori 不支持 WebP**：`next/og` 底层 Satori 只接受 PNG/JPEG。WordPress featured image 经常是 WebP，必须先转码再喂给 Satori。
2. **`global_fetch_strictly_public` 禁止子请求回打同 zone CDN**：所以**不能**用 `https://blog.meathill.com/cdn-cgi/image/...` 这种 URL；得改用 `env.IMAGES` binding 在 Worker 内直接转码。

#### 输入侧（喂给 Satori 的封面图）

```ts
env.IMAGES.input(stream)
  .transform({ width: 1200, height: 630, fit: 'cover' })
  .output({ format: 'image/png' })
```

裁到 1200×630（OG 画布尺寸）省 base64 体积和 Satori 解码内存。

#### 输出侧（最终响应给社交平台）

`next/og` 的 `ImageResponse` **始终输出 PNG**，没有参数能改。带照片的 1200×630 合成图 PNG 普遍 ~1MB，超过 WhatsApp 300KB 严格上限会触发预览降级（不带图甚至不显示卡片）。

解法：把 `ImageResponse` 的 PNG 再走一次 IMAGES binding 转 JPEG@82：

```ts
const transformed = await env.IMAGES.input(pngStream).output({
  format: 'image/jpeg', quality: 82,
});
return new Response(transformed.image(), {
  headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': '...' },
});
```

实测体积可降到 150–280KB，稳过各家平台。

#### 各平台 OG 图体积红线（参考）

- WhatsApp：< 300KB（严格）/ < 600KB（推荐）——最严
- Twitter/X：< 5MB
- Facebook：< 8MB
- LinkedIn：< 5MB

按 WhatsApp 卡线就够了。

### Feed 代理

站内 RSS feed 通过 `src/app/feed/[[...path]]/route.ts` 代理到源站 WordPress：

- 从 `WORDPRESS_API_URL` 推导 origin（取 `new URL(apiUrl).origin`）
- 中间件将 `/tag/xxx/feed` 等路径 rewrite 为 `/feed/tag/xxx`
- 回源 URL 用**无尾斜杠**形态（`/feed`、`/tag/x/feed`）：带斜杠会触发 WP canonical 301
  （且 origin 不知道自己在 https 后面，Location 是 `http://`），Worker fetch 跟随不可靠
- ⚠️ **route 不能 `export const runtime = 'edge'`**：OpenNext Cloudflare 只打包 Node runtime
  路由，edge runtime 的 route 不进产物，线上变成裸 500（2026-06-11 踩坑，feed 自迁移
  OpenNext 起就因此是坏的）

### HTML → Markdown 转换：不要用 turndown（Workers 下会崩）

`src/lib/blog-html-to-markdown.ts`（WordPress 老文章导入用，把 `content.rendered` 转成 Markdown
再喂给已有的 `buildDraftContentFromMarkdown`）踩过的坑：

- **`turndown` 在这个项目里跑不起来**：它内部靠 `@mixmark-io/domino`（一个 DOM 实现）解析 HTML，
  而 `turndown` 的 `.mjs`/`.es.js` 构建产物里是用 CommonJS `require('@mixmark-io/domino')` 引入的——
  Cloudflare Workers 是纯 ESM 运行时，没有全局 `require`，会在 Worker 启动/首次调用时直接抛
  `ReferenceError: require is not defined`（有对应的 Cloudflare 官方 issue 可查）。`jsdom` 在
  `package.json` 里只是 `devDependencies`（Vitest 测试环境用），业务代码从不 import，同理不能拿来
  垫 DOM。
- **改用 `node-html-parser`**：纯 JS 实现（依赖只有 `css-select`/`entities`，同一类库 `cheerio` 也在用），
  ESM 构建产物里没有 `require()`，`pnpm run build` + `opennextjs-cloudflare build` 都验证过能正常打包。
  给出一棵可递归遍历的树，写法上和仓库里已有的 `markdownToBlocks`（`src/lib/mcp/blog-draft.ts`，
  遍历 `marked.lexer()` 的 token）风格一致，只是遍历对象换成 HTML 节点。
- **坑：`<pre>` 是 node-html-parser 的 "block text element"**（和 `script`/`style` 同类），默认不会把
  `<pre>` 内部解析成子节点——`pre.text` 拿到的是**未解析的原始字符串**（`<code class="...">` 标签本身
  还是字面字符）。要拿到里面 `<code>` 的语言 class/纯文本，得把 `pre.text` 再 `parse()` 一遍。
- 一般 HTML→Markdown 库都需要新增依赖，且大概率隐式依赖某种 DOM 实现——引入前先确认它在
  Workers 环境（ESM-only、无 DOM）下能不能跑，不要只看 npm 周下载量。

### wp_post_id 唯一约束：SQLite 的 UNIQUE 允许多个 NULL

`blog_posts.wp_post_id`（`schema.ts`）加 `.unique()` 防止同一篇 WordPress 文章被并发导入两次，
不需要额外写"部分唯一索引"（`WHERE wp_post_id IS NOT NULL`）——SQLite 的 `UNIQUE` 约束本来就把
每一个 `NULL` 当作互不相同的值处理，所以本地新建的草稿（`wp_post_id` 全部是 `NULL`）不会互相冲突，
只有两个真正相同的非空 `wp_post_id` 才会撞上唯一约束。踩坑记录：曾经以为需要部分索引，其实用不上。

### Middleware 是 async

`src/middleware.ts` 现在是 `async function`（为支持 `?attachment_id` 的 fetch 调用）。
测试中需要 `await middleware(req)`。

### 公共常量

`SITE_URL` 统一从 `src/lib/constants.ts` 导出，避免各文件重复写 `process.env.NEXT_PUBLIC_SITE_URL || '...'`。

## MCP Server（/api/mcp，dual-era）

- **零依赖手写**，不引官方 SDK；协议层在 `src/lib/mcp/protocol.ts`，路由只做 Origin 校验 + Bearer 鉴权（secret `MCP_TOKEN`）+ JSON 解析后委托。
- **按 2026-07-28 规范实现 dual-era**（规范术语：modern / legacy，见 [Versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)）：
  - `initialize` 请求 → legacy 握手，在 `SUPPORTED_LEGACY_VERSIONS`（2025-11-25/2025-06-18/2025-03-26/2024-11-05）内原样回，否则回最新 legacy；现有客户端（ZCode/Codex/opencode/mimo/Antigravity 都是 legacy era）不受影响。
  - `params._meta['io.modelcontextprotocol/protocolVersion']` 存在 → modern 无状态处理：校验 `MCP-Protocol-Version`/`Mcp-Method`/`Mcp-Name` 三个镜像头与 body 一致（失配 400 + `-32020`）；版本不支持 400 + `-32022`（`data.supported` 列表）；未知方法 **HTTP 404** + `-32601`（modern 客户端据此识别 modern server）；结果带 `resultType: 'complete'` 与 `_meta.serverInfo`；`tools/list`/`server/discover` 带 `ttlMs`/`cacheScope`。
  - 都没有 → legacy 语义（版本头缺失视为 2025-03-26）；`ping` 只在 legacy 保留（2026-07-28 已移除）。
- **传输即 Streamable HTTP 无状态模式**：单端点 POST、JSON 应答，GET/DELETE 405，不实现会话/SSE/`subscriptions/listen`。规范明确允许，勿为"完整性"加回会话。
- **Origin 校验**：带 Origin 且不在白名单（站点 + localhost:3000）→ 403，防 DNS rebinding；CLI 客户端不带 Origin 不受影响。
- 升级记录：2026-09-29 从硬编码 2024-11-05 升到 dual-era（v0.2.0），回归测试 `tests/app/api/mcp.test.ts`。

## SEO 约定（Issue #4）

- **结构化数据**：`src/lib/seo/jsonld.ts` 提供 `buildArticleJsonLd`(BlogPosting) / `buildBreadcrumbJsonLd` / `buildItemListJsonLd` / `buildFaqJsonLd`，在 `PostView` 以 `<script type="application/ld+json">` 注入（写法对齐 skills 详情页）。JSON-LD 的 `url`/面包屑须与页面 canonical 一致（按 `post.categories[0]` 取主分类）。两个列表类 builder 会过滤 `name` 为空的条目并重排 position——2026-08 曾因 15 篇无标题旧文（slug=WP post ID）输出 `"name":""` 触发 GSC「应指定 name 或 item.name」报错，WP 端回写标题 + 代码防御双修。
- **FAQ 富结果约定**：文章正文里 `<h2>常见问题（FAQ）</h2>` + 若干 `<h3>`问 `<p>`答，会被 `extractFaq`（`src/lib/post-utils.ts`）解析成 FAQPage；无该区块则不注入。写文案时遵守此结构即可自动出富结果。
- **新鲜度**：`WPPost.modified`（WP REST 默认返回）驱动 sitemap `lastModified`、文章页「更新于」（晚于发布 1 天才显示）、OG `modifiedTime`、JSON-LD `dateModified`。
- **noindex 策略**：tag / 作者归档 / search / 分页归档（`/page/N`）/ 分类分页一律 `robots: { index:false, follow:true }`；分类首页、`/posts` 归档首页保留索引。
- **attachment**：`/posts/.../attachment/...` **301 到父文**（不再渲染可索引页）；blog 源站 Caddy/nginx/htaccess 对 `*.html/attachment*` 同样 301 到父文路径。
- **meta description**：`buildPostDescription` 目标 **150–160 字符**（2026-07 下限 110；issue #15 Bing 仍报描述太短，下限抬到约 150）：excerpt ≥150 原样优先；20–149 时以 excerpt 开头拼接正文补足；无 excerpt / <20 / WP 自动摘要用正文前 160 字。空白会先折成单空格，避免换行把可见描述挤短。
- **站内文章链**：列表/卡片用 `getPostPath(post)` → `/posts/{category}/{slug}`，与 canonical/sitemap 一致。
- **sitemap 收口**：`src/app/sitemap.ts` 不再收录 tag 页（薄内容）；robots 额外 disallow `/search`。
- **内容日历**：`docs/blog-topics-2026-q3.md`（一周两篇 + 直播联动）。
- **内容文案更新链路**：历史文章在 WordPress，用 `scripts/seo/`（wp-cli `eval-file`，幂等、dry-run、不改 slug）在服务器更新 title/excerpt + 插入 FAQ/延伸阅读。meta description 来自 `post.excerpt`（`buildPostDescription`）。
- ⚠️ **`blog.meathill.com` 双角色**：既是历史公开站，又是 meathill.com 的 REST API 后端 + 媒体源。做旧站收敛（301/410/noindex，见 `scripts/seo/server/` 与 `docs/seo-sitemap-cleanup-2026-08.md`）时必须保留 `/wp-json/`、`/wp-admin/`、`/wp-content/`。
- **GSC 清理**：GSC MCP 只能 list/submit、不能删 sitemap；历史 sitemap 退役策略见 `docs/seo-sitemap-cleanup-2026-08.md`(301 归一/DNS 消亡淡出,Bing 侧主动删)。

### Issue #5 增补

- **首页结构化数据**：`buildOrganizationJsonLd` / `buildWebSiteJsonLd`（含 SearchAction）只注入首页（Google 建议），Organization 通过 `@id: /#organization` 被 WebSite 引用。
- **IndexNow**：发文/改文后手动 `pnpm indexnow -- /posts/{category}/{slug}`，或 `pnpm indexnow -- --since 3` 按 sitemap lastmod 批量提交。key 文件在 `public/<key>.txt`，按协议本就公开、不进 .env；key 常量在 `scripts/indexnow-submit.ts` 顶部，与文件漂移会报错。
- **站点级 OG 图**：`/api/og/home`（英文文案——Satori 默认字体无 CJK 字形），根 layout 的 openGraph/twitter 引用它；文章页仍走 `/api/og/post`。
- **localeCookie 已关**（`src/i18n/routing.ts`）：`localeDetection: false` 下 NEXT_LOCALE cookie 无用途，且 set-cookie 会让响应 `no-store`——边缘缓存失效 + bfcache 被禁。语言切换纯 URL 驱动，勿再引入 cookie。
- **根 layout 取 locale 必须用 `getLocale()`**：`src/app/layout.tsx` 在 `[locale]` 段之外，`params.locale` 恒为 undefined（曾导致 /en 全站 `<html lang="zh">` + 根 metadata 恒中文）。next-intl v4 的 `getLocale()`/`getMessages()` 读 middleware 写入的 `X-NEXT-INTL-LOCALE` 头，在根 layout 可用；根 metadata 按 locale 生成，见 `src/lib/seo/root-metadata.ts`，回归测试 `tests/unit/root-layout.test.tsx`。
- **正文更新链路**：整篇替换走 `scripts/seo/content/<slug>.html` + `apply-content.php`（守卫见 `scripts/seo/README.md`）；批量 title/excerpt 走 `export-meta.php` → `analyze-meta.ts` → `meta-manifest.json` → `apply-meta.php`。

### Ahrefs Site Audit 修复（2026-07-22）

- **未知单段旧 slug**：middleware 不再盲跳 `/category/{slug}`（旧行为把 `/img_0224` 等附件 slug 跳到不存在的分类页 → broken redirect）。现 301 → `/posts/{slug}`，由 `posts/[...slug]` 依次回退：文章 → 分类（`getCategoryBySlug`）→ 附件父文（`getMediaBySlug` + `getPostById`）→ 404。legacy 跳转统一 301/permanentRedirect。
- **正文净化在 `src/lib/wordpress/content.ts` `processContent`**（从 posts.ts 抽出）：死链解链（旧附件页 / qiniu·serial·demo·works·minesweeper 死子域名 / wp-admin / blog 子域 wp-content 媒体直链）、http→https、裸域名 href 补协议、`/wp-content/uploads` 图片统一走 `/cdn-cgi/image` 管线。正文在 WP 库里，仓库无从修改，只能渲染时重写。
- **og:image/og:type**：Next.js `openGraph` 不与父级深合并——子页声明 openGraph 就必须自带 `type` + `images`（默认图 `DEFAULT_OG_IMAGE` 在 `@/lib/constants`；勿从 root-metadata 引入，会把 next-intl 拖进测试环境）。
- **sitemap /en 条目**：`expandEnEntries` 为声明 en alternate 的条目生成 /en 主条目；新增页面记得带 zh/en alternates。
- **无标题旧文**：15 篇数字 slug 旧文标题已由 `scripts/seo/titles-manifest.json` + `apply-titles.php` 补齐（2026-07-22 已执行；脚本幂等，仅填空标题）。
- **不修的**：tag 页 noindex（by design）、500×3（瞬时）、Slow page、tools/hsm/muiad 子站问题（各自仓库）。

### 品牌网络（Meathill Studio，2026-08-31，`b1da4d1`）

- Header/Footer/全局样式来自 `meathill-brand` / `meathill-brand-react`（npm 包，母站统一维护）。
- `src/app/globals.css` 第一行必须是 `@import "meathill-brand-react/styles.css"`（在 tailwindcss 之前，
  顺序错了品牌变量会被覆盖）。
- 站点名/组织信息不要再手写：`src/lib/seo/jsonld.ts` 从 `brandCatalog.organization` 取
  `name`/`id`/`legalName`（`SITE_NAME`、`ORGANIZATION_ID` 均派生）；`Article` 的 `publisher`
  用 `{ '@id': ORGANIZATION_ID }` 引用，不再内联 Organization 对象。title 模板是
  `'%s'`（`root-metadata.ts`，issue #15：不再追加过长的 ` | Meathill Studio`），`DEFAULT_OG_IMAGE.alt` 也是 `Meathill Studio`。
- 品牌文案变更（改名/换 slogan）先改上游 brand 包发版，再在本仓升版，不要两边各写一份。

### 评论组件版本 pin（2026-09-07，`31d3ba4`）

- `src/components/AwesomeComment.tsx` 从 unpkg 动态加载 `@roudanio/awesome-comment` 的 CSS + ESM，
  **两处 URL 版本必须同步**（0.10.7 CSS 配 0.12.x JS 会导致输入控件无样式）。TS 声明在
  `src/types/remote-modules.d.ts` 的 `declare module '<unpkg url>'` 里，升版时三处一起改。
- 这是运行时外部依赖（unpkg 挂了评论区就挂），属于已知风险，不做自托管（保持与上游更新同步更重要）。

### Issue #12 增补（Next/OpenNext prefetch 加固，2026-09-05，`fea4285`）

- `open-next.config.ts`：`enableCacheInterception: false`（upstream opennextjs-cloudflare#1348 /
  opennextjs-aws#1212：16.3 下 Cache Interception 会让 `_rsc` prefetch 空转打爆 Worker 请求量）。
  诊断记录见 `docs/blog-draft-nextjs-opennext-rsc-prefetch.md`（待发布博文草稿，勿删）。
- `wrangler.jsonc`：`observability.enabled: false`（本月额度用完，先关省请求数；排障时手动开，用完再关）。
- Link 策略：次要 `<Link>`（卡片/列表/分页/面包屑/搜索/关于/admin/404 等，35 个文件）一律
  `prefetch={false}`；主导航 `HeaderNavLink` 与品牌 `/` 保留预取。新增页面默认关预取，
  除非确认是高点击主路径。
- 版本：`next@16.3.4` / `@next/third-parties@16.3.4` / `@opennextjs/cloudflare@1.20.4` 对齐。

### ISR 增补（自引用绑定 + 保留 R2，2026-09-27）

- `wrangler.jsonc` 补了 `services: WORKER_SELF_REFERENCE` 自引用：DO queue（`DOQueueHandler`，
  见 `@opennextjs/cloudflare/dist/api/durable-objects/queue.js:25`）构造时缺它直接抛
  `IgnorableError("No service binding for cache revalidation worker")`，time-based revalidate 发不出去。
  之前 DO queue + D1 tag + R2 都配了，唯独缺这一块。
- incremental cache 保持 R2，不迁 KV：官方 caching 文档明确不推荐 KV（最终一致）；本站量级下
  KV 收益小、一致性风险大。（DO queue 与 regional cache 已于 2026-11 移除，见文末小节。）
- 守卫：`tests/unit/isr-config.test.ts`（wrangler 绑定 + open-next R2/queue/tag/`enableCacheInterception: false`）。
- 部署后验证：`NEXT_PRIVATE_DEBUG_CACHE=1` 看 MISS→HIT、改文看 300s/86400s 窗口、R2 `site-cache` 对象增长；
  `enableCacheInterception` 仍保持 `false`（issue #12 upstream 未修）。

### Issue #11 增补（Ahrefs 全域 crawl 分组治理，2026-09）

- **先分组再修**：Ahrefs 项目是 `*.meathill.com/*` 全域，88 条 meta-long 里约 83 条属 `tools.meathill.com`（evertools 仓库模板问题，转交）；本仓只 5 条（`/en`、`en/about`、3 个 `en/skills/*`），已压到 ≤155，守卫 `tests/unit/seo-meta-length.test.ts`。文章页走 `buildPostDescription` 天然 ≤160，不在此列。
- **已删旧文的 legacy 入口要在通用 301 之前拦截**：`middleware.ts` 的 `LEGACY_REDIRECT_MAP`（有存活继任→301，如 honey→phu-quoc 文、wordpressmysql8→lnmp 文）、`GONE_SLUGS` + `GONE_ATTACHMENT_PATTERN`（无继任→410，如 gitbook、`img_*` 附件残留），覆盖 `/en`、`/posts/`、`.html` 形态。否则通用分支先 301 到 `/posts/...` 再 404，形成 broken redirect（Ahrefs 单列一类）。
- **`meathill.com/wp-content` 的 WAF 403 是 by design**：修引用不断链——`processContent` 把主站/相对路径的 uploads **href** 改指边缘放行的 blog 源（img src 早已走 Image Resizing 管线；blog 子域 href 仍解链）。
- 详见 `docs/seo-ahrefs-2026-09.md`（分组表、转交 evertools 事项、重跑验收清单）。

### Issue #19 增补（/en/posts 停输出并 301 归一，2026-11-03 实施，2026-11-05 验收闭环）

- **决策**：站点文章全部中文、WordPress 无英文译文，`/en/posts/*` 是「`lang=en` + 自指 canonical + hreflang en」的中文重复页（802 条 sitemap 条目，GSC 28 天 0 点击）。选定 301 方案（而非 noindex）：`middleware.ts` 对 `/^\/en\/posts(?:\/|$)/` 一律去 `/en` 前缀 301，把已收录 URL 的信号并回 `/posts/*`，也不产生 404。
- **拦截位置在 legacy 410/301 之后**：`/en/posts/img_*` 仍直接 410、honey 等旧文先走继任映射，避免 301→410 broken 链；`/en/posts/page/1` 在 page/1 规则里直接归一到 `/posts`，不再转 `/en/posts` 一跳。
- **301 重定向链压平（2026-11-05 闭环）**：所有博客遗留路径重定向（`.html`、legacy slug 继任表、`/tags/`、`/page/`、`/author/.../page/`）不论来源是否带 `/en`，目标均直达中文 canonical URL，彻底消除此前 `/en/xxx.html` → `/en/posts/xxx` → `/posts/xxx` 的双跳 301 链。
- **hreflang/sitemap 收口**：5 个 posts 页面（详情/列表/分页/作者×2）canonical 恒指中文、`languages` 只声明 zh 自指；sitemap 文章与 `/posts` 条目去 en alternate（`expandEnEntries` 不再展开它们）。其余 `/en/*`（首页、about、skills、app、tech、category）维持现状——同类「en 壳中文内容」问题视 GSC 数据后续决定。
- **LanguageSwitcher 隐藏**：文章页（`/posts` 开头）为纯中文内容，在 `LanguageSwitcher` 客户端组件中平滑隐藏，避免诱导用户/爬虫点击英文后被 301 弹回原页。

### 博客内容 en 版整体停输出 + 信息页双语化（2026-11-04）

- **多语言边界定案**：博客内容（posts/category/tag/search）无英文版，`/en` 形态在 middleware 一律 301 归一（正则 `/^\/en\/(?:posts|category|tag|search)(?:\/|$)/`）；信息页（首页/about/app/skills/tech/solutions/billing-helper/friend/privacy/terms）保留 en 并做好双语。sitemap 中 `/en/posts`、`/en/category` 条目不再输出；category/tag/search 页面 canonical 恒指中文。
- **旧路径别名两表分工**：信息页旧路径放 `INFO_PAGE_ALIASES`（Issue #20），命中时保留 locale（/en/contact → /en/about）；博客旧链放 `LEGACY_REDIRECT_MAP`，一律归一中文。新增顶层路由须同步 `middleware-helpers.ts` 的 `TOP_LEVEL_ROUTES` 与 `wordpress/content.ts` 里的同名 Set，否则路径被 catch-all 301 到 /posts/*、正文链接被改写。另外 NextURL 会记住请求路径的 trailingSlash 并在序列化时补回，定向到无尾斜杠的 canonical 时用 `new URL(target, req.url)`，不要 `nextUrl.clone()`。
- **双语模式沿用两条既有路径**：纯 UI 文案进 `messages/zh.json` + `en.json`（新增 About/PostCard/NotFound/AwesomeComment ns）；策展数据用 `Localized {zh, en}` 字段（tech/solutions/skills/tools/billing-helper，全齐）。apps 正文走 D1 `app_translations`（en 行由 `scripts/sync-app-translations.ts` upsert，数据在 `scripts/app-translations-en.ts`，AI 起草、用户审校后可重跑覆盖——幂等，基于 UNIQUE(app_id, locale)）。
- **client 组件的 next-intl 坑**：`[locale]/layout.tsx` 的 `NextIntlClientProvider` 只下发 `CLIENT_NAMESPACES` 白名单 ns——新增 client 侧 `useTranslations` 的组件（NotFound、AwesomeComment）必须同步加进白名单，否则 hydration 时 MISSING_MESSAGE。根级 `app/not-found.tsx`（非法 locale 的 404，自带 `<html>`、在 provider 之外）需自备最小 messages（`zhMessages.NotFound`）。
- **vitest 与 next-intl**：测试直接 import 带 `useTranslations`/本地 `Link` 的组件会因 next-intl ESM 解析失败挂掉，统一 `vi.mock('next-intl')` + `vi.mock('next-intl/navigation')`；async server component 在测试里直接 `render(await Component(props))`。
- **守卫测试**：`tests/lib/messages-i18n.test.ts` 锁 zh/en key 集合一致且非空，防止一侧页面 MISSING_MESSAGE 或空文案。
- **WP 分类/标签名维持中文**（博客内容），TagCloud、面包屑等处不翻译；后续若 GSC 显示 en 信息页有效，可再评估分类名 slug→en 映射。

### Issue #10 增补（SEO 词矩阵、Ahrefs 抓取放行与 SSG 性能优化，2026-08-21）

- **Ahrefs 抓取拦截修复**：`src/app/robots.ts` 中同时声明 `AhrefsSiteAudit` 和 `AhrefsBot` 允许抓取主站（`allow: '/'`），同时继续禁爬 `/tag/` 与 `/en/tag/` 避免 3000+ noindex 页消耗每月 1 万次免费 crawl credits。
- ~~**文章页 SSG 预渲染（降低 TTFB/FCP）**~~：已被「全站 ISR（构建期零预渲染）」取代（2026-09-27）。实测当时根 layout 调 `getLocale()` 读请求头，文章页其实一直是动态渲染，SSG/ISR 页面缓存从未生效。
- **对比文章与富文本表格**：`src/app/post-content.css` 中为 `.wp-block-table` 和 `prose table` 增加了横向自适应滚动容器、边框/斑马纹及深色模式样式，提升 Vercel vs Cloudflare 对比文章在移动端与宽屏下的阅读体验与富文本表现。
- **多语言工具矩阵与分仓约定**：
  - 工具独立站代码位于 `../evertools` 仓库（部署在 `tools.meathill.com`），工具本身的交互与单页 SEO 由其独立维护。
  - 本项目（`blog-2026`）在 `src/lib/tools.ts` 中维护多语言索引与关键词映射（支持 `zh` / `en` / `ja` / `es` 回退），覆盖 GSC 曝光的日语 PDF 编辑词（`pdf テキスト エディタ オンライン`、`無料オンラインpdfテキストエディタ`）与西语/英语图片格式转换词矩阵（`convertir bmp a jpg`、`webp to jpg`、`avif to webp`）。

## TiDB 降载与 blog.meathill.com 边缘收口（2026-06-11）

WP 的 DB 在 TiDB Cloud，账单暴涨后做的收口。脚本与权限清单见 `scripts/cloudflare/README.md`。

**当时真正打 TiDB 的两个口子（已堵）：**
1. wp-json 零边缘缓存（WP 对 REST 发 `no-store`）→ Cache Rule `blog2026_wpjson_edge_cache`
   override_origin **24h**（override 完全无视 origin cache-control，官方文档已核实），
   排除带 `authorization` 头的请求；404 缓存 5 分钟，401/403/5xx 绝不缓存
   （Access 拒绝页缓存住会把合法 Worker 一起挡掉）。
   TTL 为什么这么长：origin 日志实测（2026-06-11，12 分钟窗口 67 次回源 66 个唯一 URL）
   证明回源全是 Worker 渲染的**长尾唯一 URL**（每篇 slug、每个 tag/分类页、sitemap 分页），
   重复回源≈0，短 TTL 无意义；24h 让每个唯一 URL 每天最多打一次 TiDB。
2. wp-content 缺失文件经 Caddy `php_fastcgi` try_files 回落 index.php → 全量 WP 启动打 DB
   （bot 探测一次 = 15s 超时）→ Caddy 把 `/wp-content/*`、`/wp-includes/*` 改纯 `file_server`，
   缺失文件 4ms 静态 404。

**边缘规则现状（zone meathill.com）：**
- Single Redirect `blog -> @`：blog 全路径 301 到 meathill.com（保 SEO），例外：`/wp-json/`、
  `/wp-content/`、`/feed` 与 `/feed/` 结尾（RSS 代理依赖）。
- WAF `blog2026_wpcontent_lockdown`：block 非 uploads 的 `/wp-content/*`（封插件/主题探测）。
  ⚠️ 将来要用 wp-admin 后台需先撤此规则。
- WAF `blog2026_mainsite_scanner_block`：meathill.com 上备份/配置文件后缀
  （php/sql/bak/env/sh/gz…）、`/.git`、`.env`、`/wp-` 前缀 → 403。
  背景：漏洞扫描器 45 分钟扫了 1214 个唯一垃圾路径，每个被 catch-all 路由放大成
  2~3 个 WP 查询且 URL 唯一、缓存无法吸收（= RU 尖刺的来源）。WAF 在 Worker
  **之前**执行，403 = 零渲染零 DB。⚠️ 后缀集合不能加 xml/txt/js/css（主站合法后缀）。
- Cache Rule `blog2026_feed_edge_cache`：blog 的 `*/feed` 边缘缓存 **30d**（RSS 阅读器
  仍订着 blog 老地址直连，实测 4h 138 次全量 WP 渲染）。时效靠 purge-on-publish。
- **wp-json 全量在 Cloudflare Access 后面**（app "blog api"，destinations `/wp-json` + `/wp-json/*`，
  service token policy "Allow worker"，`service_auth_401_redirect: true`）。只有带 service token 的
  Worker 能调用，匿名 401。Access 在 Cache 之前执行，带 token 的请求照常命中边缘缓存。
  ⚠️ Access destinations 不得覆盖 `/feed*`、`/wp-content/uploads*`（都是匿名 fetch）。
- Smart Tiered Cache 已开。

**WP 对象缓存(2026-06-12,APCu drop-in):**
- TiDB SQL 统计定位单请求 ~100+ RU:autoload 全量读(30 RU/次,每请求一次)+
  逐条 options/terms/postmeta 重复读 → 装 `php8.5-apcu` + `scripts/wp/object-cache.php`
  部署到 `wp-content/object-cache.php`,重复读走本机共享内存。
- ⚠️ CLI(runner.php)下 APCu 禁用,drop-in 自动退化;**CLI 改库后要
  `systemctl restart php8.5-fpm`** 使 FPM 侧缓存失效。
- 回滚:删 `wp-content/object-cache.php` + 重启 FPM。
- **持久连接(2026-06-12)**:`DB_HOST` 改为 `p:gateway01...`(mysqli 持久连接,
  FPM 每 worker 复用)。效果:wp-json 时延 1.3s → 0.3s(省掉每请求对 TiDB 网关的
  TLS+会话初始化;serverless 对新连接的会话开销按 RU 计费,是 SQL 之外 RU 的主要
  嫌疑)。备份 `wp-config.php.bak-pconn`;回滚 = 还原 + 重启 FPM。
  ⚠️ 排查时实测:服务器→TiDB RTT 仅 ~13ms(同在美西),单查询很便宜,贵在连接。

**Application Passwords 401(2026-07-16,is_ssl() 反代坑):**
- 症状:后台发布 / Notion 同步 WordPress 报 `WordPress Auth Failed: 401 rest_not_logged_in`,
  `WP_APP_PASSWORD` 本身未改、未撤销。
- 根因:`wp_is_application_passwords_supported() = is_ssl() || environment==='local'`。链路是
  `Cloudflare(边缘 TLS)→ Tunnel → Caddy(auto_https off,纯 HTTP :8080)→ PHP-FPM`,Caddy 的
  `php_fastcgi` 会按自己的连接状态派生 `HTTPS`/`X-Forwarded-Proto` 这两个 FastCGI 参数,
  **`header_up` 改不动**(Caddy 对 `X-Forwarded-*` 有自己的覆盖逻辑,不管上游传了什么,PHP 收到的
  永远是 http)。于是 `is_ssl()` 恒为 false,Application Passwords 被核心整体关掉,任何 Basic Auth
  请求在校验凭证前就被拒——凭证本身完全没问题。
- 修复:`php_fastcgi` 块里用 **`env HTTPS on` + `env HTTP_X_FORWARDED_PROTO https`** 直接覆盖
  FastCGI 参数(见 `scripts/seo/server/blog-redirect.Caddyfile`);wp-config.php 层面加
  X-Forwarded-Proto 判断没用(已删除,Caddy 直接给 HTTPS=on 更权威)。
- ⚠️ 排查坑:这版 WP(6.9)里 `determine_current_user` 真正挂的是 `wp_validate_application_password`
  (不是 `wp_authenticate_application_password`),它把内部具体的 `WP_Error`(如
  `incorrect_password`)**全部吞掉**,统一对外报 `rest_not_logged_in`——"密码错" 和 "功能被关掉"
  从外部完全看不出区别,拿错密码测试区分不出问题在哪层,得直接调用
  `wp_authenticate_application_password()` 才能看到真实校验结果。

**WordPress 核心 RCE 补丁(2026-07-20,CVE-2026-63030「wp2shell」+ CVE-2026-60137):**
- 未授权(无需登录)远程代码执行漏洞链,REST API batch 接口路由混淆 + SQL 注入,影响
  6.9.0–6.9.4 / 7.0.0–7.0.1,官方 2026-07-17 发 6.9.5/7.0.2 修复,披露后几小时内即有在野利用。
  服务器当时是 6.9.0 基线(6.9.1~6.9.4 点版本从未打过),确认过暴露。
- **根因**:点版本从未自动打过,是因为 WP 的"次要/安全版本自动后台更新"机制依赖
  wp-cron,而 wp-cron 早就被边缘 301 打断了(见下一条)——不是谁忘了升级,是自动更新
  本身从来没跑起来过。
- 处理:装 wp-cli(见下)→ 备份(`/var/www/backups/2026-07-20-wp-6.9.5/`,DB dump + 
  wp-admin/wp-includes/根 PHP 打包)→ `wp core update --version=6.9.5`(锁同分支,不跳
  7.0 大版本)→ `wp core update-db`(无 schema 变更,空跑)→ 重启 php8.5-fpm → 
  `wp core verify-checksums` 确认核心文件干净。7.0 大版本升级留作单独任务
  (仓库还装了 `gutenberg` 功能插件,叠加大版本升级排查面更大)。
- **服务器现在装了 wp-cli**(`/usr/local/bin/wp` 2.12.0)。以后核心/插件/主题更新、DB
  迁移都优先用 `sudo -u www-data wp ... --path=/var/www/blog`,不必再绕
  `scripts/seo/runner.php` 那套裸 `wp-load.php` + `WP_CLI` shim(那套仍保留给
  SEO 文案脚本用,两者不冲突)。
- `wp db export`/`wp core update` 使用 `/var/www/.wp-cli/cache/` 缓存目录。
  2026-10-22 已创建 `.wp-cli` 与 `cache`，所有者 `www-data:www-data`、权限 750，
  修复 www-data 无法创建缓存目录的 permission warning。
- 验证 Application Passwords 401 修复(见上)没被这次核心更新带崩:直接在服务器 CLI 跑
  `is_ssl()` 测不出真实结果(裸 CLI 天然没有 HTTPS 概念,当初就是这个坑),得走真实
  Caddy→FPM 请求路径测,且 Caddy 只把 `/wp-json* /wp-admin* /wp-login.php /wp-cron.php
  /xmlrpc.php /.well-known*` 这几个 path 转给 PHP(见 Caddyfile `@preserve`),其余一律
  redirect——改用确认 Caddyfile 里两处 `env HTTPS on` 仍在 + Caddy 自 07-16 至今没重启过,
  等价证明这个修复没受影响。
- 取证:管理员账号只有 `meathill` 一个(2011 注册,无新增);`wp-admin`/`wp-includes`
  在漏洞披露后无文件改动;access log 里搜 `batch` 无命中(但日志 50MiB 滚动,窗口不保证
  覆盖完整披露期,只能算辅助信号,不是确凿的"未失陷"证明)。
- 顺带更新了插件(akismet 5.7、gutenberg 23.5.3、jetpack 16.0.1、jetpack-boost 4.6.3、
  wp-super-cache 3.1.1),更新前打包备份到 `/var/www/backups/2026-07-20-plugins/`。
  `code-syntax-block`/`foodpack` 已是最新;`uyan` 目前是 inactive 状态,未更新。
- **`foodpack`/`code-syntax-block` 已 deactivate**(未删除文件,仅停用)。核实
  `code-syntax-block` 安全:全站发布文章走 `wp_posts.post_content` 搜索,匹配
  `wp:code-syntax*`/`class="code-syntax*` 均 0 条,没有任何已发布文章真正用过这个插件注册的
  block;`wp-block-code`(165 条)是 WordPress **核心自带**的 Code block,和这个第三方插件无关。
  代码高亮实际由前端 `highlight.js` 独立处理(见 `src/lib/wordpress/posts.ts` 的
  `processContent`),不依赖 WP 侧插件输出的 markup/CSS。
  ⚠️ 但 `PostView.tsx` 仍然直接渲染 `post.content.rendered`(wp-json 返回的服务端渲染 HTML)——
  "前端渲染不依赖 WP 了"**只对 code-syntax-block 这个具体插件成立**,WordPress 本身仍是文章
  正文内容的来源,不要泛化到"WP 插件都能随便删"。
- **核心版本决定(2026-07-20)**:暂不升级到 7.0.x,等 **7.2** 前后再评估,除非官方提前终止
  6.x 分支的安全维护(WP 历来对旧大版本长期出安全补丁,目前没有 6.x 停止维护的迹象)。
  此为历史决定；2026-10-22 实测核心已是 7.1.3，本轮未替换核心文件。

**WordPress 依赖维护（2026-10-22）：**

- SSH 直连在握手前断开，本轮通过已有 Google Cloud IAP 隧道与密钥连接，
  复用该 IP 已保存的主机公钥校验。站点仍是 `/var/www/blog`，WP-CLI 2.12.0。
- 核心 7.1.3 的同分支更新检查无可用更新；插件更新：Akismet 5.7 → 5.7.2、
  Gutenberg 23.5.3 → 24.2.0、Jetpack 16.0.2 → 16.3.1、Jetpack Boost 4.6.3 → 4.8.1、
  WP Super Cache 3.1.1 → 3.1.4。
- 主题更新：Twenty Twenty 3.0 → 3.2、Twenty Twenty-Five 1.4 → 1.5、
  Twenty Twenty-Four 1.4 → 1.6、Twenty Twenty-Three 1.6 → 1.7。
  同步更新 Akismet、Jetpack、Jetpack Boost 的 3 个中文语言包；核心与主题语言包已是最新。
- 验收发现数据库版本落后于现有核心文件。官方 `wp core update-db --dry-run` 确认后，
  在维护模式下执行数据库升级 60717 → 61833，再 dry-run 确认无需升级。
  插件/主题更新与数据库升级后均重启 PHP-FPM，清除 OPcache/APCu 旧缓存。
- 回滚备份保留在服务器 `/var/www/backups/2026-10-22-wordpress-dependencies/`，
  目录 700、文件 600，仅 root 可读；包含完整数据库、站点文件（排除媒体 uploads、
  运行缓存与环境文件）、升级前版本清单及 SHA256SUMS，归档已通过 gzip 校验。
- 核心与 5 个更新插件通过官方校验和检查；源站文章 API 的单篇样本升级前后相同，
  Application Passwords 仍可用、匿名 `/users/me` 返回 401；主站首页及文章最终返回 200。
  强制复查插件/主题更新均无待更新项，启停状态保持原样；`wp-config.php` 与对象缓存
  drop-in 哈希未变，相关服务正常，验收窗口的 PHP-FPM/Caddy 错误级别日志无记录。
  HTTP 抽检不替代登录后台编辑与真实发布验收。

**PHP 紧急安全补丁核验（2026-10-22）：**

- [Ubuntu USN-8948-1](https://ubuntu.com/security/notices/USN-8948-1) 修复
  CVE-2026-109618 / CVE-2026-109619（远程代码执行）。Ubuntu 26.04 的修复包为
  `8.5.4-0ubuntu1.5`；发行版回补补丁，不能仅凭 `php -v` 的 8.5.4 判断未修复。
- 服务器日志显示北京时间 2026-10-22 14:03 已安装该版本；PHP-FPM、CLI 及配套核心扩展
  均为该修订，本机 changelog 明确包含两项 CVE 修复。刷新 APT 索引并模拟更新，
  14 个已安装 PHP 相关包均无可用更新，本次未再次安装或更换软件源。
- 已核对 FPM master/worker 的运行二进制与已安装文件一致、无旧代码文件映射；
  `/dev/zero (deleted)` 属匿名共享内存，不代表仍加载旧版 PHP。FPM 配置检查通过，
  WordPress 文章 API、认证入口声明及主站 HTTP 抽检正常。
- 随后按用户授权完成整机重启：boot ID 已更换，运行内核从 `7.0.0-1005-gcp` 切换至
  `7.0.0-1014-gcp`，`reboot-required` 已清除。PHP-FPM/Caddy/Tunnel/wp-cron 自动启动，
  PHP 配置与扩展检查通过，源站 API 和主站返回 200，无 failed systemd unit。
  Cloudflared 冷启动触发 15s 启动超时并自动重试 6 次后恢复，最终实时连接数为 4；
  后续重启验收需等 Tunnel 为 active 且连接注册成功。

**坑与约定：**
- Rulesets API 的 `PUT entrypoint` 会**替换整个 rules 数组**，必须 GET→按 `ref` 合并→PUT
  （脚本已封装，规则 ref：`blog2026_*`）。
- Page Rules 接口不支持 account-owned token（盘点脚本已做非致命处理）。
- wrangler 走系统代理会连不上 Cloudflare API，跑 wrangler/部署前 `env -u HTTPS_PROXY ...` 清代理；
  多账号 OAuth 需 `CLOUDFLARE_ACCOUNT_ID=fdc63ee...` 跳过交互选择。
- **wp-cron.php 被边缘 301，WP loopback cron 已失效**（定时发布等）。⚠️ 服务器上**没有
  cron 守护进程**（Ubuntu 26.04 上 `crontab` 命令都不存在，只有 systemd timers，`/etc/cron.d`
  下的文件是死的没人处理）。**2026-07-20 已恢复**：`/etc/systemd/system/wp-cron.{service,timer}`，
  每 15 分钟 `curl -H "Host: blog.meathill.com" http://127.0.0.1:8080/wp-cron.php`
  （`systemctl list-timers wp-cron.timer` 查下次触发时间；`enable --now` 已生效，开机自启）。
  这样 WP 核心的"次要/安全版本自动后台更新"也能重新工作，理论上以后同类安全点版本
  不必再手动 SSH 介入。
- 发布时效：边缘 wp-json 24h / feed 30d + ISR 300s——时效由 **purge-on-publish** 保证
  （publishBlogPost 成功后自动 `purge_everything`，secret `CLOUDFLARE_PURGE_TOKEN`，
  失败不阻断发布、toast 提醒手动 Purge Everything）。
- Worker 每次 deploy 会换 build id → ISR 缓存整体失效 → 部署后有一波回源/RU 尖峰;
  wp-json 边缘缓存(24h)能吸收大部分,属预期现象。


### WP REST 分页：X-WP-Total 失真（Issue #13）

线上 WP 的 `found_posts` 不可信：`X-WP-Total` 恒等于本页返回条数、`X-WP-TotalPages` 恒为 1，于是 `page>=2` 被 WP 以 `rest_post_invalid_page_number`（400）拒绝——`/posts/page/N`、分类/标签第 2 页、sitemap（只剩最新 100 篇）全部截断。

决策：`getPosts` 翻页一律用 `offset`（WP 内部 paged=1，不触发越界校验）；仅在「本页满载且 header 声称没有更多」时用 `_fields=id&per_page=100&offset=…` 往后数出真实总数。`getPostsByCategory/ByTag` 统一委托给 `getPosts`。WP 端修好 FOUND_ROWS 后 header 可信，计数分支自然不再触发。

构建超时回归（bcafe36 部署失败，2026-09-27）：计数原本对所有「满载」调用生效，文章详情页的相关文章（`perPage: 6`，满载 + header 失真）每页都触发扫描；同时 `posts/[...slug]` 的 `generateStaticParams` 拿到真实 totalPages 后从 100 篇变成全量（1630 页），叠加 WP 慢请求，62 个详情页超过 60s/页上限。修正：

- `getPosts` 新增 `withTotal`（默认 false）：不传时只发一次请求，total 取 header（未满载页可零成本精确）；只有 `/posts`、`/posts/page/N`、作者页、分类/标签归档（`getPostsByCategory/ByTag` 第 4 个参数）和 sitemap 第一页传 `true`。相关文章、首页最新、solutions/app/tech 等「只要 N 篇」的调用不要传。
- 计数从 offset 0 扫 `_fields=id`，按「API 地址 + 过滤条件」进程内缓存 5 分钟（与 fetch revalidate 对齐），并发共享 promise、失败不缓存；WP 查询不区分语言，所以 zh/en 共用一份。
- 详情页不再预渲染，见下一节「全站 ISR」。
- 顺带修正：越界空页（`/posts/page/999`）不能用 offset 当总数下限，否则 totalPages 变成 999 → 308 到 998 → … 重定向链；`withTotal` 时越界空页同样走计数，正确 308 到最后一页。

### 全站 ISR：构建期零预渲染、零 WP 请求（2026-09-27）

背景：bcafe36 构建失败后复查发现，本地用 mock WP（瞬时响应）预渲染 200 篇文章也会卡死——WP fetch 在 Next 内部挂住、根本没发到网络，60 篇则正常；而且根 layout 的 `getLocale()`（读 middleware 写的请求头）让**所有页面都是动态渲染**（响应 `Cache-Control: private, no-store`、无 `x-nextjs-cache`），只有 fetch 数据缓存在起作用。决策：构建期什么都不预渲染，页面全部按需 ISR。

- **`<html>/<body>` 挪到 `app/[locale]/layout.tsx`**：locale 取自 params 并 `setRequestLocale(locale)`；`app/layout.tsx` 只透传 children（**不要**在里面调 `getLocale()/getMessages()/headers()`，否则全站退回动态渲染）。`app/not-found.tsx` 自带 `<html>/<body>`（[locale] 段外的 404），`app/[locale]/not-found.tsx` 处理段内 `notFound()`，内容共用 `components/NotFoundContent.tsx`。
- **公开页面**（`[locale]/(public)` 下除 search / app / app/[slug] / login 外的所有 page）：`generateStaticParams() { return []; }` + 页面入口 `setRequestLocale(locale)`；`(public)/layout.tsx` 也注入（Header/Footer 的 `getTranslations()` 不带 locale）。build 表里显示为 `●` 但 0 条路径；首个请求渲染后写 R2 增量缓存，之后 `x-nextjs-cache: HIT`。
- **revalidate 实际值**：页面 revalidate 取「段配置」与「本次渲染里 fetch / unstable_cache 的最小值」。Issue #14 起所有公开数据源统一 `PUBLIC_REVALIDATE_SECONDS`（2026-11 起 30 天，见 `src/lib/cache-config.ts`），过期后 stale-while-revalidate 后台重建；新增数据源别再写短 TTL，否则整页被压回去（守卫在 `tests/unit/isr-config.test.ts`）。
- **保持动态**：search（searchParams）、app 与 app/[slug]（显式 force-dynamic）、login、admin、api、feed。新增公开页面默认按 ISR 写法；需要动态的加进 `tests/unit/isr-config.test.ts` 的 `DYNAMIC_PAGES` 白名单。
- **sitemap.xml**：`force-dynamic` + 整份结果 `unstable_cache`（1h，tag `sitemap`）。无动态段的 metadata route 只要声明 revalidate 就会在 build 预渲染，所以不能用 `revalidate`。命中时 0 次 WP/D1。
- **测试桩**：`vitest.setup.ts` 统一把 `next-intl/server` 的 `setRequestLocale` 桩掉（jsdom 下解析到客户端桩会直接抛错）；单个测试文件自行 mock `next-intl/server` 时要自带 `setRequestLocale`。
- **代价**：部署换 build id 后缓存全冷，每个页面第一个访客（含爬虫）要等一次完整渲染（WP 往返 2~13 次，归档/作者页首访会触发一次计数扫描）。
- **本地验证方法**：mock WP + `opennextjs-cloudflare build` + `populateCache local` + `wrangler dev`，同一 URL 连打两次看 `x-nextjs-cache: MISS → HIT`。注意 curl 时带 `Host: localhost:<port>`，否则 host 不一致会被 OpenNext 当成外部 rewrite（中文默认语言路径会走一次自我代理并跟随重定向），结果失真。

### Issue #14：公开页 ISR 与自定义缓存历史方案（2026-09-29，已于 10-09 撤销）

- **现象**（修复前线上）：首页/文章 HIT 时 `s-maxage=77~270`（= 300 − 条目年龄，OpenNext `fixISRHeaders` 会减去年龄），大部分请求是 `x-nextjs-cache: STALE` 且无 Cache-Control，每次访问都后台整页重渲染。
- **已核对的配置与框架行为**：当时 WP fetch `revalidate: 300`、导航/首页推荐应用 `unstable_cache` 900s，会把页面 revalidate 压到较短 TTL。后来统一 `PUBLIC_REVALIDATE_SECONDS`；WP 读请求全部打 `WP_CACHE_TAG`（`'wp'`）。这不能解释统一 86400s 后的频繁写入，也未单独量化对历史写入总数的贡献。
- **历史尝试，不能当作已完成的根因修复**：未预渲染的具体路径在冷 isolate 中缺少 SharedCacheControls，Next 16 会按 1 秒回退。旧 `withStoredRevalidate` 把 lastModified 改成查询标签之前的 now。2026-10-09 直接执行实际部署包复现：tag 查询延迟 1200ms 即错误 STALE，原生后台渲染写同一页面键，同时发队列消息；热 isolate 记住 86400 后又 HIT。实际 `/_not-found` 在 manifest 中且 TTL=false，不适用这个 1 秒解释。生产正常页 274 次、两个 404 键 532/568 次日写入的逐次因果仍未证实。完整证据见 `docs/cache-investigation-2026-10-09.md`。
  - ⚠️ 与 free-ai-api 同名方案的差异：本站 tag cache 是 D1 **next-mode**，`hasBeenRevalidated` 比较「tag 失效时间 > lastModified」，直接改 lastModified 会吞掉 revalidateTag。所以包装层先用**真实** lastModified 查 tag（失效/在 SWR 窗口就原样返回），确认没失效才改。拿不到 next-mode tag cache 时保守不改。
- **失效**：`publishBlogPost` 在 purge_everything 之后 `revalidateTag('wp', { expire: 0 })`，失效全部 WP fetch 及依赖它的页面（文章、首页、归档、相关文章）。导航/应用变更沿用各自 tag。**WP 后台直接改文不经本站发布流程，只能等 TTL（2026-11 起 30 天）或手动发布一次/清缓存。**
- **边缘整页缓存：Workers Cache**（https://developers.cloudflare.com/workers/cache/）。zone 的 Cache Rules / purge_everything 对 Worker 响应都无效，只能用 Worker 自己的缓存。
  - `wrangler.jsonc` `cache.enabled: true`；入口改为 `worker.ts`（包一层 `.open-next/worker.js`，经 `alias` 引用），出口 `applyEdgeCachePolicy`（`src/lib/workers-cache.ts`）给**每个**响应写 `Cloudflare-CDN-Cache-Control`：公共 ISR HTML = `max-age=3600, stale-while-revalidate=86400` + `Cache-Tag: html`；其余一律 `no-store`（不写的话 200 默认缓存 2h、404 缓存 3min）。
  - 可缓存条件：GET/HEAD、无查询串、白名单路径（首页/posts/category/tag/about/skills/solutions/tech，含 /en）、无 RSC/next-action/x-prerender-revalidate/Authorization 头、无 better-auth / 预览 cookie；响应 200 + text/html + `x-nextjs-cache` 为 HIT/MISS（STALE 不缓存）+ 无 Set-Cookie/private/no-store。
  - 缓存键不含 Cookie 和请求头，且缓存在 Worker 之前查：登录用户访问公共页也会命中公共 HTML（ISR 页对所有人相同，安全）；RSC / ISR 重验证请求靠 `Vary` 隔开（DO 队列经 `WORKER_SELF_REFERENCE` 回打也会先查缓存）。
  - **不用文档的「网关 entrypoint + 缓存 entrypoint」模式**：本站开了 smart placement，网关（不缓存）会先被调度到远端机房再查缓存，失去边缘就近命中；单 entrypoint 时缓存先于 smart placement。
  - 边缘 TTL 不用 `s-maxage`：会禁用边缘 SWR / stale-if-error。浏览器看到的 Cache-Control 仍是 Next 的 `s-maxage=…`（浏览器不缓存）。
  - 失效：`publishBlogPost` 在 `waitUntil` 里延迟 3s（等 revalidateTag 落盘）调 `ctx.cache.purge({ tags: ['html'] })`，不需要 API token；按 Free 档限流，失败由 max-age 1h 兜底。导航/关于页等其它后台改动**不**清边缘，最多 1h 后可见。
  - 部署：缓存键默认含 Worker 版本，每次部署从空缓存开始（`cross_version_cache` 保持 false）。
  - 排查：`cf-cache-status` + `x-edge-cache`（cache/bypass，本策略判定）。



## R2 增量缓存临时停用（2026-10-08，历史止损方案）

账号本周期 R2 Class A 免费额度已用完。线上 API 核对博客几个构建的 `site-cache`
`PutObject` 合计约 96.70 万次，占该桶写入约 98.1%；高频 `.cache` 样本为博客 404 页面。
`withStoredRevalidate` 只修正数值 revalidate，跳过 `revalidate=false` 的 404 条目；
按需路径的 Next 新鲜度回退与 404 不进入整页 Workers Cache 是重复写入的排查重点，
尚未完成全部请求路径和历史流量的根因验证。

止损：`open-next.config.ts` 暂用官方 `incrementalCache: 'dummy'`，博客 Wrangler 移除
`NEXT_INC_CACHE_R2_BUCKET` / `site-cache` 绑定，阻断 ISR / fetch 缓存对 R2 的读写。
媒体桶 `BUCKET=blog`、D1 绑定、DO queue 与整页 Workers Cache 保留；tag cache 同时暂设
`dummy`（无增量缓存时无需 tag store；OpenNext 1.20.4 的配置校验也不接受 dummy
incremental cache 与 D1 tag cache 的组合）。边缘未命中的请求
需要重新渲染和读取 WordPress / D1，CPU 与回源开销可能增加。

恢复条件：在官方 Next/OpenNext 链路验证正常页面的一天 TTL、404 不写入、发布失效与队列绕过
边缘缓存之后，再显式恢复官方缓存配置和 site-cache 绑定；不再恢复自定义时间戳包装。
当前仍全关，不会到月末自动恢复。

2026-10-09 独立调查确认：区域 lazy update 只读 R2、写 Cache API，不能直接解释 R2 PutObject；
404 的 HTTP no-store 也不会阻止原生 ISR 首次写入。恢复须同时验证跨 isolate TTL、写入前排除 404
（含部署上传）、segment prefetch 和 DO HEAD 绕过 Workers Cache，不能只恢复官方 R2 配置。


已发布版本 `ff29457c-d900-443c-a215-3b696b56bbd9`。线上 API 核对 `site-cache` 绑定已移除、
Workers Cache 保持开启；首页第二次 GET 为 `CF-Cache-Status: HIT`，真实文章 200、
不存在文章 404。615 项测试、类型检查、格式和 Cloudflare 构建通过。


## Wrangler / OpenNext 官方基线（2026-10-09，历史方案）

以下记录仅描述 10/09 停用 R2 时的方案，已由下节 10/21 的恢复修复替代。

入口采用官方 `.open-next/worker.js`，不再包 `worker.ts`，也不使用别名、自造时间戳新鲜度、
请求级写入队列或自定义 R2 过滤 adapter。OpenNext 仅使用 `defineCloudflareConfig` 和官方 DO queue。
Wrangler 保留业务绑定、已有 DO 迁移、官方自引用/队列绑定及 `cache.enabled: true`，
移除自定义入口别名、Smart Placement 与额外静态资源路由选项。

项目只编译 TS/TSX（allowJs=false），避免生成的 Env 引用官方入口后扫描整个生成 JS 产物；
不再通过自定义 Worker 入口解决类型检查边界。

- Workers Cache 根据 Next/OpenNext 的 Cache-Control 与 Vary 处理公开响应，命中不执行 Worker。
- API 用 Next headers() 声明 Cloudflare-CDN-Cache-Control=no-store；登录、后台、搜索和 404
  的 private/no-store 由 Next 产生。
- 公开页与数据源的 revalidate 仍为 86400。当前增量/tag 缓存都是 dummy，无 site-cache 绑定，
  因此目前没有持久 ISR；第一层边缘缓存未命中时仍需渲染。
- 发布沿用 revalidateTag/revalidatePath，由 Next after() 调用原生
  ctx.cache.purge({ purgeEverything: true }) 清理边缘，不再手写 tag、入口或固定延迟。

历史异常尚未定位完整原因：同一构建下正常 /zh/category/js 保存 86400，却在一天内约 274 次
PutObject，覆盖 23 小时。此前局部 1s 回退复现不能当作生产完整根因；删除原包装不代表问题已修复。
恢复 R2 前必须在原生链路验证：正常 TTL 内不重复 put、过期刷新符合预期、404/不存在内容不写 R2、
发布失效有效、ISR 队列请求不被 Workers Cache 截断。验证不通过则继续关闭，不再堆叠包装。

本地 workerd 已验证：skills 200 + s-maxage=86400；无效 skill/solution 404 + private/no-store；
API 显式 no-store；登录、后台、搜索 private/no-store。预览未连接生产 WordPress Access 配置，
WP 依赖页面不算此轮成功样本，也没有模拟云端 Workers Cache 的命中层。

## Issue #17：R2 ISR / Workers Cache 当前方案（2026-10-22，代码收尾）

**代码迭代已结束并上线；阶段观察已按用户确认收尾。** 当前方案以本节及
[收尾记录](docs/cache-isr-closeout-2026-10-22.md)为准，前面的停用方案保留作历史依据。

请求先经过 Workers Cache，边缘 HIT 不执行 Worker；MISS 时进入 Worker 并读取持久 ISR。
有效条目直接返回，缺失时生成，过期和 tag 失效交给 Next/OpenNext 原生流程。
保留 R2 + regional cache + D1 next-mode tag cache + 官方 DO queue；公开页 revalidate=86400。
（2026-11 起改为 R2 直读 + memoryQueue、TTL 30 天，见「ISR 队列与 regional cache 精简」。）
TTL 不保证边缘保留一天，也不覆盖 private/no-store。404 页面及空 WP slug/深分页结果不写增量缓存。

确认的两个缺陷及修复：
- 按需路径不在 prerender manifest，冷 Next 实例丢失路由 cacheControl，回退 1 秒。
  `withStoredRevalidate` 在读取持久化条目时恢复当前 Next 实例的路由配置，已有配置优先；
  不改 lastModified，不补响应头，不绕过原生过期或 tag 失效。
  旧 header-only 包装没有改变判断，STALE 头还会被 OpenNext 改成 2 秒，因此已移除。
- middleware、server、入口分别编译，模块级 ALS 不共享，最终状态无法限制另一模块的写入。
  通过 `Symbol.for` 共享同一个 ALS 容器，请求上下文仍隔离，404 / notFound 标记拒绝待写入内容。

修复提交 bfa796f；生产版本 305af306-24d0-43b1-9723-c1a0a76ad515，100% 流量；
build PFf94JJlAqVr310FgZsqY，北京时间 10/21 17:35:59 自动部署。
647 项测试、类型检查、Next/OpenNext 构建及 dry-run 通过；实际产物的冷读、过期、404、
tag 失效、跨模块门禁通过，复现方法与 DO 验证边界见 [TESTING.md](TESTING.md)。

截至 10/22 15:35，约 22 小时内：首页成功 Put 1 / Get 385，skills 成功 Put 1，全局 404 无 Put。
Worker errors=0，Workers Cache 命中率约 44.7%；跨机房边缘 MISS / ISR HIT 与剩余 TTL 已实测。
相较修复前约 17 小时首页 429 次成功 Put，当前持续重写异常未复现。

统计必须分开成功/失败、新路径首次写入/持续重写，结合对象 uploaded/ETag 与 tag 记录。
一次跨窗口疑似键的较早事件为 429 失败尝试，不能直接算作成功重写；短时轮询未见对象更新。
不同窗口与流量构成不构成对照实验，也不能直接推断费用或相对停用 R2 时的 CPU 节省。
历史旧版全局 404 等爆量仍有未解释部分，不作为本轮代码迭代的阻塞项。

10/22 按用户确认删除 r2-isr 观察任务，不再等待原定 24 小时窗口。最新稳定统计截至北京时间
10/22 16:20，实际约 22 小时 44 分：首页累计成功 Put 1 / Get 395，skills 成功 Put 1，
全局 404 无 Put，Worker errors=0。以上是阶段观察结果，不宣称已完成完整 24 小时验收。

## ISR 队列与 regional cache 精简（2026-11-12）

决策：`memoryQueue` 替换 DO queue（v2 `deleted_classes` 删除 `DOQueueHandler`），
incremental cache 去掉 `withRegionalCache`，`PUBLIC_REVALIDATE_SECONDS` 1 天 → 30 天。

- **DO 计费**：按墙钟 × 128MB。DO queue 在 DO 里 HEAD 回打自身并等整页渲染（WP 往返，10s 超时），
  30 天约 157k GB-s / 58.5k 请求。memoryQueue 在原请求 `waitUntil` 里做同样回打（OpenNext
  wrapper 整个 handler 都在 `ctx.waitUntil` 内），Workers 只计 CPU；重渲染本身两种方案都要付。
- **DO 实例 `revalidate-0~9`** 是 `MAX_REVALIDATE_CONCURRENCY`（默认 10）按路径哈希的分片，不是版本。
- **memoryQueue 代价**：仅同 isolate 进行中去重，失败不重试（下一个访客再触发）；官方标注生产自担风险。
  DO 的 sync 表原本挡「regional cache 旧副本导致的重复重验证」，所以必须同时去掉 regional。
- **regional cache 去掉的理由**：`shouldLazilyUpdateOnCacheHit: true` 下每次命中仍后台读 R2，
  Class B 不省；各机房旧副本在 `revalidateTag` / 过期后会各自重渲染并重复写 R2。R2 强一致，直读即无此问题。
  它与 Workers Cache 不同层：后者缓存整页响应，命中不执行 Worker。
- **延迟代价**：`site-cache` 在 WNAM，亚洲访客未命中 Workers Cache（含 RSC 导航）时多一次 R2 往返（~150–250ms）。
  若明显影响体验，考虑把桶迁到亚太而不是恢复 regional。
- **TTL 30 天**：重验证次数 ≈ 页面数 / TTL（爬虫逐页触发）。首页与文章页段配置是字面量 2592000，
  守卫在 `tests/unit/isr-config.test.ts`。
- **回滚**：DO 数据（仅 sync/failed_state 表）已删除；如需恢复 DO queue，新增 v3 `new_sqlite_classes`
  迁移重建空类，并恢复绑定与 `worker.ts` 导出。

## 根级 not-found 禁止 next-intl：ISR 重渲染 DYNAMIC_SERVER_USAGE（2026-11-04 全站 500 事故）

事故：15:32 UTC 部署 i18n 双语化版本后，所有 ● ISR 路由（/、/en、/posts、author 分页、about、文章页）
请求时重渲染全部抛 DYNAMIC_SERVER_USAGE，OpenNext 未接住该降级信号直接 500；ƒ 动态路由与 sitemap 正常。
根因：commit 1531fd9 为修 /_not-found 预渲染失败，在根级 app/not-found.tsx 引入 NextIntlClientProvider
并直接 import messages/zh.json。根级 not-found 会被预渲染进全部 ISR 路由的产物骨架，其中的 next-intl
运行时在 ISR 重渲染上下文读 locale 触发动态 API 用法。构建期预渲染（Node 环境）不触发、仅 Workers
运行时重渲染触发——705 项测试与构建全绿仍全线崩溃，只有生产运行时能暴露。

定位过程：wrangler tail 只有被 scrub 的错误 → 加 instrumentation.ts onRequestError 拿到 digest
DYNAMIC_SERVER_USAGE → wrangler dev --remote（真实绑定、不影响生产流量）复现 → 对 6 文件嫌疑簇做
4 轮单变量二分，锁定根级 not-found.tsx（其余 5 文件均无罪）。

修复：根级 not-found 完全静态化（硬编码 zh、零 next-intl、零客户端组件、零 messages 导入）；
[locale] 内 404 由 [locale]/not-found.tsx + layout 的 Provider 正常双语，不受影响。
守卫测试 tests/unit/root-not-found-guard.test.ts 锁定结构约束；instrumentation.ts 保留为常驻排障钩子。
修复版本 9adc6812，生产全路由验证通过（含此前崩溃的全部 ISR 冷渲染路径与 404）。

## AI 可读性与 GEO 优化治理（Issue #18，2026-11-05）

来源：Ahrefs AI Discoverability 与 isitagentready.com 扫描诊断。

### 1. robots.txt 与 Content-Signal
- **背景**：Next.js `MetadataRoute.Robots` 不支持社区标准与 AI 抓取协议声明 `Content-Signal`。
- **方案**：移除 `src/app/robots.ts`，改为 `src/app/robots.txt/route.ts` 原生文本路由处理器（`dynamic = 'force-static'`，构建期预渲染为静态文本）。
- **规则**：在 `User-Agent: *` 组补充 `Content-Signal: ai-train=no, search=yes, ai-input=yes`；保留针对 `AhrefsSiteAudit` 和 `AhrefsBot` 的配额保护规则（禁爬 `/tag/` 与 `/en/tag/`）与 `Sitemap` 链接。

### 2. IndexNow 全量分批提交与发布流程自动化
- **背景**：发文后未自动提交导致 1,914 页积压；旧 `/en/posts/*` 301 归一后需通知搜索引擎更新。
- **方案**：
  - 核心逻辑抽象为 `src/lib/seo/indexnow.ts`，按 IndexNow 协议上限（单次最多 10,000 条）自动切片分批，成功返回 200/202。
  - 脚本 `scripts/indexnow-submit.ts` 增加 `--all` 选项，从 `/sitemap.xml` 提取全部 URL，并自动为 `/posts/*` 衍生对应的 `/en/posts/*` 提交，使 Bing 快速感知 301 变更。
  - 后台发文（`src/actions/blog.ts`）在 WordPress 同步和 revalidate 成功后，通过 `ctx.waitUntil` 异步触发 `submitPostToIndexNow`，失败不阻断发布流程。

### 3. 应用层 Markdown 内容协商（无需 Cloudflare Pro）
- **背景**：Cloudflare 的「Markdown for Agents」需 Pro 计划，应用层 SSR / ISR 完全可在中间件与 Route Handler 搞定。
- **方案**：
  - 中间件 `src/middleware.ts` 拦截 `Accept` 包含 `text/markdown` 且命中单篇内容路径（文章页 `/posts/*`、工具说明 `/cloudflare-billing-helper`、解决方案与技能）的请求，内部 rewrite 到 `/api/markdown-negotiation?path=...`，对外保持原生 URL 不变。
  - Route Handler 复用轻量 `htmlToMarkdown` 将正文转换为纯 Markdown，头部拼接标题与元数据，返回 `Content-Type: text/markdown; charset=utf-8`、`Vary: Accept` 与 CDN 缓存头。
  - 所有可协商内容页在常规浏览器访问（HTML 响应）时，由中间件确保带上 `Vary: Accept`，防止边缘缓存将 HTML 与 Markdown 混淆；同时在页面 `alternates.types['text/markdown']` 中注入 `<link rel="alternate" type="text/markdown" href="<当前 URL>">`。

### 4. 结构化数据 Schema 审计结论
- **分类归档页**：`src/app/[locale]/(public)/category/[...slug]/page.tsx` 注入 `buildItemListJsonLd` 与 `buildBreadcrumbJsonLd`，消除 2/2 ItemList 缺失。
- **关于页**：`src/app/[locale]/(public)/about/page.tsx` 注入 `buildOrganizationJsonLd`，消除 2/3 Organization 缺失。
- **11 个产品页**：`/app/[slug]` 系作品展示与导流，并无实际购买价格或交易闭环。Schema.org 强制要求 Product 具备 offers/price，若伪造 0 元或假标价反遭 Google 质量警示，结论为**不硬加 Product schema**。
- **14 篇缺 Article 文章**：全站 1,001 篇中 98.6% 均有完备的 `BlogPosting`，被误判的 14 篇为历史 WP 遗留的 attachment 附件页或空草稿，保持现状即可。

### 5. 验收结果
- **isitagentready.com**：由 Level 1 跃升至 **Level 3 (Agent-Readable)**；robotsTxt、sitemap、linkHeaders、robotsTxtAiRules、contentSignals、markdownNegotiation 全线 PASS。
- **IndexNow**：完成全量 1,755 个 URL 提交（HTTP 200），覆盖 `/posts/*` 与 `/en/posts/*` 衍生 URL。



规则：**根级 not-found.tsx 必须保持零依赖静态渲染，任何请求时上下文（next-intl、客户端组件、
动态 API）都不得进入**；需要国际化的 404 只能放 [locale] 段内。

## 账单助手的官网发行入口（2026-11-05）

- Mac 安装包的版本和 R2 地址统一维护在 `src/lib/billing-helper-release.ts`。发布前先确认文件可访问且回读 SHA-256 一致，再更新官网链接。
- Mac 安装包使用 R2 `blog` 的 `downloads/cloudflare-billing-helper/macos/` 版本化路径，经 `i.meathill.com` 提供；保留旧文件，使用不可变缓存，并提供同路径 `.sha256`。
- 首页推荐区、应用列表和页脚均保留产品入口，不依赖后台 featured 数量或自定义导航配置。不要只在 sitemap 中收录、却不提供可见入口。
- 官网 Mac 包使用 BMC；App Store 包保持 StoreKit，两个渠道通过编译条件隔离。应用仓库内的 `docs/macos/build.md` 记录签名、公证和打包流程。
- 浏览器扩展只从 Chrome Web Store 安装，官网不再提供 ZIP。需要自行构建的用户走 GitHub 仓库，按 README 打包。

## WAF 反无头爬虫与 GA4 数据治理（Issue #21，2026-12-16）

- **决策依据**：2026-10-06 上线的自定义 WAF 规则 `f76a424204274923bf6ed8ea4a350dbd` 硬编码了 21 个 Chrome UA 字符串；11 月中旬起爬虫 UA 池滚动到 `Chrome/145–154` 绕过该列表，导致 GA4 `meathill.com` Direct 回弹至 ~1,600–1,900/天（28 天 44,980 次、互动率 0.71%、含 `1280x1200`/`1600x1600` 无头视口）。代码侧 `ThirdPartyScripts.tsx` 与 `consent.ts` 仅单次挂载，爬虫每会话事件数精确为 `3.00`，排除重复上报。
- **最终决策**：原地将第 5 条自定义 WAF 规则 `f76a424204274923bf6ed8ea4a350dbd` 升级为版本无关的泛化表达式（`http.host eq "meathill.com"` + `CN` + `not cf.client.bot` + `http.referer eq ""` + `Windows NT 10.0; Win64; x64` + `Chrome/`，排除 `Edg/`、`MicroMessenger`、`MQQBrowser` 及 `/robots.txt`、`/sitemap.xml`、`/llms*.txt`、`/feed.xml`、`/rss.xml`、`/favicon.*`、`/_next/`、`/api/`、`/cdn-cgi/`、`/.well-known/`），动作保持 `managed_challenge`。**不开启全 Zone 的 Free Bot Fight Mode**（避免误伤其他子域名、API 与 AI Agent），也不在前端做 JS 过滤。
