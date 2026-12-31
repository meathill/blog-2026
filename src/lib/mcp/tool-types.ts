import type { ZodType, z } from 'zod';

export interface McpTool<S extends ZodType = ZodType> {
  name: string;
  description: string;
  inputSchema: S;
  handler: (args: z.infer<S>) => Promise<unknown>;
}

export function defineMcpTool<S extends ZodType>(toolItem: McpTool<S>): McpTool<S> {
  return toolItem;
}
