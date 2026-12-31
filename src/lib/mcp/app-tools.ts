import { z } from 'zod';
import {
  addAppImageCore,
  createAppCore,
  deleteAppCore,
  deleteAppTranslationCore,
  getAppById,
  getAppBySlug,
  listAppImagesCore,
  listApps,
  removeAppImageCore,
  revalidateAfterAppMutation,
  setAppTagsCore,
  updateAppCore,
  upsertAppTranslationCore,
} from '@/lib/apps-core';
import { defineMcpTool, type McpTool } from '@/lib/mcp/tool-types';
import { fetchRemoteImage, uploadToR2 } from '@/lib/mcp/upload';

const Status = z.enum(['published', 'draft', 'archived']);
const Locale = z.enum(['en', 'zh']);
const ImageType = z.enum(['cover', 'screenshot']);

const TranslationInput = z
  .object({
    locale: Locale,
    name: z.string().nullish(),
    description: z.string().nullish(),
    content: z.string().nullish(),
  })
  .strict();

const ImageInput = z
  .object({
    url: z.string().url(),
    alt: z.string().nullish(),
    type: ImageType.optional(),
    sortOrder: z.number().int().optional(),
  })
  .strict();

export const appTools: McpTool[] = [
  defineMcpTool({
    name: 'list_apps',
    description: 'List apps with optional filters. Returns summary rows ordered by updatedAt desc.',
    inputSchema: z
      .object({
        status: Status.optional(),
        tagSlug: z.string().optional(),
        search: z.string().optional(),
        limit: z.number().int().min(1).max(100).optional(),
        offset: z.number().int().min(0).optional(),
      })
      .strict(),
    handler: async (args) => listApps(args),
  }),

  defineMcpTool({
    name: 'get_app',
    description: 'Get a single app by id or slug. Includes images, tags, and translations.',
    inputSchema: z
      .object({ id: z.string().optional(), slug: z.string().optional() })
      .strict()
      .refine((v) => Boolean(v.id) !== Boolean(v.slug), { message: 'Provide exactly one of id or slug' }),
    handler: async ({ id, slug }) => {
      if (id) return getAppById(id);
      return getAppBySlug(slug as string);
    },
  }),

  defineMcpTool({
    name: 'create_app',
    description: 'Create a new app entry. Returns the created app (full).',
    inputSchema: z
      .object({
        name: z.string().min(1),
        description: z.string().nullish(),
        content: z.string().nullish(),
        icon: z.string().nullish(),
        url: z.string().nullish(),
        repoUrl: z.string().nullish(),
        slug: z.string().optional(),
        status: Status.optional(),
        tagIds: z.array(z.string()).optional(),
        translations: z.array(TranslationInput).optional(),
        images: z.array(ImageInput).optional(),
      })
      .strict(),
    handler: async (args) => {
      const { id, slug } = await createAppCore(args);
      revalidateAfterAppMutation(slug);
      return getAppById(id);
    },
  }),

  defineMcpTool({
    name: 'update_app',
    description: 'Update fields on an app. Only provided fields are changed.',
    inputSchema: z
      .object({
        id: z.string(),
        patch: z
          .object({
            name: z.string().min(1).optional(),
            description: z.string().nullish(),
            content: z.string().nullish(),
            icon: z.string().nullish(),
            url: z.string().nullish(),
            repoUrl: z.string().nullish(),
            slug: z.string().optional(),
            status: Status.optional(),
          })
          .strict(),
      })
      .strict(),
    handler: async ({ id, patch }) => {
      const { slug, prevSlug } = await updateAppCore(id, patch);
      revalidateAfterAppMutation(slug, prevSlug);
      return getAppById(id);
    },
  }),

  defineMcpTool({
    name: 'delete_app',
    description: 'Delete an app and its images, tag links, and translations.',
    inputSchema: z.object({ id: z.string() }).strict(),
    handler: async ({ id }) => {
      const result = await deleteAppCore(id);
      revalidateAfterAppMutation(result?.slug ?? null);
      return { deleted: Boolean(result), slug: result?.slug ?? null };
    },
  }),

  defineMcpTool({
    name: 'set_app_tags',
    description: 'Replace the entire tag set for an app.',
    inputSchema: z.object({ appId: z.string(), tagIds: z.array(z.string()) }).strict(),
    handler: async ({ appId, tagIds }) => {
      await setAppTagsCore(appId, tagIds);
      const app = await getAppById(appId);
      revalidateAfterAppMutation(app?.slug ?? null);
      return { ok: true };
    },
  }),

  defineMcpTool({
    name: 'list_app_images',
    description: 'List all images attached to an app.',
    inputSchema: z.object({ appId: z.string() }).strict(),
    handler: async ({ appId }) => listAppImagesCore(appId),
  }),

  defineMcpTool({
    name: 'upload_image',
    description:
      'Upload an image to R2 and return its public URL. Provide either base64 `data` (with `contentType`) or a https `sourceUrl` to fetch.',
    inputSchema: z
      .object({
        data: z.string().optional(),
        contentType: z.string().optional(),
        filename: z.string().optional(),
        sourceUrl: z.string().url().optional(),
      })
      .strict()
      .refine((v) => Boolean(v.data) !== Boolean(v.sourceUrl), {
        message: 'Provide exactly one of data or sourceUrl',
      })
      .refine((v) => !v.data || Boolean(v.contentType), {
        message: 'contentType is required when data is provided',
      }),
    handler: async (args) => {
      if (args.sourceUrl) {
        const { bytes, byteLength, contentType } = await fetchRemoteImage(args.sourceUrl);
        return uploadToR2({ bytes, byteLength, contentType, filename: args.filename });
      }
      const binary = atob(args.data as string);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return uploadToR2({
        bytes,
        byteLength: bytes.byteLength,
        contentType: args.contentType as string,
        filename: args.filename,
      });
    },
  }),

  defineMcpTool({
    name: 'add_app_image',
    description: 'Attach an image (by URL) to an app. Use upload_image first to get a URL.',
    inputSchema: z
      .object({
        appId: z.string(),
        url: z.string().url(),
        alt: z.string().nullish(),
        type: ImageType.optional(),
        sortOrder: z.number().int().optional(),
      })
      .strict(),
    handler: async (args) => {
      const result = await addAppImageCore(args);
      const app = await getAppById(args.appId);
      revalidateAfterAppMutation(app?.slug ?? null);
      return result;
    },
  }),

  defineMcpTool({
    name: 'remove_app_image',
    description: 'Remove an image attachment from an app by image id.',
    inputSchema: z.object({ imageId: z.string() }).strict(),
    handler: async ({ imageId }) => {
      const result = await removeAppImageCore(imageId);
      if (result) {
        const app = await getAppById(result.appId);
        revalidateAfterAppMutation(app?.slug ?? null);
      }
      return { removed: Boolean(result) };
    },
  }),

  defineMcpTool({
    name: 'upsert_app_translation',
    description: 'Create or update a translation for an app in the given locale.',
    inputSchema: z
      .object({
        appId: z.string(),
        locale: Locale,
        name: z.string().nullish(),
        description: z.string().nullish(),
        content: z.string().nullish(),
      })
      .strict(),
    handler: async (args) => {
      await upsertAppTranslationCore(args);
      const app = await getAppById(args.appId);
      revalidateAfterAppMutation(app?.slug ?? null);
      return { ok: true };
    },
  }),

  defineMcpTool({
    name: 'delete_app_translation',
    description: 'Delete a translation row for an app + locale.',
    inputSchema: z.object({ appId: z.string(), locale: Locale }).strict(),
    handler: async ({ appId, locale }) => {
      await deleteAppTranslationCore(appId, locale);
      const app = await getAppById(appId);
      revalidateAfterAppMutation(app?.slug ?? null);
      return { ok: true };
    },
  }),
];
