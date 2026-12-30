import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it.each(['61', '84'])('魂を使用した職業%sで宝石探知機の精錬値に応じてアースストレインのLvを選択できる（#1274）', async (job) => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', job);
        await waitForCalcxIdle(page);
        await page.selectOption('#OBJID_ARMS_TYPE_RIGHT', '1');
        await page.click('[name="A1_SKILLSW"]');
        const soul = page.locator('[data-skill="super-novice-soul"]');
        await soul.selectOption('1');
        await soul.dispatchEvent('click');
        const method = page.locator('#ID_ATTACK_METHOD_AREA select').first();
        const level = page.locator('#ID_ATTACK_METHOD_AREA select').nth(1);
        for (const [weapon, max] of [['4633', '3'], ['5269', '4']]) {
            await page.selectOption('#OBJID_ARMS_RIGHT', weapon);
            const option = method.locator('option', { hasText: 'アースストレイン(確認用)' });
            for (const refine of ['6', '7', '9', '6']) {
                await page.selectOption('#OBJID_ARMS_RIGHT_REFINE', refine);
                if (refine === '6') {
                    expect(await option.count()).toBe(0);
                    continue;
                }
                expect(await option.count(), weapon).toBe(1);
                await method.selectOption({ label: 'アースストレイン(確認用)' }, { force: true });
                expect(await level.inputValue()).toBe(max);
                expect(await level.locator('option').count()).toBe(Number(max));
            }
            await page.selectOption('#OBJID_ARMS_RIGHT_REFINE', '7');
            await page.check('#OBJID_EXTRACT_SETTING_AUTO_SPELL');
            await page.locator('input[value="簡易設定"]').click();
            expect(await page.inputValue('#OBJID_AS_SKILL_ID_100')).toBe(weapon === '4633' ? '231' : '250');
            await page.uncheck('#OBJID_EXTRACT_SETTING_AUTO_SPELL');
        }
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
