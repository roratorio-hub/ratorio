/**
 * DPS clip 履歴パネルの統合テスト（refactor/clip-history-dedupe）。
 *
 * calchistory.js（新規構築時）と CSaveController.js（セーブデータ復元時）に
 * バイト単位で重複していたモーダルHTMLスケルトン・履歴行テンプレートを
 * calchistory.js 側の共有関数（buildHistoryPanelHtml / buildHistoryRowHtml）に
 * 統合し、同時に以下を修正した:
 *
 *   - XSS: 履歴行のメモ（prompt() 由来の自由入力文字列）がテキスト内容と
 *     value 属性の両方に無エスケープで埋め込まれていた
 *     （二重引用符を含むメモで value 属性を脱出できた。メモはセーブデータの
 *     URL に同梱されるため self-XSS に留まらない）
 *   - jquery-modal 依存をネイティブ <dialog> に置換
 *     （このパネル2ファイルのみが使っていた唯一の実プラグイン依存）
 *
 * 追補（同ブランチ追加コミット）: 上記の <dialog> 置換で `showModal()` を使ったところ、
 * 内部の自動フォーカスがブラウザ標準のフォーカス時スクロールを誘発し、List/Reset操作の
 * たびにページが scrollY:0 まで巻き戻る回帰が実ブラウザ確認で発覚した。`showModal()`
 * （モーダル・top layer昇格）をやめ、`.show()`（非モーダル）+ 自前の #clip_modal_blocker +
 * `position: fixed` 手動配置に置き換えて解消した（jquery-modal 自身の実装方式を踏襲）。
 * openHistoryModal()/wireHistoryModalClose() がその配線。
 *
 * ここは「イベントリスナーの接続」「実際のユーザー操作フロー」（ダイアログの
 * 開閉・ESC・backdropクリック）にあたるため、testing.md の基準により
 * ユニットテストではなく Playwright で検証する。
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { type Browser, type Page } from 'playwright';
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

/** memo に prompt() で悪意ある文字列を返しつつ、clip → list表示 までを行う共通セットアップ。 */
async function setupClipWithMemo(page: Page, memo: string): Promise<void> {
    page.on('dialog', async (dialog) => {
        if (dialog.type() === 'prompt') {
            await dialog.accept(memo);
        } else {
            await dialog.dismiss().catch(() => {});
        }
    });
    await page.check('#clip_with_memo');
    await page.click('#history_clip');
    await waitForCalcxIdle(page);
}

