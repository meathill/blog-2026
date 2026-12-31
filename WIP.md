# WIP (Work In Progress)

## 待办与观察项

### 1. 合规与线上配置
- [ ] **AdSense GDPR 消息（Issue #20）**：用户在 AdSense 后台「隐私权和消息」创建并发布欧洲法规（GDPR）消息（代码侧 Consent Mode v2 default 已随 `22f6b35` 上线）
- [ ] **GA4 Direct 机器人流量复查（Issue #21，2027-01-12 后）**：复查 WAF 泛化规则上线 28 天后的 Direct 会话量与互动率

### 2. SEO 与缓存跟踪
- [ ] **Issue #18 机器可读性与 SEO 效果复查**：
  - Ahrefs 重新跑 Site Audit：观察 Machine readability 分数与 Changed pages 积压消解情况，检查 410 / 301 状态码
- [ ] **Issue #19 搜索引擎状态跟踪**：
  - GSC / Bing 观察 `/en/posts/`、`/en/category/` 301 归一收敛情况，并在两端重新提交 `https://meathill.com/sitemap.xml`
  - 验证 Bing `zeabur` 词承接页是否已平滑迁移至中文 canonical
- [ ] **ISR 降本效果复查**：确认 `memoryQueue` + R2 直读 + 30 天 TTL（`2a2bf39`）线上 DO / CPU / R2 指标符合预期

### 3. 内容与多语言推进
- [ ] **Cloudflare 真实账单分析博文**：线上 D1 草稿箱待编辑发布（Post ID: `eeb736b6-b761-4d3a-8089fda51910`）
- [ ] **Zeabur 安全事件复盘与零信任 HSM 密钥安全博文**：线上 D1 草稿箱待编辑发布（Post ID: `b1ca6be8-c9b2-4075-a4f5-350ccb81b47a`）
- [ ] **应用英文译文审校**：审校 11 篇已导入线上 D1 的 published app 英文翻译（重点关注 Baifo / MuiMemo 品牌英文名）
