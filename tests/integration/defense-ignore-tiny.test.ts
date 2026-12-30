import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('装備欄の防御無視率を対象に合わせて更新し、開閉状態を維持する（#570）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const value = page.locator('#OBJID_DEFENSE_IGNORE_TINY');
        const summary = page.locator('summary').filter({ hasText: '防御無視・錐効果' });
        expect(await summary.count()).toBe(1);
        expect(await value.isVisible()).toBe(false);
        await summary.click();
        const check = async (expected: string) => {
            await page.click('#OBJID_BUTTON_CALC');
            expect(await value.isVisible()).toBe(true);
            expect(await value.innerText()).toBe(expected);
        };
        await check('DEF 0%　MDEF 0%　錐効果 なし');
        await page.selectOption('#OBJID_SELECT_JOB', '1');
        await waitForCalcxIdle(page);
        const select = async (id: string, value: string) => {
            await page.selectOption(id, value, { force: true, timeout: 5000 });
            await waitForCalcxIdle(page);
        };
        await select('#OBJID_ARMS_TYPE_RIGHT', '1');
        await select('#OBJID_ARMS_RIGHT', '388'); // 錐
        await select('#OBJID_ACCESSORY_1', '3146'); // 鍛冶師の手甲
        await select('#OBJID_ACCESSORY_2', '2971'); // 魔術師のグローブ
        await select('#OBJID_HEAD_TOP_CARD_1', '2340'); // 封印されたヴェスパー
        await select('.OBJID_MONSTER_MAP_MONSTER', '272'); // ポリン
        await check('DEF 50%　MDEF 50%　錐効果 あり');
        await select('.OBJID_MONSTER_MAP_MONSTER', '38'); // エドガ
        await check('DEF 50%　MDEF 65%　錐効果 あり');
        await summary.click();
        await page.click('#OBJID_BUTTON_CALC');
        expect(await value.isVisible()).toBe(false);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
