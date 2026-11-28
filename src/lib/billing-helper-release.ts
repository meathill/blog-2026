const RELEASE_BASE_URL = 'https://i.meathill.com/downloads/cloudflare-billing-helper';

export const BILLING_HELPER_PATH = '/cloudflare-billing-helper';
export const BMC_URL = 'https://buymeacoffee.com/meathill';
export const MACOS_VERSION = '1.1.1';
export const MACOS_BUILD = '7';
export const MACOS_DOWNLOAD_URL = `${RELEASE_BASE_URL}/macos/${MACOS_VERSION}-${MACOS_BUILD}/billing-helper-for-cloudflare-${MACOS_VERSION}-${MACOS_BUILD}-universal.dmg`;
export const CHROME_WEB_STORE_URL =
  'https://chromewebstore.google.com/detail/cloudflare-billing-helper/lhaplnigoplpfnlbpiohjofgmieihdgd';
export const MACOS_CHECKSUM_URL = `${MACOS_DOWNLOAD_URL}.sha256`;

export function getBillingHelperReleaseContent(locale: string) {
  return locale === 'en'
    ? {
        name: 'Cloudflare Billing Helper',
        entryDescription: 'Mac menu bar billing, plus a Chrome / Edge extension for usage and free-tier forecasts.',
        requirements: 'macOS 13 or later · Apple Silicon & Intel · Free',
        privacy:
          'The Mac app connects directly to Cloudflare. Tokens stay in Keychain and billing data is cached on your Mac. Neither client sends telemetry.',
        extensionStore: 'Add from Chrome Web Store',
        extensionGithub: 'Build on GitHub',
        support: 'Support on Buy Me a Coffee',
        supportDescription:
          'Support is optional and does not unlock features. The App Store edition uses Apple’s in-app purchase instead.',
      }
    : {
        name: 'Cloudflare 账单助手',
        entryDescription: 'Mac 菜单栏账单应用，以及查看用量、免费额度与费用预测的 Chrome / Edge 扩展。',
        requirements: 'macOS 13 或更新版本 · Apple Silicon 与 Intel · 免费',
        privacy: 'Mac 应用直接连接 Cloudflare；Token 保存在系统钥匙串中，账单数据缓存在本机。两个客户端均不发送遥测。',
        extensionStore: '从 Chrome 网上应用店安装',
        extensionGithub: '在 GitHub 自行构建',
        support: '通过 Buy Me a Coffee 支持开发',
        supportDescription: '支持完全自愿，不会解锁功能。App Store 版使用 Apple 内购支持，不跳转外部支付。',
      };
}

// Mac App Store 链接：zh 默认走中国区，en 走美国区
export function getMacAppStoreUrl(locale: string): string {
  const region = locale === 'en' ? 'us' : 'cn';
  return `https://apps.apple.com/${region}/app/billing-helper-for-cloudflare/id6830777105?mt=12`;
}
