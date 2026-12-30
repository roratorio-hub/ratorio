import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

// #1067、#980 の実測時のトルヴェール、対ポリン（除算DEF 2、減算DEF 1）。
// https://docs.google.com/spreadsheets/d/1ayLqpa8fYLwv7dA9yU-ua383bV6li0xtlmlOsJT_lTk/edit#gid=727123737&range=B197
const query = 'cx1cy1AA4rfs4OoA2JO.3wA00cz21.4147cz22.419hcz23.414ecz24.417jcz25.418ccz26.418ncz27.419ncz28.419tcz29.41a6cz2a.41a6cz2b.4hodcz2c.4hpacA1Z_1127456b89a3cA128c0cB1.l1__R__v-ea_Y-EGGFml5xG15h5aF3l575F1555173llll55515l51cC1.ecD1.g5baaaa5cR2.5h0cW10041cZ1e1';

it('除算DEFの係数だけを単精度に丸め、通常・クリティカル・矢撃ちの実測値を再現する', async () => {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    const { server, baseUrl } = await startStaticServer(root);
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html?' + query);
        const results = await page.evaluate(() => {
            const reg = (globalThis as any)._ratorioReg;
            const calc = (drum: number, kiss: number, arrowLv = 0) => {
                const model = reg.extractModelFromDom();
                model.confNizi[32] = drum; // 戦太鼓の響き
                model.confNizi[24] = kiss; // 幸運のキス
                model.attackMethod = {
                    sourceType: 0, skillId: arrowLv ? 207 : 0, skillLv: arrowLv || 1, optionValueArray: [],
                };
                const all = reg.calcFromModel(model);
                const hit = arrowLv ? all.GetActiveResult(0) : all.GetPassiveResult(0);
                const kind = kiss ? 1 : 0;
                return hit.dmgUnitArray[kind][1] * hit.hitCountArray[kind][1];
            };
            return {
                normal: Array.from({ length: 6 }, (_, lv) => calc(lv, 0)),
                critical: Array.from({ length: 10 }, (_, i) => calc(0, i + 1)),
                arrow: Array.from({ length: 5 }, (_, i) => calc(0, 0, i + 1)),
                drumArrow: Array.from({ length: 5 }, (_, i) => calc(i + 1, 0, 5)),
            };
        });
        // 戦太鼓Lv4、幸運のキスLv7とも除算直前は2010。積まで単精度にすると2001に戻る。
        expect(results).toEqual({
            normal: [1785, 1871, 1914, 1957, 1999, 2042],
            critical: [2667, 2693, 2718, 2743, 2769, 2794, 2818, 2843, 2869, 2894],
            arrow: [5356, 6786, 8216, 9646, 11076],
            drumArrow: [11606, 11872, 12136, 12404, 12668],
        });
    } finally {
        await browser.close();
        await closeServer(server);
    }
});
