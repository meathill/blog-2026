// 法律信息页（/[locale]/privacy、/[locale]/terms）的共享类型与 metadata 构建。
// 文案本身放在 privacy-policy.ts / terms-of-service.ts，页面组件复用 LegalPage。

import type { Metadata } from 'next';
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/constants';

export interface LegalPageLink {
  label: string;
  href: string;
}

export interface LegalPageSection {
  heading: string;
  paragraphs: string[];
  links?: LegalPageLink[];
}

export interface LegalPageContent {
  title: string;
  description: string;
  updatedLabel: string;
  updatedAt: string;
  sections: LegalPageSection[];
}

export function buildLegalPageMetadata(
  path: '/privacy' | '/terms',
  locale: string,
  content: LegalPageContent,
): Metadata {
  const zhUrl = `${SITE_URL}${path}`;
  const enUrl = `${SITE_URL}/en${path}`;
  const canonical = locale === 'en' ? enUrl : zhUrl;

  return {
    title: content.title,
    description: content.description,
    alternates: {
      canonical,
      languages: { zh: zhUrl, en: enUrl, 'x-default': zhUrl },
    },
    openGraph: {
      title: content.title,
      description: content.description,
      url: canonical,
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      alternateLocale: locale === 'en' ? 'zh_CN' : 'en_US',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: content.title,
      description: content.description,
    },
  };
}
