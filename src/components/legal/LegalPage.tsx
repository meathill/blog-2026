import { ArrowUpRightIcon } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { LegalPageContent, LegalPageLink } from '@/lib/legal-page';

const LINK_CLASS =
  'inline-flex items-center gap-1 rounded-sm text-[var(--accent)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]';

// 站内路径走 Link 享受 i18n 前缀；http(s) 外链新窗口打开；mailto 等其他协议用普通锚点
function renderLegalLink(link: LegalPageLink) {
  if (link.href.startsWith('/')) {
    return (
      <Link href={link.href} className={LINK_CLASS}>
        {link.label}
      </Link>
    );
  }
  if (link.href.startsWith('http')) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
        {link.label}
        <ArrowUpRightIcon size={16} aria-hidden="true" />
      </a>
    );
  }
  return (
    <a href={link.href} className={LINK_CLASS}>
      {link.label}
    </a>
  );
}

export default function LegalPage({ content }: { content: LegalPageContent }) {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-24 pb-12 md:pb-20">
      <header className="mb-12">
        <h1 className="text-4xl font-bold tracking-tight text-[var(--text-primary)] md:text-5xl">{content.title}</h1>
        <p className="mt-6 text-lg text-[var(--text-secondary)]">{content.description}</p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {content.updatedLabel}
          {content.updatedAt}
        </p>
      </header>
      {content.sections.map((section) => (
        <section key={section.heading} className="mb-10">
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-4 leading-relaxed text-[var(--text-secondary)]">
              {paragraph}
            </p>
          ))}
          {section.links && section.links.length > 0 && (
            <ul className="mt-4 space-y-2">
              {section.links.map((link) => (
                <li key={link.href}>{renderLegalLink(link)}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
