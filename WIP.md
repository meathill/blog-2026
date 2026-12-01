# WIP (Work In Progress)

## 2026-12-01 Issue #20 法律/联系路径 301→404

- [x] middleware 新增 `INFO_PAGE_ALIASES`：/privacy-policy、/legal/privacy、/contact(-us)、/posts/about 等 301 到 /privacy、/about，保留 /en 前缀一跳到位
- [x] 新建双语 /privacy 真实页面（`src/lib/privacy-policy.ts` 文案），同步 footer、messages、sitemap
- [x] 新建双语 /terms 页（复用 `legal-page.ts` + `LegalPage` 组件），privacy 文案修订（评论/站内搜索/数据跨境节）；terms 旧路径别名进 `INFO_PAGE_ALIASES`
- [x] GA init 注入 Consent Mode v2 default（EEA/UK/CH denied）
- [ ] 用户在 AdSense 后台「隐私权和消息」创建并发布欧洲法规（GDPR）消息
- [x] 已部署（22f6b35，Workers Builds success）：线上 curl 清单全部通过，canonical/robots 正常，IndexNow 已提交 /privacy、/en/privacy、/terms、/en/terms

## 2026-11-12 ISR 降本：memoryQueue 替换 DO、去掉 regional cache、TTL 30 天

- [x] 代码、测试、文档已提交（504d10a）；745 测试 / typecheck / build / dry-run 通过
- [ ] 部署（DO 删除不可逆，部署前确认）后冒烟 + 1~2 周复查 DO / CPU / R2

## 2026-11-06 ISR 全站 500 复盘与恢复（已恢复）

- 现象：双语化上线验证时发现 /、/about、/en/*（app 除外）等全部 ● ISR 页 500，ƒ 动态页正常——与 11-04 事故同型分流特征。
- 定位：`wrangler dev --remote`（同 HEAD 构建）200 而线上 500；HEAD 独有的 `/api/markdown-negotiation` 线上 404 → **线上 worker 是旧/坏构建产物**（094fa28 not-found 修复不在其中），非代码回归。
- 处置：从干净 HEAD `opennextjs-cloudflare build + deploy` fix-forward，全页冒烟 200；`pnpm indexnow -- --since 3` 已提交 127 个 URL（HTTP 200）。
- 待办：GSC / Bing 重提交 sitemap（/en/posts、/en/category 条目已移除）；2–4 周复查 GSC；经验已并入 memory playbook（部署后冒烟必须打 ISR 冷页）。

## 中短期跟踪与待办

### 1. Issue #18 机器可读性与 SEO 效果复查
- [ ] **Ahrefs 重新跑 Site Audit**（建议 2026-11-15 之后）：
  - 观察 Machine readability 分数是否提升
  - 观察 Changed pages 积压指标（原 1,914 篇未提交 IndexNow）是否随 1,755 条全量提交逐步消解
  - 检查 410 / 301 状态码与 Google / Bing 抓取频次

### 2. Issue #19 搜索引擎状态跟踪（2026-11-15 之后复查）
- [ ] **GSC / Bing /en/ 路径收敛跟踪**：
  - 观察 Google Search Console 中未编入/编入的 `/en/posts/` 页面是否随 301 逐步收敛
  - 验证 Bing 导出的 `zeabur` 词承接页是否已平滑迁移至中文 canonical

### 3. 博客草稿发布推进
- [ ] **Cloudflare 真实账单分析博文**：
  - 线上 D1 草稿箱待编辑（Post ID: `eeb736b6-b761-4d3a-a649-8089fda51910`）
  - 本地快照：`docs/blog-draft-cloudflare-billing-analysis.md`
  - 润色排版后推进线上发布流程
- [ ] **Zeabur 安全事件复盘与零信任 HSM 密钥安全博文**：
  - 线上 D1 草稿箱待编辑（Post ID: `b1ca6be8-c9b2-4075-a4f5-350ccb81b47a`）
  - 聚焦零信任哲学与出海全栈模板防泄露实践

### 4. 多语言与内容审校
- [ ] **应用英文译文审校**：用户审校 11 篇已导入线上 D1 的 published app 英文翻译（重点关注 Baifo / MuiMemo 品牌英文名）
- [ ] **搜索引擎 Sitemap 状态**：在 Google Search Console 与 Bing Webmaster 重新提交 `https://meathill.com/sitemap.xml`，观察收录健康度
