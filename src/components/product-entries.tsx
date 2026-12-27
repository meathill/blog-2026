import { ArrowUpRightIcon, Gamepad2Icon } from 'lucide-react';
import BillingHelperEntry from '@/components/billing-helper-entry';

export default function ProductEntries({ locale }: { locale: string }) {
  const isEnglish = locale === 'en';
  return (
    <div className="mb-8 grid gap-6 md:grid-cols-2">
      <BillingHelperEntry locale={locale} />
      <a
        href="https://games.meathill.com/"
        className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground transition-colors hover:border-amber-600"
      >
        <Gamepad2Icon size={24} className="shrink-0 text-amber-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{isEnglish ? 'Meathill Games' : '肉山游戏厅'}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {isEnglish
              ? 'Play my browser games. Change the weather in Weather Shift or draw your own track in Pelican Rider.'
              : '玩玩我做的网页游戏。在 Weather Shift 里切换天气救人，或是帮鹈鹕画出一条自行车赛道。'}
          </p>
        </div>
        <ArrowUpRightIcon size={18} className="shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
}
