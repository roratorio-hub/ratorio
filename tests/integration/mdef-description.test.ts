import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';


it('MDEF無視の説明が一般・ボスに対する現行の計算範囲と一致する (#471)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const cases = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { CItemInfoManager } = await load('/engine/equip/CItemInfoManager.js');
            const { CONST_DATA_KIND_CARD } = await load('/engine/const/EnumConstDataKind.js');
            const { CARD_REGION_ID_HEAD_TOP, CARD_REGION_ID_ENCHANT_HEAD_TOP_1 } = await load('/engine/runtime/common.js');
            const { CMonsterMapAreaComponentManager: map } = await load('/engine/monster/CMonsterMapAreaComponentManager.js');
            const { MONSTER_DATA_EXTRA_INDEX_MDEF_MINUS: soft, MONSTER_DATA_INDEX_MDEF_DIV: hard } =
                await load('/engine/const/EnumMonsterDataIndex.js');
            const reg = (globalThis as any)._ratorioReg;
            const initial = reg.extractModelFromDom();
            const original = map.GetMonsterId;
            const info = (id: number) => {
                const root = document.createElement('div');
                CItemInfoManager.AppendEfficiencyInfoSub(root, CONST_DATA_KIND_CARD, id, false);
                return root.textContent;
            };
            try {
                return [792, 54].map(mob => {
                    map.GetMonsterId = () => mob;
                    const sample = (card: number, enchant = 0) => {
                        const m = structuredClone(initial);
                        m.card[CARD_REGION_ID_HEAD_TOP] = card;
                        m.card[CARD_REGION_ID_ENCHANT_HEAD_TOP_1] = enchant;
                        Object.assign(m.status, { baseLv: 150, int: 99 });
                        m.attackMethod = { skillId: 51, skillLv: 1, sourceType: 0, optionValueArray: [] };
                        const result = reg.calcFromModel(m);
                        const target = result.mobData;
                        return { hard: target[hard], soft: target[soft], hit: result.GetActiveResult(0).dmgUnitArray[0][1] };
                    };
                    return {
                        base: sample(0), enchant: sample(0, 3116), mvp: sample(424), both: sample(424, 3116), sealed: sample(4366),
                        enchantText: info(3116), mvpText: info(424), sealedText: info(4366),
                    };
                });
            } finally {
                map.GetMonsterId = original;
            }
        });
        const [normal, boss] = cases;
        for (const c of cases) {
            expect(c.base.hard).toBeGreaterThan(0);
            expect(c.base.soft).toBeGreaterThan(0);
            expect(c.enchant).toMatchObject({ hard: 0, soft: c.base.soft });
            expect(c.enchantText).toContain('除算MDEF');
            expect(c.enchantText).not.toContain('減算MDEF');
        }
        expect(normal.mvpText).toContain('一般モンスターの除算MDEFと減算MDEF');
        expect(normal.mvp).toEqual({ hard: 0, soft: 0, hit: 164 });
        // 一般相手に実機で比較する場合の判別点。両方の効果が重なっても重複して引かない。
        expect(normal.enchant.hit).toBe(120);
        expect(normal.mvp.hit - normal.enchant.hit).toBe(normal.base.soft);
        expect(normal.both).toEqual(normal.mvp);
        expect(boss.both).toEqual(boss.enchant);
        expect(normal.sealedText).toContain('一般モンスターの除算MDEF');
        expect(normal.sealed.hard).toBeLessThan(normal.base.hard);
        expect(normal.sealed.soft).toBe(normal.base.soft);
        expect(boss.mvp).toEqual(boss.base);
        expect(boss.sealed).toEqual(boss.base);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
