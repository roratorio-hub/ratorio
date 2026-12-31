import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

it('拳聖系の所持限界量を通常時と「太陽と月と星の知識」発動時で比較できる', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const results = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { CExtraInfoAreaComponentManager } = await load('/engine/ui/CExtraInfoAreaComponentManager.js');
            const { g_constDataManager } = await load('/engine/runtime/global.js');
            const { CONST_DATA_KIND_JOB } = await load('/engine/const/EnumConstDataKind.js');
            const jobs = await load('/engine/data/mig.job.dat.js');
            const { set_n_A_JOB, set_SU_STR } = await load('/engine/runtime/roro-state.js');
            const { SKILL_ID_TAIYOTO_TSUKITO_HOSHINO_CHISHIKI } = await load('/engine/skill/skill.dat.js');
            const { n_A_LearnedSkill } = await load('/engine/skill/learnedskill.js');
            const panel = new CExtraInfoAreaComponentManager();
            const root = document.createElement('div');
            root.id = 'OBJID_TD_EXTRA_INFO_DISP_AREA_' + panel.managerInstanceId;
            document.body.append(root);
            set_SU_STR(1);
            return [jobs.MIG_JOB_ID_STARGRADIATOR, jobs.MIG_JOB_ID_STAR_EMPEROR, jobs.MIG_JOB_ID_SKY_EMPEROR].map(id => {
                set_n_A_JOB(id);
                const job = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, id);
                const index = job.GetLearnSkillIdArray().indexOf(SKILL_ID_TAIYOTO_TSUKITO_HOSHINO_CHISHIKI);
                return [1, 10, 0].map(lv => {
                    n_A_LearnedSkill[index] = lv;
                    panel.RefreshDispAreaCapacity();
                    return {
                        rows: Array.from(root.querySelectorAll('tr'), tr => Array.from(tr.cells, td => td.textContent)),
                        parts: Array.from(root.querySelectorAll('details div'), div => div.textContent),
                    };
                });
            });
        });
        for (const [i, values] of results.entries()) {
            const base = i === 0 ? 2830 : 2030;
            const normal = ['所持限界量', String(base)];
            const equip = ['装備品重量合計', '0'];
            for (const entry of values) {
                expect(entry.parts).toEqual(['基本値　2000', '職業補正　' + (base - 2030), '素STR　30']);
            }
            expect(values.map(entry => entry.rows)).toEqual([
                [normal, ['太陽と月と星の知識 Lv1 発動時', String(base * 11 / 10)], equip],
                [normal, ['太陽と月と星の知識 Lv10 発動時', String(base * 2)], equip],
                [normal, equip],
            ]);
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
});
