import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

// #1113 の旧セーブ。忠実な信念に範囲外の10が入っている。
const query = 'cx1cy1Ay4qqutJmqepOI200J00cz210w1_jrw14wIk8BUlAbwwfcz22001VjDW0sLAvZJ9wncz23001wjc5fKr70cz24001-hrUlvbxMr7C1H5cz25001-hnx6jXxqorzkArcz26001VjsF1hxXo-DmCvcz27001Vjzx1aLjwpG6Opcz28001_jiJqRx8xBxhGA2pb1cz29.4h6qcz2a.31h6qDacz2b.4ho1cz2c.4hpacA1Z_1127456b89a3cA128c0cB1.lU0un_-69__TSSEa7G6i4hlxejF5fid1d55jlqla5jlBmllB2cC104.ccD1.fwe85a1aacE1.hzGcK102.bcL1.61D1cR200sc1TacW1005Ci1cZ121';

it('忠実な信念はLv5で復元し、カモフラージュの10秒はそのまま再保存する（#1113）', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(8000);
        const open = () => page.check('[name="A1_SKILLSW"]');
        const reload = async () => {
            await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
            await page.click('#OBJID_BUTTON_URL_OUT_MIG');
            const url = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
            await gotoCalcx(page, url);
        };
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html?' + query);
        const perfect = async () => (await page.innerText('#OBJID_DIV_BATTLE_RESULT_TINY')).replace(/\s/g, '');
        expect(await perfect()).toContain('必中115%');
        await open();
        expect(await page.inputValue('#A_skill15')).toBe('5');
        await reload();
        await open();
        expect(await page.inputValue('#A_skill15')).toBe('5');
        expect(await perfect()).toContain('必中115%');

        await page.selectOption('#OBJID_SELECT_JOB', '69'); // ウィンドホーク
        await waitForCalcxIdle(page);
        await open();
        expect(await page.innerText('#P_Skill14')).toContain('カモフラージュ');
        await page.selectOption('#A_skill14', '10');
        await reload();
        await open();
        expect(await page.inputValue('#A_skill14')).toBe('10');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
