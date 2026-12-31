import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

// #612 未報告の値は補間しない。職別に [BaseLv, VIT, INT, MaxHP, MaxSP] を記録する。
// https://docs.google.com/spreadsheets/d/1ayLqpa8fYLwv7dA9yU-ua383bV6li0xtlmlOsJT_lTk/edit#gid=727123737&range=B204
// https://docs.google.com/spreadsheets/d/1rYFTrKzzS0PzE9XfVp9xPvPfWrTY7Ko0X_Er0IEUY40/edit#gid=0
// https://docs.google.com/spreadsheets/d/1sxvfxsFL0Nwuvq9aYNvQwsFYOtpbiEx90qHaXLgURCU/edit
const measurements: Record<string, [number, number, number | null, number, number | null][]> = {
    ABYSS_CHASER: [
        [254, 100, 92, 74620, 2920],
        [255, 100, 92, 75034, 2929],
        [256, 100, 92, 75450, 2939],
        [257, 100, 92, 75864, 2949],
        [259, 100, 92, 76694, 2968],
        [260, 100, 92, 77110, 2977],
    ],
    IMPERIAL_GUARD: [
        [252, 125, 100, 89208, 4262],
        [253, 125, 100, 89712, 4274],
        [254, 125, 100, 90216, 4286],
        [255, 125, 100, 90720, 4300],
        [256, 125, 100, 91221, 4312],
        [257, 120, 102, 89687, 4367],
        [258, 120, 102, 90180, 4379],
        [260, 120, 102, 91163, 4405],
    ],
    BIOLO: [
        [252, 91, 82, 72070, 4914],
        [253, 91, 82, 72476, 4298], // 原文のまま残す。末尾で既知の差と前後の傾きを検証。
        [254, 91, 82, 72881, 4944],
        [255, 91, 82, 73288, 4961],
        [256, 91, 82, 73693, 4977],
        [257, 91, 82, 74100, 4992],
        [258, 91, 82, 74505, 5008],
        [259, 91, 82, 74912, 5025],
        [260, 91, 82, 75317, 5041],
    ],
    NIGHT_WATCH: [
        [251, 110, 100, 77034, 3312],
        [252, 110, 100, 77471, 3324],
        [253, 110, 100, 77907, 3336],
        [254, 110, 100, 78344, 3348],
        [255, 101, 106, 75405, 3460],
        [256, 101, 106, 75823, 3473],
        [257, 101, 106, 76241, 3485],
        [258, 101, 106, 76659, 3497],
        [259, 101, 106, 77077, 3510],
        [260, 101, 106, 77495, 3522],
    ],
    MEISTER: [
        [254, 120, 100, 81976, 4504],
        [255, 120, 100, 82434, 4520],
        [256, 120, 100, 82889, 4534],
        [257, 120, 100, 83347, 4550],
        [258, 120, 100, 83802, 4564],
        [259, 120, 100, 84260, 4580],
        [260, 120, 100, 84715, 4594],
    ],
    DRAGON_KNIGHT: [
        [220, 100, 100, 65650, 3030],
        [221, 100, 100, 66100, 3040],
        [222, 100, 100, 66550, 3050],
        [223, 100, 100, 67000, 3060],
        [224, 100, 100, 67450, 3070],
        [225, 100, 100, 67900, 3080],
        [226, 100, 100, 68350, 3090],
        [227, 100, 100, 68800, 3100],
        [228, 100, 100, 69250, 3110],
        [229, 100, 100, 69700, 3120],
        [230, 100, 100, 70150, 3130],
        [231, 100, 100, 70600, 3140],
        [232, 100, 100, 71050, 3150],
        [233, 100, 100, 71500, 3160],
        [234, 100, 100, 71950, 3170],
        [235, 100, 100, 72400, 3180],
        [236, 100, 100, 72850, 3190],
        [237, 100, 100, 73300, 3200],
        [238, 100, 100, 73750, 3210],
        [239, 100, 100, 74200, 3220],
        [240, 100, 100, 74650, 3230],
        [241, 100, 100, 75100, 3240],
        [242, 100, 100, 75550, 3250],
        [243, 100, 100, 76000, 3260],
        [244, 100, 100, 76450, 3270],
        [245, 100, 100, 76900, 3280],
        [246, 100, 100, 77350, 3290],
        [247, 100, 100, 77800, 3300],
        [248, 100, 100, 78250, 3310],
        [249, 100, 100, 78700, 3320],
        [250, 100, 100, 79150, 3330],
        [257, 138, 104, 97937, 3468],
        [258, 138, 104, 98472, 3478],
        [259, 131, 98, 96096, 3385],
        [260, 132, 98, 97034, 3395],
    ],
    SKY_EMPEROR: [
        [250, 7, null, 39337, null],
        [250, 50, null, 55146, null],
        [250, 100, null, 73528, null],
        [250, 130, null, 84557, null],
        [250, 136, null, 86763, null],
        [200, 1, null, 26526, null],
        [200, 7, null, 28102, null],
        [200, 50, null, 39396, null],
        [200, 100, null, 52528, null],
        [200, 130, null, 60407, null],
    ],
};

