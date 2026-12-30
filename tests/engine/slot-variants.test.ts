import { expect, it } from 'vitest';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { GetMaxSlot, GetSlotText } from '@engine/equip/item.h.js';
import { ITEM_DATA_INDEX_NAME, ITEM_DATA_INDEX_SLOT } from '@engine/const/EnumItemDataIndex.js';

// スロット増設前後を同じ装備IDで扱う（#594）。
const items: [number, string, string][] = [
    [323, '足鎖', '0・1'],
    [669, '羽のベレー', '0・1'],
    [2242, 'ギャンブラーシール', '0・1'],
    [2444, '熾天使の翼', '0・1'],
    [3782, 'ふわふわタンポポシューズ', '0・1'],
    [3783, 'スナイピングシューズ', '0・1'],
    [5367, 'パーマフロストオブリビオン', '0・1'],
    [5417, 'コンセクレイト・フィデス・モニーレ', '0・1'],
    [5563, 'セレスティアルインテグリティ', '0・1'],
    [5571, 'グローバルライセンス', '0・1'],
    [5687, '覚醒創星石のアミュレット', '0・1'],
    [5688, 'ディヴィニトゥス・フィデス・モニーレ', '0・1'],
    [5689, 'セプルクルム・ホノリス・ロザリオ', '0・1'],
    [5690, 'ポエニテンティア・グロリオサ', '0・1'],
    [5693, 'ナイトメアチェーン', '0・1'],
    [5908, 'アンダーソウルフレイム', '0・1'],
    [5920, 'クロノアルケミア', '0・1'],
    [80, 'アイアンドライバー', '0・3'],
    [611, 'トゥースブレイド', '1・3'],
    [626, '燃える弓', '1・2'],
    [627, '氷点の弓', '1・2'],
    [628, '大地の弓', '1・2'],
    [629, '疾風の弓', '1・2'],
    [941, 'アイボリーランス', '1・2'],
    [1644, '閃光の爪', '2・3'],
];

it.each(items)('装備ID %i %s のスロット表示が %s になる', (id, name, expected) => {
    const item = ItemObjNew[id];
    expect(item[ITEM_DATA_INDEX_NAME]).toBe(name);
    const slots = item[ITEM_DATA_INDEX_SLOT];
    expect(GetSlotText(slots)).toBe(expected);
    expect(GetMaxSlot(slots)).toBe(Math.max(...expected.split('・').map(Number)));
});
