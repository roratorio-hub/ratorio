import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('死霊浄化の城隍堂と暖かい風を個別に設定・保存できる', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '80');
        await waitForCalcxIdle(page);
        await page.fill('#OBJID_SELECT_STATUS_INT', '130');
        await page.locator('#OBJID_SELECT_STATUS_INT').blur();
        await waitForCalcxIdle(page);
        await page.check('[name="A1_SKILLSW"]');
        const se = page.locator('[id^="P_Skill"]').filter({ hasText: 'ソウルエナジーの個数' });
        const index = (await se.getAttribute('id'))!.slice('P_Skill'.length);
        await page.selectOption('#A_skill' + index, '5');
        const selects = page.locator('#ID_ATTACK_METHOD_AREA select');
        await selects.first().selectOption('1196', { force: true });
        await selects.nth(1).selectOption('5', { force: true });
        await selects.nth(2).selectOption('4', { force: true });
        expect(await selects.nth(3).inputValue()).toBe('0');
        const damage = async () => {
            await page.click('#OBJID_BUTTON_CALC');
            const text = await page.innerText('#BATTLE_RESULT_DAMAGE');
            const match = text.match(/平均\s+(\d+) × 5 hits\s+(\d+)/);
            expect(match, text).toBeTruthy();
            const total = Number(match![2]);
            expect(total).toBeGreaterThan(0);
            expect(total).toBe(Number(match![1]) * 5);
            return total;
        };
        const normal = await damage();
        await selects.nth(3).selectOption('1', { force: true });
        const enhanced = await damage();
        expect(enhanced).toBeGreaterThan(normal);
        await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await page.click('#OBJID_BUTTON_URL_OUT_MIG');
        await gotoCalcx(page, await page.inputValue('#OBJID_INPUT_URL_OUT_MIG'));
        expect(await selects.nth(2).inputValue()).toBe('4');
        expect(await selects.nth(3).inputValue()).toBe('1');
        expect(await damage()).toBe(enhanced);
        await selects.first().selectOption('1195', { force: true });
        expect(await page.innerText('#ID_ATTACK_METHOD_AREA')).not.toContain('城隍堂');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
