import { CheckIcon, CoffeeIcon, DownloadIcon, GithubIcon, LockIcon, PuzzleIcon } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Clients from '@/components/billing-helper/clients';
import CoreFeatures from '@/components/billing-helper/core-features';
import ExtensionDetail from '@/components/billing-helper/extension-detail';
import ExtensionSection from '@/components/billing-helper/extension-section';
import MacSection from '@/components/billing-helper/mac-section';
import JsonLd from '@/components/JsonLd';
import { Link } from '@/i18n/routing';
import { GITHUB_URL, getBillingHelperContent } from '@/lib/billing-helper';
import {
  BMC_URL,
  CHROME_WEB_STORE_URL,
  getBillingHelperReleaseContent,
  MACOS_DOWNLOAD_URL,
} from '@/lib/billing-helper-release';
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/constants';
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from '@/lib/seo/jsonld';

interface PageProps {
  params: Promise<{ locale: string }>;
}

// ISR：与全站一致，构建期不预渲染任何路径，首个请求渲染后写入增量缓存。
export async function generateStaticParams() {
  return [];
}

const PATH = '/cloudflare-billing-helper';

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const content = getBillingHelperContent(locale);
  const zhUrl = `${SITE_URL}${PATH}`;
  const enUrl = `${SITE_URL}/en${PATH}`;
  const canonical = locale === 'en' ? enUrl : zhUrl;
  const title = `${content.title} ${content.titleHighlight}`;
  return {
    title,
    description: content.heroSubtitle,
    alternates: {
      canonical,
      languages: { zh: zhUrl, en: enUrl, 'x-default': zhUrl },
      types: {
        'text/markdown': canonical,
      },
    },
    openGraph: {
      title,
      description: content.heroSubtitle,
      url: canonical,
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function BillingHelperLandingPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'SolutionDetail' });
  const content = getBillingHelperContent(locale);
  const baseUrl = locale === 'en' ? `${SITE_URL}/en` : SITE_URL;
  const release = getBillingHelperReleaseContent(locale);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: t('home'), url: baseUrl },
    { name: `${content.title} ${content.titleHighlight}`, url: `${baseUrl}${PATH}` },
  ]);
  const faqJsonLd = buildFaqJsonLd(content.faqs);

  return (
    <div className="container mx-auto px-4 py-12 md:py-20">
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}

      <nav className="mb-8 flex items-center text-sm text-muted-foreground">
        <Link prefetch={false} href="/" className="transition-colors hover:text-foreground">
          {t('home')}
        </Link>
        <span className="mx-2">/</span>
        <span className="truncate font-medium text-foreground">
          {content.title} {content.titleHighlight}
        </span>
      </nav>

      {/* Hero */}
      <header className="mx-auto max-w-3xl text-center">
        <div className="mb-6 flex items-center justify-center gap-3">
          <img
            src="/images/cloudflare-billing-helper/icon-128.png"
            alt=""
            width={56}
            height={56}
            className="rounded-2xl shadow-lg"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
            <PuzzleIcon size={14} aria-hidden="true" />
            {content.badge}
          </span>
        </div>
        <h1 className="mb-6 font-bold">
          <span className="mb-2 block text-2xl font-semibold text-muted-foreground md:text-3xl">{content.title}</span>
          <span className="block text-4xl md:text-5xl lg:text-6xl">
            <span className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              {content.titleHighlight}
            </span>
          </span>
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-lg leading-relaxed text-[var(--text-secondary)]">
          {content.heroSubtitle}
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          <a
            href={MACOS_DOWNLOAD_URL}
            className="inline-flex max-w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-6 py-3 font-semibold text-amber-50 transition-colors hover:bg-amber-800"
          >
            <DownloadIcon size={18} aria-hidden="true" />
            {content.ctaPrimary}
          </a>
          <a
            href={CHROME_WEB_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-center font-semibold transition-colors hover:bg-muted"
          >
            <PuzzleIcon size={18} aria-hidden="true" />
            {content.ctaSecondary}
          </a>
        </div>
      </header>

      <CoreFeatures locale={locale} />

      <Clients locale={locale} />

      <MacSection locale={locale} />

      <ExtensionDetail locale={locale} />

      {/* 痛点 */}
      <section className="mx-auto mt-20 max-w-5xl">
        <h2 className="mb-8 text-center text-2xl font-bold md:text-3xl">{content.problemTitle}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {content.problems.map((problem, index) => (
            <div key={problem.title} className="rounded-xl border border-border bg-card p-6">
              <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-amber-500/10 font-bold text-amber-700 dark:text-amber-300">
                {index + 1}
              </div>
              <h3 className="mb-2 font-semibold">{problem.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{problem.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <ExtensionSection locale={locale} />

      {/* 隐私 */}
      <section
        id="privacy"
        className="mx-auto mt-20 max-w-3xl scroll-mt-24 rounded-xl border border-emerald-600/20 bg-emerald-500/5 p-6 md:p-8"
      >
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
          <LockIcon size={20} className="text-emerald-600" aria-hidden="true" />
          {content.privacyTitle}
        </h2>
        <p className="leading-relaxed text-[var(--text-secondary)]">{content.privacyDesc}</p>
        <p className="mt-3 leading-relaxed text-[var(--text-secondary)]">{release.privacy}</p>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--text-secondary)]">
          {content.privacyBullets.map((bullet) => (
            <li key={bullet} className="flex items-center gap-2">
              <CheckIcon size={16} className="text-emerald-600" aria-hidden="true" />
              {bullet}
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section className="mx-auto mt-20 max-w-3xl">
        <h2 className="mb-8 text-center text-2xl font-bold md:text-3xl">{content.faqTitle}</h2>
        <dl className="divide-y divide-border rounded-xl border border-border bg-card">
          {content.faqs.map((faq) => (
            <div key={faq.question} className="p-5">
              <dt className="mb-2 font-semibold">{faq.question}</dt>
              <dd className="text-sm leading-relaxed text-[var(--text-secondary)]">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto mt-16 max-w-3xl text-center">
        <a
          href={BMC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 font-semibold transition-colors hover:bg-muted"
        >
          <CoffeeIcon size={18} aria-hidden="true" />
          {release.support}
        </a>
        <p className="mt-3 text-sm text-muted-foreground">{release.supportDescription}</p>
      </section>

      {/* 底部 CTA */}
      <section className="mx-auto mt-20 max-w-3xl rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-8 text-center text-white shadow-lg md:p-12">
        <h2 className="mb-3 text-2xl font-bold md:text-3xl">{content.footerTitle}</h2>
        <p className="mb-6 text-amber-50/90">{content.footerDesc}</p>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-amber-700 transition-colors hover:bg-amber-50"
        >
          <GithubIcon size={18} aria-hidden="true" />
          {content.footerCta}
        </a>
      </section>
    </div>
  );
}
