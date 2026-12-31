/**
 * 同步 Cloudflare Billing Helper 的产品目录到 public。
 *
 * 输出 public/cloudflare-billing-helper/catalog.json，对应线上地址：
 * https://meathill.com/cloudflare-billing-helper/catalog.json
 * 扩展和 macOS 应用每天最多拉取一次；内容变化即视为新版本。
 *
 * 用法：
 *   pnpm catalog:sync                 # 默认读相邻仓库，找不到则读 GitHub
 *   pnpm catalog:sync --check        # 只校验，不写文件；有变化时退出码 1
 *   pnpm catalog:sync --from /path/to/catalog.json
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..');
export const DEFAULT_OUTPUT = resolve(REPO_ROOT, 'public/cloudflare-billing-helper/catalog.json');
const SIBLING_SOURCE = resolve(REPO_ROOT, '../cloudflare-billing-helper/packages/billing-spec/catalog.json');
const GITHUB_SOURCE =
  'https://raw.githubusercontent.com/meathill/cloudflare-billing-helper/master/packages/billing-spec/catalog.json';

const FAMILIES = new Set(['workers', 'kv', 'd1', 'r2', 'do', 'other']);
const KINDS = new Set(['cumulative', 'gauge']);

export interface CatalogProduct {
  key: string;
  name: string;
  [key: string]: unknown;
}

export interface SyncOptions {
  source?: string;
  output?: string;
  check?: boolean;
}

export interface SyncResult {
  source: string;
  output: string;
  products: number;
  changed: boolean;
}

export interface SyncArgs extends SyncOptions {
  output: string;
  check: boolean;
}

export function parseArgs(argv: string[]): SyncArgs {
  let source: string | undefined;
  let output = DEFAULT_OUTPUT;
  let check = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--') continue;
    if (arg === '--from') source = argv[++index];
    else if (arg.startsWith('--from=')) source = arg.slice('--from='.length);
    else if (arg === '--output') output = resolve(argv[++index]);
    else if (arg.startsWith('--output=')) output = resolve(arg.slice('--output='.length));
    else if (arg === '--check') check = true;
    else throw new Error(`未知参数: ${arg}`);
  }
  return { source, output, check };
}

export function resolveSource(explicit?: string): string {
  if (explicit) return explicit;
  if (existsSync(SIBLING_SOURCE)) return SIBLING_SOURCE;
  return GITHUB_SOURCE;
}

async function readSource(source: string): Promise<string> {
  if (/^https?:\/\//.test(source)) {
    const response = await fetch(source, { cache: 'no-store' });
    if (!response.ok) throw new Error(`下载目录失败: HTTP ${response.status} ${source}`);
    return response.text();
  }
  return readFileSync(resolve(source), 'utf8');
}

function isNonNegativeNumber(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function parseCatalog(text: string): CatalogProduct[] {
  const value: unknown = JSON.parse(text);
  if (!Array.isArray(value) || value.length === 0) throw new Error('目录必须是非空 JSON 数组');
  const keys = new Set<string>();
  return value.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`第 ${index + 1} 行不是对象`);
    const product = item as Record<string, unknown>;
    if (typeof product.key !== 'string' || product.key.length === 0) throw new Error(`第 ${index + 1} 行缺少 key`);
    if (keys.has(product.key)) throw new Error(`key 重复: ${product.key}`);
    if (typeof product.name !== 'string' || product.name.length === 0) throw new Error(`${product.key} 缺少 name`);
    if (typeof product.unit !== 'string' || product.unit.length === 0) throw new Error(`${product.key} 缺少 unit`);
    if (typeof product.family !== 'string' || !FAMILIES.has(product.family))
      throw new Error(`${product.key} family 无效`);
    if (typeof product.kind !== 'string' || !KINDS.has(product.kind)) throw new Error(`${product.key} kind 无效`);
    for (const field of ['included', 'unitPrice', 'billingBlock'] as const) {
      if (product[field] != null && !isNonNegativeNumber(product[field]))
        throw new Error(`${product.key} ${field} 无效`);
    }
    if (product.billingBlock === 0) throw new Error(`${product.key} billingBlock 不能为 0`);
    keys.add(product.key);
    return product as CatalogProduct;
  });
}

export async function syncCatalog(options: SyncOptions = {}): Promise<SyncResult> {
  const source = resolveSource(options.source);
  const output = options.output ?? DEFAULT_OUTPUT;
  const raw = await readSource(source);
  const products = parseCatalog(raw);
  const next = `${raw.trimEnd()}\n`;
  const previous = existsSync(output) ? readFileSync(output, 'utf8') : null;
  const changed = previous !== next;
  if (changed && !options.check) {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, next);
  }
  return { source, output, products: products.length, changed };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const result = await syncCatalog(args);
  const label = result.changed ? (args.check ? '需要更新' : '已更新') : '无变化';
  console.log(`[catalog] ${label}: ${result.source}`);
  console.log(`[catalog] ${result.products} 个产品 -> ${result.output}`);
  if (args.check && result.changed) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
