/**
 * Cloudflare 账单助手落地页 Mac 版与扩展介绍文案（zh/en）。
 * 页面：/[locale]/cloudflare-billing-helper
 */

export interface BillingHelperMacContent {
  mac: {
    badge: string;
    title: string;
    lead: string;
    screenshotAlt: string;
    screenshotCaption: string;
    features: { title: string; desc: string }[];
    downloadTitle: string;
    appStoreLabel: string;
    channelNote: string;
    installTitle: string;
    installSteps: { title: string; desc: string }[];
  };
  extension: {
    badge: string;
    title: string;
    lead: string;
  };
}

const zh: BillingHelperMacContent = {
  mac: {
    badge: 'Mac 菜单栏应用',
    title: '在菜单栏随时看 Cloudflare 账单',
    lead: '原生 macOS 应用，用只读 API 令牌直连 Cloudflare 官方接口：本账期固定订阅、已产生的按量费用、账期结束预计总费用，以及每个产品的免费额度，都在菜单栏和费用概览里。不用打开浏览器，也不用登录 Dashboard。',
    screenshotAlt: 'Billing Helper for Cloudflare Mac 版费用概览截图（示例账户）',
    screenshotCaption: '费用概览：当前估算费用、账期进度，以及按产品列出的免费额度用量（截图为内置示例账户）。',
    features: [
      {
        title: '费用一览',
        desc: '固定订阅按账期分摊，加上已产生的按量费用；多币种分开汇总，可切换账户和账期。',
      },
      {
        title: '账期结束预计',
        desc: '有免费额度的产品按额度投影估算，超额按 Cloudflare 的整计价单位取整，不会把刚开始的扣费按天数直线放大。',
      },
      {
        title: '免费额度追踪',
        desc: '每个产品显示额度已用比例、近 7 天日均用量、预计用完日期和预计超额费用。',
      },
      {
        title: '预算与额度提醒',
        desc: '按账户和币种设置预算，达到 80%、100% 或预计超出时提醒；额度即将用完或已用完时也可以发通知，菜单栏会显示标记。',
      },
      {
        title: '多账户、自动刷新',
        desc: '一个只读令牌即可发现并导入多个账户；应用运行时每 6 小时自动刷新，失败后会自动退避重试。',
      },
      {
        title: '先用示例账户体验',
        desc: '内置可删除的示例账户，不需要令牌就能看到完整界面；数据为本地模拟，不连接 Cloudflare。',
      },
    ],
    downloadTitle: '下载',
    appStoreLabel: '在 Mac App Store 获取',
    channelNote:
      '两个版本功能相同：官网版的「关于」页链接到 Buy Me a Coffee，App Store 版使用 Apple 内购打赏，都不会解锁功能；App Store 版可能因审核晚几天更新。',
    installTitle: '安装与连接账户',
    installSteps: [
      {
        title: '下载并安装',
        desc: '下载 DMG，打开后把应用拖进「应用程序」；也可以从 Mac App Store 安装。官网安装包已经过 Apple 公证。',
      },
      {
        title: '先看示例账户',
        desc: '首次打开即可在费用概览里选择示例账户，了解各项数据的含义。',
      },
      {
        title: '连接真实账户',
        desc: '在「账户」页点击创建令牌链接，Cloudflare 会预填只读权限（Account · Billing Read、Account Settings Read、Zone Read）。创建后粘贴到应用里，选择要添加的账户即可；令牌保存在系统钥匙串。',
      },
    ],
  },
  extension: {
    badge: '浏览器扩展',
    title: '在「可计费使用量」页面上直接看免费额度',
    lead: '装在 Chrome 或 Edge 里，打开 Cloudflare 账单页就会多出一个面板：每个产品剩多少免费额度、什么时候用完、本账期大概花多少，以及用量来自哪个 Worker 或 namespace，不需要 API 令牌。可选的高级版面板还能用令牌跨账户查看。',
  },
};

const en: BillingHelperMacContent = {
  mac: {
    badge: 'Mac menu bar app',
    title: 'Cloudflare billing, always in your menu bar',
    lead: 'A native macOS app that talks directly to Cloudflare’s official API with a read-only token: this cycle’s fixed subscriptions, usage charges so far, the estimated end-of-cycle total and every product’s free quota, right in the menu bar and Overview. No browser tab or dashboard login needed.',
    screenshotAlt: 'Billing Helper for Cloudflare Mac app Overview (Sample account)',
    screenshotCaption:
      'Overview: current estimated cost, cycle progress and free-quota usage per product (shown with the built-in Sample account).',
    features: [
      {
        title: 'Costs at a glance',
        desc: 'Fixed subscriptions prorated to the billing cycle plus usage charges so far, totalled per currency, across accounts and billing cycles.',
      },
      {
        title: 'End-of-cycle estimate',
        desc: 'Products with a free allowance are projected from their free-quota usage, and overage is rounded to Cloudflare’s whole pricing units, so a charge that has only just started is not scaled up.',
      },
      {
        title: 'Free-quota tracking',
        desc: 'Each product shows how much of its allowance is used, daily usage over the last 7 days, the projected run-out date and the estimated overage.',
      },
      {
        title: 'Budget and quota alerts',
        desc: 'Set a budget per account and currency and get alerted at 80%, 100% or a projected overrun; optional notifications before a quota runs out and when it is used up, with a menu bar indicator.',
      },
      {
        title: 'Multiple accounts, automatic refresh',
        desc: 'One read-only token can discover and import several accounts. While the app runs, data refreshes every 6 hours, and failed refreshes back off and retry.',
      },
      {
        title: 'Try the Sample account first',
        desc: 'A built-in, removable Sample account shows the full interface without a token; its data is simulated locally and never touches Cloudflare.',
      },
    ],
    downloadTitle: 'Download',
    appStoreLabel: 'Get it on the Mac App Store',
    channelNote:
      'Both editions have the same features. The website edition links to Buy Me a Coffee on its About page; the App Store edition uses an Apple in-app tip. Neither unlocks features, and App Store updates may arrive a few days later because of review.',
    installTitle: 'Install and connect',
    installSteps: [
      {
        title: 'Download and install',
        desc: 'Download the DMG, open it and drag the app into Applications, or install it from the Mac App Store. The website download is notarized by Apple.',
      },
      {
        title: 'Explore the Sample account',
        desc: 'On first launch, pick the Sample account in Overview to see what each figure means.',
      },
      {
        title: 'Connect a real account',
        desc: 'On Accounts, follow the token link; Cloudflare pre-fills read-only permissions (Account · Billing Read, Account Settings Read, Zone Read). Paste the token into the app and choose which accounts to add. The token is stored in macOS Keychain.',
      },
    ],
  },
  extension: {
    badge: 'Browser extension',
    title: 'Free-quota insight right on the Billable Usage page',
    lead: 'Install it in Chrome or Edge and the Cloudflare billing page gains a panel: how much free quota each product has left, when it will run out, what this cycle will roughly cost, and which Worker or namespace is driving the usage — no API token required. An optional Pro dashboard adds token-based, multi-account views.',
  },
};

export function getBillingHelperMacContent(locale: string): BillingHelperMacContent {
  return locale === 'en' ? en : zh;
}
