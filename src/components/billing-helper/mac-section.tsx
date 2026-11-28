import { LaptopIcon } from 'lucide-react';
import InstallSteps from '@/components/billing-helper/install-steps';
import { getBillingHelperMacContent } from '@/lib/billing-helper-mac';

export default function MacSection({ locale }: { locale: string }) {
  const { mac, macDetail } = getBillingHelperMacContent(locale);
  const screenshot = `/images/cloudflare-billing-helper/macos-overview-${locale === 'en' ? 'en' : 'zh'}.png`;

  return (
    <section className="mx-auto mt-20 max-w-5xl">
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

      <InstallSteps title={macDetail.installTitle} steps={mac.installSteps} />
    </section>
  );
}
