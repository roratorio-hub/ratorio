import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';


it('烙印からの3経路を各段の単発結果と比較し選択スキルを維持する (#1426)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage({ viewport: { width: 375, height: 800 } });
        page.setDefaultTimeout(5000);
        const errors: string[] = [];
        page.on('pageerror', e => errors.push(e.message));
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '74');
        await waitForCalcxIdle(page);
        await page.fill('#OBJID_SELECT_BASE_LEVEL', '250');
        await page.locator('#OBJID_SELECT_BASE_LEVEL').blur();
        await waitForCalcxIdle(page);
        for (const attr of ['STR', 'DEX']) {
            const field = page.locator('#OBJID_SELECT_STATUS_' + attr);
            await field.fill('100');
            await field.blur();
            await waitForCalcxIdle(page);
        }
        const attack = page.locator('#OBJID_TD_ATTACK_METHOD_ROOT select').first();
        await attack.selectOption('1115');
        await waitForCalcxIdle(page);
        const expected = await page.evaluate(() => {
            const reg = (globalThis as any)._ratorioReg;
            const original = reg.extractModelFromDom();
            const calc = (id: number, lv: number) => {
                const m = structuredClone(original);
                m.attackMethod.skillId = id;
                m.attackMethod.skillLv = lv;
                return reg.calcFromModel(m).GetDamageSummaryAvePerAtk();
            };
            const first = calc(1115, original.attackMethod.skillLv);
            const rows = [[1121, 1117], [1122, 1119], [1120, 1118]].map(([second, third]) =>
                [first, calc(second, 5), calc(third, 5)]);
            const lv1 = calc(1121, 1);
            reg.calcFromModel(original);
            return { rows, lv1 };
        });
        await page.getByRole('button', { name: '烙印からのコンボを比較' }).click();
        expect(errors).toEqual([]);
        const panel = page.getByRole('dialog', { name: '烙印からのコンボ比較' });
        const results = () => panel.locator('tbody tr').evaluateAll(rows => rows.map(row =>
            [...row.querySelectorAll('td div, td:last-child')].map(el => Number(el.textContent?.replace(/,/g, '')))));
        const withTotal = (r: number[]) => [...r, r.reduce((x, y) => x + y, 0)];
        expect(expected.rows.flat().every(x => x > 0)).toBe(true);
        expect(await results()).toEqual(expected.rows.map(withTotal));
        await panel.getByRole('combobox', { name: '第二撃：信念' }).selectOption('1');
        expect(expected.lv1).not.toBe(expected.rows[0][1]);
        expected.rows[0][1] = expected.lv1;
        expect(await results()).toEqual(expected.rows.map(withTotal));
        await panel.getByRole('button', { name: '閉じる' }).click();
        expect(await attack.inputValue()).toBe('1115');
        expect(await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            return (await load('/engine/runtime/ro4-state.js')).n_A_ActiveSkill;
        })).toBe(1115);
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
