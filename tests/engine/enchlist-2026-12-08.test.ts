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

const counts = (itemName: string) => Object.values(enchantsOf(itemName)).map((list) => list.length);

const ye = (...names: string[]) => names.map((n) => `[YE] ${n}`);
const ONE_HANDED = ye('アックス', 'ウィップ', 'スピア', 'ソード', 'ナイフ', 'ナックル', 'バイオリン', 'フォックステイル', 'ブック', 'メイス', 'ワンド');
const TWO_HANDED = ye('カタール', 'ガトリングガン', 'グレネードガン', 'スタッフ', 'ツーハンドアックス', 'ツーハンドソード', 'ボウ', 'ライフル', 'ランス');

describe('[YE] 装備のエンチャント', () => {
    it.each([
        ['片手', ONE_HANDED],
        ['両手', TWO_HANDED],
    ])('%s武器: 第1は同じ持ち手の [YE] セレスティアルだけ、第2〜第4はセレスティアル武器と同じ組', (hand, names) => {
        for (const name of names) {
            expect(counts(name), name).toEqual([1, 14, 40, 57]);
            expect(enchantsOf(name)[1], name).toEqual([`[YE] セレスティアル(${hand})`]);
        }
    });

    // 超越エンチャント（覇王などを第2に足す定義）は YE には紐づけない
    it('武器の第2は属性付与・Special系で、超越エンチャントは含まない', () => {
        const second = enchantsOf('[YE] ソード')[2];
        expect(second).toEqual(expect.arrayContaining(['SpecialStr', '火属性付与(武器)']));
        expect(second).not.toContain('覇王');
    });

    it('防具・アクセサリー(1) のスロットごとの候補数', () => {
        expect(counts('[YE] 羽のベレー')).toEqual([0, 5, 40, 55]);
        expect(counts('[YE] シルクローブ')).toEqual([1, 9, 40, 0]);
        expect(counts('[YE] ぼろマント')).toEqual([0, 4, 40, 0]);
        expect(counts('[YE] ガラスの靴')).toEqual([0, 5, 40, 0]);
        expect(counts('[YE] スモールブックペンダント')).toEqual([0, 4, 40, 53]);
    });

    it('シルクローブ: 第1は一般耐性5、第3はスピリットハンドラーのスキルオーブも選べる', () => {
        const slots = enchantsOf('[YE] シルクローブ');
        expect(slots[1]).toEqual(['[YE] 一般耐性5']);
        expect(slots[3]).toEqual(expect.arrayContaining(['スキルオーブ(ドラゴンナイトI)', 'スキルオーブ(スピリットハンドラーI)']));
    });

    it('妖精の耳・花びら・クイールペンリングは指定のエンチャントだけ', () => {
        expect(enchantsOf('[YE] 妖精の耳')).toEqual({ 1: [], 2: [], 3: ['セレスティアルピース'], 4: ['エナジーコートLv1'] });
        expect(enchantsOf('[YE] 花びら')).toEqual({ 1: [], 2: [], 3: [], 4: ['アレス'] });
        expect(enchantsOf('[YE] クイールペンリング')).toEqual({
            1: [], 2: ['Def50%無視', 'Mdef50%無視'], 3: ['セレスティアルピース'], 4: ['固定詠唱時間-70%'],
        });
    });

    it('ガードにはエンチャント枠が無い', () => {
        expect(counts('[YE] ガード')).toEqual([0, 0, 0, 0]);
    });

    it('定義はセレスティアル装備と共有しない（片方だけ変更できる）', () => {
        const celestial = new Set(['ソード', 'ランス', 'ダイアデム', 'アーマー', 'スーツ', 'マント', 'ブーツ', 'リング']
            .flatMap((n) => manager.GetEnchListIdArrayByItemId(findItemId(`セレスティアル${n}`))));
        const yeNames = (ItemObjNew as any[]).filter((r) => r && String(r[8]).startsWith('[YE] ')).map((r) => r[8]);
        const shared = yeNames.filter((n) =>
            manager.GetEnchListIdArrayByItemId(findItemId(n)).some((id: number) => celestial.has(id)));
        expect(yeNames).toHaveLength(29);
        expect(shared).toEqual([]);
    });
});
