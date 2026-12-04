import { describe, it, expect } from 'vitest';
import {
    CardIdToSetIdMap,
    ItemIdToSetIdMap,
    w_SE,
} from '@engine/equip/itemset.dat.js';

describe('itemset.dat.js', () => {
    it('ItemIdToSetIdMap のセットIDが w_SE の該当セット定義を指す', () => {
        const setId = ItemIdToSetIdMap[9][0];
        expect(setId).toBe(95);
        // w_SE[setId] はセット定義（先頭がセット定義ID、以降がメンバーID）
        expect(Array.isArray(w_SE[setId])).toBe(true);
        expect(w_SE[setId].length).toBeGreaterThan(1);
    });

    // 画面のセット説明は逆引きの番号をそのまま辿るため、無効化した定義（[]）を指すと描画で落ちる
    it('すべての逆引きが、空でないセット定義を指す', () => {
        const broken: string[] = [];
        for (const [name, map] of [['item', ItemIdToSetIdMap], ['card', CardIdToSetIdMap]] as const) {
            (map as number[][]).forEach((setIds, id) => {
                for (const setId of setIds) {
                    if (!((w_SE as number[][])[setId]?.length > 1)) broken.push(`${name}:${id} -> ${setId}`);
                }
            });
        }
        expect(broken).toEqual([]);
    });
});
