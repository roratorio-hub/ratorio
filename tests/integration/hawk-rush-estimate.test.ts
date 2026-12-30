import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('ホークラッシュの発動率は推定ボタンを押した行だけに反映する（#1230）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '69');
        await waitForCalcxIdle(page);
        await page.check('[name="A1_SKILLSW"]');
        await page.selectOption('#A_skill18', '5'); // 自然親和
        await page.fill('#OBJID_SELECT_STATUS_CON', '60');
        await page.locator('#OBJID_SELECT_STATUS_CON').blur();
        await waitForCalcxIdle(page);
        await page.check('#OBJID_EXTRACT_SETTING_AUTO_SPELL');
        const id = page.locator('#OBJID_AS_SKILL_ID_101');
        const prob = page.locator('#OBJID_AS_SKILL_PROB_301');
        const button = page.getByRole('button', { name: '推定値を入力' });
        expect(await button.count()).toBe(0);
        await prob.selectOption('118');
        await id.selectOption('236');
        expect(await prob.inputValue()).toBe('118');
        expect(await button.count()).toBe(1);
        await button.click();
        const con = Number(await page.inputValue('#OBJID_SELECT_STATUS_CON'))
            + Number((await page.innerText('#OBJID_SPAN_STATUS_BONUS_CON')).replace(/[^0-9-]/g, ''));
        expect(con).toBeGreaterThanOrEqual(60);
        expect(await prob.locator('option:checked').innerText()).toBe(Math.round(6 + con / 2) + '%');
        expect(await page.inputValue('#OBJID_AS_SKILL_PROB_300')).toBe('0');
        await page.check('#OBJID_SKILL_COLUMN_EXTRACT_CHECKBOX');
        await page.selectOption('#OBJID_SELECT_LEARNED_SKILL_LEVEL_58', '3');
        await page.selectOption('#A_skill18', '0');
        await waitForCalcxIdle(page);
        await button.click();
        expect(await prob.locator('option:checked').innerText()).toBe(Math.round(4 + con * 1.3 / 3) + '%');
        await prob.selectOption('118');
        await page.click('#OBJID_BUTTON_CALC');
        expect(await prob.inputValue()).toBe('118');
        await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await page.click('#OBJID_BUTTON_URL_OUT_MIG');
        const url = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        await gotoCalcx(page, url);
        await page.check('#OBJID_EXTRACT_SETTING_AUTO_SPELL');
        expect(await button.count()).toBe(1);
        expect(await prob.inputValue()).toBe('118');
        await id.selectOption('0');
        expect(await button.count()).toBe(0);
        await id.selectOption('236');
        await page.locator('input[value="簡易設定"]').first().click();
        expect(await button.count()).toBe(0);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
