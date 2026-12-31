import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aboutContents } from '@/db/schema';

const mockGetDb = vi.fn();
const mockGetSession = vi.fn();
const mockHeaders = vi.fn();
const mockRevalidatePath = vi.fn();
const mockRedirect = vi.fn();

vi.mock('@/lib/db', () => ({
  getDb: (...args: unknown[]) => mockGetDb(...args),
}));

vi.mock('@/lib/auth', () => ({
  getAuth: () => ({
    api: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  }),
}));

vi.mock('next/headers', () => ({
  headers: (...args: unknown[]) => mockHeaders(...args),
}));

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock('next/navigation', () => ({
  redirect: (...args: unknown[]) => mockRedirect(...args),
}));

import { getAboutContent, saveAboutContent } from '@/actions/about';

function buildFormData(entries: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
}

describe('about actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers());
    mockGetSession.mockResolvedValue({ user: { id: 'admin-1' } });
  });

  it('getAboutContent: 支持 en 查询并将未知语言归一化为 zh', async () => {
    const get = vi.fn().mockResolvedValue({ locale: 'zh', content: '你好' });
    const where = vi.fn().mockReturnValue({ get });
    const from = vi.fn().mockReturnValue({ where });
    mockGetDb.mockResolvedValue({ select: vi.fn().mockReturnValue({ from }) });

    const zhRow = await getAboutContent('fr');
    expect(zhRow).toEqual({ locale: 'zh', content: '你好' });
    expect(from).toHaveBeenCalledWith(aboutContents);

    await getAboutContent('en');
    expect(where).toHaveBeenCalledTimes(2);
  });

  it('saveAboutContent: 未登录时抛出 Unauthorized', async () => {
    mockGetSession.mockResolvedValue(null);

    await expect(saveAboutContent(buildFormData({ locale: 'zh', content: 'hi' }))).rejects.toThrow('Unauthorized');
    expect(mockGetDb).not.toHaveBeenCalled();
  });

  it('saveAboutContent: 登录状态下执行 upsert 并刷新缓存与重定向', async () => {
    const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
    const values = vi.fn().mockReturnValue({ onConflictDoUpdate });
    const insert = vi.fn().mockReturnValue({ values });
    mockGetDb.mockResolvedValue({ insert });

    await saveAboutContent(
      buildFormData({
        locale: 'en',
        content: 'About EN',
        githubContent: 'GH EN',
      }),
    );

    expect(insert).toHaveBeenCalledWith(aboutContents);
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        locale: 'en',
        content: 'About EN',
        githubContent: 'GH EN',
        sponsorContent: '',
        updatedAt: expect.any(Date),
      }),
    );
    expect(onConflictDoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        target: aboutContents.locale,
      }),
    );
    expect(mockRevalidatePath).toHaveBeenCalledWith('/about');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/en/about');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin/about');
    expect(mockRedirect).toHaveBeenCalledWith('/admin/about?locale=en&saved=1');
  });
});
