/**
 * 外部サイトに一切つながらない状態でも calcx.html が起動して使えることを確認する。
 *
 * ES モジュールの静的 import は、取得が1回失敗するだけでモジュールグラフ全体が評価されず、
 * 例外も出ないまま計算機が起動しなくなる（CDN から Chart.js を import していて起きた）。
 * 起動に必要なものはすべてこのリポジトリから配信されていなければならない。
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { type Browser } from 'playwright';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '../..');

let server: Awaited<ReturnType<typeof startStaticServer>>['server'];
let baseUrl: string;
let browser: Browser;

beforeAll(async () => {
    ({ server, baseUrl } = await startStaticServer(PROJECT_ROOT));
    browser = await launchBrowser();
});

afterAll(async () => {
    await browser?.close();
    await closeServer(server);
});

/** テスト用サーバー以外への通信をすべて失敗させて calcx.html を開く。 */
async function openWithoutExternalSites() {
    const context = await browser.newContext();
    const blocked: string[] = [];
    // 後から登録した route が優先されるので、launchBrowser の CDN 代理より先にここで遮断される
    await context.route(
        (url) => url.origin !== new URL(baseUrl).origin,
        async (route) => {
            blocked.push(route.request().url());
            await route.abort('connectionclosed');
        },
    );
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
    return { context, page, errors, blocked };
}

describe('外部サイトを遮断した状態の calcx.html', () => {
    it('起動して計算結果が出る', async () => {
        // gotoCalcx は計算結果と DPS 履歴パネルがそろうまで待つので、起動できなければここで失敗する
        const { context, errors, blocked } = await openWithoutExternalSites();
        try {
            // 遮断が効いていること（効いていなければ、このテストは何も確かめていない）
            expect(blocked.length).toBeGreaterThan(0);
            expect(errors).toEqual([]);
        } finally {
            await context.close();
        }
    });

    it('DPS 履歴の Clip でグラフが描かれ、一覧に1行追加される', async () => {
        const { context, page, errors } = await openWithoutExternalSites();
        try {
            await page.click('#history_clip');
            await waitForCalcxIdle(page);
            await page.waitForFunction(() => {
                const canvas = document.getElementById('history_graph') as HTMLCanvasElement;
                const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
                return pixels.some((value, i) => i % 4 === 3 && value > 0);
            }, undefined, { timeout: 10000 });

            await page.click('#history_list');
            expect(await page.locator('#clip_modal_table tbody tr').count()).toBe(1);
            expect(errors).toEqual([]);
        } finally {
            await context.close();
        }
    });
});
