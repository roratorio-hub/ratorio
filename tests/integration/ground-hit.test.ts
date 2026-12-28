import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('プロセラとトラップの持続時間内に発生する攻撃回数を表示する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        for (const [job, id, hits] of [['68', '1033', '4'], ['69', '1048', '10']]) {
            await page.selectOption('#OBJID_SELECT_JOB', job);
            await waitForCalcxIdle(page);
            const method = page.locator('#ID_ATTACK_METHOD_AREA select').first();
            await method.selectOption(id, { force: true });
            await page.click('#OBJID_BUTTON_CALC');
            const basic = await page.locator('#BATTLE_RESULT_BASIC').innerText();
            expect(basic.replace(/\s/g, '')).toContain('ダメージ回数' + hits + 'Hits');
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
