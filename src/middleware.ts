import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { parseCategorySlug } from '@/lib/category-slug';
import { getLocaleAndContent, TOP_LEVEL_ROUTE_SET } from '@/lib/middleware-helpers';
import { isMarkdownAccepted, isNegotiableContentPath } from '@/lib/seo/markdown-negotiation';
import { isTechSectionSlug } from '@/lib/tech-sections';
import { getWordPressAccessHeaders, getWordPressApiUrl } from '@/lib/wordpress/access';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

// Issue #11：已删除的旧内容。WP 里对应 post 已不存在（线上实测均为 404），
// 此处在通用 legacy 301 之前拦截，避免产生 301→404 的 broken redirect 链：
// - 有明确存活继任页的 → 301 到继任 canonical（保留外链权重，Ahrefs 两类报错同清）；
// - 无对等继任的（gitbook 旧文、img_* 附件残留 slug）→ 直接 410 Gone，
//   告诉爬虫是刻意删除而非故障。/en 前缀与 /posts/ 单段形态由 prefix 逻辑统一覆盖。
const LEGACY_REDIRECT_MAP: Record<string, string> = {
  'honey-moon-in-phu-guoc-vietenam': 'posts/travel/second-time-to-phu-quoc-island',
  'posts/honey-moon-in-phu-guoc-vietenam': 'posts/travel/second-time-to-phu-quoc-island',
  'internet/wp/wordpressmysql8': 'posts/serverside/setting-lnmp-on-ubuntu-16-04',
  'posts/internet/wp/wordpressmysql8': 'posts/serverside/setting-lnmp-on-ubuntu-16-04',
  // Issue #13：slug 改过（development → develop）且补了分类
  '2024-how-to-setup-react-native-development-environment-in-china-mainland':
    'posts/app/2024-how-to-setup-react-native-develop-environment-in-china-mainland',
  'posts/2024-how-to-setup-react-native-development-environment-in-china-mainland':
    'posts/app/2024-how-to-setup-react-native-develop-environment-in-china-mainland',
  // Issue #13：外链把 err 写成了 error，实际文章 slug 是 ...-err_blocked_by_client
  'posts/chrome/chrome-extension-sso-fix-error_blocked_by_client':
    'posts/chrome/chrome-extension-sso-fix-err_blocked_by_client',
};

// 精确匹配即 410 的旧 slug（无存活继任页）
const GONE_SLUGS = new Set(['gitbook-webpack-for-multi-pages', 'posts/gitbook-webpack-for-multi-pages']);

// 旧站附件残留 slug（img_0215~img_0227 等）：媒体库已无对应 media，
// posts/[...slug] 的 getMediaBySlug 回退必然落空，直接 410 不再 301 转一圈。
const GONE_ATTACHMENT_PATTERN = /^img_\d+$/i;

// Issue #20：信息页旧路径别名。与 LEGACY_REDIRECT_MAP 的区别：
// 信息页有英文版，命中时保留 /en locale 前缀；博客旧链一律归一到中文。
const INFO_PAGE_ALIASES: Record<string, string> = {
  'privacy-policy': 'privacy',
  'legal/privacy': 'privacy',
  'terms-of-service': 'terms',
  tos: 'terms',
  'legal/terms': 'terms',
  'terms-of-use': 'terms',
  'terms-and-conditions': 'terms',
  contact: 'about',
  'contact-us': 'about',
  'posts/about': 'about',
};

function resolveInfoPageAlias(pathname: string): string | null {
  const { locale, content } = getLocaleAndContent(pathname);
  const normalized = content
    .toLowerCase()
    .replace(/\/+$/, '')
    .replace(/\.html$/, '');
  const target = INFO_PAGE_ALIASES[normalized];
  if (!target) {
    return null;
  }
  return locale === 'en' ? `/en/${target}` : `/${target}`;
}

function resolveDeletedLegacy(contentSegments: string[]): 'gone' | string | null {
  const normalized = contentSegments
    .join('/')
    .replace(/\.html$/, '')
    .toLowerCase();
  if (LEGACY_REDIRECT_MAP[normalized]) {
    return LEGACY_REDIRECT_MAP[normalized];
  }
  if (GONE_SLUGS.has(normalized)) {
    return 'gone';
  }
  const last = contentSegments[contentSegments.length - 1];
  if (
    GONE_ATTACHMENT_PATTERN.test(last) &&
    (contentSegments.length === 1 || (contentSegments.length === 2 && contentSegments[0].toLowerCase() === 'posts'))
  ) {
    return 'gone';
  }
  return null;
}

