import { describe, it, expect, beforeAll } from 'vitest';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { CardObjNew } from '@engine/equip/card.dat.js';
import { CONST_DATA_KIND_ENCHANT_LIST } from '@engine/const/EnumConstDataKind.js';
import { CheckSpDefEquipmentLocation } from '@engine/status/equipped-sp.js';
import { CARD_DATA_INDEX_SPBEGIN } from '@engine/const/EnumCardDataIndex.js';
import { CARD_REGION_ID_BODY, CARD_REGION_ID_SHADOW_ARMS_RIGHT_1 } from '@engine/runtime/common.js';

let g_constDataManager: any;
let collect: (enchListId: number, before: any[]) => any[][];

beforeAll(async () => {
    g_constDataManager = (await import('/workspace/ratorio/engine/runtime/global.js')).g_constDataManager;
    await import('/workspace/ratorio/engine/data/mig.enchlist.dat.js');
    collect = (await import('/workspace/ratorio/engine/equip/hmcard.js')).RebuildCardSelectSubCollectEnchListData;
});

const findItemId = (name: string) => (ItemObjNew as any[]).findIndex((row) => row && row[8] === name);
const findCardId = (name: string) => {
    const id = (CardObjNew as any[]).findIndex((row) => row && row[2] === name);
    expect(id, `${name} が card.dat.js に登録されている`).toBeGreaterThan(0);
    return id;
};

type Candidate = { cardId: number; refineOver: number };

/** アイテムの第Nスロットに選べるエンチャントを、画面（hmcard.js）と同じ経路で集める. */
function enchantsOf(itemName: string): Record<number, Candidate[]> {
    const itemId = findItemId(itemName);
    expect(itemId, `${itemName} が item.dat.js に登録されている`).toBeGreaterThan(0);
    const manager = g_constDataManager.GetDataManger(CONST_DATA_KIND_ENCHANT_LIST);
    const slots: Record<number, Candidate[]> = { 1: [], 2: [], 3: [], 4: [] };
    for (const listId of manager.GetEnchListIdArrayByItemId(itemId)) {
        collect(listId, [[], [], [], []]).forEach((entries, idx) => {
            slots[idx + 1] = slots[idx + 1].concat(
                entries.map(([, cardId, params]: any[]) => ({ cardId, refineOver: params.refinedBorderBase })),
            );
        });
    }
    return slots;
}

const cardIds = (candidates: Candidate[]) => candidates.map((c) => c.cardId);
const names = (...list: string[]) => list.map(findCardId);
const refines = (candidates: Candidate[]) => new Set(candidates.map((c) => c.refineOver));

describe('ネコヤンのスペシャルエンチャント（11/24追加分）', () => {
    it('ヴィクトール・カエリ・アウラ: 第4=精錬6でニヒツ・グロウ系、第3=精錬8、第2=精錬10で蒼穹の覇者を含む', () => {
        const slots = enchantsOf('ヴィクトール・カエリ・アウラ');
        expect(slots[1]).toEqual([]);
        expect(slots[4]).toHaveLength(9);
        expect(refines(slots[4])).toEqual(new Set([6]));
        expect(cardIds(slots[4])).toEqual(expect.arrayContaining(names('ニヒツ', 'グロウファイア')));
        expect(slots[3]).toHaveLength(9);
        expect(refines(slots[3])).toEqual(new Set([8]));
        expect(cardIds(slots[3])).toContain(findCardId('天地崩壊'));
        expect(slots[2]).toHaveLength(4);
        expect(refines(slots[2])).toEqual(new Set([10]));
        expect(cardIds(slots[2])).toContain(findCardId('蒼穹の覇者'));
    });

    it('トリニティサーベラス: 第2に最悪の番犬・魔喰いの顎・冥犬の共吠えが選べる', () => {
        const slots = enchantsOf('トリニティサーベラス');
        expect(slots[4]).toHaveLength(12);
        expect(slots[3]).toHaveLength(10);
        expect(slots[2]).toHaveLength(3);
        expect(cardIds(slots[2])).toEqual(expect.arrayContaining(names('最悪の番犬', '魔喰いの顎', '冥犬の共吠え')));
        expect([...refines(slots[4])]).toEqual([6]);
        expect([...refines(slots[3])]).toEqual([8]);
        expect([...refines(slots[2])]).toEqual([10]);
    });

    it('レイディアントアビスグリーブ: 全スロットでアナザーアルカナが選べる', () => {
        const slots = enchantsOf('レイディアントアビスグリーブ');
        expect(slots[4]).toHaveLength(6);
        expect(slots[3]).toHaveLength(6);
        expect(slots[2]).toHaveLength(5);
        for (const slot of [2, 3, 4]) {
            expect(cardIds(slots[slot]), `第${slot}スロット`).toContain(findCardId('アナザーアルカナ'));
        }
        expect(cardIds(slots[2])).toContain(findCardId('悠遠なる天上の都'));
    });
});

