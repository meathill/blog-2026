/**
 * Cloudflare 账单助手落地页分区文案（zh/en）。
 * 页面：/[locale]/cloudflare-billing-helper
 */

export interface BillingHelperMacContent {
  mac: {
    badge: string;
    title: string;
    lead: string;
    screenshotAlt: string;
    screenshotCaption: string;
    installSteps: { title: string; desc: string }[];
  };
  core: {
    title: string;
    subtitle: string;
    features: { title: string; desc: string }[];
  };
  clients: {
    title: string;
    subtitle: string;
    mac: {
      badge: string;
      title: string;
      points: string[];
      appStoreLabel: string;
      channelNote: string;
    };
    extension: {
      badge: string;
      title: string;
      points: string[];
    };
  };
  macDetail: {
    installTitle: string;
  };
  extensionDetail: {
    title: string;
    lead: string;
    screenshotAlt: string;
    screenshotCaption: string;
    installTitle: string;
    installSteps: { title: string; desc: string }[];
  };
  panel: {
    badge: string;
    title: string;
    lead: string;
    featuresTitle: string;
  };
}

const zh: BillingHelperMacContent = {
  mac: {
    badge: 'Mac 菜单栏应用',
    title: '在菜单栏随时看 Cloudflare 账单',
    lead: '原生 macOS 应用，用只读 API 令牌直连 Cloudflare 官方接口：本账期固定订阅、已产生的按量费用、账期结束预计总费用，以及每个产品的免费额度，都在菜单栏和费用概览里。不用打开浏览器，也不用登录 Dashboard。',
    screenshotAlt: 'Billing Helper for Cloudflare Mac 版费用概览截图（示例账户）',
    screenshotCaption: '费用概览：当前估算费用、账期进度，以及按产品列出的免费额度用量（截图为内置示例账户）。',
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
  core: {
    title: '两端共有的核心能力',
    subtitle: 'Mac 应用和浏览器扩展共用同一套产品目录与估算算法，用你创建的只读 API 令牌直连 Cloudflare 官方接口。',
    features: [
      {
        title: '自动刷新',
        desc: '后台按计划刷新所有账户，不用打开 Cloudflare 页面：Mac 版运行时每 6 小时刷新一次，扩展默认每小时一次，可在 15 分钟到 4 小时之间调整。',
      },
      {
        title: '预算阈值提醒',
        desc: '按账户和币种设置预算，当前费用达到 80%、100%，或预计总费用超出预算时发送通知；同一账期每档只提醒一次。',
      },
      {
        title: '免费额度预警',
        desc: '免费额度即将用完或已用完时发送通知，并在 Mac 菜单栏或浏览器工具栏图标上显示标记。',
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
        title: '多账户与固定订阅',
        desc: '一个只读令牌即可发现并导入多个账户；固定订阅按账期分摊，多币种分开汇总，可切换账户和账期。',
      },
    ],
  },
  clients: {
    title: '选择客户端',
    subtitle: '功能相同，按你的使用习惯选：常驻菜单栏，还是放在浏览器里。可以只装一个，也可以一起用。',
    mac: {
      badge: 'Mac 菜单栏应用',
      title: 'macOS 应用',
      points: ['常驻菜单栏，可设置开机启动', '令牌保存在系统钥匙串', '内置示例账户，不需要令牌即可体验'],
      appStoreLabel: '在 Mac App Store 获取',
      channelNote:
        '两个版本功能相同：官网版的「关于」页链接到 Buy Me a Coffee，App Store 版使用 Apple 内购打赏，都不会解锁功能；App Store 版可能因审核晚几天更新。',
    },
    extension: {
      badge: '浏览器扩展',
      title: 'Chrome / Edge 扩展',
      points: [
        '工具栏弹窗显示当前与预计费用、前 3 条预警，一键刷新',
        '完整面板包含概览、账户、预警和设置',
        '令牌保存在浏览器本地存储',
        '附带账单页简版面板，不需要令牌',
      ],
    },
  },
  macDetail: {
    installTitle: '安装与连接账户',
  },
  extensionDetail: {
    title: '扩展的完整面板',
    lead: '点工具栏图标打开紧凑弹窗，或进入用 Cloudflare 开源设计系统 Kumo 构建的完整面板：账户、预算与额度预警、刷新间隔都在这里设置。',
    screenshotAlt: 'Cloudflare Billing Helper 扩展完整面板截图',
    screenshotCaption: '完整面板概览：当前估算费用、账期结束预计总费用，以及各产品的免费额度与预计超额费用。',
    installTitle: '安装与连接账户',
    installSteps: [
      {
        title: '从 Chrome 网上应用店安装',
        desc: '打开商店页面，点击「添加至 Chrome」，不需要开启开发者模式。也可以到 GitHub 按 README 自行构建，在 chrome://extensions 或 edge://extensions 里加载。',
      },
      {
        title: '打开完整面板',
        desc: '点工具栏图标，再点「打开完整面板」。首次连接账户或开启提醒时，浏览器会请求一次访问 api.cloudflare.com、定时任务和通知的权限。',
      },
      {
        title: '连接账户',
        desc: '在「账户」页按链接创建只读令牌（预填 Billing Read、Account Settings Read、Zone Read），粘贴后即可发现并导入账户。',
      },
    ],
  },
  panel: {
    badge: '附带功能',
    title: '账单页简版面板',
    lead: '不想创建令牌时也能用：打开 Dashboard → 账单 → 可计费使用量，扩展会在「支出摘要」下方插入一个简版面板，复用你的登录态显示免费额度、耗尽预测、逐产品预估和按应用拆分。',
    featuresTitle: '简版面板的六个能力',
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
  core: {
    title: 'Core features in both apps',
    subtitle:
      'The Mac app and the browser extension share one product catalog and one estimation engine, and talk directly to Cloudflare’s official API with a read-only token you create.',
    features: [
      {
        title: 'Automatic refresh',
        desc: 'Every account refreshes on a schedule without opening Cloudflare: every 6 hours while the Mac app runs, and hourly by default in the extension, adjustable from 15 minutes to 4 hours.',
      },
      {
        title: 'Budget threshold alerts',
        desc: 'Set a budget per account and currency and get notified when the current cost reaches 80% or 100%, or the projected total exceeds it — once per threshold per billing cycle.',
      },
      {
        title: 'Free-quota alerts',
        desc: 'Get notified before a free quota runs out and when it is used up, with an indicator on the Mac menu bar or the browser toolbar icon.',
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
        title: 'Multiple accounts and subscriptions',
        desc: 'One read-only token can discover and import several accounts. Fixed subscriptions are prorated to the billing cycle and totals stay separate per currency, across accounts and cycles.',
      },
    ],
  },
  clients: {
    title: 'Pick your client',
    subtitle: 'Same features, different home: your menu bar or your browser. Use either one, or both.',
    mac: {
      badge: 'Mac menu bar app',
      title: 'macOS app',
      points: [
        'Lives in the menu bar and can launch at login',
        'Token stored in macOS Keychain',
        'Built-in Sample account to try it without a token',
      ],
      appStoreLabel: 'Get it on the Mac App Store',
      channelNote:
        'Both editions have the same features. The website edition links to Buy Me a Coffee on its About page; the App Store edition uses an Apple in-app tip. Neither unlocks features, and App Store updates may arrive a few days later because of review.',
    },
    extension: {
      badge: 'Browser extension',
      title: 'Chrome / Edge extension',
      points: [
        'Toolbar popup with current and projected cost, the top 3 alerts and one-tap refresh',
        'Full dashboard with overview, accounts, alerts and settings',
        'Token stored in the browser’s local storage',
        'Includes a lite panel on the billing page that needs no token',
      ],
    },
  },
  macDetail: {
    installTitle: 'Install and connect',
  },
  extensionDetail: {
    title: 'The extension dashboard',
    lead: 'Click the toolbar icon for a compact popup, or open the full dashboard built with Cloudflare’s open-source Kumo design system, where you manage accounts, budget and quota alerts, and the refresh interval.',
    screenshotAlt: 'Cloudflare Billing Helper extension dashboard screenshot',
    screenshotCaption:
      'Dashboard overview: current estimated cost, the estimated end-of-cycle total, and free quota and projected overage per product.',
    installTitle: 'Install and connect',
    installSteps: [
      {
        title: 'Install from the Chrome Web Store',
        desc: 'Open the listing and choose Add to Chrome; developer mode is not required. You can also build it from GitHub following the README and load it in chrome://extensions or edge://extensions.',
      },
      {
        title: 'Open the dashboard',
        desc: 'Click the toolbar icon, then Open dashboard. The first time you connect an account or turn on alerts, the browser asks once for access to api.cloudflare.com, alarms and notifications.',
      },
      {
        title: 'Connect an account',
        desc: 'On Accounts, follow the link to create a read-only token (Billing Read, Account Settings Read and Zone Read are pre-filled), paste it, and discover and import your accounts.',
      },
    ],
  },
  panel: {
    badge: 'Also included',
    title: 'Lite panel on the billing page',
    lead: 'Works without a token: open Dashboard → Billing → Billable Usage and the extension adds a lite panel below the spend summary. It reuses your session to show free-quota headroom, run-out forecasts, per-product estimates and a per-app breakdown.',
    featuresTitle: 'Six things the lite panel does',
  },
};

export function getBillingHelperMacContent(locale: string): BillingHelperMacContent {
  return locale === 'en' ? en : zh;
}
