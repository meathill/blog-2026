import { z } from 'zod';
import { appTools } from '@/lib/mcp/app-tools';
import { blogTools } from '@/lib/mcp/blog-tools';
import type { McpTool } from '@/lib/mcp/tool-types';

export type { McpTool };

export const tools: McpTool[] = [...appTools, ...blogTools];

export const toolMap = new Map(tools.map((toolItem) => [toolItem.name, toolItem]));

export interface ToolDescriptor {
  name: string;
  description: string;
  inputSchema: unknown;
}

// 规范 SHOULD：tools/list 按确定性顺序返回，利于客户端缓存与 LLM prompt cache 命中
export const toolDescriptors: ToolDescriptor[] = tools
  .map((toolItem) => ({
    name: toolItem.name,
    description: toolItem.description,
    inputSchema: z.toJSONSchema(toolItem.inputSchema, { target: 'draft-7' }),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
