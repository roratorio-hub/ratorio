import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { closeServer, loadSaveDataEntries, startStaticServer } from '../helpers/objid-snapshot.js';

// #867 の避難所安定版セーブ（v52）。人間形耐性50%、戦闘エリアは攻城戦。
const legacySave = 'baaBbVbsbiaZbVbdadacaphb2d1kaaYaytalSaBEaaNibtgazC6aADibvgaEPamZawFamp1aXw13bDB3awAaJwaJzjbBFanU3aFYaufkbBH3aJGaJAaufkbBG3aFLamKaBy1axeayr3anyanx1bebayn12kkk3g191afy2f553kk5b2b7b15d238aY59ab184aababaabababababababaabaabbaabaabaabaab1ab136k1571';

const oldEntries = loadSaveDataEntries(fileURLToPath(new URL('./fixtures/sample-savedata-old.md', import.meta.url)), 'old');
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

async function readPlayerSettings(page: Page) {
    await page.check('#OBJID_INPUT_MOB_CONF_PLAYER_SWITCH');
    return {
        def: await page.inputValue('#OBJID_SELECT_MOB_CONF_PLAYER_1'),
        humanResistance: await page.inputValue('#OBJID_SELECT_MOB_CONF_PLAYER_8'),
        poisonResistance: await page.inputValue('#OBJID_SELECT_MOB_CONF_PLAYER_16'),
        normalResistance: await page.inputValue('#OBJID_SELECT_MOB_CONF_PLAYER_21'),
        energyCoat: await page.inputValue('#OBJID_SELECT_MOB_CONF_PLAYER_26'),
        battleArea: await page.inputValue('#OBJID_SELECT_MOB_CONF_PLAYER_38'),
    };
}

// 旧対人領域の添字 850 + [1, 8, 16, 21, 26, 38] に保存されている値。
// old[1] は防御側プレイヤー、old[2] は対人設定を残したままホーリープルスを選択している。
it.each([
    { prefix: 'aZbo', def: '400', humanResistance: '94', poisonResistance: '20', normalResistance: '30', energyCoat: '4', battleArea: '4' },
    { prefix: 'babe', def: '400', humanResistance: '94', poisonResistance: '0', normalResistance: '30', energyCoat: '0', battleArea: '0' },
])('避難所の $prefix 形式で対人設定を復元する（#867）', async ({ prefix, ...expected }) => {
    const entry = oldEntries.find(({ query }) => query.startsWith(prefix));
    expect(entry).toBeDefined();
    const page = await browser.newPage();
    try {
        await gotoCalcx(page, `${url}?${entry!.query}`);
        expect(await readPlayerSettings(page)).toEqual(expected);
        if (prefix === 'aZbo') {
            expect(await page.innerText('#OBJID_SPAN_MONSTER_DEF_DIV')).toMatch(/^400\b/);
        }
    } finally {
        await page.close();
    }
});

it('旧形式の対プレイヤー設定を読み込み、現行URLに保存し直しても保持する（#867）', async () => {
    const page = await browser.newPage();
    try {
        const expected = { def: '0', humanResistance: '50', poisonResistance: '0', normalResistance: '0', energyCoat: '0', battleArea: '1' };
        await gotoCalcx(page, `${url}?${legacySave}`);
        expect(await readPlayerSettings(page)).toEqual(expected);

        await page.check('#OBJID_SWITCH_SAVE_CTRL_MIG');
        await page.click('#OBJID_BUTTON_URL_OUT_MIG');
        const saved = await page.inputValue('#OBJID_INPUT_URL_OUT_MIG');
        expect(new URL(saved).search).toMatch(/^\?(cx|dx)/);
        await gotoCalcx(page, saved);
        expect(await readPlayerSettings(page)).toEqual(expected);
    } finally {
        await page.close();
    }
});
