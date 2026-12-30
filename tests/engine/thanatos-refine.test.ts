import { expect, it } from 'vitest';
import { CheckAndApplyItemSetEquipping } from '@engine/equip/itemset.h.js';
import { GetEquippedSPSubSPCardAndElse } from '@engine/status/equipped-sp.js';
import { CARD_ID_ENCHANT_EIYUNO_GAIKA } from '@engine/equip/card.dat.js';
import { EQUIP_REGION_ID_COUNT } from '@engine/const/EnumMigItemParamId.js';
import { CARD_REGION_ID_COUNT, CARD_REGION_ID_ENCHANT_BODY_1, CARD_REGION_ID_SHOULDER } from '@engine/runtime/common.js';
import { set_n_A_Equip, set_n_A_card, set_n_A_SHOULDER_DEF_PLUS, set_n_A_BODY_DEF_PLUS } from '@engine/runtime/roro-state.js';
import { ITEM_SP_RESIST_ELM_DARK, ITEM_SP_RESIST_ELM_WIND, ITEM_SP_RESIST_ELM_WATER, ITEM_SP_RESIST_ELM_POISON } from '@engine/const/EnumItemSpId.js';

it.each([
    ['タナトスの記憶(後悔)', 2428, ITEM_SP_RESIST_ELM_DARK],
    ['タナトスの記憶(憤怒)', 2429, ITEM_SP_RESIST_ELM_WIND],
    ['傲慢なタナトスの怨望', 4484, ITEM_SP_RESIST_ELM_WATER],
    ['傲慢なタナトスの恐怖', 4487, ITEM_SP_RESIST_ELM_POISON],
] as const)('%s と英雄の凱歌は肩の精錬値を参照する（#1470）', (_, card, resistance) => {
    function total(refine: number, withSet: boolean) {
        const cards = Array(CARD_REGION_ID_COUNT).fill(0);
        cards[CARD_REGION_ID_SHOULDER] = card;
        if (withSet) cards[CARD_REGION_ID_ENCHANT_BODY_1] = CARD_ID_ENCHANT_EIYUNO_GAIKA;
        set_n_A_card(cards);
        set_n_A_Equip(Array(EQUIP_REGION_ID_COUNT).fill(0));
        set_n_A_SHOULDER_DEF_PLUS(refine);
        set_n_A_BODY_DEF_PLUS(9);
        CheckAndApplyItemSetEquipping();
        return GetEquippedSPSubSPCardAndElse(resistance, null, false);
    }
    expect(total(0, true)).toBe(0);
    expect(total(1, true)).toBe(10);
    expect(total(7, true)).toBe(70);
    expect(total(7, false)).toBe(21);
});
