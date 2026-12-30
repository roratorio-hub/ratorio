import { CardNumSearch, EquipNumSearch } from "../chara/chara.js";
import {
	EQUIP_REGION_ID_ARMS, EQUIP_REGION_ID_ARMS_LEFT, EQUIP_REGION_ID_BODY, EQUIP_REGION_ID_HEAD_TOP,
	EQUIP_REGION_ID_SHIELD, EQUIP_REGION_ID_SHOES, EQUIP_REGION_ID_SHOULDER,
} from "../const/EnumEquipRegionId.js";
import { JOB_ID_GENETIC, JOB_ID_MECHANIC, JOB_ID_SUMMONER } from "../const/EnumJobId.js";
import { IsSameJobClass } from "../data/mig.job.h.js";
import {
	CARD_ID_OGONCHU, CARD_SET_ID_ENCHANT_KIGENNO_O_FUINSARETA_ORC_HERO,
	CARD_SET_ID_ENCHANT_KIGENNO_O_ORC_HERO,
	CARD_ID_MUGENNO_TAO_GUNKA, CARD_SET_ID_ENCHANT_EIYUNO_GAIKA_MAKENSHI_THANATOSNO_SHINENTAI,
	CARD_SET_ID_ENCHANT_YAKUSAINO_MASHO_TIME_HOLDER,
	CARD_SET_ID_ENCHANT_KYOKUGENNO_MARYOKU_KAKUSE_EIKOWO_TATAESHI_OKEN,
	CARD_SET_ID_ENCHANT_KYOKUGENNO_MARYOKU_KAKUSE_HAMETSUWO_MATOISHI_GOKEN,
	CARD_SET_ID_ENCHANT_KYOKUGENNO_MARYOKU_KAKUSE_KONO_SOZIN,
	CARD_SET_ID_ENCHANT_ZOFUKUSARETA_ENBO_SHINEN_ARMS_V1,
	CARD_SET_ID_ENCHANT_ZOFUKUSARETA_ENBO_SHINEN_ARMS_V2,
	CARD_SET_ID_ENCHANT_ZOFUKUSARETA_ENBO_SHINEN_ARMS_V3,
} from "../equip/card.dat.js";
import {
	ITEM_ID_ANSONINO_FUKU, ITEM_ID_KINGYUKYUNO_MAIL, ITEM_ID_KYOKAIKYUNO_MAIL, ITEM_ID_MAD_HATTER,
	ITEM_SET_ID_ARABIAN_MANT_EFREET_CARD, ITEM_SET_ID_ARABIAN_MANT_FUINSARETA_EFREET_CARD,
	ITEM_SET_ID_KUWAETA_HEARTNO_ACE_GAMBLER_SEAL,
	ITEM_ID_GUARDIAN_KNIGHTS_CRYMORE, ITEM_ID_ROYAL_SAGE_BOOK, ITEM_ID_RIKUTO_SANRYAKU,
	ITEM_ID_IMPERIAL_SCULL_ROBE, ITEM_ID_GRACE_SCULL_ROBE, ITEM_ID_KAKUSE_KONO_SOZIN,
} from "../equip/item.dat.js";
import { PET_ID_OSENSARETA_SAMAYOUMONO, PET_ID_GROOM_UNDERNIGHT } from "../equip/pet.dat.js";
import { LearnedSkillSearch } from "../bridge/skill-search-bridge.js";
import { SKILL_ID_ESFU } from "../skill/skill.dat.js";
import {
	CARD_REGION_ID_ACCESSORY_1, CARD_REGION_ID_ACCESSORY_2, CARD_REGION_ID_HEAD_MID,
	CARD_REGION_ID_HEAD_TOP, CARD_REGION_ID_HEAD_UNDER, CARD_REGION_ID_SHIELD,
} from "../runtime/common.js";
import { n_A_BaseLV } from "../runtime/ro4-state.js";
import {
	n_A_BODY_DEF_PLUS, n_A_Equip, n_A_HEAD_DEF_PLUS, n_A_SHIELD_DEF_PLUS, n_A_SHIELD_DEF_Transcendence,
	n_A_SHOES_DEF_PLUS, n_A_SHOULDER_DEF_PLUS, n_A_Weapon_ATKplus, n_A_Weapon_Transcendence,
	n_A_Weapon2_ATKplus, n_A_Weapon2_Transcendence,
} from "../runtime/roro-state.js";
import { n_A_PassSkill8 } from "../skill/skillstate.js";

