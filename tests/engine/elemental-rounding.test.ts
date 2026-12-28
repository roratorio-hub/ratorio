import { expect, it } from 'vitest';

it('上位精霊の有無で倍率が変わっても、最終段階で5分割する', async () => {
    const skills = await import('@engine/skill/skill.dat.js');
    await import('@engine/runtime/global.js');
    const { CSkillManager } = await import('@engine/skill/CSkillManager.js');
    const { w_DMG } = await import('@engine/runtime/ro4-state.js');
    const sm = new CSkillManager();
    // https://siarodiary.blog.fc2.com/blog-entry-989.html
    for (const [id, raw, expected] of [
        [skills.SKILL_ID_DIAMOND_STORM, 558041, 558040],
        [skills.SKILL_ID_DIAMOND_STORM, 685358, 685355],
        [skills.SKILL_ID_TERA_DRIVE, 781257, 781255],
        [skills.SKILL_ID_TERA_DRIVE, 874871, 874870],
        [skills.SKILL_ID_TERA_DRIVE, 10000, 10000],
    ]) {
        const CS = { wActiveHitNum: sm.GetDividedHitCount(id, 1, [], {}, 0), Last_DMG_B: [0, raw, 0] };
        expect(CS.wActiveHitNum).toBe(5);
        const previous = w_DMG[1];
        try {
            w_DMG[1] = raw;
            sm.ApplyMagicalSingleHitLoop(id, { CS }, 1, []);
            expect(w_DMG[1]).toBe(expected);
            expect(CS.Last_DMG_B).toEqual([0, expected, 0]);
        } finally {
            w_DMG[1] = previous;
        }
    }
});
