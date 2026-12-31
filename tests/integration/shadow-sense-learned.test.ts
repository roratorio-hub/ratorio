import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

it('シャドウセンスの旧欄を移しても短剣のCriとFleeを維持する (#805, #1161)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const url = baseUrl + '/ro4/m/calcx.html';
        const save = () => page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            return (await load('/engine/savedata/CSaveController.js')).CSaveController.encodeToURL();
        });
        const stats = () => page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { CHARA_DATA_INDEX_CRI, CHARA_DATA_INDEX_FLEE } = await load('/engine/const/EnumCharaDataIndex.js');
            const reg = (globalThis as any)._ratorioReg;
            const { charaData } = reg.calcCoreFromModel(reg.extractModelFromDom());
            return { cri: charaData[CHARA_DATA_INDEX_CRI], flee: charaData[CHARA_DATA_INDEX_FLEE] };
        });
        await gotoCalcx(page, url);
        await page.selectOption('#OBJID_SELECT_JOB', '67');
        await waitForCalcxIdle(page);
        await page.selectOption('#OBJID_ARMS_TYPE_RIGHT', '1');
        await waitForCalcxIdle(page);
        const [legacy, learned] = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { g_constDataManager } = await load('/engine/runtime/global.js');
            const { CONST_DATA_KIND_JOB } = await load('/engine/const/EnumConstDataKind.js');
            const { n_A_PassSkill } = await load('/engine/skill/skillstate.js');
            const { SKILL_ID_SHADOW_SENSE: skill } = await load('/engine/skill/skill.dat.js');
            const job = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, 67);
            const index = job.GetPassiveSkillIdArray().indexOf(skill);
            n_A_PassSkill[index] = 10;
            return [index, job.GetLearnSkillIdArray().indexOf(skill)];
        });
        const oldSave = await save();
        await gotoCalcx(page, url + '?' + oldSave);
        await page.check('[name="A1_SKILLSW"]');
        expect(await page.inputValue('#A_skill' + legacy)).toBe('10');
        const before = await stats();
        await page.getByRole('button', { name: '習得欄へ移す' }).click({ timeout: 5000 });
        await waitForCalcxIdle(page);
        const field = '#OBJID_SELECT_LEARNED_SKILL_LEVEL_' + learned;
        expect(await page.inputValue(field)).toBe('10');
        expect(await page.inputValue('#A_skill' + legacy)).toBe('0');
        expect(await stats()).toEqual(before);
        await page.selectOption(field, '0');
        await waitForCalcxIdle(page);
        const off = await stats();
        expect(before.cri - off.cri).toBeCloseTo(120);
        expect(before.flee - off.flee).toBe(150);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
