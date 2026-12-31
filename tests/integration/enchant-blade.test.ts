import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

it('右手の通常攻撃にエンチャントブレイドとマジカルバレットの加算を反映する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const results = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { CMonsterMapAreaComponentManager: map } = await load('/engine/monster/CMonsterMapAreaComponentManager.js');
            const { g_constDataManager } = await load('/engine/runtime/global.js');
            const { CONST_DATA_KIND_JOB } = await load('/engine/const/EnumConstDataKind.js');
            const { MIG_JOB_ID_RUNEKNIGHT: rk, MIG_JOB_ID_REBELLION: rebel } = await load('/engine/data/mig.job.dat.js');
            const { SKILL_ID_ENCHANT_BLADE, SKILL_ID_MAGICAL_BARRET, SKILL_ID_BASH } = await load('/engine/skill/skill.dat.js');
            const { setN_Skill1SW } = await load('/engine/ui/BuffJobSpecificSelf.js');
            const { setN_Skill4SW } = await load('/engine/ui/BuffGuildAndGospel.js');
            const reg = (globalThis as any)._ratorioReg;
            const initial = reg.extractModelFromDom();
            map.GetMonsterId = () => 272; // ポリン
            setN_Skill1SW(true);
            setN_Skill4SW(true);
            const hit = (jobId: number, lv: number, swapInt = 0, attack = 0) => {
                const m = structuredClone(initial);
                Object.assign(m.status, { jobId, baseLv: 150, jobLv: 1, int: 20, luk: 60 });
                const job = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, jobId);
                const buff = jobId === rk ? SKILL_ID_ENCHANT_BLADE : SKILL_ID_MAGICAL_BARRET;
                m.passiveSkill = job.GetPassiveSkillIdArray().map((id: number) => id === buff ? lv : 0);
                m.buff4[11] = swapInt ? 1 : 0;
                m.buff4[33] = swapInt;
                m.attackMethod = { sourceType: 0, skillId: attack, skillLv: 1, optionValueArray: [] };
                const all = reg.calcFromModel(m);
                const result = attack ? all.GetActiveResult(0) : all.GetPassiveResult(0);
                return result.dmgUnitArray.map((values: number[]) => values[1]);
            };
            return {
                normal: [hit(rk, 0), hit(rk, 1), hit(rk, 5), hit(rk, 10), hit(rk, 10, 30), hit(rk, 0)],
                bash: [hit(rk, 0, 0, SKILL_ID_BASH), hit(rk, 10, 0, SKILL_ID_BASH)],
                bullet: [hit(rebel, 0), hit(rebel, 1)],
            };
        });
        // Matk44 + Int21 + Lv10固定分300 - Mdef合計5 = 360。持ち替え時はInt30を使用。
        expect(results.normal).toEqual([[20, 28], [200, 280], [280, 392], [380, 532], [389, 544], [20, 28]]);
        expect(results.bash[1]).toEqual(results.bash[0]);
        expect(results.bullet[1][0]).toBeGreaterThan(results.bullet[0][0]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
});