function buildLegacyRedirectUrl(req: NextRequest, pathname: string) {
  const url = req.nextUrl.clone();
  url.pathname = pathname;
  url.search = '';
  return url;
}

// 分页形态（/js/page/2）仍视作分类归档；其余（含单段旧 slug，如 /img_0224）
// 一律交给 /posts/[...slug] 解析——未命中文章时该页会回退到分类/附件（见对应 page.tsx），
// 避免把附件 slug 误跳到不存在的 /category/{slug}
// Issue #19：博客内容（文章/分类）无英文版，一律直达中文 canonical，消除 /en 两跳 301
function redirectLegacyContentPath(req: NextRequest, contentSegments: string[]) {
  const { pageNum } = parseCategorySlug(contentSegments);
  const pathContent = contentSegments.join('/');
  const url = buildLegacyRedirectUrl(req, req.nextUrl.pathname);

  if (pageNum > 1) {
    url.pathname = `/category/${pathContent}`;
  } else {
    url.pathname = `/posts/${pathContent}`;
  }
  return NextResponse.redirect(url, 301);
}

export default async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Handle ?attachment_id=X -> redirect to actual media URL
  const attachmentId = searchParams.get('attachment_id');
  if (attachmentId && pathname === '/') {
    try {
      const apiUrl = getWordPressApiUrl();
      const res = await fetch(`${apiUrl}/media/${attachmentId}`, {
        headers: getWordPressAccessHeaders(),
      });
      if (res.ok) {
        const media: { source_url?: string } = await res.json();
        if (media.source_url) {
          return NextResponse.redirect(media.source_url, 301);
        }
      }
    } catch {
      // 记录错误或进行默认处理（返回404）
    }
    // API查不到或出错了，返回 404
    return new NextResponse('Not Found', { status: 404 });
  }

  // Issue #11 已删除旧内容：先于 .html/legacy 通用分支拦截，
  // 否则会 301 到 /posts/... 再 404，形成 broken redirect。
  {
    const { content: legacyContent } = getLocaleAndContent(pathname);
    const legacySegments = legacyContent.split('/').filter(Boolean);
    const resolved = resolveDeletedLegacy(legacySegments);
    if (resolved === 'gone') {
      return new NextResponse('Gone', { status: 410 });
    }
    if (resolved) {
      // Issue #19：旧文章继任映射目标均属博客文章，无英文版，
      // 无论请求来源是否带 /en 前缀，一律直达中文 canonical，消除 301 重定向链
      return NextResponse.redirect(buildLegacyRedirectUrl(req, `/${resolved}`), 301);
    }
  }

  // Issue #20：信息页别名（privacy/contact）。位于 Issue #19 的 /en 去前缀规则之前，
  // /en/posts/about → /en/about 一跳到位，不再先被剥成 /posts/about 再跳一次。
  {
    const infoTarget = resolveInfoPageAlias(pathname);
    if (infoTarget) {
      // 不用 nextUrl.clone()：NextURL 会记住请求末尾的 /，/contact/ 会跳成 /about/
      return NextResponse.redirect(new URL(infoTarget, req.url), 301);
    }
  }

  // Issue #13：/posts/page/1 的 canonical 是 /posts，middleware 直接 301（页面组件只能给 308）
  // Issue #19：/en/posts 已停输出，en 形态直接归一到 /posts，避免 /en/posts 再转一跳
  if (/^\/(?:(zh|en)\/)?posts\/page\/1$/.test(pathname)) {
    return NextResponse.redirect(buildLegacyRedirectUrl(req, '/posts'), 301);
  }

  // Issue #19 + 后续决策：博客内容（文章/分类/标签/搜索）无英文版，/en 形态一律 301
  // 去掉前缀归一回中文页，把已收录 URL 的信号并回。信息页（首页/about/app/skills/tech/…）保留 en。
  // 置于 legacy 410/301 之后：/en/posts/img_* 仍直接 410，不产生 301→410 broken 链。
  if (/^\/en\/(?:posts|category|tag|search)(?:\/|$)/.test(pathname)) {
    return NextResponse.redirect(buildLegacyRedirectUrl(req, pathname.replace(/^\/en/, '')), 301);
  }

  // Handle legacy AMP and .html paths
  const isAmp = pathname.endsWith('/amp') || pathname.endsWith('/amp/');
  const isHtml = pathname.endsWith('.html') || pathname.includes('.html/');
  if (isAmp || isHtml) {
    const { content } = getLocaleAndContent(pathname);
    const cleanPath = content.replace(/\/amp\/?$/, '').replace('.html', '');
    const finalPath =
      cleanPath.startsWith('posts/') || cleanPath.startsWith('category/') || cleanPath.startsWith('tag/')
        ? cleanPath
        : `posts/${cleanPath}`;
    // Issue #19：博客文章/分类/标签无英文版，一步直达中文 canonical，消除 301 重定向链
    return NextResponse.redirect(buildLegacyRedirectUrl(req, `/${finalPath}`), 301);
  }

  // Rewrite [...something]/feed -> /feed/[...something]
  // Because our Next.js API catch-all is at /feed/[[...path]], we intercept the old structure here.
  // Note: we use rewrite here instead of redirect so the user URL remains /tag/fathers-day/feed intact.
  if (pathname.endsWith('/feed')) {
    const feedSegments = pathname.split('/').filter(Boolean);
    // Remove 'feed' from the end
    feedSegments.pop();

    const url = req.nextUrl.clone();
    // Build the proxy URL: /feed/tag/fathers-day
    url.pathname = `/feed/${feedSegments.join('/')}`;
    return NextResponse.rewrite(url);
  }

  // Redirect legacy paths (e.g. /tech/article -> /posts/tech/article)
  const segments = pathname.split('/').filter(Boolean);
  const isLocale = routing.locales.includes(segments[0] as any);
  const contentSegments = isLocale ? segments.slice(1) : segments;
  const rootSegment = contentSegments[0];

  if (rootSegment === 'sponsors' && contentSegments.length === 1) {
    return NextResponse.redirect('https://github.com/sponsors/meathill', 301);
  }

  if (rootSegment === 'author' && contentSegments.length === 4 && contentSegments[2] === 'page') {
    return NextResponse.redirect(
      buildLegacyRedirectUrl(req, `/posts/author/${contentSegments[1]}/page/${contentSegments[3]}`),
      301,
    );
  }

  // Redirect /tags/xxx -> /tag/xxx
  if (rootSegment === 'tags' && contentSegments.length >= 2) {
    const pathContent = contentSegments.slice(1).join('/');
    return NextResponse.redirect(buildLegacyRedirectUrl(req, `/tag/${pathContent}`), 301);
  }

  // Redirect /page/xxx -> /posts/page/xxx
  if (rootSegment === 'page' && contentSegments.length >= 2) {
    const pathContent = contentSegments.join('/');
    return NextResponse.redirect(buildLegacyRedirectUrl(req, `/posts/${pathContent}`), 301);
  }

  // `tech` 既是产品栏目根路径（/tech、/tech/{compare|platforms|stacks|guides}），
  // 又是 WP 现存分类，旧文章链接 /tech/{slug} 必须保留 legacy 301。
  // 因此单独特判：非「根路径」也非「恰好两段的合法子栏目」时，按通用 legacy 逻辑处理。
  if (rootSegment === 'tech') {
    const isTechRoot = contentSegments.length === 1;
    const isTechSection = contentSegments.length === 2 && isTechSectionSlug(contentSegments[1]);
    if (!isTechRoot && !isTechSection) {
      return redirectLegacyContentPath(req, contentSegments);
    }
  }

  // Handle non-top-level routes (e.g. legacy WP paths)
  if (rootSegment && !TOP_LEVEL_ROUTE_SET.has(rootSegment)) {
    return redirectLegacyContentPath(req, contentSegments);
  }

  // Issue #18：Markdown 内容协商（Content Negotiation）
  const acceptHeader = req.headers.get('accept');
  if (isMarkdownAccepted(acceptHeader) && isNegotiableContentPath(pathname)) {
    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = '/api/markdown-negotiation';
    rewriteUrl.searchParams.set('path', pathname);
    const rewriteRes = NextResponse.rewrite(rewriteUrl);
    rewriteRes.headers.set('Vary', 'Accept');
    return rewriteRes;
  }

  const res = intlMiddleware(req);
  if (res && isNegotiableContentPath(pathname)) {
    const currentVary = res.headers.get('Vary');
    if (!currentVary) {
      res.headers.set('Vary', 'Accept');
    } else if (!currentVary.toLowerCase().includes('accept')) {
      res.headers.set('Vary', `${currentVary}, Accept`);
    }
  }
  return res;
}

export const config = {
  matcher: [
    '/',
    '/(zh|en)/:path*',
    '/((?!api|_next|_vercel|feed|.*\\/feed|.*\\.(?:png|jpg|jpeg|gif|svg|css|js|ico|webp|webm|json|xml|txt|woff|woff2|ttf|eot|otf|map|zip|gz)$).*)',
  ],
};
