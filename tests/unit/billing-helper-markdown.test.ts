import { describe, expect, it } from 'vitest';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';
import { getMacAppStoreUrl, MACOS_DOWNLOAD_URL } from '@/lib/billing-helper-release';
import { resolvePathMarkdown } from '@/lib/seo/markdown-negotiation';

describe('cloudflare-billing-helper markdown 协商', () => {
  it.each([
    ['/cloudflare-billing-helper', 'zh'],
    ['/en/cloudflare-billing-helper', 'en'],
  ])('%s 输出 Mac 板块与下载链接', async (path, locale) => {
    const markdown = await resolvePathMarkdown(path);
    expect(markdown).not.toBeNull();
    const { mac, extension } = getBillingHelperMacContent(locale);
    expect(markdown).toContain(`## ${mac.title}`);
    expect(markdown).toContain(mac.lead);
    expect(markdown).toContain(`- **${mac.features[0].title}**:`);
    expect(markdown).toContain(`- DMG: ${MACOS_DOWNLOAD_URL}`);
    expect(markdown).toContain(`- Mac App Store: ${getMacAppStoreUrl(locale)}`);
    expect(markdown).toContain(`## ${extension.title}`);
  });
});
