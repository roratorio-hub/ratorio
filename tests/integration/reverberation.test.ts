import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('振動残響の10分割', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '76');
        await waitForCalcxIdle(page);
        await page.uncheck('#OBJID_CHECK_AUTO_BASE_LEVEL');
        await page.fill('#OBJID_SELECT_BASE_LEVEL', '260');
        await page.fill('#OBJID_SELECT_JOB_LEVEL', '55');
        await page.selectOption('#OBJID_ARMS_TYPE_RIGHT', '15');
        await page.selectOption('#OBJID_ARMS_RIGHT', '135', { force: true });
        // #999 の実測条件はMATK819+0、S.Matk72。現行の職補正でこの値に合わせるためSPLを101にする。
        for (const [stat, value] of Object.entries({ STR: 67, AGI: 90, VIT: 100, INT: 130, DEX: 109, STA: 35, SPL: 101, CON: 100 })) {
            await page.fill('#OBJID_SELECT_STATUS_' + stat, String(value));
        }
        await page.locator('#OBJID_SELECT_STATUS_CON').blur();
        await waitForCalcxIdle(page);
        await page.check('#OBJID_SKILL_COLUMN_EXTRACT_CHECKBOX');
        const stage = page.locator('[id^="OBJID_TD_LEARNED_SKILL_NAME_"]').filter({ hasText: 'ステージマナー' });
        await stage.locator('xpath=following-sibling::td[1]//select').selectOption('5');
        const monster = page.locator('select.OBJID_MONSTER_MAP_MONSTER');
        await monster.selectOption('272', { force: true }); // ポリン
        const selects = page.locator('#ID_ATTACK_METHOD_AREA select');
        await selects.first().selectOption('639', { force: true });
        await selects.nth(1).selectOption('5', { force: true });
        for (const [blend, perHit, total] of [['0', '7007', '70070'], ['1', '10511', '105110']]) {
            await selects.nth(2).selectOption(blend, { force: true });
            await page.click('#OBJID_BUTTON_CALC');
            expect((await page.locator('#OBJID_SPAN_CHARA_MATK').innerText()).trim()).toBe('819+0');
            expect((await page.locator('#OBJID_SPAN_STATUS_S_MATK').innerText()).trim()).toBe('72');
            const [shown, actual] = (await page.locator('#BATTLE_RESULT_DAMAGE').innerText()).split('実ダメージ');
            expect(shown).toContain(perHit + ' × 10 hits\n' + total);
            expect(actual).toContain('平均\n' + total + '\n');
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
