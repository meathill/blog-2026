import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockListApps = vi.fn();
const mockGetAppById = vi.fn();
const mockGetAppBySlug = vi.fn();
const mockCreateAppCore = vi.fn();
const mockUpdateAppCore = vi.fn();
const mockDeleteAppCore = vi.fn();
const mockSetAppTagsCore = vi.fn();
const mockListAppImagesCore = vi.fn();
const mockAddAppImageCore = vi.fn();
const mockRemoveAppImageCore = vi.fn();
const mockUpsertAppTranslationCore = vi.fn();
const mockDeleteAppTranslationCore = vi.fn();
const mockRevalidateAfterAppMutation = vi.fn();

const mockFetchRemoteImage = vi.fn();
const mockUploadToR2 = vi.fn();

const mockListBlogPostRecords = vi.fn();
const mockGetBlogPostRecord = vi.fn();
const mockCreateBlogPostRecord = vi.fn();
const mockUpdateBlogPostRecord = vi.fn();
const mockBuildDraftContentFromMarkdown = vi.fn();
const mockRevalidateBlogAdminPaths = vi.fn();

vi.mock('@/lib/apps-core', () => ({
  listApps: (...args: unknown[]) => mockListApps(...args),
  getAppById: (...args: unknown[]) => mockGetAppById(...args),
  getAppBySlug: (...args: unknown[]) => mockGetAppBySlug(...args),
  createAppCore: (...args: unknown[]) => mockCreateAppCore(...args),
  updateAppCore: (...args: unknown[]) => mockUpdateAppCore(...args),
  deleteAppCore: (...args: unknown[]) => mockDeleteAppCore(...args),
  setAppTagsCore: (...args: unknown[]) => mockSetAppTagsCore(...args),
  listAppImagesCore: (...args: unknown[]) => mockListAppImagesCore(...args),
  addAppImageCore: (...args: unknown[]) => mockAddAppImageCore(...args),
  removeAppImageCore: (...args: unknown[]) => mockRemoveAppImageCore(...args),
  upsertAppTranslationCore: (...args: unknown[]) => mockUpsertAppTranslationCore(...args),
  deleteAppTranslationCore: (...args: unknown[]) => mockDeleteAppTranslationCore(...args),
  revalidateAfterAppMutation: (...args: unknown[]) => mockRevalidateAfterAppMutation(...args),
}));

vi.mock('@/lib/mcp/upload', () => ({
  fetchRemoteImage: (...args: unknown[]) => mockFetchRemoteImage(...args),
  uploadToR2: (...args: unknown[]) => mockUploadToR2(...args),
}));

vi.mock('@/lib/blog-storage', () => ({
  listBlogPostRecords: (...args: unknown[]) => mockListBlogPostRecords(...args),
  getBlogPostRecord: (...args: unknown[]) => mockGetBlogPostRecord(...args),
  createBlogPostRecord: (...args: unknown[]) => mockCreateBlogPostRecord(...args),
  updateBlogPostRecord: (...args: unknown[]) => mockUpdateBlogPostRecord(...args),
}));

vi.mock('@/lib/mcp/blog-draft', () => ({
  buildDraftContentFromMarkdown: (...args: unknown[]) => mockBuildDraftContentFromMarkdown(...args),
  revalidateBlogAdminPaths: (...args: unknown[]) => mockRevalidateBlogAdminPaths(...args),
}));

import { toolDescriptors, toolMap, tools } from '@/lib/mcp/tools';

function getTool(name: string) {
  const found = toolMap.get(name);
  if (!found) {
    throw new Error(`Missing tool: ${name}`);
  }
  return found;
}

