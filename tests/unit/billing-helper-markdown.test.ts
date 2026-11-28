import { describe, expect, it } from 'vitest';
import { GITHUB_URL } from '@/lib/billing-helper';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';
import { CHROME_WEB_STORE_URL, getMacAppStoreUrl, MACOS_DOWNLOAD_URL } from '@/lib/billing-helper-release';
import { resolvePathMarkdown } from '@/lib/seo/markdown-negotiation';

describe('cloudflare-billing-helper markdown 协商', () => {
  it.each([
    ['/cloudflare-billing-helper', 'zh'],
    ['/en/cloudflare-billing-helper', 'en'],
  ])('%s 输出核心能力、客户端与简版面板', async (path, locale) => {
    const markdown = await resolvePathMarkdown(path);
    expect(markdown).not.toBeNull();
    const { core, clients, panel } = getBillingHelperMacContent(locale);
    expect(markdown).toContain(`## ${core.title}`);
    expect(markdown).toContain(`- **${core.features[0].title}**:`);
    expect(markdown).toContain(`## ${clients.title}`);
    expect(markdown).toContain(`### ${clients.mac.title}`);
    expect(markdown).toContain(`### ${clients.extension.title}`);
    expect(markdown).toContain(`- DMG: ${MACOS_DOWNLOAD_URL}`);
    expect(markdown).toContain(`- Mac App Store: ${getMacAppStoreUrl(locale)}`);
    expect(markdown).toContain(`- Chrome Web Store: ${CHROME_WEB_STORE_URL}`);
    expect(markdown).toContain(`- GitHub: ${GITHUB_URL}`);
    expect(markdown).toContain(`## ${panel.title}`);
    expect(markdown).toContain(panel.lead);
  });
});