// 各 .dat.js でまだ定数名のない内部ID。通常版のコトネスには耐性がない。
const CARD_ID_SIGNED_REBELLION_COTNESS = 3425;
const CARD_SET_ID_THANATOS_FUNNU_TENCHI_HOKAI = 4400;
const CARD_ID_GREEDY_CLOCKMAKER_BURKE = 4584;
const CARD_ID_TRANSCENDENT_TAO_GUNKA = 4026; // 超越したタオグンカ
const CARD_ID_ARROGANT_THANATOS = 4471; // 傲慢なタナトス
const CARD_SET_ID_OZYO_MARE_ARCANA = 4728; // 王女メア＋アルカナ
const CARD_ID_GLUTTONY = 4181; // グラトニー
const CARD_ID_SEALED_GLUTTONY = 4300; // 封印されたグラトニー
const CARD_SET_ID_ULTIMATE_RASGAND_FORBIDDEN_CONSTRUCTION = 4722; // 究極のラスガンド＋禁断の構築

const ITEM_ID_NYX_GRATIA = 5794; // ニクス・グラーティア
const ITEM_ID_DIMENSION_CRIMINAL_ARC = 5792; // ディメンションクリミナルアーク
const ITEM_ID_RADIANT_ABYSS_GREAVES = 5910; // レイディアントアビスグリーブ
const ITEM_ID_CURSED_PRINCE_GUARD = 5365; // カースドプリンスガード
const PET_ID_ZYUSATSUNO_HIMERMEZ = 113; // 呪殺のヒメルメズ
const PET_ID_BEELZEBUB = 112; // ヴェルゼブブ

// charaData は算出済みの能力値のみ。装備・精錬値は同じ計算で確定した状態から読む。
// セット効果は CheckAndApplyItemSetEquipping が追加した成立済みのIDだけを参照する。
/** クリティカルスラッシュ専用の軽減率（%）。一般の耐性上限と異なり100%軽減を許す。 */
export function criticalSlashResistance(charaData) {
	if (EquipNumSearch(ITEM_SET_ID_KUWAETA_HEARTNO_ACE_GAMBLER_SEAL)
		|| EquipNumSearch(ITEM_SET_ID_ARABIAN_MANT_EFREET_CARD)
		|| CardNumSearch(CARD_SET_ID_ENCHANT_KIGENNO_O_ORC_HERO)
		|| CardNumSearch(CARD_SET_ID_THANATOS_FUNNU_TENCHI_HOKAI)
		|| CardNumSearch(CARD_ID_GREEDY_CLOCKMAKER_BURKE, CARD_REGION_ID_SHIELD)) {
		return 100;
	}
	if (n_A_BODY_DEF_PLUS >= 9 && EquipNumSearch(ITEM_ID_ANSONINO_FUKU, EQUIP_REGION_ID_BODY)) return 100;
	if (n_A_BODY_DEF_PLUS >= 8) {
		if (EquipNumSearch(ITEM_ID_KYOKAIKYUNO_MAIL, EQUIP_REGION_ID_BODY) && IsSameJobClass(JOB_ID_MECHANIC)) return 100;
		if (EquipNumSearch(ITEM_ID_KINGYUKYUNO_MAIL, EQUIP_REGION_ID_BODY) && IsSameJobClass(JOB_ID_GENETIC)) return 100;
	}

	let rate = 0;
	if (EquipNumSearch(ITEM_ID_MAD_HATTER, EQUIP_REGION_ID_HEAD_TOP)) {
		rate += 20;
		if (n_A_HEAD_DEF_PLUS >= 5) rate += 30;
		if (n_A_HEAD_DEF_PLUS >= 7) rate += 50;
	}
	if (EquipNumSearch(ITEM_SET_ID_ARABIAN_MANT_FUINSARETA_EFREET_CARD)) rate += 30;
	if (CardNumSearch(CARD_SET_ID_ENCHANT_KIGENNO_O_FUINSARETA_ORC_HERO)) rate += 30;
	rate += 50 * CardNumSearch(CARD_ID_SIGNED_REBELLION_COTNESS, CARD_REGION_ID_ACCESSORY_1);
	rate += 50 * CardNumSearch(CARD_ID_SIGNED_REBELLION_COTNESS, CARD_REGION_ID_ACCESSORY_2);
	if (n_A_PassSkill8[0] === PET_ID_OSENSARETA_SAMAYOUMONO && n_A_BaseLV >= 100) rate += 50;
	return Math.min(100, rate);
}

