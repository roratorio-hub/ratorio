/**
 * integration テスト用のブラウザ起動。外部CDNの応答を1回だけ取得して使い回す。
 *
 * calcx.html は Chart.js を CDN から静的 import している（engine/ui/calchistory.js）。
 * この取得が1回でも失敗するとモジュールグラフ全体が評価されず、計算機は起動しない
 * （例外も出ない）。テストは新しいコンテキストで何百回もページを開くため、
 * そのまま CDN へ取りに行くと一部が接続断（ERR_CONNECTION_CLOSED）で失敗する。
 */
import { chromium, type Browser, type Route } from 'playwright';

const CDN_URL = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//;
const DOWNLOAD_ATTEMPTS = 5;

type CdnResponse = { headers: Record<string, string>; body: Buffer };

// テストファイル（vitest のワーカー）ごとのキャッシュ
const cache = new Map<string, Promise<CdnResponse>>();

async function download(url: string): Promise<CdnResponse> {
    for (let attempt = 1; ; attempt++) {
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const headers = Object.fromEntries(res.headers);
            // fetch は展開後の本文を返すので、圧縮方式と長さは引き継がない
            delete headers['content-encoding'];
            delete headers['content-length'];
            return { headers, body: Buffer.from(await res.arrayBuffer()) };
        } catch (e) {
            if (attempt >= DOWNLOAD_ATTEMPTS) throw new Error(`CDN から取得できません: ${url}（${e}）`);
            await new Promise((resolve) => setTimeout(resolve, attempt * 500)); // 再試行の間隔
        }
    }
}

function cachedDownload(url: string): Promise<CdnResponse> {
    let entry = cache.get(url);
    if (!entry) {
        entry = download(url);
        cache.set(url, entry);
        entry.catch(() => cache.delete(url));
    }
    return entry;
}

async function serveCdn(route: Route): Promise<void> {
    let response: CdnResponse;
    try {
        response = await cachedDownload(route.request().url());
    } catch (e) {
        console.warn(String(e));
        await route.abort().catch(() => {});
        return;
    }
    // ページを閉じた後の応答は失敗するが、テストには影響しない
    await route.fulfill({ status: 200, ...response }).catch(() => {});
}

/** headless の Chromium を起動する。作る全コンテキスト（newPage 経由を含む）で CDN はキャッシュから返る。 */
export async function launchBrowser(): Promise<Browser> {
    const browser = await chromium.launch({ headless: true });
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (options) => {
        const context = await newContext(options);
        await context.route(CDN_URL, serveCdn);
        return context;
    };
    return browser;
}
