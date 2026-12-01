// 隐私政策页文案（zh/en），页面：/[locale]/privacy
// 只写代码里能核实的事实，不写无法兑现的承诺。

import type { LegalPageContent } from '@/lib/legal-page';

const zh: LegalPageContent = {
  title: '隐私政策',
  description: '本页说明 meathill.com 会处理哪些访客信息、由哪些第三方服务处理，以及你可以如何行使自己的权利。',
  updatedLabel: '最后更新：',
  updatedAt: '2026-12-01',
  sections: [
    {
      heading: '运营者与联系方式',
      paragraphs: [
        '本站 meathill.com 由 Meathill LLC（meathill）运营。如对本政策或本站的数据处理有任何疑问，可通过下面的邮箱联系。',
      ],
      links: [{ label: 'meathill@gmail.com', href: 'mailto:meathill@gmail.com' }],
    },
    {
      heading: '托管与访问日志',
      paragraphs: [
        '本站运行在 Cloudflare Workers 上。为安全和性能目的，Cloudflare 会处理访问请求的 IP 地址、User-Agent 等信息。',
        '访客无需注册即可浏览本站内容。',
      ],
    },
    {
      heading: '访问统计',
      paragraphs: [
        '本站使用 Google Analytics 统计访问情况。相关脚本在你与页面交互后或延时加载，并通过 cookie 记录访问数据。',
      ],
    },
    {
      heading: '广告',
      paragraphs: [
        '本站通过 Google AdSense 投放广告，广告仅出现在博客文章、分类、标签与站内搜索页。',
        'Google 及其合作方可能使用 cookie，基于你的访问记录投放个性化广告。你可以通过下面的链接了解政策或管理广告偏好。',
      ],
      links: [
        { label: 'Google 广告政策', href: 'https://policies.google.com/technologies/ads' },
        { label: '广告设置', href: 'https://adssettings.google.com' },
      ],
    },
    {
      heading: '评论',
      paragraphs: [
        '文章、关于页与 App 详情页的评论由我运营的 Awesome Comment 提供。发表评论需要使用 Google 账号登录，Awesome Comment 会获得 Google 提供的基本资料（如昵称、头像、邮箱）；评论内容会公开展示；登录状态保存在你的浏览器本地。评论组件的脚本从 unpkg.com 加载。',
      ],
      links: [{ label: 'Awesome Comment', href: 'https://awesomecomment.org' }],
    },
    {
      heading: '站内搜索',
      paragraphs: [
        '站内搜索由我运营的 Mui Search 服务提供：你输入的搜索词会发送给该服务以返回结果；点击搜索结果时，会记录搜索词和被点击的内容，用于改进搜索质量。',
      ],
    },
    {
      heading: 'Cookie',
      paragraphs: [
        '本站自身不会写入语言偏好 cookie；登录 cookie 仅用于站长后台。',
        '对于来自欧洲经济区、英国和瑞士的访客，统计与广告 cookie 默认关闭；在投放广告的博客页面，Google 会先显示同意提示，你可以接受、拒绝或管理选项，之后也可以通过页面上 Google 提供的「隐私和 Cookie 设置」入口修改选择。',
        '第三方服务（统计、广告）使用的 cookie 以及评论的本地登录状态见上文说明，你可以在浏览器中拒绝或清除它们。',
      ],
    },
    {
      heading: '独立产品',
      paragraphs: ['Cloudflare 账单助手是独立产品，其数据处理说明见产品页的隐私章节。'],
      links: [{ label: 'Cloudflare 账单助手隐私说明', href: '/cloudflare-billing-helper#privacy' }],
    },
    {
      heading: '数据跨境',
      paragraphs: ['上述服务（Cloudflare、Google、unpkg 等）可能在你所在国家或地区之外处理数据。'],
    },
    {
      heading: '你的权利与政策变更',
      paragraphs: [
        '你可以通过上面的邮箱联系我，要求删除你的评论等个人数据。',
        '本政策如有更新，以本页标注的更新日期为准。',
      ],
      links: [{ label: '服务条款', href: '/terms' }],
    },
  ],
};

