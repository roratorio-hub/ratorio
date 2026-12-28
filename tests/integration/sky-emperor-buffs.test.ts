import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('天帝の固有自己支援の配置と旧セーブ位置（#714）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '79');
        await waitForCalcxIdle(page);
        const open = () => page.check('[name="A1_SKILLSW"]');
        await open();
        expect(await page.locator('#A_skill3').isVisible()).toBe(false);
        expect(await page.locator('#A_skill4').isVisible()).toBe(false);
        const groups = [
            ['怒り', [5, 6, 7]],
            ['祝福', [11, 12, 13]],
            ['光', [19, 21, 23]],
        ] as const;
        for (const [name, indices] of groups) {
            const row = page.locator('#ID_PASS_SKILL tr').filter({ hasText: name });
            expect(await row.count()).toBe(1);
            for (const [i, index] of indices.entries()) {
                const select = row.locator('#A_skill' + index);
                expect(await select.getAttribute('aria-label')).toBe(['太陽', '月', '星'][i] + 'の' + name);
                await select.selectOption(String(i + 1));
            }
        }
        await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await page.click('#OBJID_BUTTON_URL_OUT_MIG');
        const url = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        await gotoCalcx(page, url);
        await open();
        for (const [, indices] of groups) {
            for (const [i, index] of indices.entries()) {
                expect(await page.inputValue('#A_skill' + index)).toBe(String(i + 1));
            }
        }
        await page.selectOption('#OBJID_SELECT_JOB', '42'); // 拳聖の配置は変更しない
        await waitForCalcxIdle(page);
        await open();
        expect(await page.locator('#ID_PASS_SKILL').innerText()).toContain('自分以外のPT人数');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