it('転生補正とVIT・INTを含む7職の最大HP・SPを原報告と照合する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const mismatches = await page.evaluate(async data => {
            const load = new Function('id', 'return import(id)');
            const jobs = await load('/engine/data/mig.job.dat.js');
            const { set_n_A_JOB, set_n_A_VIT, set_n_A_INT } = await load('/engine/runtime/roro-state.js');
            const { set_n_A_BaseLV } = await load('/engine/runtime/ro4-state.js');
            const { ApplyPlayerMaxHpMaxSp } = await load('/engine/status/stallcalc-maxhp-maxsp.js');
            const { CHARA_DATA_INDEX_MAXHP, CHARA_DATA_INDEX_MAXSP } = await load('/engine/const/EnumCharaDataIndex.js');
            const differences = [];
            for (const [job, rows] of Object.entries(data)) {
                set_n_A_JOB(jobs['MIG_JOB_ID_' + job]);
                for (const [lv, vit, int, hp, sp] of rows) {
                    // 報告はキャラ選択画面の値。職業ボーナスを重ねず、報告時の合計値で計算する。
                    set_n_A_BaseLV(lv);
                    set_n_A_VIT(vit);
                    set_n_A_INT(int ?? 1);
                    const chara: number[] = [];
                    ApplyPlayerMaxHpMaxSp(chara);
                    const actualHP = chara[CHARA_DATA_INDEX_MAXHP];
                    const actualSP = chara[CHARA_DATA_INDEX_MAXSP];
                    if (actualHP !== hp || (sp !== null && actualSP !== sp)) {
                        differences.push({ job, lv, vit, int, hp, sp, actualHP, actualSP });
                    }
                }
            }
            return differences;
        }, measurements);
        // 原報告の前後2点から基礎SPを逆算する。隣接Lvが等差なら中央は2167。
        // 原文4298は4928の隣接2桁を入れ替えた値。実測が訂正されるまでは一致件数に含めない。
        const baseSp = (sp: number) => {
            const base = Math.ceil(Math.ceil(sp * 100 / 182) * 100 / 125);
            expect(Math.floor(Math.floor(base * 125 / 100) * 182 / 100)).toBe(sp);
            return base;
        };
        const [prev, , next] = measurements.BIOLO;
        const middle = (baseSp(prev[4]!) + baseSp(next[4]!)) / 2;
        expect(middle).toBe(2167);
        const projected = Math.floor(Math.floor(middle * 125 / 100) * 182 / 100);
        expect(mismatches).toEqual([{
            job: 'BIOLO', lv: 253, vit: 91, int: 82, hp: 72476, sp: 4298,
            actualHP: 72476, actualSP: projected,
        }]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
});
