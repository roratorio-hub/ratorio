import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';
import { CSaveDataUnitMobConfInput } from '../../engine/savedata/CSaveDataUnitMobConfInput.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
let server: Awaited<ReturnType<typeof startStaticServer>>['server'];
let url: string;
let browser: Browser;

beforeAll(async () => {
    const site = await startStaticServer(root);
    server = site.server;
    url = `${site.baseUrl}/ro4/m/calcx.html`;
    browser = await launchBrowser();
});

afterAll(async () => {
    await browser?.close();
    await closeServer(server);
});

async function openInput(page: Page) {
    const area = page.locator('#OBJID_TD_MOB_CONF_INPUT_NEW');
    await area.locator('input[id$="_SWITCH"]').click();
    return {
        slot: area.locator('select[id$="_ID_0"]'),
        hp: area.locator('input[id$="_ID_4"]'),
        def: area.locator('input[id$="_ID_14"]'),
        mdef: area.locator('input[id$="_ID_15"]'),
        res: area.locator('input[id$="_ID_23"]'),
        mres: area.locator('input[id$="_ID_24"]'),
    };
}

async function outputUrl(page: Page) {
    await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
    await page.click('#OBJID_BUTTON_URL_OUT_MIG');
    return page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
}

describe('モンスター手入力の保存（#824）', () => {
    it('初期値1の欄を0にしただけでも保存し、未変更の欄は1のままにする', async () => {
        const page = await browser.newPage();
        try {
            await gotoCalcx(page, url);
            const input = await openInput(page);
            await input.slot.selectOption('1');
            await input.hp.fill('0');
            await input.def.fill('0');
            await input.def.blur();
            const saved = await outputUrl(page);
            await gotoCalcx(page, saved);
            const loaded = await openInput(page);
            expect(await loaded.hp.inputValue()).toBe('0');
            expect(await loaded.def.inputValue()).toBe('0');
            expect(await loaded.mdef.inputValue()).toBe('1');
            expect(await outputUrl(page)).toBe(saved);
        } finally {
            await page.close();
        }
    });

    it('旧形式からの移行で補われた経験値0は手入力とみなさない', () => {
        // CSaveDataUnitParse.translateFromOldFormat と同じ並びで BaseExp と JobExp に0を補う。
        const old = new CSaveDataUnitMobConfInput();
        const [text] = old.convertFromOldFormat('', 0, 0, 0xffff_ffffn,
            ...Array(13).fill(1), 0, 0, 0, 1, 0, 0, 0, ...Array(12).fill(0));
        const loaded = new CSaveDataUnitMobConfInput();
        loaded.parse(text, 0);
        loaded.doCompaction();
        expect(loaded.isEmptyUnit()).toBe(true);
    });

    it('RES・MRES だけを変更しても、セーブURLから自動読込欄に復元される', async () => {
        const page = await browser.newPage();
        try {
            await gotoCalcx(page, url);
            const input = await openInput(page);
            await input.slot.selectOption('1');
            await input.res.fill('456');
            await input.mres.fill('16383');
            await input.mres.blur();
            const saved = await outputUrl(page);

            // 以前の入力値が残るだけでは成功しないようページを開き直す。
            await gotoCalcx(page, saved);
            const loaded = await openInput(page);
            expect(await loaded.slot.inputValue()).toBe('0');
            expect([await loaded.res.inputValue(), await loaded.mres.inputValue()]).toEqual(['456', '16383']);
            expect(await outputUrl(page)).toBe(saved);
        } finally {
            await page.close();
        }
    });

    it('セーブ枠でも既存項目と MRES を保ち、14ビットを超えた RES だけは従来どおり保存しない', async () => {
        const page = await browser.newPage();
        try {
            await gotoCalcx(page, url);
            const input = await openInput(page);
            await input.slot.selectOption('1');
            await input.hp.fill('9876543210');
            await input.res.fill('16385');
            await input.mres.fill('789');
            await input.mres.blur();
            await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
            await page.uncheck('#OBJID_SWITCH_CONFIRM_DIALOG');
            await page.click('#OBJID_BUTTON_SAVE_SAVE_DATA_MIG');
            expect(await input.res.inputValue()).toBe('16385');

            await input.slot.selectOption('2');
            await page.click('#OBJID_BUTTON_LOAD_SAVE_DATA_MIG');
            await waitForCalcxIdle(page);
            expect(await input.slot.inputValue()).toBe('0');
            expect(await input.hp.inputValue()).toBe('9876543210');
            expect(await input.res.inputValue()).toBe('0');
            expect(await input.mres.inputValue()).toBe('789');
        } finally {
            await page.close();
        }
    });
});
