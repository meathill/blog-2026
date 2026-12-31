import { describe, expect, it } from 'vitest';
import {
  getAllSkills,
  getLocalizedDescription,
  getSkillBySlug,
  getSkillGroups,
  getSkillSourceUrl,
  getSkillsRepoUrl,
} from '@/lib/skills';

describe('skills 数据', () => {
  it('getAllSkills 返回非空且按 name 排序', () => {
    const skills = getAllSkills();
    expect(skills.length).toBeGreaterThan(0);
    const names = skills.map((s) => s.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(sorted);
  });

  it('每个 skill 同时具备中英文 description', () => {
    for (const skill of getAllSkills()) {
      expect(skill.description.zh).toBeTruthy();
      expect(skill.description.en).toBeTruthy();
      expect(skill.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('getSkillBySlug 命中与未命中', () => {
    const all = getAllSkills();
    expect(getSkillBySlug(all[0].slug)?.name).toBe(all[0].name);
    expect(getSkillBySlug('not-exist')).toBeNull();
  });

  it('getLocalizedDescription 按 locale 切换', () => {
    const skill = getAllSkills()[0];
    expect(getLocalizedDescription(skill, 'zh')).toBe(skill.description.zh);
    expect(getLocalizedDescription(skill, 'en')).toBe(skill.description.en);
  });

  it('getSkillSourceUrl 与 getSkillsRepoUrl 指向 meathill 仓库', () => {
    const skill = getAllSkills()[0];
    const url = getSkillSourceUrl(skill);
    expect(getSkillsRepoUrl()).toBe('https://github.com/meathill/meathill');
    expect(url).toContain('github.com/meathill/meathill');
    expect(url).toContain(`skills/${skill.package}/${skill.slug}/SKILL.md`);
  });

  it('getSkillGroups 按预定义包顺序分组并覆盖全部 skills', () => {
    const groups = getSkillGroups();
    expect(groups.map((g) => g.package)).toEqual(['meathill-coding-skills', 'video-skills']);
    expect(groups.map((g) => g.labelKey)).toEqual(['group_coding', 'group_video']);
    const totalGrouped = groups.reduce((sum, g) => sum + g.skills.length, 0);
    expect(totalGrouped).toBe(getAllSkills().length);
  });
});
