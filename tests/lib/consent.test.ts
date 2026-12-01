import { describe, expect, it } from 'vitest';
import { buildConsentDefaultScript } from '@/lib/consent';

describe('buildConsentDefaultScript（Google Consent Mode v2 default）', () => {
  it('包含 consent default、四项 denied、EEA/UK/CH 区域码与 wait_for_update', () => {
    const script = buildConsentDefaultScript();

    expect(script).toContain(`gtag('consent','default'`);
    for (const key of ['ad_storage', 'ad_user_data', 'ad_personalization', 'analytics_storage']) {
      expect(script).toContain(`${key}:'denied'`);
    }
    // EEA/UK/CH 区域：德国、英国、瑞士必在 region 列表里
    for (const region of ['DE', 'GB', 'CH']) {
      expect(script).toContain(`'${region}'`);
    }
    expect(script).toContain('wait_for_update:500');
    // 同意 UI 交给 Google CMP，脚本不应再读本地存储或自行 update
    expect(script).not.toContain('localStorage');
    expect(script).not.toContain(`gtag('consent','update'`);
  });
});