describe('clip履歴パネル', () => {
    it('memo のXSS試行文字列がエスケープされ、テーブル構造が壊れない', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const pageErrors: string[] = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);

        const maliciousMemo = 'memo with " quote <script>alert(1)</script>';
        await setupClipWithMemo(page, maliciousMemo);
        await page.click('#history_list');
        await page.waitForTimeout(300);

        const rowInfo = await page.evaluate(() => {
            const div = document.querySelector<HTMLElement>('#clip_modal_table .clip_memo');
            const input = document.querySelector<HTMLInputElement>('#clip_modal_table input.clip_memo');
            return {
                divText: div?.textContent ?? null,
                inputValue: input?.value ?? null,
                rowCount: document.querySelectorAll('#clip_modal_table tbody tr').length,
                scriptExecuted: (window as unknown as { __xssFired?: boolean }).__xssFired === true,
            };
        });

        await context.close();

        expect(pageErrors, `未捕捉例外: ${pageErrors.join('\n')}`).toEqual([]);
        // エスケープされていれば、テキスト内容・value 属性ともに元の文字列がそのまま
        // リテラルとして保持される（<script> がタグとして解釈されテーブル構造が壊れない）。
        expect(rowInfo.divText).toBe(maliciousMemo);
        expect(rowInfo.inputValue).toBe(maliciousMemo);
        expect(rowInfo.rowCount).toBe(1);
        expect(rowInfo.scriptExecuted).toBe(false);
    });

    it('history_list クリックでダイアログが開き、×ボタンで閉じてグラフが元の位置に戻る', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await page.click('#history_clip');
        await waitForCalcxIdle(page);

        await page.click('#history_list');
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => (document.getElementById('clip_modal') as HTMLDialogElement | null)?.open)).toBe(true);

        await page.click('#clip_modal_close');
        await page.waitForTimeout(200);
        expect(await page.evaluate(() => (document.getElementById('clip_modal') as HTMLDialogElement | null)?.open)).toBe(false);
        expect(
            await page.evaluate(() =>
                document.getElementById('history_container')?.contains(document.getElementById('history_graph'))
            )
        ).toBe(true);

        await context.close();
    });

    it('ESCキーでダイアログが閉じる', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await page.click('#history_clip');
        await waitForCalcxIdle(page);
        await page.click('#history_list');
        await page.waitForTimeout(300);

        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);

        expect(await page.evaluate(() => (document.getElementById('clip_modal') as HTMLDialogElement | null)?.open)).toBe(false);
        await context.close();
    });

    it('backdrop（ダイアログ外側）クリックで閉じる', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await page.click('#history_clip');
        await waitForCalcxIdle(page);
        await page.click('#history_list');
        await page.waitForTimeout(300);

        // ダイアログはビューポート中央に幅800px以上で表示される。左上隅はダイアログの
        // コンテンツ領域外（backdrop）になるはず。
        await page.mouse.click(5, 5);
        await page.waitForTimeout(200);

        expect(await page.evaluate(() => (document.getElementById('clip_modal') as HTMLDialogElement | null)?.open)).toBe(false);
        await context.close();
    });

    // CSaveController.js は calchistory.js とは別に buildHistoryPanelHtml/buildHistoryRowHtml
    // を呼ぶ独立したコードパス（セーブデータにチャートデータが同梱されている場合の復元時、
    // #restoreChartDisplay 経由）。dedup 後も両方が動くことを、実際に
    // clip → URL出力 → 別ページでURL読み込み → 復元 の往復で検証する。
    it('個別圧縮せずに出力した履歴と旧dxのクリップが混在しても、各点を復元できる', async () => {
        const page = await browser.newPage();
        try {
            await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
            page.on('dialog', dialog => dialog.accept());
            await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
            const expected: string[] = [];
            for (const pot of ['0', '1']) {
                await page.selectOption('#OBJID_SPEED_POT', pot);
                await page.click('#history_clip');
                await waitForCalcxIdle(page);
                expected.push(await page.evaluate<string>(`import('/engine/savedata/CSaveController.js')
                    .then(({ CSaveController }) => CSaveController.encodeToURL())`));
            }
            expect(expected[0]).not.toBe(expected[1]);
            // 以前のクリップが残っている状況を再現する。
            await page.evaluate(`import('/engine/ui/calchistory.js').then(({ g_Chart }) => {
                const entries = g_Chart.data.datasets[0].metadata;
                if (entries.some(entry => entry.url.startsWith('dx'))) throw Error('各点が個別に圧縮されています');
                entries[0].url = ${JSON.stringify(expected[0])};
            })`);
            await page.click('#OBJID_BUTTON_URL_OUT_MIG');
            const url = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
            await gotoCalcx(page, url);
            const restored = await page.evaluate<string[]>(`import('/engine/ui/calchistory.js')
                .then(({ g_Chart }) => g_Chart.data.datasets[0].metadata.map(entry => entry.url))`);
            expect(restored).toHaveLength(2);
            expect(restored[0]).toBe(expected[0]);
            for (let i = 0; i < restored.length; i++) {
                const actual = await page.evaluate<string>(`import('/engine/savedata/CSaveController.js')
                    .then(({ CSaveController }) => {
                        CSaveController.loadFromURL(${JSON.stringify(restored[i])});
                        return CSaveController.encodeToURL();
                    })`);
                expect(actual).toBe(expected[i]);
            }
        } finally {
            await page.close();
        }
    }, 90000);

    it('セーブURLにチャートデータを含めて復元すると、CSaveController.js 側のパネルも同様に動作する', async () => {
        const context = await browser.newContext();
        const clipPage = await context.newPage();
        const clipErrors: string[] = [];
        clipPage.on('pageerror', (e) => clipErrors.push(String(e)));

        const maliciousMemo = 'memo with " quote <script>alert(1)</script>';
        clipPage.on('dialog', async (dialog) => {
            if (dialog.type() === 'prompt') await dialog.accept(maliciousMemo);
            else if (dialog.type() === 'confirm') await dialog.accept(); // 「クリップデータを保存しますか？」
            else await dialog.dismiss().catch(() => {});
        });

        await gotoCalcx(clipPage, `${baseUrl}/ro4/m/calcx.html`);
        await clipPage.check('#clip_with_memo');
        await clipPage.click('#history_clip');
        await waitForCalcxIdle(clipPage);

        await clipPage.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await clipPage.waitForSelector('#OBJID_INPUT_URL_OUT_MIG', { state: 'visible', timeout: 5000 });
        await clipPage.click('#OBJID_BUTTON_URL_OUT_MIG');
        await clipPage.waitForTimeout(300);
        const outputUrl = await clipPage.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        await clipPage.close();

        expect(clipErrors, `clip中に未捕捉例外: ${clipErrors.join('\n')}`).toEqual([]);
        expect(outputUrl.length).toBeGreaterThan(200); // chart データが同梱されていること

        const restorePage = await context.newPage();
        const restoreErrors: string[] = [];
        restorePage.on('pageerror', (e) => restoreErrors.push(String(e)));
        restorePage.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));

        await gotoCalcx(restorePage, outputUrl);

        // #restoreChartDisplay によるパネル再構築で要素が重複していないこと
        const counts = await restorePage.evaluate(() => ({
            clipModal: document.querySelectorAll('#clip_modal').length,
            historyGraph: document.querySelectorAll('#history_graph').length,
        }));
        expect(counts.clipModal).toBe(1);
        expect(counts.historyGraph).toBe(1);

        await restorePage.click('#history_list');
        await restorePage.waitForTimeout(300);
        expect(
            await restorePage.evaluate(() => (document.getElementById('clip_modal') as HTMLDialogElement | null)?.open)
        ).toBe(true);

        const rowInfo = await restorePage.evaluate(() => {
            const div = document.querySelector<HTMLElement>('#clip_modal_table .clip_memo');
            const input = document.querySelector<HTMLInputElement>('#clip_modal_table input.clip_memo');
            return {
                divText: div?.textContent ?? null,
                inputValue: input?.value ?? null,
                rowCount: document.querySelectorAll('#clip_modal_table tbody tr').length,
            };
        });
        expect(rowInfo.rowCount).toBe(1);
        expect(rowInfo.divText).toBe(maliciousMemo);
        expect(rowInfo.inputValue).toBe(maliciousMemo);

        await restorePage.click('#clip_modal_close');
        await restorePage.waitForTimeout(200);
        expect(
            await restorePage.evaluate(() => (document.getElementById('clip_modal') as HTMLDialogElement | null)?.open)
        ).toBe(false);

        expect(restoreErrors, `復元中に未捕捉例外: ${restoreErrors.join('\n')}`).toEqual([]);
        await context.close();
    });

    // showModal() の内部自動フォーカスがブラウザ標準のフォーカス時スクロールを誘発し、
    // List操作のたびにページが scrollY:0 まで巻き戻る回帰があった（実ブラウザ確認で発覚）。
    // jquery-modal は背景ページの位置を一切動かさなかったため、この点は黒箱テストでは
    // 検出できず、Phase 1 時点のテストには無かった観点。
    it('ページをスクロールした状態でList/Resetを開閉してもスクロール位置が変化しない', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await page.click('#history_clip');
        await waitForCalcxIdle(page);

        await page.evaluate(() => window.scrollTo(0, 900));
        await page.waitForTimeout(200);
        const before = await page.evaluate(() => window.scrollY);
        expect(before).toBe(900);

        await page.click('#history_list');
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
        expect(
            await page.evaluate(() => (document.getElementById('clip_modal') as HTMLDialogElement | null)?.open)
        ).toBe(true);

        await page.click('#clip_modal_close');
        await page.waitForTimeout(200);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);

        // Reset側でも同様（別のクリックハンドラなので独立して確認する）
        await page.click('#history_list');
        await page.waitForTimeout(300);
        await page.click('#clip_modal_close');
        await page.waitForTimeout(200);
        await page.click('#history_reset');
        await page.waitForTimeout(200);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);

        await context.close();
    });
});

