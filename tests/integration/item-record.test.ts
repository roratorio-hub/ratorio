import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';
import { publish, tablesByFile } from '../../util/dat/item-source.mjs';

it('名前付きソースで保存した装備を公開用の配列で復元できる', async () => {
    const root = new URL('../../', import.meta.url);
    const files = new Map(Object.keys(tablesByFile).map(kind => {
        const path = 'engine/equip/' + kind + '.dat.js';
        return [path, publish(readFileSync(new URL(path, root), 'utf8'), kind)];
    }));
    const { server, baseUrl } = await startStaticServer(fileURLToPath(root));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(10000);
        const errors: string[] = [];
        page.on('pageerror', e => errors.push(e.message));
        const open = async () => {
            await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
            await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
            await page.uncheck('#OBJID_SWITCH_CONFIRM_DIALOG');
            await page.selectOption('#OBJID_SELECT_SAVE_DATA_MIG', '1');
        };
        const calc = async () => {
            await page.click('#OBJID_BUTTON_CALC');
            await waitForCalcxIdle(page);
            await page.click('#OBJID_BUTTON_URL_OUT_MIG');
            return {
                query: (await page.inputValue('#OBJID_INPUT_URL_OUT_MIG')).split('?')[1],
                damage: await page.innerText('#BATTLE_RESULT_DAMAGE'),
                body: await page.inputValue('#OBJID_BODY'),
                card: await page.inputValue('#OBJID_BODY_CARD_1'),
                name: await page.locator('#OBJID_BODY option:checked').innerText(),
            };
        };
        await open();
        await page.selectOption('#OBJID_SELECT_JOB', '67'); // シャドウクロス
        await waitForCalcxIdle(page);
        await page.selectOption('#OBJID_BODY', '5961', { force: true });
        await waitForCalcxIdle(page);
        const card = page.locator('#OBJID_BODY_CARD_1');
        const first = await card.locator('option').evaluateAll(options =>
            (options as HTMLOptionElement[]).find(o => Number(o.value) > 0 && !o.disabled)?.value);
        expect(first).toBeTruthy();
        await card.selectOption(first!, { force: true });
        await waitForCalcxIdle(page);
        const before = await calc();
        expect(before.card).toBe(first);
        expect(before.name).toContain('デモニックレクチャー');
        expect(before.damage).toContain('平均');
        expect(before.query).toBeTruthy();
        await page.fill('#OBJID_INPUT_SAVE_NAME_MIG', '装備の確認');
        await page.click('#OBJID_BUTTON_SAVE_SAVE_DATA_MIG');
        const fetched = new Set<string>();
        for (const [path, body] of files) {
            await page.route('**/' + path + '*', route => {
                fetched.add(path);
                return route.fulfill({ contentType: 'text/javascript; charset=utf-8', body });
            });
        }
        await open();
        await page.click('#OBJID_BUTTON_LOAD_SAVE_DATA_MIG');
        await waitForCalcxIdle(page);
        expect(await calc()).toEqual(before);
        expect(fetched).toEqual(new Set(files.keys()));
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
