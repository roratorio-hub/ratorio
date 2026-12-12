import { describe, it, expect, beforeAll } from 'vitest';
import { EQUIP_REGION_ID_COUNT } from '@engine/const/EnumMigItemParamId.js';

let CheckAndApplyItemSetEquipping: any;

beforeAll(async () => {
	const mod = await import('/workspace/ratorio/engine/equip/itemset.h.js');
	CheckAndApplyItemSetEquipping = mod.CheckAndApplyItemSetEquipping;
});

describe('itemset.h', () => {

	describe('CheckAndApplyItemSetEquipping', () => {
		it('空の w_SE でエラーなく完了', () => {
			// EQUIP_REGION_ID_COUNT は const 化され書き換え不能。実値のままループさせる。
			(globalThis as any).CARD_REGION_ID_COUNT = 0;
			(globalThis as any).ITEM_ID_NOEQUIP_SET = 0;
			(globalThis as any).CARD_ID_NONE = 0;
			(window as any).w_SE = [];
			(window as any).n_A_Equip = [];
			(window as any).n_A_card = [];
			expect(() => CheckAndApplyItemSetEquipping()).not.toThrow();
		});
	});

});
