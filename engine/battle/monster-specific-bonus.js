import { GetEquippedTotalSPCardAndElse, GetEquippedTotalSPEquip } from "../bridge/stallcalc-bridge.js";
import { ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_OFFSET, ITEM_SP_SKILL_DAMAGE_OFFSET } from "../const/EnumItemSpId.js";

// 旧能力コードでは 1000〜2999 が個別特化、3000〜4999 が個別耐性。
// 5000 以降はスキルダメージ。IDが収まらない敵の個別補正には別の格納方法が必要。
const RESIST_OFFSET = 3000;

function total(id, offset, end) {
	if (!Number.isInteger(id) || id < 0 || id >= end - offset) return 0;
	return GetEquippedTotalSPEquip(offset + id) + GetEquippedTotalSPCardAndElse(offset + id);
}

export function getMonsterPhysicalBonus(id) {
	return total(id, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_OFFSET, RESIST_OFFSET);
}

export function getMonsterResistance(id) {
	return total(id, RESIST_OFFSET, ITEM_SP_SKILL_DAMAGE_OFFSET);
}
