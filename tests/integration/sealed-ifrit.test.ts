import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

// #752 の公開セーブ。リングオブシルバークロウに封印されたイフリートカードを装着。
const query = 'cx1cy1wy4qtgc-nqo9Og30wA00cz21.4115cz22.419hcz23.414ecz24.417jcz25.418ccz26.418ncz27.419ncz28.419tcz29001_hl9ZP4ljzijLzB3qcz2a.41a6cz2b.4ho1cz2c.4hpacA1Z_1127456b89a3cA128c0cC1.ecD1.eE82b1aa6a51cK103.bcR2.5h0cW10041cZ121';

it('封印されたイフリートのJobLv補正とポリンへの通常・クリティカルダメージ（#752）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html?' + query);
        const card = page.locator('#OBJID_ACCESSORY_1_CARD_1');
        const damage = async () => {
            await waitForCalcxIdle(page);
            await page.click('#OBJID_BUTTON_CALC');
            const text = await page.innerText('#BATTLE_RESULT_DAMAGE');
            const row = text.match(/通常攻撃\s*最小\s*(\d+)\s+(\d+)/);
            return row?.slice(1).map(Number);
        };
        expect(await page.inputValue('#OBJID_SELECT_JOB_LEVEL')).toBe('53');
        const hit = async () => Number((await page.innerText('#OBJID_SPAN_CHARA_HIT')).trim());
        const withCard = await hit();
        expect(await card.inputValue()).toBe('1971');
        expect.soft(await damage()).toEqual([1418, 3061]);
        await card.selectOption('0', { force: true });
        await waitForCalcxIdle(page);
        expect(withCard - (await hit())).toBe(2);
        await page.selectOption('#OBJID_ACCESSORY_1', '326', { force: true });
        expect(await damage()).toEqual([1388, 1970]);

        // 閾値の前後で、同じJobLvのカード有無による差だけを比較する。
        await page.selectOption('#OBJID_ACCESSORY_1', '4777', { force: true });
        const job = page.locator('#OBJID_SELECT_JOB_LEVEL');
        for (const level of [19, 20, 39, 40]) {
            await job.fill(String(level));
            await job.blur();
            await waitForCalcxIdle(page);
            expect(await job.inputValue()).toBe(String(level));
            const withoutCard = await hit();
            await card.selectOption('1971', { force: true });
            await waitForCalcxIdle(page);
            expect((await hit()) - withoutCard).toBe(Math.floor(level / 20));
            await card.selectOption('0', { force: true });
            await waitForCalcxIdle(page);
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
