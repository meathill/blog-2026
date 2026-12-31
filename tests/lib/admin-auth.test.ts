import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetSession = vi.fn();
const mockHeaders = vi.fn();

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

import { requireAdminSession } from '@/lib/admin-auth';

describe('requireAdminSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers({ cookie: 'session=abc' }));
  });

  it('会话存在时返回当前 session', async () => {
    const fakeSession = { user: { id: 'u1', email: 'admin@meathill.com' } };
    mockGetSession.mockResolvedValue(fakeSession);

    const result = await requireAdminSession();

    expect(result).toBe(fakeSession);
    expect(mockGetSession).toHaveBeenCalledWith({
      headers: expect.any(Headers),
    });
  });

  it('会话为空时抛出 Unauthorized', async () => {
    mockGetSession.mockResolvedValue(null);

    await expect(requireAdminSession()).rejects.toThrow('Unauthorized');
  });
});
