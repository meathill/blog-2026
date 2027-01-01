import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface PackageJson {
  packageManager?: string;
}

// Cloudflare Workers Builds 镜像默认预装 pnpm@9.10.0，通过 Corepack 读取 package.json 的
// packageManager 切换版本。仓库的 overrides 与 allowBuilds 等安全策略定义在 pnpm-workspace.yaml
//（pnpm 9 不识别会导致 ERR_PNPM_LOCKFILE_CONFIG_MISMATCH 且静默跳过构建脚本白名单），
// 因此必须固定精确的 pnpm 版本（>= 10，无 ^/~ 范围符）。
describe('packageManager guard', () => {
  it('package.json 固定精确的 pnpm 版本以对齐 Cloudflare Corepack 与 pnpm-workspace.yaml', () => {
    const raw = readFileSync(resolve(process.cwd(), 'package.json'), 'utf8');
    const pkg = JSON.parse(raw) as PackageJson;

    expect(pkg.packageManager).toBeDefined();
    const match = /^pnpm@(\d+)\.\d+\.\d+(?:\+sha512\.[0-9a-f]+)?$/.exec(pkg.packageManager ?? '');
    expect(match).not.toBeNull();
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(10);
  });
});
