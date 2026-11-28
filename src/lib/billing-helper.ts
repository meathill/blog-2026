/**
 * Cloudflare 账单用量助手落地页文案（zh/en）。
 * 页面：/[locale]/cloudflare-billing-helper
 */

export const GITHUB_URL = 'https://github.com/meathill/cloudflare-billing-helper';

export interface BillingHelperContent {
  home: string;
  badge: string;
  title: string;
  titleHighlight: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  screenshotAlt: string;
  screenshotCaption: string;
  problemTitle: string;
  problems: { title: string; desc: string }[];
  featuresTitle: string;
  featuresSubtitle: string;
  features: { title: string; desc: string }[];
  breakdownTitle: string;
  breakdownDesc: string;
  breakdownItems: string[];
  installTitle: string;
  installLead: string;
  installSteps: { title: string; desc: string }[];
  privacyTitle: string;
  privacyDesc: string;
  privacyBullets: string[];
  faqTitle: string;
  faqs: { question: string; answer: string }[];
  footerTitle: string;
  footerDesc: string;
  footerCta: string;
}

const zh: BillingHelperContent = {
  home: '首页',
  badge: 'Mac 应用 + Chrome / Edge 扩展',
  title: 'Cloudflare',
  titleHighlight: '账单用量助手',
  subtitle:
    '用 Mac 菜单栏应用查看账户账单、费用趋势与预算提醒；用浏览器扩展在「可计费使用量」页面查看免费额度、耗尽预测与按应用拆分。',
  ctaPrimary: '下载 Mac 版',
  ctaSecondary: '从 Chrome 网上应用店安装',
  screenshotAlt: 'Cloudflare Billing Helper 面板截图',
  screenshotCaption: '面板自动插入在「支出摘要」下方，随页面账期切换自动刷新。',
  problemTitle: '官方账单页不回答的三个问题',
  problems: [
    {
      title: '只有用量，没有额度',
      desc: '页面告诉你用了 127.98M CPU ms，却不说免费额度只剩多少、要不要开始优化。',
    },
    {
      title: '看不到趋势与耗尽时间',
      desc: '没有逐产品的日均与耗尽预测，往往在额度用完、开始扣费之后才发现。',
    },
    {
      title: '总账拆不到应用',
      desc: 'KV 用了 1.74 GB-months，却不知道是哪个 namespace 在消耗，只能一个一个点开排查。',
    },
  ],
  featuresTitle: '浏览器扩展的六个能力',
  featuresSubtitle: '全部在浏览器本地计算，不给账单页引入任何第三方请求。',
  features: [
    {
      title: '免费额度进度',
      desc: '覆盖 29 个计费行，额度内、预警（≥70%）、超量三色状态一眼可见。',
    },
    {
      title: '耗尽预警与日期',
      desc: '请求类按近 7 天用量外推（历史不足时按账期日均）、存储类按每日水位趋势回归，直接给出预计耗尽日期。',
    },
    {
      title: '逐产品预估费用',
      desc: '按近期用量外推本周期用量与超额费用；尚未产生费用的产品用官方目录价估算并标注 ≈。',
    },
    {
      title: '按应用拆分',
      desc: '展开产品行，把总量拆到具体的 Worker、KV namespace、D1 数据库、R2 bucket 与 Durable Object。',
    },
    {
      title: '消耗趋势图',
      desc: '扩展每天自存一份用量快照，累积两天后生成额度消耗曲线。',
    },
    {
      title: '完全本地',
      desc: '无遥测、无第三方脚本；仅复用你的登录态访问 dash.cloudflare.com 自身接口。',
    },
  ],
  breakdownTitle: '五类资源，一眼定位消耗大户',
  breakdownDesc: '点击产品行展开按应用明细，按消耗降序排列并给出占比条。查询结果缓存 10 分钟，不打扰你的账单页。',
  breakdownItems: [
    'Workers：每个 Worker 的 CPU 时间与请求数',
    'KV：每个 namespace 的 GB-months、key 数与读写删列操作',
    'D1：每个数据库的文件大小与行读写量',
    'R2：每个 bucket 的存储量与 Class A/B 操作',
    'Durable Objects：请求量与存储占用',
  ],
  installTitle: '安装（Chrome / Edge）',
  installLead: '从 Chrome 网上应用店安装即可使用。想自己构建，可以到 GitHub 按仓库说明打包。',
  installSteps: [
    {
      title: '从 Chrome 网上应用店安装',
      desc: '打开商店页面，点击「添加至 Chrome」。装好后即可使用，不需要开启开发者模式。',
    },
    {
      title: '打开账单页',
      desc: '进入 Dashboard → 账单 → 可计费使用量（/{accountId}/billing/billable-usage），面板会出现在「支出摘要」下方。',
    },
    {
      title: '或从 GitHub 自行构建',
      desc: '克隆仓库后按 README 构建。打开 chrome://extensions（Edge 使用 edge://extensions），开启「开发者模式」，选择「加载已解压的扩展程序」。',
    },
  ],
  privacyTitle: '隐私与数据',
  privacyDesc:
    '扩展不发送任何遥测，不加载第三方脚本。账单页面板只访问 dash.cloudflare.com；可选的高级版面板使用你创建的 API 令牌访问官方 api.cloudflare.com。账单数据只用于本地计算，缓存与每日快照保存在 chrome.storage 中，最多保留 3 个账期。',
  privacyBullets: ['无遥测、无第三方脚本', '只访问 Cloudflare 自己的服务', '数据只存在浏览器本地'],
  faqTitle: '常见问题',
  faqs: [
    {
      question: 'Mac 版和浏览器扩展有什么区别？',
      answer:
        'Mac 版是独立应用，用只读 API 令牌直连 Cloudflare 官方接口，适合常驻菜单栏、汇总多个账户和接收提醒；浏览器扩展复用你在 Dashboard 的登录态，在账单页上补充免费额度、耗尽预测和按应用拆分。两者共用同一套产品目录和免费额度算法，可以单独使用，也可以一起用。',
    },
    {
      question: 'Mac 版需要什么样的 API 令牌？',
      answer:
        '只读令牌即可：Account · Billing Read、Account · Account Settings Read 和 Zone · Zone Read。应用里的创建链接会预填这些权限，你可以再收窄到需要的账户和域名。令牌只保存在 macOS 钥匙串里。',
    },
    {
      question: 'Mac 版官网下载和 App Store 版有什么不同？',
      answer:
        '两个版本功能相同：官网版的「关于」页链接到 Buy Me a Coffee，App Store 版使用 Apple 内购打赏，都不会解锁功能；App Store 版可能因审核晚几天更新。',
    },
    {
      question: '浏览器扩展需要创建 API Token 吗？',
      answer:
        '不需要。账单页面板复用你当前的浏览器登录态，同源调用 Dashboard 内部接口读取账单与用量数据，安装即用；只有可选的高级版面板需要你自己创建的 API 令牌。',
    },
    {
      question: '数据会被上传吗？',
      answer: '不会。所有计算都在你的浏览器或 Mac 上完成，没有任何后端服务，也不会上报使用统计。',
    },
    {
      question: '为什么有些按应用拆分显示「暂无法获取」？',
      answer:
        '按应用拆分依赖 Dashboard 内部 GraphQL 数据集，Cloudflare 偶尔会调整字段。面板页脚的「接口自检」会逐项显示不可用原因，把结果反馈到 GitHub Issue 即可校准。',
    },
    {
      question: '支持哪些账户？',
      answer:
        '需要按量付费的自助账户（例如 Workers Paid）。浏览器扩展只在「可计费使用量」页面注入；Mac 版通过 Cloudflare 官方按量计费 API 读取数据。Enterprise 合同账户暂不支持。',
    },
  ],
  footerTitle: '开源在 GitHub',
  footerDesc: '欢迎提 Issue 反馈字段变化与适配问题，或直接给个 Star。',
  footerCta: '前往 GitHub',
};