/**
 * jQuery 撤去（refactor/remove-jquery Phase 5a）前の characterization テスト。
 * `div.clip_memo` トグル・`.up_clip`/`.down_clip`/`.remove_clip`・`#history_reset` は
 * 上のスイートでは未カバーだった。$(document).on(...) の委譲6本を移行する前に、
 * 現行（jQuery実装）の観測可能な挙動を固定する。
 *
 * 新規構築経路（calchistory.js）とセーブURL復元経路（CSaveController.js#restoreChartDisplay）
 * の両方で検証する（実体が意図的に重複しているため）。
 */

/**
 * memo1 → memo2 の順で2回 clip する（#clip_with_memo は ON のまま）。
 * confirm 型（URL出力時の「クリップデータを保存しますか？」等）は accept する
 * （dismiss すると encodeToURL(true) が chartData を送出しない。既存テスト参照）。
 */
async function clipTwice(page: Page, memo1: string, memo2: string): Promise<void> {
    let call = 0;
    page.on('dialog', async (dialog) => {
        if (dialog.type() === 'prompt') {
            await dialog.accept(call++ === 0 ? memo1 : memo2).catch(() => {});
        } else if (dialog.type() === 'confirm') {
            await dialog.accept().catch(() => {});
        } else {
            await dialog.dismiss().catch(() => {});
        }
    });
    await page.check('#clip_with_memo');
    await page.click('#history_clip');
    await waitForCalcxIdle(page);
    await page.click('#history_clip');
    await waitForCalcxIdle(page);
}

