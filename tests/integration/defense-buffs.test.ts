import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('ストーンスキン・アンチマジックの被ダメージと保存・復元（#1515、#1626）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const open = async () => {
            await page.check('#OBJID_CHECK_A7_SKILLSW');
            await waitForCalcxIdle(page);
        };
        const damage = async () => {
            await page.click('#OBJID_BUTTON_CALC');
            const read = async (kind: string) =>
                Number((await page.locator('#OBJID_RECEIVED_DAMAGE_' + kind).innerText()).replace(/,/g, ''));
            return [await read('PHYSICAL'), await read('MAGICAL')];
        };
        await open();
        const skin = page.locator('[name="A7_Skill53"]');
        const anti = page.locator('[name="A7_Skill54"]');
        expect(await skin.count()).toBe(1);
        expect(await anti.count()).toBe(1);
        const [p, m] = await damage();
        expect(p).toBeGreaterThan(0);
        expect(m).toBeGreaterThan(0);
        const adjust = (base: number, reduction: number, penalty: number) => {
            const reduced = base - Math.floor(base * reduction / 100);
            return reduced + Math.floor(reduced * penalty / 100);
        };
        for (const [s, a] of [[1, 0], [2, 0], [0, 1], [0, 2], [0, 3], [1, 2]]) {
            await skin.selectOption(String(s));
            await anti.selectOption(String(a));
            expect(await damage()).toEqual([adjust(p, 20 * s, 20 * a), adjust(m, 20 * a, 20 * s)]);
        }

        await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await page.click('#OBJID_BUTTON_URL_OUT_MIG');
        const url = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        await gotoCalcx(page, url);
        await open();
        expect(await skin.inputValue()).toBe('1');
        expect(await anti.inputValue()).toBe('2');
        expect(await damage()).toEqual([adjust(p, 20, 40), adjust(m, 40, 20)]);
        await skin.selectOption('0');
        await anti.selectOption('0');
        expect(await damage()).toEqual([p, m]);

        // ウルフヘジンの時限効果はLv1と同率。加算せず強い方だけを適用する。
        await page.check('#OBJID_TIME_ITEM_AREA_EXTRACT_CHECKBOX');
        await page.selectOption('#OBJID_SELECT_TIME_ITEM_0', '9', { force: true, timeout: 5000 });
        const wolf = await damage();
        expect(wolf[0]).toBe(adjust(p, 20, 0));
        await skin.selectOption('1');
        expect(await damage()).toEqual(wolf);
        await skin.selectOption('2');
        expect((await damage())[0]).toBe(adjust(p, 40, 0));
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
