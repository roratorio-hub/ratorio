import { afterEach, expect, it } from 'vitest';
import { CardObjNew } from '@engine/equip/card.dat.js';
import { ITEM_SP_TIME_OBJ, ITEM_SP_TIME_OBJ_SORT } from '@engine/equip/timeitem.dat.js';
import { CheckAndApplyItemSetEquipping } from '@engine/equip/itemset.h.js';
import { GetEquippedSPSubSPCardAndElse } from '@engine/status/equipped-sp.js';
import { EQUIP_REGION_ID_COUNT } from '@engine/const/EnumMigItemParamId.js';
import { CARD_REGION_ID_COUNT, CARD_REGION_ID_ENCHANT_BODY_1, CARD_REGION_ID_ENCHANT_SHOULDER_1 } from '@engine/runtime/common.js';
import { n_A_card, set_n_A_Equip, set_n_A_card } from '@engine/runtime/roro-state.js';
import { g_timeItemConf, g_timeItemConfEffective } from '@engine/runtime/global.js';

afterEach(() => {
    g_timeItemConf.fill(0);
    g_timeItemConfEffective.fill(true);
});

// 潜在覚醒、併用する豪傑または真理の解放、消費SP軽減コード、軽減量
it.each([
    [2808, 1348, 23585, 83], [2816, 1245, 23922, 79], [2820, 1348, 23723, 49],
    [2822, 1348, 23722, 19], [2832, 1348, 23572, 27], [2836, 1348, 23736, 99],
    [2840, 1348, 23440, 56], [2842, 1348, 23608, 17], [2844, 1348, 23570, 24],
    [2846, 1348, 23543, 27], [2850, 1348, 23606, 46], [2852, 1245, 23528, 29],
    [2854, 1245, 23920, 29], [2856, 1245, 23641, 24], [2871, 1348, 23770, 59],
])('潜在覚醒 %i のセットで消費SPを発動中だけ軽減する（#500）', (id, partner, code, amount) => {
    const cards = Array(CARD_REGION_ID_COUNT).fill(0);
    cards[CARD_REGION_ID_ENCHANT_BODY_1] = id;
    cards[CARD_REGION_ID_ENCHANT_SHOULDER_1] = partner;
    set_n_A_card(cards);
    set_n_A_Equip(Array(EQUIP_REGION_ID_COUNT).fill(0));
    CheckAndApplyItemSetEquipping();
    const setId = id + 1;
    expect(n_A_card).toContain(setId);
    const reduction = () => GetEquippedSPSubSPCardAndElse(code, null, false);
    expect(reduction()).toBe(0);
    expect(CardObjNew[setId][4]).toContain('10秒間');
    const effects = ITEM_SP_TIME_OBJ.filter(row => row?.[3].some(([kind, src]) => kind === 2 && src === setId));
    expect(effects).toHaveLength(1);
    const timeId = effects[0][0];
    expect(ITEM_SP_TIME_OBJ_SORT).toContain(timeId);
    g_timeItemConf[0] = timeId;
    expect(reduction()).toBe(amount);
    g_timeItemConfEffective[0] = false;
    expect(reduction()).toBe(0);
});
