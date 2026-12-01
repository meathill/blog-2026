// Google Consent Mode v2 的 consent default（拼进 GA init 内联脚本，须置于 gtag js/config 之前）。
// 仅对 EEA/UK/CH 默认全部 denied + wait_for_update，命中区域由 Google 按访问 IP 判定；
// 其他地区交给 Google 的 granted 默认。同意 UI 由 AdSense 随 adsbygoogle.js 加载的
// Google「隐私权和消息」CMP 提供，用户选择后由 CMP 更新 Consent Mode，本站不自行拦截广告加载。

// EEA 成员国 + 英国 + 瑞士
export const CONSENT_REGIONS = [
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
  'IS',
  'LI',
  'NO',
  'GB',
  'CH',
] as const;

export function buildConsentDefaultScript(): string {
  const regions = CONSENT_REGIONS.map((region) => `'${region}'`).join(',');
  return `gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:[${regions}],wait_for_update:500});`;
}