const en: LegalPageContent = {
  title: 'Privacy Policy',
  description:
    'This page explains what visitor information meathill.com processes, which third-party services are involved, and how you can exercise your rights.',
  updatedLabel: 'Last updated: ',
  updatedAt: '2026-12-01',
  sections: [
    {
      heading: 'Operator & Contact',
      paragraphs: [
        'This site, meathill.com, is operated by Meathill LLC (meathill). If you have any questions about this policy or how this site handles data, you can reach me by email.',
      ],
      links: [{ label: 'meathill@gmail.com', href: 'mailto:meathill@gmail.com' }],
    },
    {
      heading: 'Hosting & Access Logs',
      paragraphs: [
        'This site runs on Cloudflare Workers. For security and performance purposes, Cloudflare processes request information such as your IP address and User-Agent.',
        'You can browse this site without registering.',
      ],
    },
    {
      heading: 'Analytics',
      paragraphs: [
        'This site uses Google Analytics to measure traffic. Its script loads after you interact with the page or with a delay, and uses cookies to record visit data.',
      ],
    },
    {
      heading: 'Advertising',
      paragraphs: [
        'This site serves ads via Google AdSense, only on blog posts, category, tag, and site search pages.',
        'Google and its partners may use cookies to serve personalized ads based on your visits. You can learn more or manage your ad preferences via the links below.',
      ],
      links: [
        { label: 'Google advertising policies', href: 'https://policies.google.com/technologies/ads' },
        { label: 'Ad Settings', href: 'https://adssettings.google.com' },
      ],
    },
    {
      heading: 'Comments',
      paragraphs: [
        'Comments on posts, the about page, and app detail pages are powered by Awesome Comment, a service I operate. Posting a comment requires signing in with a Google account, which gives Awesome Comment the basic profile Google provides (such as name, avatar, and email); comments are displayed publicly; your sign-in state is stored locally in your browser. The comment component script is loaded from unpkg.com.',
      ],
      links: [{ label: 'Awesome Comment', href: 'https://awesomecomment.org' }],
    },
    {
      heading: 'Site Search',
      paragraphs: [
        'Site search is provided by Mui Search, a service I operate: the queries you type are sent to it to return results, and when you click a result, the query and the clicked item are recorded to improve search quality.',
      ],
    },
    {
      heading: 'Cookies',
      paragraphs: [
        'This site itself does not write a language-preference cookie; the sign-in cookie is only used for the admin area.',
        'For visitors from the EEA, UK and Switzerland, analytics and advertising cookies are off by default. On blog pages that show ads, Google displays a consent prompt where you can accept, reject or manage options, and you can change your choice later via the “Privacy and cookie settings” link Google provides on the page.',
        'Cookies used by third-party services (analytics, ads) and the locally stored comment sign-in state are described above — you can refuse or clear them in your browser.',
      ],
    },
    {
      heading: 'Standalone Products',
      paragraphs: [
        'Cloudflare Billing Helper is a standalone product; see the privacy section on its product page for how it handles data.',
      ],
      links: [{ label: 'Cloudflare Billing Helper privacy notes', href: '/cloudflare-billing-helper#privacy' }],
    },
    {
      heading: 'International Processing',
      paragraphs: [
        'The services above (Cloudflare, Google, unpkg, and others) may process data outside your country or region.',
      ],
    },
    {
      heading: 'Your Rights & Changes',
      paragraphs: [
        'You can email me to request deletion of personal data such as your comments.',
        'If this policy changes, the updated date on this page will reflect it.',
      ],
      links: [{ label: 'Terms of Service', href: '/terms' }],
    },
  ],
};

export function getPrivacyPolicy(locale: string): LegalPageContent {
  return locale === 'en' ? en : zh;
}
