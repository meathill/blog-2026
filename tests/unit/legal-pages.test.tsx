import { render, screen } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import enMessages from '../../messages/en.json';
import zhMessages from '../../messages/zh.json';
import PrivacyPage, { generateMetadata as privacyMetadata } from '@/app/[locale]/(public)/privacy/page';
import TermsPage, { generateMetadata as termsMetadata } from '@/app/[locale]/(public)/terms/page';
import Footer from '@/components/layout/Footer';
import { SITE_URL } from '@/lib/constants';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: async (options: 'Footer' | { locale: string; namespace: 'Footer' }) => {
    const { locale, namespace } = typeof options === 'string' ? { locale: 'zh', namespace: options } : options;
    return createTranslator({ locale, namespace, messages: locale === 'en' ? enMessages : zhMessages });
  },
}));

vi.mock('meathill-brand-react', () => ({
  BrandFooter: ({ children }: { children: ReactNode }) => <footer>{children}</footer>,
}));
vi.mock('@/components/LanguageSwitcher', () => ({ default: () => null }));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

// Issue #20：法律信息页（privacy/terms）共享 LegalPage 组件与 buildLegalPageMetadata，
// 文案来自 src/lib/privacy-policy.ts / terms-of-service.ts，不走 messages ns
const legalPages = [
  {
    name: 'privacy',
    path: '/privacy',
    Page: PrivacyPage,
    metadata: privacyMetadata,
    cases: [
      { locale: 'zh', title: '隐私政策', canonicalPath: '/privacy' },
      { locale: 'en', title: 'Privacy Policy', canonicalPath: '/en/privacy' },
    ],
  },
  {
    name: 'terms',
    path: '/terms',
    Page: TermsPage,
    metadata: termsMetadata,
    cases: [
      { locale: 'zh', title: '服务条款', canonicalPath: '/terms' },
      { locale: 'en', title: 'Terms of Service', canonicalPath: '/en/terms' },
    ],
  },
];

const pageCases = legalPages.flatMap((page) => page.cases.map((c) => ({ ...page, ...c })));

describe('法律信息页', () => {
  it.each(pageCases)('$name $locale 页面展示标题并声明对应语言的 canonical', async (props0) => {
    const { locale, title, canonicalPath, path, Page, metadata } = props0;
    const props = { params: Promise.resolve({ locale }) };
    render(await Page(props));

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();

    const md = await metadata(props);
    expect(md.title).toBe(title);
    expect(md.alternates?.canonical).toBe(`${SITE_URL}${canonicalPath}`);
    expect(md.alternates?.languages).toEqual({
      zh: `${SITE_URL}${path}`,
      en: `${SITE_URL}/en${path}`,
      'x-default': `${SITE_URL}${path}`,
    });
  });

  it('privacy 页 Google 广告政策外链带 rel noopener noreferrer', async () => {
    const props = { params: Promise.resolve({ locale: 'zh' }) };
    render(await PrivacyPage(props));

    const link = screen.getByRole('link', { name: 'Google 广告政策' });
    expect(link).toHaveAttribute('href', 'https://policies.google.com/technologies/ads');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('terms 页有 CC BY-NC-SA 4.0 协议链接', async () => {
    const props = { params: Promise.resolve({ locale: 'zh' }) };
    render(await TermsPage(props));

    const link = screen.getByRole('link', { name: 'CC BY-NC-SA 4.0 协议全文' });
    expect(link).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('footer 有指向 /privacy 与 /terms 的入口', async () => {
    render(await Footer({ navItems: [] }));
    expect(screen.getByRole('link', { name: '隐私政策' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: '服务条款' })).toHaveAttribute('href', '/terms');
  });
});
