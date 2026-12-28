import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it.each([['75', '4664'], ['76', '4674']])(
    '職業%sとシンフルエメラルド%sでメタリックサウンドに追撃1回分を加算する（#797）', async (job, item) => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', job);
        await waitForCalcxIdle(page);
        await page.fill('#OBJID_SELECT_STATUS_INT', '120');
        await page.locator('#OBJID_SELECT_STATUS_INT').blur();
        const method = page.locator('#ID_ATTACK_METHOD_AREA select').first();
        const acc = page.locator('#OBJID_ACCESSORY_2');
        const empty = await acc.inputValue();
        await acc.selectOption(item, { force: true });
        await method.selectOption('641', { force: true });
        await page.check('#OBJID_EXTRACT_SETTING_AUTO_SPELL');
        await page.locator('input[value="簡易設定"]').click();
        const rate = page.locator('#OBJID_AS_SKILL_PROB_300');
        const read = async () => {
            await page.click('#OBJID_BUTTON_CALC');
            return (await page.locator('#BATTLE_RESULT_DAMAGE').innerText()).split('攻撃回数')[0];
        };
        expect(await page.inputValue('#OBJID_AS_SKILL_ID_100')).toBe('200');
        const label = 'オートスペル（サイキックウェーブ Lv3）';
        const average = (text: string) => Number(text.split('実ダメージ')[1].split('平均\n')[1].split('\n')[0].replace(/,/g, ''));
        const off = await read();
        expect(off).not.toContain(label);
        await rate.selectOption({ label: '20%' });
        const partial = await read();
        expect(partial).toContain(label);
        expect(partial).toMatch(/× 5 Hits/i);
        await rate.selectOption({ label: '100%' });
        const full = await read();
        const wave = Number(full.split(label)[1].split('平均\n')[1].split('\n')[1].replace(/,/g, ''));
        expect(wave).toBeGreaterThan(0);
        expect(average(full)).toBe(average(off) + wave);
        expect(average(partial)).toBe(average(off) + Math.floor(wave * 0.2));
        await acc.selectOption(empty, { force: true });
        expect(await read()).not.toContain(label);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
