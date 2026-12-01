import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import LegalPage from '@/components/legal/LegalPage';
import { buildLegalPageMetadata } from '@/lib/legal-page';
import { getTermsOfService } from '@/lib/terms-of-service';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildLegalPageMetadata('/terms', locale, getTermsOfService(locale));
}

export async function generateStaticParams() {
  return [];
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LegalPage content={getTermsOfService(locale)} />;
}
