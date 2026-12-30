/**
 * pages/ 各ページの起動統合テスト
 *
 * 対象: itemlist.html, petlist.html, monsterlist.html, exp.html, jobb.html, element.html, size.html
 * 目的: ESM 移行によって window グローバルが壊れていないかを検出する。
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { type Browser } from 'playwright';
import { launchBrowser } from '../helpers/browser.js';
import { createServer, type Server } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '../..');

const CONTENT_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js':   'text/javascript; charset=utf-8',
    '.mjs':  'text/javascript; charset=utf-8',
    '.css':  'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
};

function createStaticServer(root: string): Server {
    return createServer((req, res) => {
        const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
        const safe = normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
        const filePath = join(root, safe);
        if (!filePath.startsWith(root) || !existsSync(filePath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end(`Not found: ${urlPath}`);
            return;
        }
        const ext = extname(filePath).toLowerCase();
        const contentType = CONTENT_TYPES[ext] ?? 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType });
        createReadStream(filePath).pipe(res);
    });
}

const SUPPRESSED_ERROR_PATTERNS: RegExp[] = [
    // jQuery CDN の読み込み失敗は対象外
    /Failed to load resource/i,
];

function isSuppressed(message: string): boolean {
    return SUPPRESSED_ERROR_PATTERNS.some((re) => re.test(message));
}

let server: Server;
let browser: Browser;
let baseUrl: string;

beforeAll(async () => {
    server = createStaticServer(PROJECT_ROOT);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    const port = typeof addr === 'object' && addr !== null ? addr.port : 0;
    baseUrl = `http://127.0.0.1:${port}`;
    browser = await launchBrowser();
});

afterAll(async () => {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
        server?.close((err) => (err ? reject(err) : resolve()))
    );
});

const PAGES = [
    'pages/itemlist.html',
    'pages/petlist.html',
    'pages/monsterlist.html',
    'pages/exp.html',
    'pages/jobb.html',
    'pages/element.html',
    'pages/size.html',
];

it('属性表の次のメニューからサイズ補正表を開き、全武器の基本倍率を確認できる', async () => {
    const pg = await browser.newPage();
    try {
        await pg.goto(baseUrl + '/pages/element.html');
        const link = pg.locator('.menu-item:has(a[href$="/pages/element.html"]) + .menu-item a');
        expect(await link.textContent()).toBe('サイズ補正表');
        await link.click();
        await pg.waitForURL(baseUrl + '/pages/size.html');
        const rows = pg.locator('#size-rates tr');
        const data = await rows.evaluateAll(list => list.map(row =>
            Array.from(row.children, cell => cell.textContent)));
        expect(data).toHaveLength(23);
        expect(new Set(data.map(row => row[0])).size).toBe(23);
        expect(data).toContainEqual(['短剣', '100%', '75%', '50%']);
        expect(data).toContainEqual(['両手槍', '75%', '75%', '100%']);
        expect(data).toContainEqual(['両手杖', '100%', '100%', '100%']);
        for (const width of [1280, 360]) {
            await pg.setViewportSize({ width, height: 800 });
            expect(await pg.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        }
    } finally {
        await pg.close();
    }
});

describe('pages/ ページ起動テスト', () => {
    for (const page of PAGES) {
        it(`${page} — 未捕捉 JS 例外が発生しない`, async () => {
            const context = await browser.newContext();
            const pg = await context.newPage();

            const pageErrors: string[] = [];

            pg.on('pageerror', (err) => {
                if (!isSuppressed(err.message)) {
                    pageErrors.push(`[pageerror] ${err.message}`);
                }
            });

            await pg.addInitScript(() => {
                (window as any).__pendingRejections = [];
                window.addEventListener('unhandledrejection', (event) => {
                    const msg = (event.reason as any)?.message ?? String(event.reason);
                    (window as any).__pendingRejections.push(msg);
                });
            });

            await pg.goto(`${baseUrl}/${page}`, {
                waitUntil: 'networkidle',
                timeout: 60000,
            });

            await pg.waitForTimeout(500);

            const rejections: string[] = await pg.evaluate(
                () => (window as any).__pendingRejections ?? []
            );
            for (const msg of rejections) {
                if (!isSuppressed(msg)) {
                    pageErrors.push(`[unhandledrejection] ${msg}`);
                }
            }

            await context.close();

            expect(
                pageErrors,
                `${page} — ${pageErrors.length} 件の未捕捉 JS 例外:\n` +
                    pageErrors.join('\n')
            ).toHaveLength(0);
        });
    }
});

// itemlist のパッケージ選択変更（OnChangePackageRestrict）で未捕捉 JS 例外が出ないことを確認する。
// 起動テストはパッケージ select を操作しないため、inline onchange の eventsetup 化漏れ
// （OnChangePackageRestrict の bare 参照）を検出できなかった。
describe('pages/itemlist.html 操作テスト', () => {
    it('パッケージ選択変更で未捕捉 JS 例外が発生しない', async () => {
        const context = await browser.newContext();
        const pg = await context.newPage();
        const pageErrors: string[] = [];
        pg.on('pageerror', (err) => {
            if (!isSuppressed(err.message)) pageErrors.push(`[pageerror] ${err.message}`);
        });
        await pg.addInitScript(() => {
            (window as any).__pendingRejections = [];
            window.addEventListener('unhandledrejection', (event) => {
                const msg = (event.reason as any)?.message ?? String(event.reason);
                (window as any).__pendingRejections.push(msg);
            });
        });
        await pg.goto(`${baseUrl}/pages/itemlist.html`, { waitUntil: 'networkidle', timeout: 60000 });
        await pg.waitForTimeout(500);

        const exercised = await pg.evaluate(() => {
            const sel = document.getElementById('OBJID_SELECT_PACKAGE') as HTMLSelectElement | null;
            if (!sel) return false;
            if (sel.options.length > 1) sel.selectedIndex = 1;
            sel.dispatchEvent(new Event('change', { bubbles: true }));  // → OnChangePackageRestrict
            return true;
        });
        await pg.waitForTimeout(300);

        const rejections: string[] = await pg.evaluate(() => (window as any).__pendingRejections ?? []);
        for (const msg of rejections) {
            if (!isSuppressed(msg)) pageErrors.push(`[unhandledrejection] ${msg}`);
        }
        await context.close();

        expect(exercised, 'OBJID_SELECT_PACKAGE が見つからず検証できなかった').toBe(true);
        expect(
            pageErrors,
            `パッケージ選択変更中に未捕捉 JS 例外が ${pageErrors.length} 件発生しました:\n${pageErrors.join('\n')}`
        ).toHaveLength(0);
    });
});
