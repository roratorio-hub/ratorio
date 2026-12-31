import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

// #1351 原表の [Lv, HP, SP, Vit, Int, ジョンダ支援]。Lv30は両条件を確認する。
// https://docs.google.com/spreadsheets/d/1MCG4gsiYtS3qwKS0JiEVFzETcP6AK57VOg63VfI99EY/edit#gid=0
const druid = [
    [9, 113, 37, 1, 1, false],
    [10, 151, 48, 1, 1, true],
    [11, 166, 51, 1, 1, true],
    [12, 182, 55, 1, 1, true],
    [13, 200, 58, 1, 1, true],
    [14, 219, 61, 1, 1, true],
    [15, 238, 64, 1, 1, true],
    [16, 259, 68, 1, 1, true],
    [17, 280, 72, 1, 1, true],
    [18, 303, 76, 1, 2, true],
    [19, 326, 80, 1, 3, true],
    [20, 349, 85, 1, 3, true],
    [21, 375, 90, 1, 3, true],
    [22, 402, 93, 1, 3, true],
    [23, 428, 98, 1, 3, true],
    [24, 454, 103, 1, 3, true],
    [25, 484, 108, 1, 3, true],
    [26, 514, 112, 1, 3, true],
    [27, 543, 117, 1, 3, true],
    [28, 574, 123, 1, 3, true],
    [29, 607, 127, 1, 3, true],
    [30, 534, 108, 1, 1, false],
    [30, 640, 132, 1, 3, true],
    [74, 2533, 339, 3, 5, false],
    [84, 3190, 715, 3, 85, false],
    [89, 3582, 788, 3, 85, false],
    [93, 5977, 893, 60, 96, false],
    [98, 6587, 970, 60, 96, false],
    [99, 4362, 933, 4, 86, false],
] as const;

// 同じ資料の gid=960722955。Lv179はVit・Int未記録。
const karnos = [
    [100, 4430, 516, 1, 1],
    [105, 5560, 578, 4, 4],
    [110, 6559, 637, 4, 6],
    [115, 7630, 684, 5, 6],
    [120, 8638, 739, 5, 7],
    [125, 9738, 794, 6, 8],
    [130, 10755, 843, 6, 8],
    [135, 11773, 900, 6, 9],
    [140, 12856, 949, 7, 9],
    [145, 13938, 998, 7, 9],
    [150, 14966, 1047, 7, 9],
    [155, 15993, 1096, 7, 9],
    [160, 17020, 1145, 7, 9],
    [165, 18047, 1194, 7, 9],
    [170, 19074, 1243, 7, 9],
    [173, 19691, 1273, 7, 9],
    [175, 20102, 1292, 7, 9],
    [176, 20307, 1302, 7, 9],
    [177, 24614, 1574, 7, 9],
    [178, 24861, 1586, 7, 9],
] as const;

it('ドルイド・カルノスの報告値と支援の有無をブラウザのHP/SP計算で確認 (#1351)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const results = await page.evaluate(async ({ druid, karnos }) => {
            const load = new Function('id', 'return import(id)');
            const { MIG_JOB_ID_DRUID, MIG_JOB_ID_KARNOS, MIG_JOB_ID_NINJA } = await load('/engine/data/mig.job.dat.js');
            const { g_constDataManager } = await load('/engine/runtime/global.js');
            const { CONST_DATA_KIND_JOB } = await load('/engine/const/EnumConstDataKind.js');
            const ninja = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, MIG_JOB_ID_NINJA);
            const { set_n_A_JOB, set_n_A_VIT, set_n_A_INT } = await load('/engine/runtime/roro-state.js');
            const { set_n_A_BaseLV } = await load('/engine/runtime/ro4-state.js');
            const { n_A_PassSkill8 } = await load('/engine/skill/skillstate.js');
            const { ApplyPlayerMaxHpMaxSp } = await load('/engine/status/stallcalc-maxhp-maxsp.js');
            const { CHARA_DATA_INDEX_MAXHP, CHARA_DATA_INDEX_MAXSP } = await load('/engine/const/EnumCharaDataIndex.js');
            function calc(job: number, level: number, vit: number, int: number, support = false) {
                set_n_A_JOB(job);
                set_n_A_BaseLV(level);
                set_n_A_VIT(vit);
                set_n_A_INT(int);
                n_A_PassSkill8[22] = support ? 4 : 0;
                const c: number[] = [];
                ApplyPlayerMaxHpMaxSp(c);
                return [c[CHARA_DATA_INDEX_MAXHP], c[CHARA_DATA_INDEX_MAXSP]];
            }
            const diffs: number[][] = [];
            for (const [lv, hp, sp, vit, int, support] of druid) {
                const [h, s] = calc(MIG_JOB_ID_DRUID, lv, vit, int, support);
                if (hp !== h || sp !== s) diffs.push([lv, hp, sp, h, s]);
            }
            const kDiffs: number[][] = [];
            for (const [lv, hp, sp, vit, int] of karnos) {
                const [h, s] = calc(MIG_JOB_ID_KARNOS, lv, vit, int);
                if (hp !== h || sp !== s) kDiffs.push([lv, hp, sp, h, s]);
            }
            return {
                diffs, kDiffs, vit4: calc(MIG_JOB_ID_DRUID, 89, 4, 85),
                withBuff: [177, 178].map(lv => calc(MIG_JOB_ID_KARNOS, lv, 7, 9, true)),
                ninja: Array.from({ length: 99 }, (_, i) => [ninja.GetHPBase(i + 1), ninja.GetSPBase(i + 1)]),
                growth: Array.from({ length: 99 }, (_, i) => calc(MIG_JOB_ID_DRUID, i + 1, 0, 0)),
            };
        }, { druid, karnos });
        expect(results.diffs).toEqual([[89, 3582, 788, 3548, 788]]);
        expect(results.vit4).toEqual([3582, 788]);
        expect(results.kDiffs).toEqual([
            [140, 12856, 949, 12911, 949],
            [177, 24614, 1574, 20512, 1312],
            [178, 24861, 1586, 20718, 1322],
        ]);
        expect(results.withBuff).toEqual([[24614, 1574], [24861, 1586]]);
        for (const [i, row] of results.growth.entries()) {
            expect(row.every((v, j) => Number.isInteger(v) && v > (results.growth[i - 1]?.[j] ?? 0))).toBe(true);
        }
        // 忍者の基礎値に対し、HPは切り捨て、SPは切り上げで報告値に合う係数を求める。
        // 測定値を拘束条件とし、未報告のレベルだけに区間の中点を使う。新たな報告で要再検討。
        for (const column of [0, 1]) {
            const levels = new Set<number>(druid.map(row => row[0]));
            if (column === 0) levels.delete(89);
            const bounds = Array.from(levels, lv => {
                const value = results.growth[lv - 1][column];
                const reference = results.ninja[lv - 1][column];
                return [(value - column) / reference, (value + 1 - column) / reference];
            });
            const lower = Math.max(...bounds.map(b => b[0]));
            const upper = Math.min(...bounds.map(b => b[1]));
            expect(lower).toBeLessThan(upper);
            const round = column === 0 ? Math.floor : Math.ceil;
            for (const [i, row] of results.ninja.entries()) {
                if (levels.has(i + 1)) continue;
                const estimate = round(row[column] * ((lower + upper) / 2));
                expect(results.growth[i][column], 'Lv' + (i + 1)).toBe(estimate);
            }
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