const en: BillingHelperContent = {
  home: 'Home',
  badge: 'Mac app + Chrome / Edge extension',
  title: 'Cloudflare',
  titleHighlight: 'Billing Usage Helper',
  subtitle:
    'Track account costs, trends and budget alerts from your Mac menu bar. Add the browser extension for free-tier headroom, exhaustion forecasts and per-app usage on the Billable Usage page.',
  ctaPrimary: 'Download for Mac',
  ctaSecondary: 'Add from Chrome Web Store',
  screenshotAlt: 'Cloudflare Billing Helper panel screenshot',
  screenshotCaption: 'The panel is inserted below the spend summary and follows the billing-period switcher.',
  problemTitle: 'Three questions the official billing page does not answer',
  problems: [
    {
      title: 'Usage without headroom',
      desc: 'The page shows 127.98M CPU ms, but not how much free quota is left or whether you should optimize.',
    },
    {
      title: 'No trend, no exhaustion date',
      desc: 'Without a daily average or projection, you usually notice only after overage charges start.',
    },
    {
      title: 'A bill you cannot attribute',
      desc: 'KV shows 1.74 GB-months, but which namespace is consuming it? You end up clicking through every one.',
    },
  ],
  featuresTitle: 'Six browser extension features',
  featuresSubtitle:
    'Everything is computed locally in your browser — no third-party requests are added to the billing page.',
  features: [
    {
      title: 'Free-quota progress',
      desc: 'All 29 billing lines, with green / amber / red states at a glance.',
    },
    {
      title: 'Exhaustion forecast',
      desc: 'Request-based products are projected from the last 7 days of usage (the cycle average until there is enough history); GB-month products use a regression on daily storage — with an ETA.',
    },
    {
      title: 'Per-product cost forecast',
      desc: 'Projects usage and overage cost for the cycle from recent usage; catalog pricing (marked ≈) fills in for products that have not billed yet.',
    },
    {
      title: 'Per-app breakdown',
      desc: 'Expand any row to see per-Worker, per-namespace, per-database, per-bucket and per-DO consumption.',
    },
    {
      title: 'Trend chart',
      desc: 'The extension snapshots usage daily and draws a quota-consumption curve after two days.',
    },
    {
      title: 'Fully local',
      desc: 'No telemetry, no third-party scripts; it only talks to dash.cloudflare.com using your session.',
    },
  ],
  breakdownTitle: 'Five resource families, top consumers surfaced',
  breakdownDesc:
    'Expand a product row to list per-app usage, sorted by consumption with share bars. Results are cached for 10 minutes.',
  breakdownItems: [
    'Workers: CPU time and requests per Worker script',
    'KV: GB-months, key count and read/write/delete/list per namespace',
    'D1: file size and row reads/writes per database',
    'R2: storage and Class A/B operations per bucket',
    'Durable Objects: requests and storage per object',
  ],
  installTitle: 'Install (Chrome / Edge)',
  installLead: 'Install it from the Chrome Web Store. To build it yourself, follow the instructions on GitHub.',
  installSteps: [
    {
      title: 'Install from the Chrome Web Store',
      desc: 'Open the listing and choose Add to Chrome. Developer mode is not required.',
    },
    {
      title: 'Open the billing page',
      desc: 'Go to Dashboard → Billing → Billable Usage (/{accountId}/billing/billable-usage). The panel appears below the spend summary.',
    },
    {
      title: 'Or build it from GitHub',
      desc: 'Clone the repository and follow the README. Then open chrome://extensions (edge://extensions in Edge), enable Developer mode, and choose "Load unpacked".',
    },
  ],
  privacyTitle: 'Privacy',
  privacyDesc:
    'No telemetry and no third-party scripts. The on-page panel only talks to dash.cloudflare.com; the optional Pro dashboard uses an API token you create to call the official api.cloudflare.com. Billing data is computed locally; caches and daily snapshots live in chrome.storage and keep at most three billing periods.',
  privacyBullets: [
    'No telemetry or third-party scripts',
    'Only talks to Cloudflare’s own services',
    'All data stays in your browser',
  ],
  faqTitle: 'FAQ',
  faqs: [
    {
      question: 'How is the Mac app different from the browser extension?',
      answer:
        'The Mac app is standalone: it uses a read-only API token to call Cloudflare’s official API, so it can stay in the menu bar, combine several accounts and send alerts. The browser extension reuses your dashboard session to add free-quota, run-out and per-app details to the billing page. Both share the same product catalog and free-quota maths; use either one or both.',
    },
    {
      question: 'What API token does the Mac app need?',
      answer:
        'A read-only token with Account · Billing Read, Account · Account Settings Read and Zone · Zone Read. The link in the app pre-fills these permissions, and you can narrow it to the accounts and zones you need. The token is stored only in macOS Keychain.',
    },
    {
      question: 'How does the website download differ from the App Store edition?',
      answer:
        'Both editions have the same features. The website edition links to Buy Me a Coffee on its About page; the App Store edition uses an Apple in-app tip. Neither unlocks features, and App Store updates may arrive a few days later because of review.',
    },
    {
      question: 'Does the browser extension need an API token?',
      answer:
        'No. The on-page panel reuses your browser session and calls the dashboard’s own endpoints same-origin. Only the optional Pro dashboard uses an API token you create.',
    },
    {
      question: 'Is my data uploaded anywhere?',
      answer: 'No. Everything is computed in your browser or on your Mac. There is no backend and no usage reporting.',
    },
    {
      question: 'Why does some breakdown show "not available"?',
      answer:
        'Breakdowns rely on the dashboard’s internal GraphQL datasets, whose fields occasionally change. The "self-check" link in the panel footer reports exactly which dataset failed — please file an issue with that output.',
    },
    {
      question: 'Which accounts are supported?',
      answer:
        'Pay-as-you-go self-serve accounts such as Workers Paid. The browser extension only runs on the Billable Usage page; the Mac app reads Cloudflare’s official billable-usage API. Enterprise contract accounts are not supported.',
    },
  ],
  footerTitle: 'Open source on GitHub',
  footerDesc: 'Issues and dataset updates are welcome — a star helps too.',
  footerCta: 'Go to GitHub',
};

export function getBillingHelperContent(locale: string): BillingHelperContent {
  return locale === 'en' ? en : zh;
}
