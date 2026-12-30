import { fileURLToPath } from 'node:url';
import type { Browser } from 'playwright';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, evalObjidSnapshot, startStaticServer } from '../helpers/objid-snapshot.js';

let server: Awaited<ReturnType<typeof startStaticServer>>['server'];
let url: string;
let browser: Browser;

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

it('アビスチェイサーの攻撃方法を「盗作」で絞り込み、選択したスキルで計算する（#676）', async () => {
    const page = await browser.newPage();
    try {
        await gotoCalcx(page, url);
        await page.selectOption('#OBJID_SELECT_JOB', '73');
        await waitForCalcxIdle(page);

        const area = page.locator('#ID_ATTACK_METHOD_AREA');
        const method = area.locator('#ID_ATTACK_METHOD');
        const control = area.getByRole('combobox', { name: '攻撃方法', exact: true });
        const options = area.locator('.ts-dropdown .option');
        const names = await method.locator('option').allTextContents();
        expect(names.length).toBeGreaterThan(100);
        await control.click();
        expect((await options.allTextContents()).sort()).toEqual(names.sort());
        await area.getByLabel('攻撃方法を検索').fill('盗作');
        await expect.poll(() => options.filter({ hasNotText: '盗作' }).count()).toBe(0);
        await options.filter({ hasText: 'ウォーターボール(盗作用Ex)' }).click();
        expect(await control.textContent()).toBe('ウォーターボール(盗作用Ex)');
        expect(await method.inputValue()).toBe('320');
        await area.locator('select').nth(1).selectOption('3');
        await page.click('#OBJID_BUTTON_CALC');
        expect(await page.textContent('#BATTLE_RESULT_DAMAGE')).toContain('ウォーターボール');
    } finally {
        await page.close();
    }
}, 120000);

it('レベル変更・URL復元・転職後も攻撃方法の候補と表示を同期する', async () => {
    const page = await browser.newPage();
    try {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await gotoCalcx(page, url);
        await page.selectOption('#OBJID_SELECT_JOB', '1'); // ソードマン
        await waitForCalcxIdle(page);

        const area = page.locator('#ID_ATTACK_METHOD_AREA');
        const method = area.locator('#ID_ATTACK_METHOD');
        const control = area.getByRole('combobox', { name: '攻撃方法', exact: true });
        const options = area.locator('.ts-dropdown .option');
        const level = area.locator('select').nth(1);
        await control.click();
        const search = area.getByLabel('攻撃方法を検索');
        await search.fill('バッ');
        await expect.poll(() => options.allTextContents()).toEqual(['バッシュ']);
        await search.press('Enter');
        expect(await control.textContent()).toBe('バッシュ');
        expect(await method.inputValue()).toBe('6');

        // 連続操作でフォーカスと候補順が保たれることも確認する。
        await control.focus();
        await page.keyboard.press('ArrowDown');
        expect(await control.textContent()).toBe('マグナムブレイク');
        await page.keyboard.press('ArrowUp');
        expect(await control.textContent()).toBe('バッシュ');
        await level.selectOption('3');
        expect(await area.locator('.ts-wrapper').count()).toBe(1);
        expect((await evalObjidSnapshot(page)).OBJID_TD_ATTACK_METHOD_ROOT).toBe('通常攻撃バッシュマグナムブレイク12345678910');

        await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await page.click('#OBJID_BUTTON_URL_OUT_MIG');
        await gotoCalcx(page, await page.inputValue('#OBJID_INPUT_URL_OUT_MIG'));
        expect(await control.textContent()).toBe('バッシュ');
        expect(await method.inputValue()).toBe('6');
        expect(await level.inputValue()).toBe('3');

        await page.selectOption('#OBJID_SELECT_JOB', '0'); // ノービス
        await waitForCalcxIdle(page);
        expect(await control.textContent()).toBe('通常攻撃');
        await control.click();
        expect(await options.allTextContents()).toEqual(['通常攻撃']);
        expect(errors).toEqual([]);
    } finally {
        await page.close();
    }
}, 120000);
