import { CheckIcon, DownloadIcon, GithubIcon, LaptopIcon, PuzzleIcon, StoreIcon } from 'lucide-react';
import { GITHUB_URL, getBillingHelperContent } from '@/lib/billing-helper';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';
import {
  CHROME_WEB_STORE_URL,
  getBillingHelperReleaseContent,
  getMacAppStoreUrl,
  MACOS_CHECKSUM_URL,
  MACOS_DOWNLOAD_URL,
  MACOS_VERSION,
} from '@/lib/billing-helper-release';

export default function Clients({ locale }: { locale: string }) {
  const { clients } = getBillingHelperMacContent(locale);
  const release = getBillingHelperReleaseContent(locale);
  const content = getBillingHelperContent(locale);

  return (
    <section id="download" className="mx-auto mt-20 max-w-5xl scroll-mt-24">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold md:text-3xl">{clients.title}</h2>
        <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-[var(--text-secondary)]">{clients.subtitle}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div id="macos" className="flex scroll-mt-24 flex-col rounded-xl border border-border bg-card p-6 md:p-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              <LaptopIcon size={14} aria-hidden="true" />
              {clients.mac.badge}
            </span>
            <h3 className="mt-4 text-xl font-bold">{clients.mac.title}</h3>
            <p className="mt-2 text-sm font-medium text-muted-foreground">
              {release.requirements} · v{MACOS_VERSION}
            </p>
            <ul className="mt-5 space-y-2 text-sm text-[var(--text-secondary)]">
              {clients.mac.points.map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <CheckIcon size={16} className="shrink-0 text-amber-600" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-auto pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={MACOS_DOWNLOAD_URL}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-3 font-semibold text-amber-50 transition-colors hover:bg-amber-800"
              >
                <DownloadIcon size={18} aria-hidden="true" />
                {content.ctaPrimary}
              </a>
              <a href={MACOS_CHECKSUM_URL} className="inline-flex text-sm text-amber-700 underline dark:text-amber-300">
                SHA-256
              </a>
            </div>
            <a
              href={getMacAppStoreUrl(locale)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 font-semibold transition-colors hover:bg-muted"
            >
              <StoreIcon size={18} aria-hidden="true" />
              {clients.mac.appStoreLabel}
            </a>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{clients.mac.channelNote}</p>
          </div>
        </div>

        <div id="extension" className="flex scroll-mt-24 flex-col rounded-xl border border-border bg-card p-6 md:p-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              <PuzzleIcon size={14} aria-hidden="true" />
              {clients.extension.badge}
            </span>
            <h3 className="mt-4 text-xl font-bold">{clients.extension.title}</h3>
            <ul className="mt-5 space-y-2 text-sm text-[var(--text-secondary)]">
              {clients.extension.points.map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <CheckIcon size={16} className="shrink-0 text-amber-600" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-auto pt-6">
            <a
              href={CHROME_WEB_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-3 font-semibold text-amber-50 transition-colors hover:bg-amber-800"
            >
              <PuzzleIcon size={18} aria-hidden="true" />
              {release.extensionStore}
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 font-semibold transition-colors hover:bg-muted"
            >
              <GithubIcon size={18} aria-hidden="true" />
              {release.extensionGithub}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
