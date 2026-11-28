import { BellRingIcon, CalendarClockIcon, GaugeIcon, RefreshCwIcon, TrendingUpIcon, UsersIcon } from 'lucide-react';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';

const FEATURE_ICONS = [RefreshCwIcon, BellRingIcon, GaugeIcon, CalendarClockIcon, TrendingUpIcon, UsersIcon];

export default function CoreFeatures({ locale }: { locale: string }) {
  const { core } = getBillingHelperMacContent(locale);

  return (
    <section id="features" className="mx-auto mt-20 max-w-5xl scroll-mt-24">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold md:text-3xl">{core.title}</h2>
        <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-[var(--text-secondary)]">{core.subtitle}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {core.features.map((feature, index) => {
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
    </section>
  );
}
