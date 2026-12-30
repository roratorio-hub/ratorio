import { CardNumSearch, EquipNumSearch } from "../chara/chara.js";
import {
	EQUIP_REGION_ID_BODY, EQUIP_REGION_ID_HEAD_MID, EQUIP_REGION_ID_SHIELD, EQUIP_REGION_ID_SHOES,
} from "../const/EnumEquipRegionId.js";
import {
	CARD_ID_CATHERINE_GAEBOLG_SIGNED, CARD_ID_MORS_NECROMANCER, CARD_ID_RED_PEPPER_KAPPA,
	CARD_ID_SHINIGAMI_ANKOU,
} from "../equip/card.dat.js";
import {
	ITEM_ID_GEMINIS58NO_ME, ITEM_ID_SPUNTA_ARLMATI,
	ITEM_SET_ID_KAKUSE_SHINPOSHANO_ROBE_FUINSARETA_GROOM_UNDERNIGHT,
	ITEM_SET_ID_KAKUSE_SHINPOSHANO_ROBE_GROOM_UNDERNIGHT,
	ITEM_SET_ID_SHINPOSHANO_ROBE_FUINSARETA_GROOM_UNDERNIGHT,
	ITEM_SET_ID_SHINPOSHANO_ROBE_GROOM_UNDERNIGHT,
} from "../equip/item.dat.js";
import {
	CARD_REGION_ID_ACCESSORY_1, CARD_REGION_ID_ACCESSORY_2,
	CARD_REGION_ID_HEAD_TOP, CARD_REGION_ID_HEAD_MID, CARD_REGION_ID_HEAD_UNDER,
} from "../runtime/common.js";
import { n_A_BaseLV } from "../runtime/ro4-state.js";
import {
	n_A_BODY_DEF_PLUS, n_A_BODY_DEF_Transcendence, n_A_SHIELD_DEF_PLUS, n_A_SHIELD_DEF_Transcendence,
	n_A_SHOES_DEF_PLUS, n_A_SHOES_DEF_Transcendence,
} from "../runtime/roro-state.js";
import { n_A_PassSkill8 } from "../skill/skillstate.js";

// 各 dat.js で定数名のない内部ID。セットは itemset.dat.js の成立済みIDを参照する。
const CARD_ID_POPE_SUMMER = 3121; // 教皇の夏休み
const CARD_ID_MARAM_SUMMER = 4529; // マラムの夏休み
const CARD_ID_ENCHANT_WATCHDOG = 4651; // 最悪の番犬
const CARD_SET_ID_REGRET = 4398; // タナトスの記憶(後悔)＋天地崩壊
const CARD_SET_ID_ARROGANT_GRUDGE = 4486; // 傲慢なタナトスの怨望＋天地崩壊
const CARD_SET_ID_ICE_HORN = 3750; // アイスホーン＋異境の統轄者
const CARD_SET_ID_SEALED_ICE_HORN = 4291;
const CARD_SET_ID_BULGASARI = 4180; // ブルガサリ＋厄災の魔将
const CARD_SET_ID_SEALED_BULGASARI = 4311;
const CARD_SET_ID_FALSE_HEART_SWORDMAN = 4699; // 偽りの心臓＋無名のソードマン
const CARD_SET_ID_FALSE_HEART_MARGARETHA = 4701; // 偽りの心臓＋憤怒のアークビショップマーガレッタ(MVP)
const CARD_SET_ID_FALSE_HEART_TRENTINI = 4708; // 偽りの心臓＋憤怒のワンダラートレンティーニ(MVP)
const CARD_SET_ID_RITUAL_FALLEN_PRIEST = 4725; // 悪霊の儀式＋暴食の堕ちた大神官
const PET_ID_DESPAIR_GOD_MOROCC = 106; // 絶望の神モロク
const PET_ID_NACHT_SIEGER = 115; // ナハトズィーガー
const ITEM_ID_VOHU_MANAH = 5215; // ウォフマナフ
const ITEM_ID_KHSHATHRA_VAIRYA = 5366; // フシャスラワルヤ

function headCards(id) {
	return CardNumSearch(id, CARD_REGION_ID_HEAD_TOP) + CardNumSearch(id, CARD_REGION_ID_HEAD_MID)
		+ CardNumSearch(id, CARD_REGION_ID_HEAD_UNDER);
}

function petResistance(id) {
	return n_A_PassSkill8[0] === id && n_A_BaseLV >= 100 ? 50 : 0;
}

