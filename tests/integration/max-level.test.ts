import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('職別上限を任意で一括設定し、URLに保存する（#915）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const base = page.locator('#OBJID_SELECT_BASE_LEVEL');
        const job = page.locator('#OBJID_SELECT_JOB_LEVEL');
        const auto = page.locator('#OBJID_CHECK_AUTO_BASE_LEVEL');
        const button = page.getByRole('button', { name: 'Base・Jobを上限に設定' });
        expect(await button.count()).toBe(1);
        for (const id of ['5', '68']) {
            await page.selectOption('#OBJID_SELECT_JOB', id);
            await waitForCalcxIdle(page);
            expect(await job.inputValue()).toBe('1');
            await auto.check();
            const baseMax = await base.getAttribute('max');
            const jobMax = await job.getAttribute('max');
            await button.click();
            await waitForCalcxIdle(page);
            expect(await base.inputValue()).toBe(baseMax);
            expect(await job.inputValue()).toBe(jobMax);
            expect(await auto.isChecked()).toBe(false);
            await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
            await page.click('#OBJID_BUTTON_URL_OUT_MIG');
            const url = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
            await gotoCalcx(page, url);
            expect(await base.inputValue()).toBe(baseMax);
            expect(await job.inputValue()).toBe(jobMax);
            expect(await auto.isChecked()).toBe(false);
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
