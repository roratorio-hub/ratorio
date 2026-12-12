import { describe, it, expect, beforeAll } from 'vitest';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { CardObjNew } from '@engine/equip/card.dat.js';
import { CONST_DATA_KIND_ENCHANT_LIST } from '@engine/const/EnumConstDataKind.js';

let manager: any;
let collect: (enchListId: number, before: any[]) => any[][];

beforeAll(async () => {
    const g = (await import('/workspace/ratorio/engine/runtime/global.js')).g_constDataManager as any;
    await import('/workspace/ratorio/engine/data/mig.enchlist.dat.js');
    collect = (await import('/workspace/ratorio/engine/equip/hmcard.js')).RebuildCardSelectSubCollectEnchListData;
    manager = g.GetDataManger(CONST_DATA_KIND_ENCHANT_LIST);
});

const findItemId = (name: string) => {
    const id = (ItemObjNew as any[]).findIndex((row) => row && row[8] === name);
    expect(id, `${name} が item.dat.js に登録されている`).toBeGreaterThan(0);
    return id;
};

/** アイテムの第Nスロットに選べるエンチャント名を、画面（hmcard.js）と同じ経路で集める. */
function enchantsOf(itemName: string): Record<number, string[]> {
    const slots: Record<number, string[]> = { 1: [], 2: [], 3: [], 4: [] };
    for (const listId of manager.GetEnchListIdArrayByItemId(findItemId(itemName))) {
        collect(listId, [[], [], [], []]).forEach((entries, idx) => {
            slots[idx + 1] = slots[idx + 1].concat(entries.map(([, cardId]: any[]) => (CardObjNew as any[])[cardId][2]));
        });
    }
    return slots;
}

const ye = (...names: string[]) => names.map((n) => `[YE] ${n}`);
const ONE_HANDED = ye('アックス', 'ウィップ', 'スピア', 'ソード', 'ナイフ', 'ナックル', 'バイオリン', 'フォックステイル', 'ブック', 'メイス', 'ワンド');
const TWO_HANDED = ye('カタール', 'ガトリングガン', 'グレネードガン', 'スタッフ', 'ツーハンドアックス', 'ツーハンドソード', 'ボウ', 'ライフル', 'ランス');

describe('[YE] 装備のエンチャント', () => {
    it.each([
        ['片手', ONE_HANDED, 'セレスティアルソード'],
        ['両手', TWO_HANDED, 'セレスティアルランス'],
    ])('%s武器: 第1は同じ持ち手の [YE] セレスティアルだけ、第2はセレスティアル武器の候補の一部、第3・第4は同じ候補', (hand, names, celestial) => {
        const base = enchantsOf(celestial);
        for (const name of names) {
            const slots = enchantsOf(name);
            expect(slots[1], name).toEqual([`[YE] セレスティアル(${hand})`]);
            expect(slots[2].filter((e) => !base[2].includes(e)), `${name} 第2にセレスティアルに無い候補`).toEqual([]);
            for (const n of [3, 4]) expect([...slots[n]].sort(), `${name} 第${n}`).toEqual([...base[n]].sort());
        }
    });

    // 超越エンチャント（覇王などを第2に足す定義）は YE には紐づけない
    it('武器の第2に超越エンチャントは含まれない', () => {
        expect(enchantsOf('[YE] ソード')[2]).not.toContain('覇王');
    });

    it('定義はセレスティアル装備と共有しない（片方だけ変更できる）', () => {
        const celestial = new Set(['ソード', 'ランス', 'ダイアデム', 'アーマー', 'スーツ', 'マント', 'ブーツ', 'リング']
            .flatMap((n) => manager.GetEnchListIdArrayByItemId(findItemId(`セレスティアル${n}`))));
        const yeNames = (ItemObjNew as any[]).filter((r) => r && String(r[8]).startsWith('[YE] ')).map((r) => r[8]);
        const shared = yeNames.filter((n) =>
            manager.GetEnchListIdArrayByItemId(findItemId(n)).some((id: number) => celestial.has(id)));
        expect(yeNames.length).toBeGreaterThan(0);
        expect(shared).toEqual([]);
    });
});
