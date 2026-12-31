import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

// #1558 覚醒ヨルドス処刑官、アックスストンプLv5、装備Def無視100%。
const query = 'dxKLUv_WDXAN0KAAZWRyEQ0zb8HuPZO30SENkFQxdTEeLukK1LK3uPPANVVVVVcAM_AD4APQC1XlKDOAPbSzObTP16epCYnJ7QEYr54OzHUqsxLScLzvNun5_vXnRod5EQNDDj-G6Hwxk67nkfPxJEGnixCBRaJy0-A1mTm9Od2QrhqPRfI1MJc4fMl3-0GcrNqq57FJWcKHeZiZbjh7q4tLzFEhy2uXIqTd7EwZ9EGypyF541el_1eifLGg2BsHHBc2FKeHBIbCc54R1zWvYbFvspObFbUVilVk4-LRUfvKVy3x7dilhopwPXYje22wwhz-NgBFG4ufkjQOTSK5PQ7ZSf3fgln7ylcgN2y8i7056aqpIjfpPc8O11amgleeG7w593vS6jdd6aBR8o4CQo1RwgdR6WiWeUoLcrFIiKsMiFDF_qMXMJZCtreHHlt0QLo61w8o6M6j_GQJMipOgXULyp0UIB';

it('ニュートラルバリアーの装備防御補正を反映し、旧URLと再保存の両方を読める', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const url = baseUrl + '/ro4/m/calcx.html?';
        await gotoCalcx(page, url + query);
        const results = await page.evaluate(() => {
            const reg = (globalThis as any)._ratorioReg;
            const model = reg.extractModelFromDom();
            return [model.mobConfKyouka[14], 1, 2, 3, 0].map(lv => {
                model.mobConfKyouka[14] = lv;
                const r = reg.calcFromModel(model);
                return [lv, r.mobData[13], r.mobData[14], r.GetActiveResult(0).dmgUnitArray[0][1]];
            });
        });
        // 試算値。報告は1Hit約160万で、バリアーLvや端数までは確定していない。
        expect(results).toEqual([
            [0, 0, 266, 2602610],
            [1, 193, 305, 1840247],
            [2, 257, 319, 1686333],
            [3, 321, 332, 1559743],
            [0, 0, 266, 2602610],
        ]);
        // プレイヤー側だけに掛けた場合、支援無視のMdef・減算防御・対象の防御は変えない。
        const player = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { CCharaConfSanzi } = await load('/engine/chara/CCharaConfSanzi.js');
            const id = CCharaConfSanzi.CONF_ID_NEUTRAL_BARRIER;
            const reg = (globalThis as any)._ratorioReg;
            const model = reg.extractModelFromDom();
            const rows = [model.confSanzi[id], 1, 2, 3, 0].map(lv => {
                model.confSanzi[id] = lv;
                const r = reg.calcFromModel(model);
                return [lv, ...r.charaData.slice(7, 11), r.charaData[22], r.mobData[13]];
            });
            return { id, rows };
        });
        expect(player.rows).toEqual([
            [0, 776, 244, 15, 290, 15, 0],
            [1, 892, 244, 17, 290, 15, 0],
            [2, 931, 244, 18, 290, 15, 0],
            [3, 970, 244, 18, 290, 15, 0],
            [0, 776, 244, 15, 290, 15, 0],
        ]);
        const support = page.locator('#OBJID_TD_CHARA_CONF_SANZI');
        const select = support.locator('select[id$="_ID_' + player.id + '"]');
        await support.locator('input[type=checkbox]').first().check();
        await select.selectOption('3');
        const toggle = page.locator('#OBJID_INPUT_MOB_CONF_BUF_SWITCH');
        await toggle.check();
        const originalDivisor = await page.inputValue('#OBJID_SELECT_MOB_CONF_BUF_12');
        expect(originalDivisor).toBe('3'); // 報告セーブの減衰率 1/10
        await page.selectOption('#OBJID_SELECT_MOB_CONF_BUF_14', '2');
        const saved = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { CSaveController } = await load('/engine/savedata/CSaveController.js');
            return CSaveController.encodeToURL();
        });
        expect(saved).toBeTruthy();
        await gotoCalcx(page, url + saved);
        await toggle.check();
        expect(await page.inputValue('#OBJID_SELECT_MOB_CONF_BUF_14')).toBe('2');
        await support.locator('input[type=checkbox]').first().check();
        expect(await select.inputValue()).toBe('3');
        expect(await page.inputValue('#OBJID_SELECT_MOB_CONF_BUF_12')).toBe(originalDivisor);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