describe('クロノアルケミア（タロー＋ファロス）', () => {
    it('第4・第3はタローとファロスの候補、第2はタローの候補（禁断の構築）が選べる', () => {
        const slots = enchantsOf('クロノアルケミア');
        expect(slots[1]).toEqual([]);
        // タロー（13/11/8）＋ファロス（20/12/なし）
        expect(slots[4]).toHaveLength(13 + 20);
        expect(slots[3]).toHaveLength(11 + 12);
        expect(slots[2]).toHaveLength(8);
        expect(cardIds(slots[4])).toContain(findCardId('シンソウの王'));
        expect(cardIds(slots[2])).toContain(findCardId('禁断の構築'));
        for (const slot of [2, 3, 4]) {
            expect([...refines(slots[slot])], `第${slot}スロットに精錬条件は無い`).toEqual([0]);
        }
    });
});

describe('アウェイキング・グリモワール（ヤマカケ）', () => {
    it('第4=潜在解放/覚醒85種、第3=11種、第2=15種で、精錬条件は無い', () => {
        const slots = enchantsOf('アウェイキング・グリモワール');
        expect(slots[1]).toEqual([]);
        expect(slots[4]).toHaveLength(85);
        expect(slots[3]).toHaveLength(11);
        expect(slots[2]).toHaveLength(15);
        expect(cardIds(slots[4])).toContain(findCardId('潜在解放(アビスチェイサーIV)'));
        for (const slot of [2, 3, 4]) {
            expect([...refines(slots[slot])]).toEqual([0]);
        }
    });
});

describe('[シャドウ] ディファレント（エンチャントマシーン グループ12）', () => {
    it.each(['[シャドウ] ディファレントイヤリング', '[シャドウ] ディファレントペンダント'])(
        '%s: 第4のみ、精錬8以上で基本ステータス+3と異境の統轄者が選べる',
        (name) => {
            const slots = enchantsOf(name);
            expect(slots[1]).toEqual([]);
            expect(slots[2]).toEqual([]);
            expect(slots[3]).toEqual([]);
            expect(slots[4]).toHaveLength(7);
            expect([...refines(slots[4])]).toEqual([8]);
            expect(cardIds(slots[4])).toContain(findCardId('異境の統轄者'));
        },
    );
});

describe('異境の統轄者の基本効果（Atk+50・Matk+50）', () => {
    // 公式は「一般装備に装備時」。シャドウ装備に付けたときは基本効果が発動せず、セット効果だけが発動する
    const row = (CardObjNew as any[])[findCardIdUnchecked('異境の統轄者')];

    function findCardIdUnchecked(name: string) {
        return (CardObjNew as any[]).findIndex((r) => r && r[2] === name);
    }

    const baseEffects = (): bigint[] => {
        const flags: bigint[] = [];
        for (let i = CARD_DATA_INDEX_SPBEGIN; i + 1 < row.length; i += 2) {
            if (!row[i]) {
                break;
            }
            flags.push(BigInt(row[i]));
        }
        return flags;
    };

    it('基本効果は2つ（Atk+50・Matk+50）', () => {
        expect(baseEffects()).toHaveLength(2);
    });

    it('一般装備の部位に付けたときは両方の効果が発動する', () => {
        for (const flag of baseEffects()) {
            expect(CheckSpDefEquipmentLocation(flag, CARD_REGION_ID_BODY)).toBeGreaterThan(0);
        }
    });

    it('シャドウ装備の部位に付けたときは発動しない', () => {
        for (const flag of baseEffects()) {
            expect(CheckSpDefEquipmentLocation(flag, CARD_REGION_ID_SHADOW_ARMS_RIGHT_1)).toBe(-1);
        }
    });
});

describe('[シャドウ] シーズナルイヤリング/ペンダント（シェイド グループ6）', () => {
    // 既存のグループ（イヤリング=グループ5、ペンダント=グループ4）を残したまま、グループ6が加わる
    const cases = [
        { name: '[シャドウ] シーズナルイヤリング', oldGroup: 'シェイド(グループ5)', oldCandidate: '厄災の魔将' },
        { name: '[シャドウ] シーズナルペンダント', oldGroup: 'シェイド(グループ4)', oldCandidate: '英雄の凱歌' },
    ];

    it.each(cases)('$name: 第4に Str+3〜Luk+3 と異境の統轄者（精錬8以上）が加わり、既存の候補も残る', ({ name, oldCandidate }) => {
        const slot4 = enchantsOf(name)[4];
        const ids = cardIds(slot4);
        expect(ids).toEqual(expect.arrayContaining(names('Str+3', 'Agi+3', 'Vit+3', 'Int+3', 'Dex+3', 'Luk+3', '異境の統轄者', oldCandidate)));
        expect(refines(slot4).has(8)).toBe(true);
    });

    it.each(cases)('$name: 選択肢のグループ名は既存のグループと「シェイド(グループ6)」が並ぶ', ({ name, oldGroup }) => {
        const manager = g_constDataManager.GetDataManger(CONST_DATA_KIND_ENCHANT_LIST);
        const groupNames = manager.GetEnchListIdArrayByItemId(findItemId(name)).map((id: number) => manager.sourceArray[id][4][0][0]);
        expect(groupNames).toEqual(expect.arrayContaining([oldGroup, 'シェイド(グループ6)']));
    });
});
