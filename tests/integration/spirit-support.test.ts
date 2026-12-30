import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

it('四次職支援欄から対象職だけ三霊一体の既存設定へ移動できる (#368)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const url = baseUrl + '/ro4/m/calcx.html';
        const save = () => page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            return (await load('/engine/savedata/CSaveController.js')).CSaveController.encodeToURL();
        });
        const toggle = page.locator('#OBJID_TD_CHARA_CONF_YOZI input[type=checkbox]').first();
        const button = page.getByRole('button', { name: /三霊一体/ });
        await gotoCalcx(page, url);
        await page.selectOption('#OBJID_SELECT_JOB', '85');
        await waitForCalcxIdle(page);
        await toggle.check();
        await button.click({ timeout: 4000 });
        const id = await page.evaluate(() => document.activeElement?.id ?? '');
        expect(id).toMatch(/^A_skill\d+$/);
        expect(await page.textContent('#' + id.replace('A_skill', 'P_Skill'))).toContain('三霊一体');
        await page.selectOption('#' + id, '3', { timeout: 4000 });
        await waitForCalcxIdle(page);
        await button.click();
        expect(await page.inputValue('#' + id)).toBe('3');
        const saved = await save();
        await gotoCalcx(page, url + '?' + saved);
        await toggle.check();
        await button.click();
        expect(await page.inputValue('#' + id)).toBe('3');
        await page.selectOption('#OBJID_SELECT_JOB', '1');
        await waitForCalcxIdle(page);
        await toggle.check();
        expect(await button.count()).toBe(0);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
