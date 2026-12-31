import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';


it('対象別の乗算係数と端数処理を分け、物理と魔法の加算グループを区別する (#1441)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { CMonsterMapAreaComponentManager } = await load('/engine/monster/CMonsterMapAreaComponentManager.js');
            CMonsterMapAreaComponentManager.GetMonsterId = () => 792; // ビッグベル
        });
        await page.click('#OBJID_BUTTON_CALC');
        await waitForCalcxIdle(page);
        const values = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { n_tok } = await load('/engine/runtime/ro4-state.js');
            const id = await load('/engine/const/EnumItemSpId.js');
            const { MONSTER_DATA_INDEX_SIZE: size, MONSTER_DATA_INDEX_BOSS_TYPE: boss } =
                await load('/engine/const/EnumMonsterDataIndex.js');
            const { getTargetFactors, ApplyPhysicalSpecializeMonster, ApplyMagicalSpecializeMonster20211117 } =
                await load('/engine/battle/specialize-monster.js');
            const reg = (globalThis as any)._ratorioReg;
            const { charaData: c, specData: s, mobData: m } = reg.calcFromModel(reg.extractModelFromDom());
            n_tok[id.ITEM_SP_PHYSICAL_DAMAGE_UP] = 10;
            n_tok[id.ITEM_SP_MAGICAL_DAMAGE_UP] = 10;
            n_tok[id.ITEM_SP_PHYSICAL_DAMAGE_UP_SIZE_SMALL + m[size]] = 20;
            n_tok[id.ITEM_SP_MAGICAL_DAMAGE_UP_SIZE_SMALL + m[size]] = 20;
            n_tok[id.ITEM_SP_PHYSICAL_DAMAGE_UP_NOTBOSS] = 30;
            n_tok[id.ITEM_SP_MAGICAL_DAMAGE_UP_NOTBOSS] = 30;
            const base = 17;
            const snapshot = () => ({
                ...getTargetFactors(c, s, m),
                p: ApplyPhysicalSpecializeMonster(c, s, m, base),
                m: ApplyMagicalSpecializeMonster20211117(c, s, m, base),
            });
            const normal = snapshot();
            const old = m[boss];
            m[boss] = 1;
            const bossData = snapshot();
            m[boss] = old;
            return { normal, bossData };
        });
        const percents = (rows: { percent: number }[]) => rows.map(r => r.percent);
        expect(percents(values.normal.physical)).toEqual([120, 140]);
        expect(percents(values.normal.magical)).toEqual([110, 120, 130]);
        expect(values.normal.p).toBe(28);
        expect(values.normal.m).toBe(27);
        expect(percents(values.bossData.physical)).toEqual([120, 110]);
        expect(percents(values.bossData.magical)).toEqual([110, 120]);
        const panel = page.locator('#BATTLE_RESULT_FACTORS details').filter({ hasText: '対象モンスターへの特化倍率' });
        expect(await page.locator('#BATTLE_RESULT_DAMAGE details').count()).toBe(0);
        await page.uncheck('#BTLRSLT_PART_ATKDMG');
        expect(await panel.isVisible()).toBe(false);
        await page.check('#BTLRSLT_PART_ATKDMG');
        expect(await panel.isVisible()).toBe(true);
        await panel.locator('summary').click({ timeout: 4000 });
        await panel.locator('strong').first().waitFor({ timeout: 4000 });
        expect(await panel.locator('strong').allTextContents()).toEqual(['物理 168%', '魔法 171.6%']);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
