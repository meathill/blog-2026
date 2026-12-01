// 服务条款页文案（zh/en），页面：/[locale]/terms

import type { LegalPageContent } from '@/lib/legal-page';

const zh: LegalPageContent = {
  title: '服务条款',
  description: '使用 meathill.com 前请阅读本条款，它说明了内容授权、评论规范与免责事项。',
  updatedLabel: '最后更新：',
  updatedAt: '2026-12-01',
  sections: [
    {
      heading: '适用范围',
      paragraphs: [
        '本条款适用于 Meathill LLC 运营的 meathill.com。访问或使用本站，即表示你同意本条款。本站链接的独立产品与网站（如 Cloudflare 账单助手、tools.meathill.com）如有各自条款，以其条款为准。',
      ],
    },
    {
      heading: '内容授权',
      paragraphs: [
        '除另有注明外，本站博客文章采用知识共享署名-非商业性使用-相同方式共享 4.0 国际许可协议（CC BY-NC-SA 4.0）授权：转载或改编须署名并附原文链接、不得用于商业目的、衍生作品须以相同协议发布。商业使用请邮件联系授权。',
        '本站名称、Logo 与商标，以及文中引用的第三方商标、图片和代码，不在上述授权范围内，归各自权利人所有。',
      ],
      links: [
        { label: 'CC BY-NC-SA 4.0 协议全文', href: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans' },
      ],
    },
    {
      heading: '内容免责',
      paragraphs: [
        '本站技术文章按"现状"提供，基于写作时的经验与环境，可能已经过时或存在错误，不构成专业建议。依据文章内容进行的操作，风险由你自行承担。在法律允许的最大范围内，Meathill LLC 不对因使用本站内容造成的任何直接或间接损失负责。',
      ],
    },
    {
      heading: '评论规范',
      paragraphs: [
        '发表评论须遵守适用法律，禁止发布违法、侵权、骚扰、垃圾广告或恶意链接等内容。你对自己发表的评论负责，并授权本站展示该评论。我有权不经通知删除违反本条款的评论或限制相关账号。',
      ],
    },
    {
      heading: '推广链接',
      paragraphs: [
        '本站部分链接（如云服务商的推荐链接）是推广链接，你通过这些链接注册或购买时，我可能获得佣金或额度奖励。推广关系不影响文章观点。',
      ],
    },
    {
      heading: '外部链接',
      paragraphs: ['本站包含指向外部网站的链接，我无法控制这些网站的内容与隐私做法，也不对其负责。'],
    },
    {
      heading: '适用法律',
      paragraphs: ['本条款受美国怀俄明州（Wyoming）法律管辖，不适用其法律冲突规则。'],
    },
    {
      heading: '条款变更与联系',
      paragraphs: [
        '本条款如有更新，以本页标注的更新日期为准；更新后继续使用本站，即视为接受更新后的条款。如有疑问，请邮件联系。',
      ],
      links: [
        { label: 'meathill@gmail.com', href: 'mailto:meathill@gmail.com' },
        { label: '隐私政策', href: '/privacy' },
      ],
    },
  ],
};

const en: LegalPageContent = {
  title: 'Terms of Service',
  description:
    'Please read these terms before using meathill.com — they cover content licensing, comment rules, and disclaimers.',
  updatedLabel: 'Last updated: ',
  updatedAt: '2026-12-01',
  sections: [
    {
      heading: 'Scope',
      paragraphs: [
        'These terms apply to meathill.com, operated by Meathill LLC. By accessing or using this site, you agree to these terms. Independent products and sites linked from this site (such as Cloudflare Billing Helper and tools.meathill.com) are governed by their own terms where they have them.',
      ],
    },
    {
      heading: 'Content License',
      paragraphs: [
        'Unless otherwise noted, blog posts on this site are licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International license (CC BY-NC-SA 4.0): redistribution or adaptation requires attribution with a link to the original, may not be used for commercial purposes, and derivative works must be released under the same license. For commercial use, please contact me by email for permission.',
        'The site name, logo and trademarks, as well as third-party trademarks, images and code quoted in posts, are not covered by this license and remain the property of their respective owners.',
      ],
      links: [{ label: 'CC BY-NC-SA 4.0 license', href: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' }],
    },
    {
      heading: 'Disclaimer',
      paragraphs: [
        'Technical articles on this site are provided "as is", based on the experience and environment at the time of writing; they may be outdated or contain errors and do not constitute professional advice. You act on them at your own risk. To the maximum extent permitted by law, Meathill LLC is not liable for any direct or indirect damages arising from the use of this site\'s content.',
      ],
    },
    {
      heading: 'Comment Rules',
      paragraphs: [
        'Comments must comply with applicable law; unlawful, infringing, harassing, spam or malicious-link content is prohibited. You are responsible for your own comments and grant this site the right to display them. I may delete comments that violate these terms or restrict the related accounts without notice.',
      ],
    },
    {
      heading: 'Referral Links',
      paragraphs: [
        'Some links on this site (such as referral links to cloud providers) are affiliate links: when you sign up or make a purchase through them, I may earn a commission or credit. These relationships do not influence what I write.',
      ],
    },
    {
      heading: 'External Links',
      paragraphs: [
        'This site contains links to external websites. I have no control over their content or privacy practices and accept no responsibility for them.',
      ],
    },
    {
      heading: 'Governing Law',
      paragraphs: [
        'These terms are governed by the laws of the State of Wyoming, USA, without regard to its conflict-of-law rules.',
      ],
    },
    {
      heading: 'Changes & Contact',
      paragraphs: [
        'If these terms change, the updated date on this page will reflect it; continuing to use the site after an update means you accept the updated terms. If you have questions, please contact me by email.',
      ],
      links: [
        { label: 'meathill@gmail.com', href: 'mailto:meathill@gmail.com' },
        { label: 'Privacy Policy', href: '/privacy' },
      ],
    },
  ],
};

export function getTermsOfService(locale: string): LegalPageContent {
  return locale === 'en' ? en : zh;
}
