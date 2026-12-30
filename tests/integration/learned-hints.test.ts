import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('攻撃方法で参照した習得スキル', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '68');
        await waitForCalcxIdle(page);
        const method = page.locator('#ID_ATTACK_METHOD_AREA select').first();
        const choose = async (id: string) => {
            await method.selectOption(id, { force: true });
            await page.click('#OBJID_BUTTON_CALC');
        };
        const toggle = page.locator('#OBJID_SKILL_COLUMN_EXTRACT_CHECKBOX');
        const name = page.locator('[id^="OBJID_TD_LEARNED_SKILL_NAME_"]').filter({ hasText: 'フィドスアニムス' });
        const level = name.locator('xpath=following-sibling::td[1]');
        const highlighted = async () => Promise.all([name, level].map(cell =>
            cell.evaluate(el => el.classList.contains('CSSCLS_LEARNED_SKILL_TARGET'))));

        await choose('1033'); // ニューマティックプロセラ
        await toggle.check();
        expect(await highlighted()).toEqual([true, true]);
        await level.locator('select').selectOption('2');
        await choose('0');
        expect(await highlighted()).toEqual([false, false]);
        expect(await level.locator('select').inputValue()).toBe('2');
        await choose('1033');
        expect(await highlighted()).toEqual([true, true]);
        await toggle.uncheck();
        await toggle.check();
        expect(await highlighted()).toEqual([true, true]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