describe('mcp/tools', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAppById.mockResolvedValue({ id: 'app-1', slug: 'my-app' });
    mockGetAppBySlug.mockResolvedValue({ id: 'app-1', slug: 'my-app' });
    mockBuildDraftContentFromMarkdown.mockResolvedValue({
      blocksJson: '[]',
      markdown: '# hi',
      html: '<h1>hi</h1>',
    });
  });

  it('汇总全部 16 个工具且 toolDescriptors 按名称字母序确定性排序', () => {
    expect(tools).toHaveLength(16);
    expect(toolDescriptors).toHaveLength(16);
    const names = toolDescriptors.map((d) => d.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('list_apps 与 get_app 支持按 id 或 slug 查询并校验互斥参数', async () => {
    mockListApps.mockResolvedValue([{ id: 'app-1' }]);
    await expect(getTool('list_apps').handler({ status: 'published', limit: 10 })).resolves.toEqual([{ id: 'app-1' }]);

    const getApp = getTool('get_app');
    expect(getApp.inputSchema.safeParse({}).success).toBe(false);
    expect(getApp.inputSchema.safeParse({ id: 'a', slug: 'b' }).success).toBe(false);

    await getApp.handler({ id: 'app-1' });
    expect(mockGetAppById).toHaveBeenCalledWith('app-1');

    await getApp.handler({ slug: 'my-app' });
    expect(mockGetAppBySlug).toHaveBeenCalledWith('my-app');
  });

  it('create_app / update_app / delete_app 执行变更并触发 revalidateAfterAppMutation', async () => {
    mockCreateAppCore.mockResolvedValue({ id: 'app-1', slug: 'my-app' });
    await getTool('create_app').handler({ name: 'My App' });
    expect(mockRevalidateAfterAppMutation).toHaveBeenCalledWith('my-app');

    mockUpdateAppCore.mockResolvedValue({ slug: 'new-slug', prevSlug: 'my-app' });
    await getTool('update_app').handler({ id: 'app-1', patch: { slug: 'new-slug' } });
    expect(mockRevalidateAfterAppMutation).toHaveBeenCalledWith('new-slug', 'my-app');

    mockDeleteAppCore.mockResolvedValueOnce({ slug: 'new-slug' });
    await expect(getTool('delete_app').handler({ id: 'app-1' })).resolves.toEqual({
      deleted: true,
      slug: 'new-slug',
    });

    mockDeleteAppCore.mockResolvedValueOnce(null);
    await expect(getTool('delete_app').handler({ id: 'missing' })).resolves.toEqual({
      deleted: false,
      slug: null,
    });
  });

  it('标签、图片与多语言相关工具正确委托并刷新缓存', async () => {
    await expect(getTool('set_app_tags').handler({ appId: 'app-1', tagIds: ['t1'] })).resolves.toEqual({ ok: true });
    expect(mockSetAppTagsCore).toHaveBeenCalledWith('app-1', ['t1']);

    mockListAppImagesCore.mockResolvedValue([{ id: 'img-1' }]);
    await expect(getTool('list_app_images').handler({ appId: 'app-1' })).resolves.toEqual([{ id: 'img-1' }]);

    mockAddAppImageCore.mockResolvedValue({ id: 'img-2' });
    await expect(
      getTool('add_app_image').handler({ appId: 'app-1', url: 'https://i.meathill.com/a.png' }),
    ).resolves.toEqual({ id: 'img-2' });

    mockRemoveAppImageCore.mockResolvedValueOnce({ appId: 'app-1' });
    await expect(getTool('remove_app_image').handler({ imageId: 'img-2' })).resolves.toEqual({ removed: true });

    mockRemoveAppImageCore.mockResolvedValueOnce(null);
    await expect(getTool('remove_app_image').handler({ imageId: 'none' })).resolves.toEqual({ removed: false });

    await expect(
      getTool('upsert_app_translation').handler({ appId: 'app-1', locale: 'en', name: 'App EN' }),
    ).resolves.toEqual({ ok: true });
    await expect(getTool('delete_app_translation').handler({ appId: 'app-1', locale: 'en' })).resolves.toEqual({
      ok: true,
    });
    expect(mockDeleteAppTranslationCore).toHaveBeenCalledWith('app-1', 'en');
  });

  it('upload_image 校验参数互斥并分别支持 sourceUrl 与 base64 上传', async () => {
    const uploadTool = getTool('upload_image');
    expect(uploadTool.inputSchema.safeParse({}).success).toBe(false);
    expect(uploadTool.inputSchema.safeParse({ data: 'YWJj' }).success).toBe(false);

    mockFetchRemoteImage.mockResolvedValue({
      bytes: new ArrayBuffer(3),
      byteLength: 3,
      contentType: 'image/png',
    });
    mockUploadToR2.mockResolvedValue({ key: 'k1', url: 'https://i.meathill.com/k1' });

    await uploadTool.handler({ sourceUrl: 'https://example.com/a.png', filename: 'a.png' });
    expect(mockFetchRemoteImage).toHaveBeenCalledWith('https://example.com/a.png');

    await uploadTool.handler({ data: btoa('abc'), contentType: 'image/png', filename: 'b.png' });
    expect(mockUploadToR2).toHaveBeenLastCalledWith(
      expect.objectContaining({
        byteLength: 3,
        contentType: 'image/png',
        filename: 'b.png',
      }),
    );
  });

  it('博客工具支持列表、详情、创建草稿及按需更新正文快照', async () => {
    mockListBlogPostRecords.mockResolvedValue({ posts: [], total: 0 });
    await expect(getTool('list_blog_posts').handler({ page: 1, pageSize: 10 })).resolves.toEqual({
      posts: [],
      total: 0,
    });

    mockCreateBlogPostRecord.mockResolvedValue('post-1');
    mockGetBlogPostRecord.mockResolvedValue({
      id: 'post-1',
      title: 'Old Title',
      slug: 'old-slug',
      excerpt: 'old',
      status: 'draft',
      coverImage: 'https://i.meathill.com/c.png',
      categories: ['tech'],
      tags: ['cf'],
      blocksJson: '["old"]',
      markdown: 'old md',
      html: '<p>old</p>',
    });

    await getTool('create_blog_draft').handler({ title: 'Hello World', markdown: '# hi' });
    expect(mockCreateBlogPostRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Hello World',
        slug: 'hello-world',
        status: 'draft',
      }),
    );
    expect(mockRevalidateBlogAdminPaths).toHaveBeenCalledWith('post-1');

    await getTool('get_blog_post').handler({ id: 'post-1' });
    expect(mockGetBlogPostRecord).toHaveBeenCalledWith('post-1');

    // 更新时提供新 markdown 且置空 coverImage
    await getTool('update_blog_post').handler({
      id: 'post-1',
      patch: { title: 'New Title', markdown: '# updated', coverImage: null },
    });
    expect(mockBuildDraftContentFromMarkdown).toHaveBeenLastCalledWith('# updated');
    expect(mockUpdateBlogPostRecord).toHaveBeenCalledWith(
      'post-1',
      expect.objectContaining({
        title: 'New Title',
        coverImage: null,
        html: '<h1>hi</h1>',
      }),
    );

    // 文章不存在时抛错
    mockGetBlogPostRecord.mockResolvedValueOnce(null);
    await expect(getTool('update_blog_post').handler({ id: 'missing', patch: { excerpt: 'x' } })).rejects.toThrow(
      'Blog post not found: missing',
    );
  });
});
