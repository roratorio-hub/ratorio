import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';


it('主撃の通常・クリティカルと魔法で適用順を記録し、加算値を倍率に混ぜない (#1441)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(5000);
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const samples = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { summarizeFactors } = await load('/engine/battle/attack-factors.js');
            const { CMonsterMapAreaComponentManager: map } = await load('/engine/monster/CMonsterMapAreaComponentManager.js');
            const reg = (globalThis as any)._ratorioReg;
            const original = reg.extractModelFromDom();
            const sample = (skillId: number) => {
                const m = structuredClone(original);
                m.attackMethod = { skillId, skillLv: 5, sourceType: 0, optionValueArray: [] };
                Object.assign(m.status, { baseLv: 99, str: 99, dex: 99, int: 99, luk: 70 });
                const result = reg.calcFromModel(m);
                const first = result.GetActiveResultCount() ? result.GetActiveResult(0) : result.GetPassiveResult(0);
                return { steps: first.factorTrace, totals: first.factorTrace?.map(summarizeFactors) };
            };
            const previous = map.GetMonsterId;
            try {
                map.GetMonsterId = () => 792;
                return { normal: sample(0), bolt: sample(51), physical: sample(6), special: sample(328) };
            } finally {
                map.GetMonsterId = previous;
                reg.calcFromModel(original);
            }
        });
        const def = 100 * (4000 + 168) / (4000 + 1680);
        expect(samples.normal.totals[0].product).toBeCloseTo(def);
        expect(samples.normal.totals[1].product).toBeCloseTo(def * 1.4);
        expect(samples.normal.steps[0]).toContainEqual({ label: '減算DEF', flat: -115 });
        expect(samples.bolt.totals[0].product).toBeCloseTo(100 * (4000 + 84) / (4000 + 840));
        expect(samples.bolt.totals[0].statusProduct).toBeNull();
        expect(samples.bolt.steps[0]).toContainEqual({ label: '減算MDEF', flat: -44 });
        expect(samples.physical.totals[0].product).toBeCloseTo(def * 2.5);
        expect(samples.special.totals).toEqual([null, null]);
        await page.selectOption('#OBJID_SELECT_JOB', '5');
        await waitForCalcxIdle(page);
        await page.locator('#OBJID_TD_ATTACK_METHOD_ROOT select').first().selectOption('51');
        await page.click('#OBJID_BUTTON_CALC');
        await waitForCalcxIdle(page);
        const panel = page.locator('#BATTLE_RESULT_FACTORS details').filter({ hasText: '主撃の倍率' });
        await panel.locator('summary').click();
        await panel.locator('strong').first().waitFor();
        expect(await panel.textContent()).toContain('MATK');
        expect(await panel.textContent()).not.toContain('武器ATK');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
