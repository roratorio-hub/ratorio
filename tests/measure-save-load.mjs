/**
 * ブラウザの保存枠を順に切り替え、「ロード」から処理中表示が消えるまでを計測する。
 * Node.js 22.18 以降で既存の TypeScript ヘルパーを直接実行する。使い方は README.md 参照。
 */
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { gotoCalcx } from './helpers/calcx-ready.ts';
import { closeServer, loadSaveDataEntries, startStaticServer } from './helpers/objid-snapshot.ts';

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../', import.meta.url));
const rounds = Number(process.argv[3] ?? 3);
const auto = process.argv[4] ?? '0';
assert(Number.isInteger(rounds) && rounds > 0 && /^[0-3]$/.test(auto), '引数は [ルート] [周回数] [自動再計算 0〜3]');
const fixtures = fileURLToPath(new URL('integration/fixtures/sample-savedata-new.md', import.meta.url));
const entries = loadSaveDataEntries(fixtures, 'new');
assert(entries.length > 1, '複数の新形式セーブが必要です');

const median = values => {
    const sorted = [...values].sort((a, b) => a - b);
    return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
};

const { server, baseUrl } = await startStaticServer(root);
let browser;
try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(/^https?:\/\//, route => new URL(route.request().url()).origin === baseUrl
        ? route.continue() : route.abort());
    const url = baseUrl + '/ro4/m/calcx.html';
    await gotoCalcx(page, url);
    // プロファイルを共有しないテストブラウザにだけ、実際の保存形式でセットする。
    await page.evaluate(async queries => {
        const { CSaveController: controller } = await import('/engine/savedata/CSaveController.js');
        const records = queries.map((q, i) => controller.encodeSaveName('Test' + i) + ',' + q);
        localStorage.setItem(controller.STORAGE_NAME_CHARA_DATA, records.join(';'));
    }, entries.map(entry => entry.query));
    await gotoCalcx(page, url);
    await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
    await page.uncheck('#OBJID_SWITCH_CONFIRM_DIALOG');
    await page.check('#OBJID_SWITCH_ATTACK_SETTING_MIG');
    await page.selectOption('#OBJID_INPUT_ATTACK_METHOD_AUTO_CALC', auto);

    async function measure(index) {
        await page.selectOption('#OBJID_SELECT_SAVE_DATA_MIG', String(index));
        const ms = await page.evaluate(() => new Promise((resolve, reject) => {
            const button = document.getElementById('OBJID_BUTTON_LOAD_SAVE_DATA_MIG');
            const observer = new MutationObserver(() => {
                if (document.body.hasAttribute('aria-busy')) return;
                observer.disconnect();
                resolve(Math.round(performance.now() - start));
            });
            observer.observe(document.body, { attributeFilter: ['aria-busy'] });
            const start = performance.now();
            button.click();
            if (!document.body.hasAttribute('aria-busy')) {
                observer.disconnect();
                reject(new Error('ロードが開始されませんでした'));
            }
        }));
        assert.equal(await page.inputValue('#OBJID_INPUT_SAVE_NAME_MIG'), 'Test' + index);
        assert.equal(await page.inputValue('#OBJID_INPUT_ATTACK_METHOD_AUTO_CALC'), auto);
        await page.click('#OBJID_BUTTON_URL_OUT_MIG');
        const output = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        assert.equal(output.split('?')[1], entries[index].query, entries[index].label + ' の再保存結果が不一致です');
        assert.deepEqual(errors, []);
        return ms;
    }

    console.log(`Chromium ${browser.version()} / 自動再計算 ${auto} / ${root}`);
    await measure(entries.length - 1); // 初回の準備時間を集計から外す。
    const times = entries.map(() => []);
    for (let round = 0; round < rounds; round++) {
        for (let index = 0; index < entries.length; index++) {
            times[index].push(await measure(index));
        }
        console.log(`${round + 1}周目 (ms)`, times.map(row => row[round]).join(', '));
    }
    console.log('各枠の中央値 (ms)', times.map(median).join(', '));
    console.log('全ロードの中央値 (ms)', median(times.flat()));
} finally {
    await browser?.close();
    await closeServer(server);
}
