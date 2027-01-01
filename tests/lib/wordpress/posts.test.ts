import { describe, expect, it } from 'vitest';
import { processContent } from '@/lib/wordpress/content';

describe('processContent', () => {
  it('should replace internal links', () => {
    const input = 'Check out <a href="https://blog.meathill.com/tech/some-post.html">this post</a>';
    const expected = 'Check out <a href="/posts/tech/some-post">this post</a>';
    expect(processContent(input)).toBe(expected);
  });

  it('should add id to headings if missing', () => {
    const input = '<h2>Title One</h2><p>Content</p><h3>Title Two</h3>';
    const expected = '<h2 id="title-one">Title One</h2><p>Content</p><h3 id="title-two">Title Two</h3>';
    expect(processContent(input)).toBe(expected);
  });

  it('should respect existing id', () => {
    const input = '<h2 id="existing-id">Title One</h2>';
    const expected = '<h2 id="existing-id">Title One</h2>';
    expect(processContent(input)).toBe(expected);
  });

  it('should handle Chinese characters in id', () => {
    const input = '<h2>中文标题</h2>';
    // slugify handles Chinese by default if not removed by regex?
    // Wait, by default slugify removes non-ascii unless configured?
    // Let's verify behavior. The manual regex kept Chinese.
    // If slugify strips Chinese without extra config, we need to check options.
    // However, I used `remove` option in replacement which explicitly *allows* Chinese range `\u4e00-\u9fa5`.
    // Wait, the regex `/[^\u4e00-\u9fa5a-zA-Z0-9\s-_]/g` defines what to REMOVE.
    // So it removes anything that is NOT Chinese, alphanumeric, space, dash, underscore.
    // Effectively keeping Chinese.

    // BUT slugify might convert Chinese to pinyin or strip it if not configured?
    // Actually `slugify` usually preserves unicode if `strict` is false.
    // Let's see.
    const expected = '<h2 id="中文标题">中文标题</h2>';
    expect(processContent(input)).toBe(expected);
  });

  it('should handle mixed characters and remove specials', () => {
    const input = '<h2>Title (with) [special] chars!</h2>';
    const expected = '<h2 id="title-with-special-chars">Title (with) [special] chars!</h2>';
    expect(processContent(input)).toBe(expected);
  });

  it('should turn <br> inside <pre><code> into newlines', () => {
    const input = '<pre data-language="ts"><code>line1<br>line2<br/>line3</code></pre>';
    const expected = '<pre data-language="ts"><code>line1\nline2\nline3</code></pre>';
    expect(processContent(input)).toBe(expected);
  });

  it('should not touch <br> outside <pre>', () => {
    const input = '<p>foo<br>bar</p>';
    expect(processContent(input)).toBe(input);
  });

  // --- Ahrefs 修复：死链解链 ---

  it('should unwrap legacy attachment page links but keep inner content', () => {
    const input =
      '<a href="http://blog.meathill.com/life/my-son.html/attachment/wp_20130627_0041"><img src="/x.jpg" alt=""></a>';
    expect(processContent(input)).toBe('<img src="/x.jpg" alt="">');
  });

  it('should unwrap links to dead subdomains', () => {
    const input =
      '前往 <a href="http://serial.meathill.com/tag/actionscript3-plugin-pattern/">系列教程</a> 和 <a href="http://qiniu.meathill.com/video/father-2018.mp4">视频</a>';
    expect(processContent(input)).toBe('前往 系列教程 和 视频');
  });

  it('should unwrap wp-admin links', () => {
    const input = '<a href="https://blog.meathill.com/wp-admin/post.php?post=1&amp;action=edit">编辑</a>';
    expect(processContent(input)).toBe('编辑');
  });

  it('should unwrap blog.meathill.com/wp-content media links (not publicly reachable)', () => {
    const input = '<a href="http://blog.meathill.com/wp-content/uploads/2017/01/2017.mp4">看视频</a>';
    expect(processContent(input)).toBe('看视频');
  });

  // --- Ahrefs 修复：http → https 与裸域名 ---

  it('should upgrade http meathill links to https', () => {
    const input = '<a href="http://www.meathill.com/">首页</a> <a href="http://hsm.meathill.com/">HSM</a>';
    expect(processContent(input)).toBe(
      '<a href="https://meathill.com/">首页</a> <a href="https://hsm.meathill.com/">HSM</a>',
    );
  });

  it('should prepend https to scheme-less bare domain links and mark as external', () => {
    const input = '<a href="segmentfault.com">SF</a> <a href="www.cdnjs.com/libraries">cdnjs</a>';
    expect(processContent(input)).toBe(
      '<a href="https://segmentfault.com" target="_blank" rel="noopener nofollow">SF</a> <a href="https://www.cdnjs.com/libraries" target="_blank" rel="noopener nofollow">cdnjs</a>',
    );
  });

  it('should normalize external links with target="_blank" and rel="noopener nofollow", while keeping internal links clean', () => {
    const input =
      '<a href="https://example.com/a">a</a> <a href="/posts/tech/x">b</a> <a href="#section">c</a> <a href="mailto:a@b.com">d</a> <a href="article.html">e</a>';
    const expected =
      '<a href="https://example.com/a" target="_blank" rel="noopener nofollow">a</a> <a href="/posts/tech/x">b</a> <a href="#section">c</a> <a href="mailto:a@b.com">d</a> <a href="article.html">e</a>';
    expect(processContent(input)).toBe(expected);
  });

  it('should treat links with dofollow marker as friendly exchange links without nofollow', () => {
    const input = '<a href="https://friend.com/blog#__dofollow">友链博客</a>';
    expect(processContent(input)).toBe('<a href="https://friend.com/blog" target="_blank" rel="noopener">友链博客</a>');
  });

  // --- Ahrefs 修复：wp-content 图片走 Image Resizing 管线 ---

  it('should route wp-content images through cdn-cgi image proxy', () => {
    const prefix = '/cdn-cgi/image/fit=scale-down,format=auto,width=1200,quality=65';
    const input =
      '<img src="https://meathill.com/wp-content/uploads/2012/08/list.png"><img src="/wp-content/uploads/2016/06/1.png">';
    expect(processContent(input)).toBe(
      `<img src="${prefix}/https://blog.meathill.com/wp-content/uploads/2012/08/list.png">` +
        `<img src="${prefix}/https://blog.meathill.com/wp-content/uploads/2016/06/1.png">`,
    );
  });

  it('should not double-wrap images already on the cdn-cgi pipeline', () => {
    const input =
      '<img src="/cdn-cgi/image/fit=scale-down,format=auto,width=1200,quality=65/https://blog.meathill.com/wp-content/uploads/2018/02/IMG_1853.jpg">';
    expect(processContent(input)).toBe(input);
  });

  // --- Issue #11：主站 /wp-content 被 WAF 403，href 下载/原图链接改指 blog 源 ---
  it('should rewrite meathill.com/wp-content hrefs to blog origin (WAF 403)', () => {
    const input =
      '<a href="/wp-content/uploads/2012/08/list.png">原图</a> ' +
      '<a href="https://meathill.com/wp-content/uploads/2011/08/msvcr100.dll">下载补丁</a> ' +
      '<a href="http://meathill.com/wp-content/uploads/2011/08/MG_87421.jpg">照片</a>';
    expect(processContent(input)).toBe(
      '<a href="https://blog.meathill.com/wp-content/uploads/2012/08/list.png">原图</a> ' +
        '<a href="https://blog.meathill.com/wp-content/uploads/2011/08/msvcr100.dll">下载补丁</a> ' +
        '<a href="https://blog.meathill.com/wp-content/uploads/2011/08/MG_87421.jpg">照片</a>',
    );
  });

  it('demotes body h1 to h2 and still adds an id (single page H1 lives in the template)', () => {
    const input = '<h1>Title One</h1><p>Content</p><h2>Already</h2>';
    expect(processContent(input)).toBe('<h2 id="title-one">Title One</h2><p>Content</p><h2 id="already">Already</h2>');
  });

  it('does not demote an h1 that only appears inside pre', () => {
    const input = '<pre><h1>keep</h1></pre>';
    expect(processContent(input)).toBe(input);
  });

  it('fills empty image alt from figcaption, otherwise the article title', () => {
    const input =
      '<figure><img src="/a.jpg" alt=""><figcaption>图注</figcaption></figure><img src="/b.jpg"><img src="/c.jpg" alt="已有">';
    expect(processContent(input, { imageAlt: '文章标题' })).toBe(
      '<figure><img src="/a.jpg" alt="图注"><figcaption>图注</figcaption></figure><img alt="文章标题" src="/b.jpg"><img src="/c.jpg" alt="已有">',
    );
  });

  it('does not invent alt when no fallback is passed', () => {
    const input = '<img src="/x.jpg" alt="">';
    expect(processContent(input)).toBe(input);
  });

  it('rewrites internal hrefs that would 301', () => {
    const input = [
      '<a href="https://www.meathill.com/about">www</a>',
      '<a href="https://blog.meathill.com/tech/foo">blog</a>',
      '<a href="/tags/fathers-day">tags</a>',
      '<a href="/life/my-post">legacy</a>',
      '<a href="/tech/compare">section</a>',
      '<a href="/tech/old-article">old tech</a>',
      '<a href="/page/2">page</a>',
      '<a href="/page/1">page one</a>',
      '<a href="/posts/page/1">posts page one</a>',
      '<a href="/sponsors">sponsors</a>',
    ].join(' ');
    expect(processContent(input)).toBe(
      [
        '<a href="/about">www</a>',
        '<a href="/posts/tech/foo">blog</a>',
        '<a href="/tag/fathers-day">tags</a>',
        '<a href="/posts/life/my-post">legacy</a>',
        '<a href="/tech/compare">section</a>',
        '<a href="/posts/tech/old-article">old tech</a>',
        '<a href="/posts/page/2">page</a>',
        '<a href="/page/1">page one</a>',
        '<a href="/posts/page/1">posts page one</a>',
        '<a href="https://github.com/sponsors/meathill" target="_blank" rel="noopener nofollow">sponsors</a>',
      ].join(' '),
    );
  });

  it('站点级页面与工具页（含 /friend、/cloudflare-billing-helper、/en 前缀、主站与子域绝对地址）不应被重写为 /posts/*', () => {
    const cases: Array<[string, string]> = [
      ['<a href="/friend">友链</a>', '<a href="/friend">友链</a>'],
      ['<a href="/friend/">友链尾斜杠</a>', '<a href="/friend/">友链尾斜杠</a>'],
      ['<a href="/en/friend">Friends</a>', '<a href="/en/friend">Friends</a>'],
      ['<a href="/zh/friend">中文友链</a>', '<a href="/friend">中文友链</a>'],
      ['<a href="https://meathill.com/friend">主站友链</a>', '<a href="https://meathill.com/friend">主站友链</a>'],
      [
        '<a href="https://meathill.com/en/friend">主站英文友链</a>',
        '<a href="https://meathill.com/en/friend">主站英文友链</a>',
      ],
      [
        '<a href="http://meathill.com/friend">HTTP 主站友链</a>',
        '<a href="https://meathill.com/friend">HTTP 主站友链</a>',
      ],
      ['<a href="https://www.meathill.com/friend">www 友链</a>', '<a href="/friend">www 友链</a>'],
      ['<a href="https://blog.meathill.com/friend">旧 blog 友链</a>', '<a href="/friend">旧 blog 友链</a>'],
      ['<a href="https://blog.meathill.com/about">旧 blog 关于</a>', '<a href="/about">旧 blog 关于</a>'],
      ['<a href="/cloudflare-billing-helper">账单助手</a>', '<a href="/cloudflare-billing-helper">账单助手</a>'],
      [
        '<a href="/cloudflare-billing-helper#privacy">账单助手隐私</a>',
        '<a href="/cloudflare-billing-helper#privacy">账单助手隐私</a>',
      ],
      [
        '<a href="/en/cloudflare-billing-helper">Billing Helper</a>',
        '<a href="/en/cloudflare-billing-helper">Billing Helper</a>',
      ],
      [
        '<a href="/zh/cloudflare-billing-helper">中文账单助手</a>',
        '<a href="/cloudflare-billing-helper">中文账单助手</a>',
      ],
      [
        '<a href="https://meathill.com/cloudflare-billing-helper">主站账单助手</a>',
        '<a href="https://meathill.com/cloudflare-billing-helper">主站账单助手</a>',
      ],
      [
        '<a href="https://www.meathill.com/cloudflare-billing-helper?utm_source=blog">www 账单助手</a>',
        '<a href="/cloudflare-billing-helper?utm_source=blog">www 账单助手</a>',
      ],
    ];

    for (const [input, expected] of cases) {
      expect(processContent(input)).toBe(expected);
    }
  });

  it('保留对旧 WordPress 路径（.html、/amp、/tags、分类分页、非顶层旧路径）的既有重写行为', () => {
    const cases: Array<[string, string]> = [
      ['<a href="/life/my-post.html">旧 html</a>', '<a href="/posts/life/my-post">旧 html</a>'],
      ['<a href="/life/my-post.html/amp">旧 html amp</a>', '<a href="/posts/life/my-post">旧 html amp</a>'],
      ['<a href="/life/my-post/amp/">旧 amp</a>', '<a href="/posts/life/my-post">旧 amp</a>'],
      ['<a href="/tags/cloudflare">旧 tags</a>', '<a href="/tag/cloudflare">旧 tags</a>'],
      ['<a href="https://blog.meathill.com/tags/cloudflare">blog tags</a>', '<a href="/tag/cloudflare">blog tags</a>'],
      ['<a href="/js/page/2">旧分类分页</a>', '<a href="/category/js/page/2">旧分类分页</a>'],
      ['<a href="/life/my-post">非顶层旧路径</a>', '<a href="/posts/life/my-post">非顶层旧路径</a>'],
      ['<a href="/author/meathill/page/24">作者分页</a>', '<a href="/posts/author/meathill/page/24">作者分页</a>'],
    ];

    for (const [input, expected] of cases) {
      expect(processContent(input)).toBe(expected);
    }
  });
});