/** #clip_modal_table 内の行ごとの memo テキスト（div.clip_memo）を上から順に返す。 */
async function readMemoOrder(page: Page): Promise<(string | null)[]> {
    return page.evaluate(() =>
        Array.from(document.querySelectorAll('#clip_modal_table tbody tr')).map(
            (tr) => tr.querySelector('div.clip_memo')?.textContent ?? null
        )
    );
}

describe('clip履歴パネル 未カバー操作（jQuery撤去前の characterization・新規構築経路）', () => {
    it('div.clip_memo クリックで input に切り替わりフォーカスされ、未編集なら外すと元に戻る', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.on('dialog', (dialog) => {
            if (dialog.type() === 'prompt') dialog.accept('memoA').catch(() => {});
            else dialog.dismiss().catch(() => {});
        });

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await page.check('#clip_with_memo');
        await page.click('#history_clip');
        await waitForCalcxIdle(page);
        await page.click('#history_list');
        await page.waitForTimeout(300);

        await page.click('#clip_modal_table tbody tr:first-child div.clip_memo');
        await page.waitForTimeout(100);

        const opened = await page.evaluate(() => {
            const row = document.querySelector('#clip_modal_table tbody tr');
            const div = row?.querySelector<HTMLElement>('div.clip_memo');
            const input = row?.querySelector<HTMLInputElement>('input.clip_memo');
            return {
                divHidden: div ? getComputedStyle(div).display === 'none' : null,
                inputVisible: input ? getComputedStyle(input).display !== 'none' : null,
                isFocused: input === document.activeElement,
                inputValue: input?.value ?? null,
            };
        });
        expect(opened.divHidden).toBe(true);
        expect(opened.inputVisible).toBe(true);
        expect(opened.isFocused).toBe(true);
        expect(opened.inputValue).toBe('memoA');

        // 値を変更せずに外す → change は発火せず blur のみ。同じノードのまま div/input が入れ替わる。
        await page.click('#clip_modal_table thead');
        await page.waitForTimeout(100);

        const closed = await page.evaluate(() => {
            const row = document.querySelector('#clip_modal_table tbody tr');
            const div = row?.querySelector<HTMLElement>('div.clip_memo');
            const input = row?.querySelector<HTMLInputElement>('input.clip_memo');
            return {
                divVisible: div ? getComputedStyle(div).display !== 'none' : null,
                inputHidden: input ? getComputedStyle(input).display === 'none' : null,
                divText: div?.textContent ?? null,
            };
        });
        expect(closed.divVisible).toBe(true);
        expect(closed.inputHidden).toBe(true);
        expect(closed.divText).toBe('memoA');

        await context.close();
    });

    it('メモを編集して外すと保存され、テーブルが再描画される', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.on('dialog', (dialog) => {
            if (dialog.type() === 'prompt') dialog.accept('before').catch(() => {});
            else dialog.dismiss().catch(() => {});
        });

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await page.check('#clip_with_memo');
        await page.click('#history_clip');
        await waitForCalcxIdle(page);
        await page.click('#history_list');
        await page.waitForTimeout(300);

        await page.click('#clip_modal_table tbody tr:first-child div.clip_memo');
        await page.waitForTimeout(100);
        await page.fill('#clip_modal_table tbody tr:first-child input.clip_memo', 'after');
        await page.click('#clip_modal_table thead');
        await page.waitForTimeout(200);

        const result = await page.evaluate(() => {
            const row = document.querySelector('#clip_modal_table tbody tr');
            const div = row?.querySelector<HTMLElement>('div.clip_memo');
            const input = row?.querySelector<HTMLInputElement>('input.clip_memo');
            return {
                divText: div?.textContent ?? null,
                divVisible: div ? getComputedStyle(div).display !== 'none' : null,
                inputHidden: input ? getComputedStyle(input).display === 'none' : null,
                inputValue: input?.value ?? null,
            };
        });
        expect(result.divText).toBe('after');
        expect(result.divVisible).toBe(true);
        expect(result.inputHidden).toBe(true);
        expect(result.inputValue).toBe('after');

        await context.close();
    });

    it('↑↓×でclip行の並び替え・削除ができる', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await clipTwice(page, 'MemoFirst', 'MemoSecond');
        await page.click('#history_list');
        await page.waitForTimeout(300);

        expect(await readMemoOrder(page)).toEqual(['MemoFirst', 'MemoSecond']);

        // 1行目（MemoFirst・isFirst=true）を1つ下げる
        await page.click('#clip_modal_table tbody tr:nth-child(1) button.down_clip');
        await page.waitForTimeout(200);
        expect(await readMemoOrder(page)).toEqual(['MemoSecond', 'MemoFirst']);

        // 2行目（MemoFirst・現在位置）を1つ上げて元に戻す
        await page.click('#clip_modal_table tbody tr:nth-child(2) button.up_clip');
        await page.waitForTimeout(200);
        expect(await readMemoOrder(page)).toEqual(['MemoFirst', 'MemoSecond']);

        // 1行目（MemoFirst）を削除
        await page.click('#clip_modal_table tbody tr:nth-child(1) button.remove_clip');
        await page.waitForTimeout(200);
        expect(await readMemoOrder(page)).toEqual(['MemoSecond']);

        await context.close();
    });

    it('#history_reset で全クリップが消去される（再clipしても前のデータを引きずらない）', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        let call = 0;
        page.on('dialog', async (dialog) => {
            if (dialog.type() === 'prompt') {
                await dialog.accept(call++ === 0 ? 'ToBeReset' : 'AfterReset').catch(() => {});
            } else {
                await dialog.dismiss().catch(() => {});
            }
        });

        await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
        await page.check('#clip_with_memo');
        await page.click('#history_clip');
        await waitForCalcxIdle(page);

        await page.click('#history_reset');
        await page.waitForTimeout(200);

        await page.click('#history_clip');
        await waitForCalcxIdle(page);
        await page.click('#history_list');
        await page.waitForTimeout(300);

        expect(await readMemoOrder(page)).toEqual(['AfterReset']);

        await context.close();
    });
});

