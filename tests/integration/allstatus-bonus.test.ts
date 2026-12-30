import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';


it('基本6ステータスの集中力向上とMaxHP/SP直接加算を独立に扱う (#1649)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const cases = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const state = await load('/engine/runtime/roro-state.js');
            const { CCharaConfIchizi } = await load('/engine/chara/CCharaConfIchizi.js');
            const { EQUIP_REGION_ID_BODY } = await load('/engine/const/EnumEquipRegionId.js');
            const { CHARA_DATA_INDEX_MAXHP, CHARA_DATA_INDEX_MAXSP } = await load('/engine/const/EnumCharaDataIndex.js');
            const { ItemObjNew } = await load('/engine/equip/item.dat.js');
            const ids = await load('/engine/const/EnumItemSpId.js');
            const reg = (globalThis as any)._ratorioReg;
            const initial = reg.extractModelFromDom();
            // 同じ鎧の効果だけをこのページ内で差し替えて比較する。
            const armor = 5377;
            const original = ItemObjNew[armor];
            const sample = (lv: number, effect: number) => {
                ItemObjNew[armor] = [...original.slice(0, 11), effect, 20, 0];
                const model = structuredClone(initial);
                Object.assign(model.status, { baseLv: 50, agi: 25, dex: 25, vit: 1, int: 1 });
                model.equip[EQUIP_REGION_ID_BODY] = armor;
                model.confIchizi[CCharaConfIchizi.CONF_ID_SHUCHURYOKU_KOZYO] = lv;
                const c = reg.calcFromModel(model).charaData;
                return {
                    agi: state.n_A_AGI, dex: state.n_A_DEX, vit: state.n_A_VIT, int: state.n_A_INT,
                    str: state.n_A_STR, luk: state.n_A_LUK,
                    hp: c[CHARA_DATA_INDEX_MAXHP], sp: c[CHARA_DATA_INDEX_MAXSP],
                };
            };
            try {
                return [0, 10].map(lv => ({
                    normal: sample(lv, ids.ITEM_SP_ALLSTATUS_PLUS),
                    set: sample(lv, ids.ITEM_SP_ALLSTATUS_PLUS_FOR_SET),
                    basic: sample(lv, ids.ITEM_SP_ALLSTATUS_PLUS_NO_FLAT_HP_SP),
                }));
            } finally {
                ItemObjNew[armor] = original;
            }
        });
        for (const { normal, set, basic } of cases) {
            expect(basic).toEqual({ ...normal, hp: normal.hp - 20, sp: normal.sp - 20 });
            expect(basic.hp).toBe(set.hp);
            expect(basic.sp).toBe(set.sp);
        }
        expect(cases[0].basic).toEqual(cases[0].set);
        expect(cases[1].basic.agi).toBeGreaterThan(cases[1].set.agi);
        expect(cases[1].basic.dex).toBeGreaterThan(cases[1].set.dex);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
