import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetCloudflareContext = vi.fn();

vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: (...args: unknown[]) => mockGetCloudflareContext(...args),
}));

import { McpAuthError, requireMcpAuth } from '@/lib/mcp/auth';

describe('mcp/auth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCloudflareContext.mockResolvedValue({
      env: { MCP_TOKEN: 'secret-mcp-token-123' },
    });
  });

  it('未配置 MCP_TOKEN 时抛出 503 McpAuthError', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockGetCloudflareContext.mockResolvedValue({ env: {} });

    await expect(requireMcpAuth(new Request('http://localhost/api/mcp'))).rejects.toEqual(
      expect.objectContaining({
        name: 'McpAuthError',
        message: 'MCP server not configured',
        status: 503,
      }),
    );
    warnSpy.mockRestore();
  });

  it('缺少 Authorization 头或非 Bearer 前缀时抛出 401', async () => {
    await expect(requireMcpAuth(new Request('http://localhost/api/mcp'))).rejects.toThrow(McpAuthError);

    const basicReq = new Request('http://localhost/api/mcp', {
      headers: { Authorization: 'Basic abcdef' },
    });
    await expect(requireMcpAuth(basicReq)).rejects.toEqual(
      expect.objectContaining({ message: 'Missing bearer token', status: 401 }),
    );
  });

  it('Bearer token 长度不同或同长字符不匹配时均抛出 401', async () => {
    const diffLenReq = new Request('http://localhost/api/mcp', {
      headers: { Authorization: 'Bearer short' },
    });
    await expect(requireMcpAuth(diffLenReq)).rejects.toEqual(
      expect.objectContaining({ message: 'Invalid token', status: 401 }),
    );

    const sameLenWrongReq = new Request('http://localhost/api/mcp', {
      headers: { Authorization: 'Bearer secret-mcp-token-999' },
    });
    await expect(requireMcpAuth(sameLenWrongReq)).rejects.toEqual(
      expect.objectContaining({ message: 'Invalid token', status: 401 }),
    );
  });

  it('Bearer token 完全匹配（含前后空白与大小写前缀）时校验通过', async () => {
    const req = new Request('http://localhost/api/mcp', {
      headers: { authorization: 'bearer   secret-mcp-token-123  ' },
    });

    await expect(requireMcpAuth(req)).resolves.toBeUndefined();
  });
});