function headCardCount(cardId) {
	return CardNumSearch(cardId, CARD_REGION_ID_HEAD_TOP)
		+ CardNumSearch(cardId, CARD_REGION_ID_HEAD_MID)
		+ CardNumSearch(cardId, CARD_REGION_ID_HEAD_UNDER);
}

function weaponReflectionReduction(slot, refine) {
	const id = n_A_Equip[slot];
	// グラストヘイムの武器14種と六韜三略。二刀時は効果を持つ側の精錬値を使う。
	if ((id >= ITEM_ID_GUARDIAN_KNIGHTS_CRYMORE && id <= ITEM_ID_ROYAL_SAGE_BOOK)
		|| id === ITEM_ID_RIKUTO_SANRYAKU) return 10 * refine;
	if (id === ITEM_ID_KAKUSE_KONO_SOZIN && CardNumSearch(CARD_SET_ID_ENCHANT_KYOKUGENNO_MARYOKU_KAKUSE_KONO_SOZIN)) return 10 * refine;
	// 増幅された怨望＋思念体武器。3730・3731のみ精錬によらず50%の別セット。
	if (id >= 3707 && id <= 3745 && id !== 3730 && id !== 3731
		&& CardNumSearch(CARD_SET_ID_ENCHANT_ZOFUKUSARETA_ENBO_SHINEN_ARMS_V1)) return 10 * refine;
	return 0;
}

/** 一部のダメージを反射する効果で受けるダメージの軽減。マックスペインには適用しない。 */
export function reflectionResistance() {
	let rate = 50 * headCardCount(CARD_ID_MUGENNO_TAO_GUNKA) + 100 * headCardCount(CARD_ID_TRANSCENDENT_TAO_GUNKA);
	rate += weaponReflectionReduction(EQUIP_REGION_ID_ARMS, n_A_Weapon_ATKplus);
	rate += weaponReflectionReduction(EQUIP_REGION_ID_ARMS_LEFT, n_A_Weapon2_ATKplus);
	const robe = n_A_Equip[EQUIP_REGION_ID_BODY];
	if ((robe === ITEM_ID_IMPERIAL_SCULL_ROBE || robe === ITEM_ID_GRACE_SCULL_ROBE) && LearnedSkillSearch(SKILL_ID_ESFU) >= 10) {
		rate += (robe === ITEM_ID_GRACE_SCULL_ROBE ? 10 : 3) * n_A_BODY_DEF_PLUS;
	}
	rate += 10 * CardNumSearch(CARD_SET_ID_ENCHANT_EIYUNO_GAIKA_MAKENSHI_THANATOSNO_SHINENTAI);
	rate += 10 * CardNumSearch(CARD_SET_ID_ENCHANT_YAKUSAINO_MASHO_TIME_HOLDER);
	rate += 50 * CardNumSearch(CARD_SET_ID_ENCHANT_KYOKUGENNO_MARYOKU_KAKUSE_EIKOWO_TATAESHI_OKEN);
	rate += 50 * CardNumSearch(CARD_SET_ID_ENCHANT_KYOKUGENNO_MARYOKU_KAKUSE_HAMETSUWO_MATOISHI_GOKEN);
	rate += 50 * CardNumSearch(CARD_SET_ID_ENCHANT_ZOFUKUSARETA_ENBO_SHINEN_ARMS_V2);
	rate += 50 * CardNumSearch(CARD_SET_ID_ENCHANT_ZOFUKUSARETA_ENBO_SHINEN_ARMS_V3);
	if (n_A_PassSkill8[0] === PET_ID_GROOM_UNDERNIGHT && n_A_BaseLV >= 100) rate += 10;
	return Math.min(100, rate);
}