describe('clip履歴パネル 未カバー操作（jQuery撤去前の characterization・セーブURL復元経路）', () => {
    // CSaveController.js#restoreChartDisplay 側は calchistory.js とは別コードパス
    // （意図的な重複）。上のスイートと同じ操作をセーブURL復元後のページに対して行う。
    it('復元後のパネルでも↑↓×・#history_reset が同様に動作する', async () => {
        const context = await browser.newContext();
        const clipPage = await context.newPage();

        await gotoCalcx(clipPage, `${baseUrl}/ro4/m/calcx.html`);
        await clipTwice(clipPage, 'RestoredFirst', 'RestoredSecond');

        await clipPage.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await clipPage.waitForSelector('#OBJID_INPUT_URL_OUT_MIG', { state: 'visible', timeout: 5000 });
        await clipPage.click('#OBJID_BUTTON_URL_OUT_MIG');
        await clipPage.waitForTimeout(300);
        const outputUrl = await clipPage.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        await clipPage.close();
        expect(outputUrl.length).toBeGreaterThan(200);

        const page = await context.newPage();
        const restoreErrors: string[] = [];
        page.on('pageerror', (e) => restoreErrors.push(String(e)));
        page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));

        await gotoCalcx(page, outputUrl);
        await page.click('#history_list');
        await page.waitForTimeout(300);

        expect(await readMemoOrder(page)).toEqual(['RestoredFirst', 'RestoredSecond']);

        await page.click('#clip_modal_table tbody tr:nth-child(1) button.down_clip');
        await page.waitForTimeout(200);
        expect(await readMemoOrder(page)).toEqual(['RestoredSecond', 'RestoredFirst']);

        await page.click('#clip_modal_table tbody tr:nth-child(2) button.up_clip');
        await page.waitForTimeout(200);
        expect(await readMemoOrder(page)).toEqual(['RestoredFirst', 'RestoredSecond']);

        await page.click('#clip_modal_table tbody tr:nth-child(1) button.remove_clip');
        await page.waitForTimeout(200);
        expect(await readMemoOrder(page)).toEqual(['RestoredSecond']);

        await page.click('#clip_modal_close');
        await page.waitForTimeout(200);

        await page.click('#history_reset');
        await page.waitForTimeout(200);
        await page.click('#history_clip');
        await waitForCalcxIdle(page);
        await page.click('#history_list');
        await page.waitForTimeout(300);
        // #clip_with_memo は毎回未チェックへ戻る（パネルHTMLの初期状態）。
        // チェックしていないので memo は空文字のまま clip される。
        expect(await readMemoOrder(page)).toEqual(['']);

        expect(restoreErrors, `復元後の操作中に未捕捉例外: ${restoreErrors.join('\n')}`).toEqual([]);
        await context.close();
    });
});

