import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('装備とカードを先頭に固定し、再読込・検索・固定解除でも候補を保持する（#1216）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        const url = baseUrl + '/ro4/m/calcx.html';
        await gotoCalcx(page, url);
        const cases = [
            ['OBJID_ACCESSORY_1', '3146', '鍛冶師の手甲', '魔術師のグローブ'],
            ['OBJID_HEAD_TOP_CARD_1', '2340', '封印されたヴェスパー', 'ディエン'],
        ];
        for (const [id, value, name, other] of cases) {
            const select = page.locator('#' + id);
            const wrapper = page.locator('#' + id + ' + .ts-wrapper');
            const control = wrapper.locator('.ts-control');
            const options = wrapper.locator('.option');
            const button = wrapper.locator('.ts-pin');
            await control.click();
            await options.filter({ hasText: name }).first().click();
            await waitForCalcxIdle(page);
            await control.click();
            const original = await options.allTextContents();
            expect(original[0]).not.toContain(name);
            expect(await button.count()).toBe(1);
            await button.click();
            expect(await options.first().innerText()).toContain(name);
            expect(await select.inputValue()).toBe(value);
            expect((await options.allTextContents()).sort()).toEqual([...original].sort());
            await wrapper.locator('.dropdown-input').fill(other);
            await expect.poll(() => options.filter({ hasText: name }).count()).toBe(0);
            await page.keyboard.press('Escape');
            await gotoCalcx(page, url);
            await control.click();
            expect(await options.first().innerText()).toContain(name);
            await options.first().click();
            await waitForCalcxIdle(page);
            expect(await select.inputValue()).toBe(value);
            await control.click();
            expect(await button.getAttribute('aria-pressed')).toBe('true');
            await page.keyboard.press('Alt+p');
            expect(await options.allTextContents()).toEqual(original);
            await page.keyboard.press('Escape');
        }
        await page.evaluate(() => {
            const write = Storage.prototype.setItem;
            Storage.prototype.setItem = function (key, value) {
                if (key === 'ratorio.pinnedCards') throw new DOMException('quota', 'QuotaExceededError');
                write.call(this, key, value);
            };
        });
        const cards = page.locator('#OBJID_HEAD_TOP_CARD_1 + .ts-wrapper');
        await cards.locator('.ts-control').click();
        await cards.locator('.ts-pin').click();
        expect(await cards.locator('.ts-pin').innerText()).toContain('保存できません');
        expect(await cards.locator('.ts-pinned').count()).toBe(0);
        await cards.locator('.option').first().click();
        await waitForCalcxIdle(page);
        expect(await page.inputValue('#OBJID_HEAD_TOP_CARD_1')).toBe('0');
        await page.locator('#OBJID_SELECT_JOB + .ts-wrapper .ts-control').click();
        expect(await page.locator('#OBJID_SELECT_JOB + .ts-wrapper .ts-pin').count()).toBe(0);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
