import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('発生率0%のクリティカル', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        await page.selectOption('#OBJID_SELECT_JOB', '78'); // バイオロ
        await waitForCalcxIdle(page);
        await page.fill('#OBJID_SELECT_STATUS_STR', '120');
        await page.locator('#OBJID_SELECT_STATUS_STR').blur();
        const method = page.locator('#ID_ATTACK_METHOD_AREA select').first();
        const damage = async (id: string) => {
            await method.selectOption(id, { force: true });
            await page.click('#OBJID_BUTTON_CALC');
            return page.locator('#BATTLE_RESULT_DAMAGE').innerText();
        };

        const text = await damage('1240'); // メイヘミックソーンズ
        expect((await page.locator('#BATTLE_RESULT_BASIC').innerText()).replace(/\s/g, '')).toContain('ｸﾘﾃｨｶﾙ率0.00%');
        const [shown, actual] = text.split('実ダメージ');
        expect(shown).toContain('ｸﾘﾃｨｶﾙ(参考)');
        expect(shown).toContain('5474\n7662');
        // 参考値を1Shot・DPSや攻撃回数に含めない。
        expect(actual).toContain('平均\n273\n29\n最大\n5474\n598');
        expect(actual).toContain('3469 Hits\n31750.03 秒');
        expect(await damage('1239')).not.toContain('ｸﾘﾃｨｶﾙ'); // エクスプロッシブパウダー

        await page.fill('#OBJID_SELECT_STATUS_LUK', '120');
        await page.locator('#OBJID_SELECT_STATUS_LUK').blur();
        const positive = await damage('1240');
        expect(positive).toContain('ｸﾘﾃｨｶﾙ');
        expect(positive).not.toContain('(参考)');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
