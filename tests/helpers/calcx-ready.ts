/**
 * calcx.html の読み込み完了・操作完了を待つ共通ヘルパー。
 *
 * 起動処理は stallcalc-shell.js の OnDomReady コールバック（setTimeout 経由で呼ばれ、
 * 中で zstd の初期化を await する）で走るため、`load` や `networkidle` が済んでも
 * 終わっていないことがある。`networkidle` は「500ms 通信が無い」ことしか見ないので、
 * モジュールの評価前に成立することもある。固定時間ではなく、起動処理が作る DOM を待つ。
 *
 * ⚠️ `page.waitForFunction` に async 関数を渡さないこと。Playwright は述語の戻り値を
 * await せずに真偽判定するため、返る Promise が常に truthy になり、条件が false でも
 * 待たずに通過する。オプションは第3引数（第2引数は述語へ渡す値）。
 */
import type { Page, Request } from 'playwright';

const WAIT_TIMEOUT_MS = 45000;

/**
 * 起動処理の完了を待つ。完了後は engine の全モジュールが評価済みで、
 * `_ratorioReg` の登録関数・各ブリッジ・イベント配線がそろっている。
 *
 * - BATTLE_RESULT_BASIC の子要素: 起動処理内の初回計算が描画した。起動処理は zstd の await より後が
 *   すべて同期なので、外から描画が見えた時点で URL 読込まで含めて終わっている
 * - #history_graph: calchistory.js が別の OnDomReady で作る DPS 履歴パネル
 * - aria-busy なし: 読込中表示（runWithLoadingIndicator）が出ていない
 */
export async function waitForCalcxReady(page: Page): Promise<void> {
    await page.waitForFunction(
        () => (document.getElementById('BATTLE_RESULT_BASIC')?.childElementCount ?? 0) > 0
            && document.getElementById('history_graph') !== null
            && !document.body.hasAttribute('aria-busy'),
        undefined,
        { timeout: WAIT_TIMEOUT_MS },
    );
}

/**
 * calcx.html を開き、起動処理の完了まで待つ。待ちきれないときは、未捕捉例外と
 * 取得に失敗した通信も併せて報告する（モジュールの取得失敗は例外にならないため）。
 */
export async function gotoCalcx(page: Page, url: string): Promise<void> {
    const problems: string[] = [];
    const onPageError = (e: Error) => problems.push(`未捕捉例外: ${e.message}`);
    const onRequestFailed = (r: Request) => problems.push(`取得失敗: ${r.url().split('?')[0]} ${r.failure()?.errorText}`);
    page.on('pageerror', onPageError);
    page.on('requestfailed', onRequestFailed);
    try {
        await page.goto(url, { waitUntil: 'load', timeout: 60000 });
        await waitForCalcxReady(page);
    } catch (e) {
        throw new Error([`calcx の起動完了を待てませんでした: ${(e as Error).message}`, ...problems].join('\n'));
    } finally {
        page.off('pageerror', onPageError);
        page.off('requestfailed', onRequestFailed);
    }
}

/**
 * 重い操作（URL入力・セーブデータロード・clip など）の完了を待つ。操作の直後に呼ぶ。
 * これらは runWithLoadingIndicator（requestAnimationFrame 2回の後に本処理）で走るため、
 * click が返った時点では本処理が始まっていない。開始時に body へ aria-busy が同期的に付き、
 * 終了時に外れる。同期で終わる操作ではすぐに返る。
 */
export async function waitForCalcxIdle(page: Page): Promise<void> {
    await page.waitForFunction(
        () => !document.body.hasAttribute('aria-busy'),
        undefined,
        { timeout: WAIT_TIMEOUT_MS },
    );
}
