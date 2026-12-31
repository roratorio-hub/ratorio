import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

it('プレスティージ用の旧設定を明示的に習得欄へ移して再保存できる (#805)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const url = baseUrl + '/ro4/m/calcx.html';
        const save = () => page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            return (await load('/engine/savedata/CSaveController.js')).CSaveController.encodeToURL();
        });
        for (const [job, oldLv, newLv] of [[52, 4, 1], [72, 2, 5]]) {
            await gotoCalcx(page, url);
            await page.selectOption('#OBJID_SELECT_JOB', String(job));
            await waitForCalcxIdle(page);
            const [legacy, learned, active] = await page.evaluate(async ([oldLv, newLv]) => {
                const load = new Function('id', 'return import(id)');
                const { g_constDataManager } = await load('/engine/runtime/global.js');
                const { CONST_DATA_KIND_JOB } = await load('/engine/const/EnumConstDataKind.js');
                const { n_A_JOB } = await load('/engine/runtime/roro-state.js');
                const { n_A_PassSkill } = await load('/engine/skill/skillstate.js');
                const { n_A_LearnedSkill } = await load('/engine/skill/learnedskill.js');
                const { SKILL_ID_DEFENDER, SKILL_ID_SKILL_LV_DEFENDER_FOR_PRESTAGE } = await load('/engine/skill/skill.dat.js');
                const job = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, n_A_JOB);
                const legacy = job.GetPassiveSkillIdArray().indexOf(SKILL_ID_SKILL_LV_DEFENDER_FOR_PRESTAGE);
                const active = job.GetPassiveSkillIdArray().indexOf(SKILL_ID_DEFENDER);
                const learned = job.GetLearnSkillIdArray().indexOf(SKILL_ID_DEFENDER);
                n_A_PassSkill[legacy] = oldLv;
                n_A_LearnedSkill[learned] = newLv;
                return [legacy, learned, active];
            }, [oldLv, newLv]);
            const oldSave = await save();
            await gotoCalcx(page, url + '?' + oldSave);
            await page.check('[name="A1_SKILLSW"]');
            expect(await page.inputValue('#A_skill' + legacy)).toBe(String(oldLv));
            await page.getByRole('button', { name: '習得欄へ移す' }).click();
            await waitForCalcxIdle(page);
            const field = '#OBJID_SELECT_LEARNED_SKILL_LEVEL_' + learned;
            expect(await page.inputValue(field)).toBe(String(Math.max(oldLv, newLv)));
            expect(await page.inputValue('#A_skill' + active)).toBe('0');
            const migrated = await save();
            await gotoCalcx(page, url + '?' + migrated);
            await page.check('[name="A1_SKILLSW"]');
            expect(await page.inputValue('#A_skill' + legacy)).toBe('0');
            expect(await page.isVisible('#A_skill' + legacy)).toBe(false);
            await page.getByRole('button', { name: '習得欄で設定' }).click();
            expect(await page.inputValue(field)).toBe(String(Math.max(oldLv, newLv)));
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
