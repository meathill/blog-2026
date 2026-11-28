import {
  AlarmClockIcon,
  BoxesIcon,
  GaugeIcon,
  LayersIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react';
import { getBillingHelperContent } from '@/lib/billing-helper';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';

const FEATURE_ICONS = [GaugeIcon, AlarmClockIcon, WalletIcon, LayersIcon, TrendingUpIcon, ShieldCheckIcon];

export default function ExtensionSection({ locale }: { locale: string }) {
  const content = getBillingHelperContent(locale);
  const { panel } = getBillingHelperMacContent(locale);

  return (
    <section className="mt-20">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
          <SparklesIcon size={14} aria-hidden="true" />
          {panel.badge}
        </span>
        <h2 className="mt-4 text-2xl font-bold md:text-3xl">{panel.title}</h2>
        <p className="mt-3 leading-relaxed text-[var(--text-secondary)]">{panel.lead}</p>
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

      {/* 简版面板能力 */}
      <div className="mx-auto mt-20 max-w-5xl">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold md:text-3xl">{panel.featuresTitle}</h2>
          <p className="mt-3 text-[var(--text-secondary)]">{content.featuresSubtitle}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {content.features.map((feature, index) => {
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
    </section>
  );
}