/**
 * clip履歴パネルのClip（保存）・グラフ点クリック（ロード）操作へのローディング
 * インジケーター配線（2026-09-03 ユーザー要望）。
 * jQuery スピナー時代にはこの2箇所（calchistory.js の新規構築経路）に
 * インジケーター表示が実装されていなかった（CSaveController.js のセーブ復元経路には
 * 元々あったが、非対称だった）。runWithLoadingIndicator() で統一する。
 *
 * document.body の aria-busy 属性の set/remove を Element.prototype レベルでフックし、
 * 呼ばれた事実を記録する（calcx.test.ts の職業変更テストと同じ手法）。
 */
describe('clip履歴パネル ローディングインジケーター配線（新規構築経路）', () => {
    async function hookAriaBusy(page: Page): Promise<void> {
        await page.evaluate(() => {
            const events: string[] = [];
            const origSet = Element.prototype.setAttribute;
            const origRemove = Element.prototype.removeAttribute;
            Element.prototype.setAttribute = function (name: string, value: string) {
                if (this === document.body && name === 'aria-busy') events.push('set');
                return origSet.call(this, name, value);
            };
            Element.prototype.removeAttribute = function (name: string) {
                if (this === document.body && name === 'aria-busy') events.push('remove');
                return origRemove.call(this, name);
            };
            (window as any).__ariaBusyEvents = events;
        });
    }

    /** 表示が1回以上始まり、始まった回数だけ終わるまで待つ。 */
    async function waitForAriaBusyCycle(page: Page): Promise<void> {
        await page.waitForFunction(() => {
            const events = (window as any).__ariaBusyEvents as string[];
            const sets = events.filter((e) => e === 'set').length;
            return sets > 0 && sets === events.filter((e) => e === 'remove').length;
        }, undefined, { timeout: 45000 });
    }

    async function readAriaBusyEvents(page: Page): Promise<string[]> {
        return page.evaluate(() => (window as any).__ariaBusyEvents as string[]);
    }

    it('Clip（#history_clip）でローディングインジケーターの表示/非表示が呼ばれる', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        try {
            await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
            await hookAriaBusy(page);

            await page.click('#history_clip');
            await waitForAriaBusyCycle(page);

            const events = await readAriaBusyEvents(page);
            expect(events.filter((e) => e === 'set').length).toBeGreaterThan(0);
            expect(events.filter((e) => e === 'set').length)
                .toBe(events.filter((e) => e === 'remove').length);
        } finally {
            await context.close();
        }
    });

    // グラフの onClick は当たり判定（データ点をヒットしたか）に関わらず既存挙動で
    // 常に calc()/LoadTomSelect() が走る（ヒットしなかった場合は URL 読み込みだけ
    // スキップする設計）。ただし Chart.js 自体は「chartArea（軸ラベル等のパディングを
    // 除いた実際の描画領域）内のクリックのみ」onClick を発火する（実測で確認:
    // canvas 左上付近 (5,5) は軸パディングに掛かり発火しない）。
    // Playwright の click() はデフォルトで要素の中心をクリックするため、
    // 明示的な position 指定はせず中心（chartArea内に収まる）を使う。
    it('グラフ上のクリック（ロード）でローディングインジケーターの表示/非表示が呼ばれる', async () => {
        const context = await browser.newContext();
        const page = await context.newPage();
        try {
            await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html`);
            // 少なくとも1点あるとより実操作に近い
            await page.click('#history_clip');
            await waitForCalcxIdle(page);

            await hookAriaBusy(page);
            await page.click('#history_graph');
            // Chart.js はクリックを次の描画フレームで処理するため、クリック直後はまだ読込中表示が出ていない
            await waitForAriaBusyCycle(page);

            const events = await readAriaBusyEvents(page);
            expect(events.filter((e) => e === 'set').length).toBeGreaterThan(0);
            expect(events.filter((e) => e === 'set').length)
                .toBe(events.filter((e) => e === 'remove').length);
        } finally {
            await context.close();
        }
    });
});

/**
 * セーブURL復元（CSaveController.js#restoreChartDisplay）を同一ページで複数回行うと
 * document委譲リスナー・パネル用<style>が回収されずに増え続ける実害（B-34）を固定する。
 * 実際に踏める経路は URL入力ボタン（#OBJID_BUTTON_URL_IN_MIG）でチャート入りURLを
 * 繰り返し読み込む操作（初回のページロードによる復元と合わせて複数回蓄積する）。
 */
describe('clip履歴パネル 委譲リスナー/<style>の多重登録（B-34）', () => {
    // calchistory.js の wireDocumentDelegates() が登録する4種のイベント型に絞って数える。
    // document には TomSelect 側（mousedown）等、restore のたびに正当な理由で
    // destroy→再登録が走る既存の委譲リスナーも同居しており、それらは対象外
    // （型を絞らず総数を見るとTomSelect側の churn を誤検出するため）。
    const DELEGATE_EVENT_TYPES = ['click', 'change', 'focusout', 'keydown'];

    async function instrumentDocumentListeners(page: Page): Promise<void> {
        await page.addInitScript((types) => {
            const orig = Document.prototype.addEventListener;
            (window as unknown as { __docAddCalls: string[] }).__docAddCalls = [];
            Document.prototype.addEventListener = function (
                this: Document,
                type: string,
                listener: EventListenerOrEventListenerObject,
                opts?: boolean | AddEventListenerOptions
            ) {
                if (this === document && (types as string[]).includes(type)) {
                    (window as unknown as { __docAddCalls: string[] }).__docAddCalls.push(type);
                }
                return orig.call(this, type, listener, opts as AddEventListenerOptions);
            };
        }, DELEGATE_EVENT_TYPES);
    }

    async function countDocListeners(page: Page): Promise<number> {
        return page.evaluate(() => (window as unknown as { __docAddCalls: string[] }).__docAddCalls.length);
    }

    /** パネルの<style>はidを持たないため、中身の特徴的なセレクタ文字列で数える。 */
    async function countHistoryStyleTags(page: Page): Promise<number> {
        return page.evaluate(
            () =>
                Array.from(document.querySelectorAll('style')).filter((s) =>
                    (s.textContent ?? '').includes('clip_modal_blocker')
                ).length
        );
    }

    it('セーブURLの複数回restoreで委譲リスナー・<style>が多重登録されない', async () => {
        const context = await browser.newContext();

        // 1ページ目: チャート入りURLを作る
        const clipPage = await context.newPage();
        clipPage.on('dialog', async (dialog) => {
            if (dialog.type() === 'prompt') await dialog.accept('leak-check').catch(() => {});
            else await dialog.accept().catch(() => {});
        });
        await gotoCalcx(clipPage, `${baseUrl}/ro4/m/calcx.html`);
        await clipPage.check('#clip_with_memo');
        await clipPage.click('#history_clip');
        await waitForCalcxIdle(clipPage);
        await clipPage.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await clipPage.waitForSelector('#OBJID_INPUT_URL_OUT_MIG', { state: 'visible', timeout: 5000 });
        await clipPage.click('#OBJID_BUTTON_URL_OUT_MIG');
        await clipPage.waitForTimeout(300);
        const outputUrl = await clipPage.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        await clipPage.close();
        expect(outputUrl.length).toBeGreaterThan(200);

        // 2ページ目: 初回ロード（restore #1）+ URL入力ボタンで同じURLをさらに2回ロード（restore #2/#3）
        const page = await context.newPage();
        const pageErrors: string[] = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));
        page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));
        await instrumentDocumentListeners(page);

        await gotoCalcx(page, outputUrl);

        const afterRestore1 = {
            listeners: await countDocListeners(page),
            styles: await countHistoryStyleTags(page),
        };

        await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await page.waitForSelector('#OBJID_INPUT_URL_IN_MIG', { state: 'visible', timeout: 5000 });
        for (let i = 0; i < 2; i++) {
            await page.fill('#OBJID_INPUT_URL_IN_MIG', outputUrl);
            await page.click('#OBJID_BUTTON_URL_IN_MIG');
            await waitForCalcxIdle(page);
        }
        // restore #2/#3 完了

        const afterRestore3 = {
            listeners: await countDocListeners(page),
            styles: await countHistoryStyleTags(page),
        };

        expect(afterRestore3.listeners, 'restore #2/#3 でdocumentレベルの委譲リスナーが増えないこと').toBe(
            afterRestore1.listeners
        );
        expect(afterRestore3.styles, 'restore #2/#3 で<style>が増えないこと').toBe(afterRestore1.styles);

        // パネル要素は常に1個
        const counts = await page.evaluate(() => ({
            clipModal: document.querySelectorAll('#clip_modal').length,
            historyGraph: document.querySelectorAll('#history_graph').length,
            historyButton: document.querySelectorAll('#history_button').length,
        }));
        expect(counts.clipModal).toBe(1);
        expect(counts.historyGraph).toBe(1);
        expect(counts.historyButton).toBe(1);

        // 3回restoreした後でも操作系が機能すること（多重登録の無害化ではなく一本化で保証する）
        await page.click('#history_list');
        await page.waitForTimeout(300);
        expect(await readMemoOrder(page)).toEqual(['leak-check']);

        await page.click('#clip_modal_table tbody tr:first-child div.clip_memo');
        await page.waitForTimeout(100);
        await page.fill('#clip_modal_table tbody tr:first-child input.clip_memo', 'after-leak-check');
        await page.click('#clip_modal_table thead');
        await page.waitForTimeout(200);
        expect(await readMemoOrder(page)).toEqual(['after-leak-check']);

        await page.click('#clip_modal_close');
        await page.waitForTimeout(200);
        await page.click('#history_reset');
        await page.waitForTimeout(200);

        expect(pageErrors, `未捕捉例外: ${pageErrors.join('\n')}`).toEqual([]);
        await context.close();
    });
});
