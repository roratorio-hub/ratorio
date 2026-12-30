import { expect, it } from 'vitest';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { w_SE } from '@engine/equip/itemset.dat.js';
import { ITEM_DATA_INDEX_ID, ITEM_DATA_INDEX_KIND } from '@engine/const/EnumItemDataIndex.js';

it('装備とセット効果の内部IDが格納位置と一致する', () => {
    const mismatches = ItemObjNew.flatMap((row, index) =>
        row.length && row[ITEM_DATA_INDEX_ID] !== index ? [[index, row[ITEM_DATA_INDEX_ID]]] : []);
    expect(mismatches).toEqual([]);
});

it('スロット違い・DEX/INT違いのセット効果が別々のIDで参照できる', () => {
    for (const [id, ...members] of [
        [2722, -999, 934], [2739, -999, 2738],
        [2398, 821, 2396], [2771, 2741, 2396],
        [2774, 2773, 475], [2775, 2773, 477],
        [2778, 2773, 475, 436], [2779, 2773, 477, 436],
    ]) {
        expect(w_SE.find(row => row?.[0] === id)).toEqual([id, ...members]);
        expect(ItemObjNew[id][ITEM_DATA_INDEX_KIND]).toBe(100);
        expect(ItemObjNew[id][ITEM_DATA_INDEX_ID]).toBe(id);
    }
});
