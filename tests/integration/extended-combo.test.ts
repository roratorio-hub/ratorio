import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';


it('天帝の運行と星の設置、アリテアの狂気を連携に反映し設定を復元する (#1426)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        const errors: string[] = [];
        page.on('pageerror', e => errors.push(e.message));
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const attack = page.locator('#OBJID_TD_ATTACK_METHOD_ROOT select').first();
        const panel = page.getByRole('dialog');
        const snapshot = () => page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { n_A_PassSkill } = await load('/engine/skill/skillstate.js');
            const { n_A_ActiveSkill } = await load('/engine/runtime/ro4-state.js');
            const { CSaveController } = await load('/engine/savedata/CSaveController.js');
            return { saved: CSaveController.encodeToURL(), passive: [...n_A_PassSkill], id: n_A_ActiveSkill };
        });
        const results = () => panel.locator('tbody tr').evaluateAll(rows => rows.map(row =>
            [...row.querySelectorAll('td div, td:last-child')].map(el => Number(el.textContent?.replace(/,/g, '')))));
        for (const job of [79, 88]) {
            await page.selectOption('#OBJID_SELECT_JOB', String(job));
            await waitForCalcxIdle(page);
            for (const attr of ['STR', 'DEX']) {
                const field = page.locator('#OBJID_SELECT_STATUS_' + attr);
                await field.fill('100');
                await field.blur();
                await waitForCalcxIdle(page);
            }
            for (const id of job === 79 ? [1175, 1178, 1181] : [1372]) {
                await attack.selectOption(String(id));
                await waitForCalcxIdle(page);
                if (id === 1372) {
                    await page.locator('#OBJID_TD_ATTACK_METHOD_ROOT select').nth(2).selectOption('2');
                    await waitForCalcxIdle(page);
                }
                await page.click('#OBJID_BUTTON_CALC');
                await waitForCalcxIdle(page);
                const before = await snapshot();
                await page.getByRole('button', { name: /からのコンボを比較/ }).click();
                expect(errors).toEqual([]);
                const rows = await results();
                expect(rows.length).toBe(id === 1372 ? 1 : id === 1181 ? 2 : 4);
                for (const row of rows) {
                    expect(row[row.length - 1]).toBe(row.slice(0, -1).reduce((x, y) => x + y, 0));
                    expect(row[1]).toBeGreaterThan(0);
                }
                if (id === 1181) {
                    await panel.getByLabel('天地万星の攻撃回数').selectOption('2');
                    const early = await results();
                    expect(rows[0][0]).toBe(0);
                    expect(early[0][0]).toBeGreaterThan(0);
                    await panel.getByLabel('天星の位置').selectOption('3');
                    expect((await results())[1][1]).toBeLessThan(early[1][1]);
                } else if (id === 1372) {
                    expect(await panel.textContent()).toContain('III');
                    expect(rows[0][2]).toBeGreaterThan(0);
                } else {
                    expect(rows.map(row => row[0])).toEqual([1, 2, 2, 3].map(n => rows[0][0] * n));
                    if (id === 1178) expect(rows[1][1]).toBeGreaterThan(rows[0][1]);
                }
                await panel.getByRole('button', { name: '閉じる' }).click();
                expect(await snapshot()).toEqual(before);
            }
        }
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 150000);
