import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parseCatalog, syncCatalog } from '../../scripts/sync-billing-helper-catalog';

const catalogText = JSON.stringify(
  [
    {
      key: 'r2-data-storage',
      name: 'R2 Data Storage',
      unit: 'GB-months',
      family: 'r2',
      kind: 'gauge',
      included: 10,
      unitPrice: 0.015,
    },
  ],
  null,
  2,
);

const tempDirs: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-sync-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('parseCatalog', () => {
  it('接受合法目录', () => {
    expect(parseCatalog(catalogText)).toHaveLength(1);
  });

  it('拒绝空数组、重复 key 和坏字段', () => {
    expect(() => parseCatalog('[]')).toThrow('非空');
    expect(() =>
      parseCatalog(
        JSON.stringify([
          { key: 'a', name: 'A', unit: 'x', family: 'r2', kind: 'gauge' },
          { key: 'a', name: 'B', unit: 'x', family: 'r2', kind: 'gauge' },
        ]),
      ),
    ).toThrow('重复');
    expect(() =>
      parseCatalog(JSON.stringify([{ key: 'a', name: 'A', unit: 'x', family: 'r2', kind: 'weird' }])),
    ).toThrow('kind');
    expect(() =>
      parseCatalog(JSON.stringify([{ key: 'a', name: 'A', unit: 'x', family: 'r2', kind: 'gauge', unitPrice: -1 }])),
    ).toThrow('unitPrice');
  });
});

describe('syncCatalog', () => {
  it('写入目录并在内容不变时报告无变化', async () => {
    const dir = tempDir();
    const source = join(dir, 'source.json');
    const output = join(dir, 'public/cloudflare-billing-helper/catalog.json');
    writeFileSync(source, catalogText);

    const first = await syncCatalog({ source, output });
    expect(first).toMatchObject({ products: 1, changed: true });
    expect(readFileSync(output, 'utf8')).toBe(`${catalogText}\n`);

    const second = await syncCatalog({ source, output });
    expect(second.changed).toBe(false);
  });

  it('check 模式只比较、不写文件', async () => {
    const dir = tempDir();
    const source = join(dir, 'source.json');
    const output = join(dir, 'public/catalog.json');
    writeFileSync(source, catalogText);

    const result = await syncCatalog({ source, output, check: true });
    expect(result.changed).toBe(true);
    expect(existsSync(output)).toBe(false);
  });
});
