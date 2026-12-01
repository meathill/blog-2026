import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import LegalPage from '@/components/legal/LegalPage';
import { buildLegalPageMetadata } from '@/lib/legal-page';
import { getPrivacyPolicy } from '@/lib/privacy-policy';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildLegalPageMetadata('/privacy', locale, getPrivacyPolicy(locale));
}

export async function generateStaticParams() {
  return [];
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LegalPage content={getPrivacyPolicy(locale)} />;
}
