import {
  BellRingIcon,
  CalendarClockIcon,
  DownloadIcon,
  FlaskConicalIcon,
  GaugeIcon,
  LaptopIcon,
  StoreIcon,
  UsersIcon,
  WalletIcon,
} from 'lucide-react';
import { getBillingHelperContent } from '@/lib/billing-helper';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';
import {
  getBillingHelperReleaseContent,
  getMacAppStoreUrl,
  MACOS_CHECKSUM_URL,
  MACOS_DOWNLOAD_URL,
  MACOS_VERSION,
} from '@/lib/billing-helper-release';

const FEATURE_ICONS = [WalletIcon, CalendarClockIcon, GaugeIcon, BellRingIcon, UsersIcon, FlaskConicalIcon];

export default function MacSection({ locale }: { locale: string }) {
  const { mac } = getBillingHelperMacContent(locale);
  const release = getBillingHelperReleaseContent(locale);
  const content = getBillingHelperContent(locale);
  const screenshot = `/images/cloudflare-billing-helper/macos-overview-${locale === 'en' ? 'en' : 'zh'}.png`;

  return (
    <section id="macos" className="mx-auto mt-20 max-w-5xl scroll-mt-24">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
          <LaptopIcon size={14} aria-hidden="true" />
          {mac.badge}
        </span>
        <h2 className="mt-4 text-2xl font-bold md:text-3xl">{mac.title}</h2>
        <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-[var(--text-secondary)]">{mac.lead}</p>
      </div>

      <figure className="mx-auto mt-10 max-w-5xl">
        <div className="overflow-hidden rounded-2xl border border-border bg-muted/30 p-2 shadow-sm md:p-3">
          <img
            src={screenshot}
            alt={mac.screenshotAlt}
            width={1440}
            height={900}
            className="h-auto w-full rounded-xl"
            loading="lazy"
          />
        </div>
        <figcaption className="mt-3 text-center text-sm text-muted-foreground">{mac.screenshotCaption}</figcaption>
      </figure>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {mac.features.map((feature, index) => {
          const Icon = FEATURE_ICONS[index];
          return (
            <div key={feature.title} className="rounded-xl border border-border bg-card p-6">
              <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
                <Icon size={20} aria-hidden="true" />
              </div>
              <h3 className="mb-2 font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{feature.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6 md:p-8">
          <h3 className="mb-3 text-xl font-bold">{mac.downloadTitle}</h3>
          <p className="text-sm font-medium text-muted-foreground">
            {release.requirements} · v{MACOS_VERSION}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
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
            {mac.appStoreLabel}
          </a>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{mac.channelNote}</p>
        </div>

        <div>
          <h3 className="mb-5 text-xl font-bold">{mac.installTitle}</h3>
          <ol className="space-y-4">
            {mac.installSteps.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-xl border border-border bg-card p-5">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-500/10 font-semibold text-amber-700 dark:text-amber-300">
                  {index + 1}
                </span>
                <div>
                  <h4 className="mb-1 font-semibold">{step.title}</h4>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
