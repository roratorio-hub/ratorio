import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('微小な変動詠唱を無詠唱と区別して通常・簡易の両方に表示する（#627）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html?cx1cy1pq8zgu4Owqev1.7cz21001_j6MixgutzitG8Dtd7cz22001xjiF0sD8uG1cz23001xjs2ntAVI50cz24001UhrUcphCMlO1cz25.418ccz26001Vjs97hxXo-DmZncz27001xj47nxdGsp1cz28001Vjszp1CVJtCjCtcz29001_9_eIosaL8Naks8Vocz2a001_9_eIosaloAmas8Ikcz2b.4ho1cz2c.4hpacA1Z_1127456b89a3cA128c0cB1.p111w.5cllcC1.ecD1.h83cK103.7g.31cR2.41A0cW1005wv1cZ121');
        await page.click('#OBJID_BUTTON_CALC');
        const basic = await page.locator('#BATTLE_RESULT_BASIC').textContent();
        const tiny = await page.locator('#OBJID_DIV_BATTLE_RESULT_TINY').textContent();
        expect(basic?.replace(/\s/g, '')).toContain('詠唱時間0.004秒（変動）0.004秒（固定）0.00秒');
        expect(tiny?.replace(/\s/g, '')).toContain('詠唱0.004秒(263.5)固定0.00秒');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