function rayArmorResistance() {
	const perRefine = 5 * EquipNumSearch(ITEM_SET_ID_SHINPOSHANO_ROBE_GROOM_UNDERNIGHT)
		+ 2 * EquipNumSearch(ITEM_SET_ID_SHINPOSHANO_ROBE_FUINSARETA_GROOM_UNDERNIGHT)
		+ 10 * EquipNumSearch(ITEM_SET_ID_KAKUSE_SHINPOSHANO_ROBE_GROOM_UNDERNIGHT)
		+ 5 * EquipNumSearch(ITEM_SET_ID_KAKUSE_SHINPOSHANO_ROBE_FUINSARETA_GROOM_UNDERNIGHT);
	let rate = perRefine * n_A_BODY_DEF_PLUS;
	if (n_A_BODY_DEF_Transcendence >= 1 && n_A_BODY_DEF_PLUS === 10
		&& EquipNumSearch(ITEM_ID_VOHU_MANAH, EQUIP_REGION_ID_BODY)) rate += 50;
	if (n_A_SHIELD_DEF_Transcendence >= 1 && n_A_SHIELD_DEF_PLUS === 10
		&& EquipNumSearch(ITEM_ID_SPUNTA_ARLMATI, EQUIP_REGION_ID_SHIELD)) rate += 50;
	if (n_A_SHOES_DEF_Transcendence >= 1 && n_A_SHOES_DEF_PLUS === 10
		&& EquipNumSearch(ITEM_ID_KHSHATHRA_VAIRYA, EQUIP_REGION_ID_SHOES)) rate += 50;
	return rate;
}

/** 敵の使用名に明記された専用軽減率（%）。属性耐性や同名のプレイヤースキル用効果は含めない。 */
export function specificResistance(skill) {
	let rate = 0;
	switch (skill) {
	case "ソニックブロー":
		rate = 100 * CardNumSearch(CARD_SET_ID_REGRET);
		break;
	case "スパイラルピアース":
		rate = 100 * CardNumSearch(CARD_SET_ID_ARROGANT_GRUDGE);
		break;
	case "Mサイキックウェーブ":
	case "Mレイオブジェネシス":
		// ジェミニ-S58の目（青）の純粋Agi条件はスタン・沈黙耐性のみ。
		rate = 30 * EquipNumSearch(ITEM_ID_GEMINIS58NO_ME, EQUIP_REGION_ID_HEAD_MID);
		if (skill === "Mサイキックウェーブ") {
			rate += 50 * CardNumSearch(CARD_SET_ID_FALSE_HEART_TRENTINI);
		} else {
			rate += rayArmorResistance() + petResistance(PET_ID_DESPAIR_GOD_MOROCC);
			rate += 50 * (headCards(CARD_ID_RED_PEPPER_KAPPA) + headCards(CARD_ID_POPE_SUMMER)
				+ CardNumSearch(CARD_ID_CATHERINE_GAEBOLG_SIGNED, CARD_REGION_ID_ACCESSORY_1)
				+ CardNumSearch(CARD_ID_CATHERINE_GAEBOLG_SIGNED, CARD_REGION_ID_ACCESSORY_2)
				+ CardNumSearch(CARD_SET_ID_FALSE_HEART_MARGARETHA)
				+ CardNumSearch(CARD_SET_ID_RITUAL_FALLEN_PRIEST));
		}
		break;
	case "Mコメット":
		rate = petResistance(PET_ID_NACHT_SIEGER)
			+ 50 * (headCards(CARD_ID_SHINIGAMI_ANKOU) + headCards(CARD_ID_MARAM_SUMMER)
				+ CardNumSearch(CARD_SET_ID_FALSE_HEART_SWORDMAN))
			+ 100 * CardNumSearch(CARD_SET_ID_BULGASARI)
			+ 30 * CardNumSearch(CARD_SET_ID_SEALED_BULGASARI);
		break;
	case "Mジャックフロスト":
		rate = 50 * headCards(CARD_ID_MORS_NECROMANCER)
			+ 100 * CardNumSearch(CARD_SET_ID_ICE_HORN)
			+ 30 * CardNumSearch(CARD_SET_ID_SEALED_ICE_HORN);
		break;
	case "ヘルジャッジメント":
	case "デモニックヘルジャッジメント":
		rate = 50 * CardNumSearch(CARD_ID_ENCHANT_WATCHDOG);
		break;
	}
	return Math.min(100, rate);
}
