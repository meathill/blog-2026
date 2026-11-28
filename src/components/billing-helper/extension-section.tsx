import {
  AlarmClockIcon,
  BoxesIcon,
  GaugeIcon,
  GithubIcon,
  LayersIcon,
  PuzzleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react';
import { GITHUB_URL, getBillingHelperContent } from '@/lib/billing-helper';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';
import { CHROME_WEB_STORE_URL, getBillingHelperReleaseContent } from '@/lib/billing-helper-release';

const FEATURE_ICONS = [GaugeIcon, AlarmClockIcon, WalletIcon, LayersIcon, TrendingUpIcon, ShieldCheckIcon];

export default function ExtensionSection({ locale }: { locale: string }) {
  const content = getBillingHelperContent(locale);
  const release = getBillingHelperReleaseContent(locale);
  const { extension } = getBillingHelperMacContent(locale);

  return (
    <section id="extension" className="mt-20">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
          <PuzzleIcon size={14} aria-hidden="true" />
          {extension.badge}
        </span>
        <h2 className="mt-4 text-2xl font-bold md:text-3xl">{extension.title}</h2>
        <p className="mt-3 leading-relaxed text-[var(--text-secondary)]">{extension.lead}</p>
      </div>

      {/* 截图 */}
      <figure className="mx-auto mt-14 max-w-5xl">
        <div className="overflow-hidden rounded-2xl border border-border bg-muted/30 p-2 shadow-sm md:p-3">
          <img
            src="/images/cloudflare-billing-helper/panel.png"
            alt={content.screenshotAlt}
            width={2048}
            height={1112}
            className="h-auto w-full rounded-xl"
            loading="lazy"
          />
        </div>
        <figcaption className="mt-3 text-center text-sm text-muted-foreground">{content.screenshotCaption}</figcaption>
      </figure>

      {/* 功能 */}
      <div className="mx-auto mt-20 max-w-5xl">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold md:text-3xl">{content.featuresTitle}</h2>
          <p className="mt-3 text-[var(--text-secondary)]">{content.featuresSubtitle}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {content.features.map((feature, index) => {
            const Icon = FEATURE_ICONS[index] ?? SparklesIcon;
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
      </div>

      {/* 按应用拆分 */}
      <div className="mx-auto mt-20 max-w-5xl rounded-2xl border border-border bg-muted/30 p-6 md:p-10">
        <div className="grid gap-8 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="mb-4 text-2xl font-bold md:text-3xl">{content.breakdownTitle}</h2>
            <p className="leading-relaxed text-[var(--text-secondary)]">{content.breakdownDesc}</p>
          </div>
          <ul className="space-y-3">
            {content.breakdownItems.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm leading-relaxed">
                <BoxesIcon size={18} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 安装 */}
      <div id="install" className="mx-auto mt-20 max-w-3xl scroll-mt-24">
        <h2 className="mb-3 text-center text-2xl font-bold md:text-3xl">{content.installTitle}</h2>
        <p className="mb-6 text-center text-[var(--text-secondary)]">{content.installLead}</p>
        <div className="mb-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
          <a
            href={CHROME_WEB_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-5 py-3 text-center font-semibold text-amber-50 transition-colors hover:bg-amber-800"
          >
            <PuzzleIcon size={18} aria-hidden="true" />
            {release.extensionStore}
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-3 font-semibold transition-colors hover:bg-muted"
          >
            <GithubIcon size={18} aria-hidden="true" />
            {release.extensionGithub}
          </a>
        </div>
        <ol className="space-y-4">
          {content.installSteps.map((step, index) => (
            <li key={step.title} className="flex gap-4 rounded-xl border border-border bg-card p-5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-500/10 font-semibold text-amber-700 dark:text-amber-300">
                {index + 1}
              </span>
              <div>
                <h3 className="mb-1 font-semibold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