/** テトラボルテックス専用の軽減率（%）。負値は被ダメージ増加。 */
export function tetraResistance(charaData) {
	let rate = 100 * headCardCount(CARD_ID_ARROGANT_THANATOS);
	if (CardNumSearch(CARD_SET_ID_OZYO_MARE_ARCANA)) rate += 100;
	if (n_A_PassSkill8[0] === PET_ID_ZYUSATSUNO_HIMERMEZ && n_A_BaseLV >= 100) rate += 50;
	if (EquipNumSearch(ITEM_ID_NYX_GRATIA, EQUIP_REGION_ID_SHOULDER)) {
		// 説明文の「サモナー系が装備時」は精錬値条件とは独立に扱う。
		if (n_A_SHOULDER_DEF_PLUS === 10) rate += 25;
		if (IsSameJobClass(JOB_ID_SUMMONER)) rate -= 25;
	}
	return Math.min(100, rate);
}

function hasDimGlacierResistance(region, refine, transcendence) {
	// item.dat.js のディムグレイシア武器25種は連番。左右別々に精錬値と超越段階を判定する。
	const id = n_A_Equip[region];
	return id >= 5296 && id <= 5320 && refine === 10 && transcendence >= 2;
}

/** Mクラウドキル専用の軽減率（%）。毒属性耐性はここでは加算しない。 */
export function cloudResistance(charaData) {
	let rate = 50 * headCardCount(CARD_ID_GLUTTONY) + 15 * headCardCount(CARD_ID_SEALED_GLUTTONY);
	if (CardNumSearch(CARD_SET_ID_ULTIMATE_RASGAND_FORBIDDEN_CONSTRUCTION)) rate += 50;
	if (n_A_PassSkill8[0] === PET_ID_BEELZEBUB && n_A_BaseLV >= 100) rate += 50;
	if (n_A_SHOULDER_DEF_PLUS === 10 && EquipNumSearch(ITEM_ID_DIMENSION_CRIMINAL_ARC, EQUIP_REGION_ID_SHOULDER)) rate += 50;
	if (n_A_SHOES_DEF_PLUS === 10 && EquipNumSearch(ITEM_ID_RADIANT_ABYSS_GREAVES, EQUIP_REGION_ID_SHOES)) rate += 50;
	if (n_A_SHIELD_DEF_PLUS === 10 && n_A_SHIELD_DEF_Transcendence >= 1
		&& EquipNumSearch(ITEM_ID_CURSED_PRINCE_GUARD, EQUIP_REGION_ID_SHIELD)) rate += 50;
	if (hasDimGlacierResistance(EQUIP_REGION_ID_ARMS, n_A_Weapon_ATKplus, n_A_Weapon_Transcendence)) rate += 50;
	if (hasDimGlacierResistance(EQUIP_REGION_ID_ARMS_LEFT, n_A_Weapon2_ATKplus, n_A_Weapon2_Transcendence)) rate += 50;
	return Math.min(100, rate);
}

/** アースクエイク用。ほかの魔法を無効にするかはスキルごとに判断する。 */
export function hasGoldenThiefBug(charaData) {
	return CardNumSearch(CARD_ID_OGONCHU, CARD_REGION_ID_SHIELD) > 0;
}
