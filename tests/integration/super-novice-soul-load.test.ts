import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

let server: Awaited<ReturnType<typeof startStaticServer>>['server'];
let url: string;
let browser: Browser;

beforeAll(async () => {
    const site = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    server = site.server;
    url = `${site.baseUrl}/ro4/m/calcx.html`;
    browser = await launchBrowser();
});

afterAll(async () => {
    await browser?.close();
    await closeServer(server);
});

// いずれも魂 OFF では選択できない。順に月光剣・シニョンキャップ・義賊の眼帯・タバコ。
const equipment = {
    OBJID_ARMS_RIGHT: '11',
    OBJID_HEAD_TOP: '145',
    OBJID_HEAD_MID: '249',
    OBJID_HEAD_UNDER: '269',
};

async function outputUrl(page: Page) {
    await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
    await page.click('#OBJID_BUTTON_URL_OUT_MIG');
    return page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
}

describe('スーパーノービスの魂と装備の復元', () => {
    it.each([
        ['20', 'スーパーノービス'],
        ['61', 'スーパーノービス（限界突破）'],
        ['84', 'ハイパーノービス'],
    ])('職業ID %s（%s）で魂で解禁された頭装備と右手武器を復元する', async (job) => {
        const page = await browser.newPage();
        try {
            await gotoCalcx(page, url);
            await page.selectOption('#OBJID_SELECT_JOB', job);
            await waitForCalcxIdle(page);
            await page.selectOption('#OBJID_ARMS_TYPE_RIGHT', '1');
            for (const [id, value] of Object.entries(equipment)) {
                expect(await page.locator(`#${id} option[value="${value}"]`).count(), id).toBe(0);
            }
            await page.click('[name="A1_SKILLSW"]');
            const soul = page.locator('[data-skill="super-novice-soul"]');
            await soul.selectOption('1');
            await soul.dispatchEvent('click');
            for (const [id, value] of Object.entries(equipment)) {
                await page.selectOption(`#${id}`, value);
            }
            const saved = await outputUrl(page);
            await gotoCalcx(page, saved);
            for (const [id, value] of Object.entries(equipment)) {
                expect(await page.inputValue(`#${id}`), id).toBe(value);
            }
            expect(await outputUrl(page)).toBe(saved);

            // 「装備等を維持する」で他職へ移っても、魂の特例まで引き継いではいけない。
            await page.check('#OBJID_CHK_MIGRATE_SETTING');
            await page.selectOption('#OBJID_SELECT_JOB', '0');
            await waitForCalcxIdle(page);
            for (const [id, value] of Object.entries(equipment)) {
                expect(await page.inputValue(`#${id}`), id).not.toBe(value);
                expect(await page.locator(`#${id} option[value="${value}"]`).count(), id).toBe(0);
            }
        } finally {
            await page.close();
        }
    }, 120000);

    it('限界突破の旧URLで制限解除フラグがOFFでも自己支援の魂を優先する', async () => {
        // 修正前の計算機で魂（A_skill10）をONにして出力。制限解除フラグは A_skill9 を見ていた。
        const query = 'dxKLUv_SDCfQQAcokdGVB3DjDAJVnGWs6Q8pVoh-qGxESNTczMCgZfVW3XATVsUg0B-OBPX8Z4p2NzuQHTj_HTXmlpn3TsImA6jYIKkgiGM_QcocOcmlFcBNemjMsduLZVXK7AtZteruTadKHkMtdm5nLPtYn9H2uUvetzDQ8oZZNCLwsogBl48Fo4sd4YRsDR6IRNyTcJiQE';
        const page = await browser.newPage();
        try {
            await gotoCalcx(page, `${url}?${query}`);
            expect(await page.inputValue('#OBJID_SELECT_JOB')).toBe('61');
            expect(await page.inputValue('#OBJID_ARMS_RIGHT')).toBe('1699');
            expect(await page.inputValue('#OBJID_HEAD_TOP')).toBe('5643');
            expect(await page.inputValue('#OBJID_HEAD_MID')).toBe('364');
            expect(await page.inputValue('#OBJID_HEAD_UNDER')).toBe('278');
        } finally {
            await page.close();
        }
    });
});
