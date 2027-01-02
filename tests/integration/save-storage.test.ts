import { afterAll, beforeAll, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

let server: Awaited<ReturnType<typeof startStaticServer>>['server'];
let browser: Browser;
let url: string;

beforeAll(async () => {
    const site = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    server = site.server;
    url = `${site.baseUrl}/ro4/m/calcx.html`;
    browser = await launchBrowser();
});

afterAll(async () => {
    await browser?.close();
    await closeServer(server);
});

async function openSlots(page: Page) {
    await gotoCalcx(page, url);
    await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
    await page.uncheck('#OBJID_SWITCH_CONFIRM_DIALOG');
}

async function save(page: Page, slot: number, name: string) {
    await page.selectOption('#OBJID_SELECT_SAVE_DATA_MIG', String(slot));
    await page.fill('#OBJID_INPUT_SAVE_NAME_MIG', name);
    await page.click('#OBJID_BUTTON_SAVE_SAVE_DATA_MIG');
}

async function load(page: Page, slot: number) {
    await page.selectOption('#OBJID_SELECT_SAVE_DATA_MIG', String(slot));
    await page.click('#OBJID_BUTTON_LOAD_SAVE_DATA_MIG');
    await waitForCalcxIdle(page);
    return page.inputValue('#OBJID_INPUT_SAVE_NAME_MIG');
}

it('後から保存したタブが他の枠を消さず、同じ枠への古い画面からの上書き・削除も防ぐ', async () => {
    const context = await browser.newContext();
    try {
        const first = await context.newPage();
        const second = await context.newPage();
        const errors: string[] = [];
        second.on('dialog', dialog => {
            errors.push(dialog.message());
            return dialog.dismiss();
        });
        await openSlots(first);
        await openSlots(second);
        const name = '𠮷野🏹'.repeat(14);
        await save(first, 0, name);
        await save(second, 499, '末尾');
        await save(second, 0, '競合');
        await second.click('#OBJID_BUTTON_DELETE_SAVE_DATA_MIG');
        expect(errors).toHaveLength(2);
        await openSlots(second);
        expect(await load(second, 0)).toBe(Array.from(name).slice(0, 40).join(''));
        expect(await load(second, 499)).toBe('末尾');
    } finally {
        await context.close();
    }
});

it('容量不足でも既存枠を読み出せて、書き込み失敗時は画面と保存内容を維持する', async () => {
    const page = await browser.newPage();
    try {
        const alerts: string[] = [];
        page.on('dialog', dialog => {
            alerts.push(dialog.message());
            return dialog.dismiss();
        });
        await openSlots(page);
        await save(page, 0, '元の名前');
        const original = await page.evaluate(() => localStorage.getItem('RRTCD'));
        expect(original).toBeTruthy();
        await page.addInitScript(() => {
            Storage.prototype.setItem = () => { throw new DOMException('容量不足', 'QuotaExceededError'); };
        });
        await openSlots(page);
        await save(page, 0, '変更後');
        expect(await load(page, 0)).toBe('元の名前');
        await page.click('#OBJID_BUTTON_DELETE_SAVE_DATA_MIG');
        expect(await load(page, 0)).toBe('元の名前');
        expect(alerts).toHaveLength(2);
        expect(await page.evaluate(() => localStorage.getItem('RRTCD'))).toBe(original);
    } finally {
        await page.close();
    }
});

it('バグ報告用URLから元のクエリとフラグメントを外し、名前とコピー失敗をそのまま表示する', async () => {
    const page = await browser.newPage();
    try {
        await openSlots(page);
        const name = '装備 <b>1</b> & 2';
        await save(page, 0, name);
        const query = await page.evaluate(() => {
            history.replaceState(null, '', '?previous#old');
            Object.defineProperty(navigator, 'clipboard', {
                value: { writeText: async () => { throw new Error('コピー不可'); } },
            });
            return localStorage.getItem('RRTCD')!.split(';')[0].split(',')[1];
        });
        await page.click('#OBJID_BUTTON_DEBUG_SAVE_DATA_MIG');
        const title = page.getByRole('heading', { name: /コピーできませんでした/ });
        await title.waitFor();
        const body = await title.locator('..').textContent();
        expect(body).toContain(name);
        expect(body).toContain(url + '?' + query);
        expect(body).not.toContain('previous');
    } finally {
        await page.close();
    }
});

it('末尾の空き枠だけを省き、従来の500枠からの更新と全件削除にも対応する', async () => {
    const page = await browser.newPage();
    const records = () => page.evaluate(() => localStorage.getItem('RRTCD')!.split(';'));
    try {
        await openSlots(page);
        await page.evaluate(() => localStorage.setItem('RRTCD', Array(500).fill(',').join(';')));
        await save(page, 2, '三番目');
        const short = await records();
        expect(short).toEqual([',', ',', expect.stringContaining(',dx')]);
        await save(page, 499, '末尾');
        expect(await records()).toHaveLength(500);
        await page.click('#OBJID_BUTTON_DELETE_SAVE_DATA_MIG');
        expect(await records()).toEqual(short);
        await openSlots(page);
        expect(await load(page, 2)).toBe('三番目');
        await page.click('#OBJID_BUTTON_DELETE_SAVE_DATA_MIG');
        expect(await records()).toEqual([',']);
    } finally {
        await page.close();
    }
});

async function importBackup(page: Page, text: string, accept: boolean) {
    const chooser = page.waitForEvent('filechooser');
    await page.click('#OBJID_BUTTON_IMPORT_ALL_DATA_MIG');
    const dialog = page.waitForEvent('dialog');
    await (await chooser).setFiles({ name: 'ratoriohub.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
    const prompt = await dialog;
    if (accept) await prompt.accept();
    else await prompt.dismiss();
    return prompt.type();
}

it('不完全なバックアップでは上書きせず、CRLF の正常なバックアップは確認して復元する', async () => {
    const page = await browser.newPage();
    try {
        await openSlots(page);
        await save(page, 0, '退避');
        const text = await page.evaluate(() => localStorage.getItem('RRTCD'));
        expect(text).toBeTruthy();
        const header = '#ratoriohub-savedata#\r\n';
        await save(page, 0, '変更後');
        const before = await page.evaluate(() => localStorage.getItem('RRTCD'));
        for (const data of ['', 'abcd,', 'abcd,dx_', '不正な形式', text + '\n余分な行']) {
            expect(await importBackup(page, header + data, false)).toBe('alert');
        }
        expect(await importBackup(page, header + text, false)).toBe('confirm');
        expect(await page.evaluate(() => localStorage.getItem('RRTCD'))).toBe(before);
        const reload = page.waitForEvent('load');
        expect(await importBackup(page, header + text, true)).toBe('confirm');
        await reload;
        expect(await page.evaluate(() => localStorage.getItem('RRTCD'))).toBe(text);
    } finally {
        await page.close();
    }
});
