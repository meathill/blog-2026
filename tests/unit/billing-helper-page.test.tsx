import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BillingHelperLandingPage from '@/app/[locale]/(public)/cloudflare-billing-helper/page';
import BillingHelperEntry from '@/components/billing-helper-entry';
import { GITHUB_URL } from '@/lib/billing-helper';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';
import {
  BMC_URL,
  CHROME_WEB_STORE_URL,
  getMacAppStoreUrl,
  MACOS_CHECKSUM_URL,
  MACOS_DOWNLOAD_URL,
} from '@/lib/billing-helper-release';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: async () => (key: string) => key,
}));

vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

describe('账单助手安装入口', () => {
  it.each(['zh', 'en'])('%s 产品页从 Chrome 网上应用店安装扩展，GitHub 仅供自行构建', async (locale) => {
    const { container } = render(await BillingHelperLandingPage({ params: Promise.resolve({ locale }) }));
    expect(container.querySelector(`a[href="${MACOS_DOWNLOAD_URL}"]`)).not.toBeNull();
    expect(container.querySelectorAll(`a[href="${CHROME_WEB_STORE_URL}"]`)).toHaveLength(2);
    const extensionCard = container.querySelector('#extension');
    expect(extensionCard?.querySelector(`a[href="${CHROME_WEB_STORE_URL}"]`)).toHaveAttribute('target', '_blank');
    expect(extensionCard?.querySelector(`a[href="${GITHUB_URL}"]`)).toHaveAttribute('rel', 'noopener noreferrer');
    expect(extensionCard?.querySelector('a[href*="cloudflare-billing-helper-0.2.0-chrome.zip"]')).toBeNull();
    expect(container.querySelector(`a[href="${BMC_URL}"]`)).not.toBeNull();
    expect(container.querySelector(`a[href="${MACOS_CHECKSUM_URL}"]`)).not.toBeNull();
    const macCard = container.querySelector('#macos');
    expect(macCard).not.toBeNull();
    expect(macCard?.textContent).toContain('macOS 13');
    expect(macCard?.textContent).toContain('Apple Silicon');
    expect(extensionCard?.textContent).toContain(locale === 'en' ? 'Chrome Web Store' : 'Chrome 网上应用店');
    expect(extensionCard?.textContent).toContain(locale === 'en' ? 'GitHub' : '自行构建');
    expect(extensionCard?.textContent).not.toContain(locale === 'en' ? 'Download package' : '下载安装包');
    expect(screen.queryByText('pnpm install', { exact: false })).not.toBeInTheDocument();
  });

  it.each(['zh', 'en'])('%s 页面按 核心能力 → 客户端 → 简版面板 排序，含下载与商店链接及本地化截图', async (locale) => {
    const { container } = render(await BillingHelperLandingPage({ params: Promise.resolve({ locale }) }));
    const { core, clients, panel } = getBillingHelperMacContent(locale);
    const headings = Array.from(container.querySelectorAll('h2')).map((heading) => heading.textContent);
    const coreIndex = headings.indexOf(core.title);
    const clientsIndex = headings.indexOf(clients.title);
    const panelIndex = headings.indexOf(panel.title);
    expect(coreIndex).toBeGreaterThanOrEqual(0);
    expect(clientsIndex).toBeGreaterThan(coreIndex);
    expect(panelIndex).toBeGreaterThan(clientsIndex);
    const appStoreLink = container.querySelector(`a[href="${getMacAppStoreUrl(locale)}"]`);
    expect(appStoreLink).not.toBeNull();
    expect(appStoreLink).toHaveAttribute('target', '_blank');
    expect(appStoreLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(container.querySelector(`a[href="${MACOS_DOWNLOAD_URL}"]`)).not.toBeNull();
    expect(container.querySelector(`a[href="${MACOS_CHECKSUM_URL}"]`)).not.toBeNull();
    expect(container.querySelector(`a[href="${CHROME_WEB_STORE_URL}"]`)).not.toBeNull();
    expect(container.querySelector(`a[href="${GITHUB_URL}"]`)).not.toBeNull();
    const suffix = locale === 'en' ? 'en' : 'zh';
    expect(
      container.querySelector(`img[src="/images/cloudflare-billing-helper/macos-overview-${suffix}.png"]`),
    ).not.toBeNull();
    expect(
      container.querySelector(`img[src="/images/cloudflare-billing-helper/extension-dashboard-${suffix}.png"]`),
    ).not.toBeNull();
    const renamedFaq = locale === 'en' ? 'What API token do I need?' : '需要什么样的 API 令牌？';
    expect(container.textContent).toContain(renamedFaq);
  });

  it.each(['zh', 'en'])('%s 推荐入口链接到完整产品页，不跳到 GitHub', (locale) => {
    const { container } = render(<BillingHelperEntry locale={locale} />);
    const entry = within(container).getByRole('link');
    expect(entry).toHaveAttribute('href', '/cloudflare-billing-helper');
    expect(entry.textContent).toContain('Mac');
    expect(entry).toHaveAccessibleName();
  });
});
