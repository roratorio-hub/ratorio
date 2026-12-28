import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('ダイヤモンドストームとテラドライブの5分割を表示と実ダメージに反映する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '77');
        await waitForCalcxIdle(page);
        await page.fill('#OBJID_SELECT_STATUS_INT', '130');
        await page.locator('#OBJID_SELECT_STATUS_INT').blur();
        await waitForCalcxIdle(page);
        const selects = page.locator('#ID_ATTACK_METHOD_AREA select');
        for (const id of ['1146', '1150']) {
            await selects.first().selectOption(id, { force: true });
            await selects.nth(1).selectOption('5', { force: true });
            await page.click('#OBJID_BUTTON_CALC');
            const [shown, actual] = (await page.locator('#BATTLE_RESULT_DAMAGE').innerText()).split('実ダメージ');
            const match = shown.match(/平均\s+(\d+) × 5 hits\s+(\d+)/);
            expect(match, shown).toBeTruthy();
            const total = Number(match![2]);
            expect(total).toBeGreaterThan(0);
            expect(total).toBe(Number(match![1]) * 5);
            expect(actual).toContain('平均\n' + total + '\n');
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
