import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

// #1351 https://docs.google.com/spreadsheets/d/1MCG4gsiYtS3qwKS0JiEVFzETcP6AK57VOg63VfI99EY/edit#gid=1366091956
// JobLv, Str, Agi, Vit, Int, Dex, Luk。null は測定なし。Job67以降は未報告。
const reported = [
    [1, 0, 0, 0, 0, 1, 0],
    [2, 0, 0, 0, 0, 1, 0],
    [3, 0, 0, 0, 1, 1, 0],
    [4, 0, 0, 0, 1, 1, 0],
    [5, 0, 1, 0, 1, 1, 0],
    [6, 0, 1, 1, 1, 1, 0],
    [7, 0, 1, 1, 1, 1, 0],
    [8, 1, 1, 1, 1, 1, 0],
    [9, 1, 1, 1, 1, 1, 1],
    [10, 1, 1, 1, 1, 1, 1],
    [11, 1, 1, 1, 1, 2, 1],
    [12, 2, 1, 1, 1, 2, 1],
    [13, 2, 2, 1, 1, 2, 1],
    [14, 2, 2, 1, 1, 2, 1],
    [15, 2, 2, 1, 2, 2, 1],
    [16, 2, 2, 1, 2, 2, 1],
    [17, 2, 2, 2, 2, 2, 2],
    [18, 2, 2, 2, 2, 2, 2],
    [19, 3, 2, 2, 2, 2, 2],
    [20, 3, 2, 2, 2, 3, 2],
    [21, 3, 3, 2, 2, 3, 2],
    [22, 3, 3, 2, 2, 3, 2],
    [23, 3, 3, 2, 2, 3, 3],
    [24, 3, 3, 3, 2, 3, 3],
    [25, 3, 3, 3, 3, 3, 3],
    [26, 3, 3, 3, 3, 3, 3],
    [27, 3, 3, 3, 3, 4, 3],
    [28, 3, 3, 3, 3, 4, 3],
    [29, 3, 4, 3, 3, 4, 3],
    [30, 3, 4, 3, 3, 4, 3],
    [31, null, 4, 3, null, null, 3],
    [32, null, 4, 3, null, null, 3],
    [33, null, 4, 3, null, null, 3],
    [34, 4, 4, 3, 4, 5, 3],
    [35, 4, 4, 3, 5, 5, 3],
    [36, null, 4, null, 5, null, 3],
    [37, null, 4, null, 5, null, 3],
    [38, null, 4, null, 5, null, 3],
    [39, null, 4, null, 5, null, 3],
    [40, 5, 4, 4, 5, 6, 3],
    [41, null, null, 4, null, null, 3],
    [42, null, null, 4, null, null, 3],
    [43, null, null, 4, null, null, 3],
    [44, null, null, 4, null, null, 3],
    [45, 6, 5, 4, 6, 7, 3],
    [46, null, 5, null, null, 7, null],
    [47, null, 5, null, null, 7, null],
    [48, null, 5, null, null, 7, null],
    [49, null, 5, null, null, 7, null],
    [50, 7, 5, 5, 7, 7, 4],
    [51, 7, 5, 5, 7, 7, null],
    [52, 7, 5, 5, 7, 7, null],
    [53, 7, 5, 5, 7, 7, null],
    [54, 7, 5, 5, 7, 7, null],
    [55, 7, 5, 5, 7, 7, 5],
    [56, 7, 5, 5, null, null, 5],
    [57, 7, 5, 5, null, null, 5],
    [58, 7, 5, 5, null, null, 5],
    [59, 7, 5, 5, null, null, 5],
    [60, 7, 5, 5, 8, 8, 5],
    [61, 7, 5, null, 8, 8, 5],
    [62, 7, 5, 6, 8, 8, 5],
    [63, 7, 5, 6, 8, 8, 5],
    [64, 7, 6, 6, 8, 8, 5],
    [65, 7, 6, 6, 8, 8, 5],
    [66, 7, 6, 6, 9, 8, 5],
] as const;

it('カルノスのJob補正が各レベルで報告済みの基本ステータスと一致する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const differences = await page.evaluate(async data => {
            const load = new Function('id', 'return import(id)');
            const { GetJobBonus } = await load('/engine/data/mig.job.h.js');
            const { MIG_JOB_ID_KARNOS } = await load('/engine/data/mig.job.dat.js');
            const diff = [];
            for (const [lv, ...stats] of data) {
                const bonus = GetJobBonus(MIG_JOB_ID_KARNOS, lv);
                for (const [index, expected] of stats.entries()) {
                    if (expected !== null && bonus[index] !== expected) {
                        diff.push({ lv, index, expected, actual: bonus[index] });
                    }
                }
            }
            return diff;
        }, reported);
        expect(differences).toHaveLength(0);
    } finally {
        await browser.close();
        await closeServer(server);
    }
});
