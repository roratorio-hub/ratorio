import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('魔法選択中も装備の必中を表示し、魔法自体の命中率は100%のままにする（#1385）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '5'); // マジシャン
        await waitForCalcxIdle(page);
        const method = page.locator('#ID_ATTACK_METHOD_AREA select').first();
        const card = page.locator('#OBJID_HEAD_TOP_CARD_1');
        const tiny = page.locator('#OBJID_DIV_BATTLE_RESULT_TINY');
        const perfect = async () => {
            await page.click('#OBJID_BUTTON_CALC');
            return (await tiny.textContent())?.replace(/\s/g, '').match(/必中([\d.]+)%/)?.[1];
        };
        await card.selectOption('3427'); // ディエン
        expect(await perfect()).toBe('10');
        await method.selectOption('51', { force: true });
        expect(await perfect()).toBe('10');
        const basic = page.locator('#BATTLE_RESULT_BASIC');
        expect((await basic.textContent())?.replace(/\s/g, '')).toMatch(/命中率100(?:\.00)?%/);
        await card.selectOption('0');
        expect(await perfect()).toBe('0');
        await method.selectOption('0', { force: true });
        expect(await perfect()).toBe('0');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
