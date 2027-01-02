import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

// #1728 の報告と同じく、未精錬の錐[0]でポリンを攻撃する。
it('フェイタルシャドウクローは初撃からダーククローを一度だけ適用し、ベナムイグニッション中も必ずクリティカルになる', async () => {
    const root = fileURLToPath(new URL('../..', import.meta.url));
    const { server, baseUrl } = await startStaticServer(root);
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '67'); // シャドウクロス
        await waitForCalcxIdle(page);
        await page.selectOption('#OBJID_ARMS_TYPE_RIGHT', '1');
        await waitForCalcxIdle(page);
        await page.selectOption('#OBJID_ARMS_RIGHT', '388');
        await waitForCalcxIdle(page);
        await page.check('#OBJID_CHECK_A1_SKILL_SW');
        await waitForCalcxIdle(page);
        await page.locator('#OBJID_TD_MONSTER_MAP_AREA select')
            .filter({ has: page.locator('option[value="272"]', { hasText: /^ポリン$/ }) })
            .evaluate((el: any) => el.tomselect.setValue('272'));
        await waitForCalcxIdle(page);

        const attack = page.locator('#OBJID_TD_ATTACK_METHOD_ROOT select');
        await attack.first().selectOption({ label: 'フェイタルシャドウクロー' });
        await waitForCalcxIdle(page);
        await attack.nth(1).selectOption('10');
        await waitForCalcxIdle(page);
        expect(await page.locator('#OBJID_TR_ATTACK_METHOD_NOTICE').innerText()).toContain('習得スキル');

        const results = await page.evaluate(async () => {
            // Vitest の変換を通さず、ページが読み込んだモジュールを参照する。
            const load = new Function('path', 'return import(path)') as (path: string) => Promise<Record<string, any>>;
            const { g_constDataManager } = await load('/engine/runtime/global.js');
            const { CONST_DATA_KIND_JOB } = await load('/engine/const/EnumConstDataKind.js');
            const { SKILL_ID_DARK_CRAW, SKILL_ID_VENOM_IGNITION } = await load('/engine/skill/skill.dat.js');
            const { MOB_CONF_DEBUF_ID_DARK_CRAW_EFFECT } = await load('/engine/monster/mobconfdebuf.js');
            const { TIME_ITEM_ID_MUNEN_MUSO } = await load('/engine/equip/timeitem.dat.js');
            const reg = (globalThis as any)._ratorioReg;
            const model = reg.extractModelFromDom();
            const job = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, model.status.jobId);
            const clawIndex = job.GetLearnSkillIdArray().indexOf(SKILL_ID_DARK_CRAW);
            const venomIndex = job.GetPassiveSkillIdArray().indexOf(SKILL_ID_VENOM_IGNITION);
            if (clawIndex < 0 || venomIndex < 0) throw new Error('シャドウクロスのスキルが未登録です');
            const calc = (learned: number, target: number, venom = 0, munen = false) => {
                model.learnedSkill[clawIndex] = learned;
                model.mobConfIjyou[MOB_CONF_DEBUF_ID_DARK_CRAW_EFFECT] = target;
                model.passiveSkill[venomIndex] = venom;
                model.timeItemConf[0] = munen ? TIME_ITEM_ID_MUNEN_MUSO : 0;
                const hit = reg.calcFromModel(model).GetActiveResult(0);
                return { rate: hit.criRate, damage: hit.dmgUnitArray[1][1] };
            };
            return {
                base: calc(0, 0), lv1: calc(1, 0), lv5: calc(5, 0),
                targetOnly: calc(0, 5), both: calc(5, 5), mixed: calc(1, 5), venom: calc(5, 0, 5),
                munen: calc(5, 0, 0, true), munenVenom: calc(5, 0, 5, true),
            };
        });

        expect(results.base.damage).toBeGreaterThan(0);
        expect(results.lv1.damage).toBe(Math.floor(results.base.damage * 130 / 100));
        expect(results.lv5).toEqual({ rate: 100, damage: Math.floor(results.base.damage * 2.5) });
        expect.soft(results.targetOnly).toEqual(results.lv5);
        expect(results.both).toEqual(results.lv5);
        expect(results.mixed).toEqual(results.lv1);
        expect.soft(results.venom).toEqual(results.lv5);
        expect(results.munen.damage).toBeGreaterThan(results.lv5.damage);
        expect(results.munenVenom).toEqual(results.munen);
    } finally {
        await browser.close();
        await closeServer(server);
    }
});
