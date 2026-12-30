/**
 * 被ダメージ計算関連の分割（Phase 3c）。
 *
 * calcReceivedDamage / calcReceivedMagicDamage / getResistanceOfEnvironment /
 * BattleHiDamMaxPain を battlecalc.js から移動。
 *
 * wRef1 / wRef2 / wRef3 は元 battlecalc.js の
 * モジュールレベル scratch 変数のうち、このファイル内の関数からのみ参照されていた
 * （battlecalc.js 外・他関数からの参照なしを確認済み）ため、このファイルのモジュール
 * ローカル変数として移設した。
 */
import { mitigateHit, maxPainHit } from "./incoming-defense.js";
import { HtmlCreateTextNode, HtmlRemoveAllChild } from "../runtime/util.js";
import { CCharaConfCustomDef } from "../chara/CCharaConfCustomDef.js";
import { CCharaConfNizi } from "../chara/CCharaConfNizi.js";
import { CARD_ID_ENCHANT_UCHUKONGEN_GENZYU } from "../equip/card.dat.js";
import { CardNumSearch, EquipNumSearch, TimeItemNumSearch } from "../chara/chara.js";
import {
    CHARA_DATA_INDEX_DEF_DIV, CHARA_DATA_INDEX_DEF_MINUS, CHARA_DATA_INDEX_MAXHP, CHARA_DATA_INDEX_MDEF_DIV,
    CHARA_DATA_INDEX_MDEF_MINUS
} from "../const/EnumCharaDataIndex.js";
import {
    ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_PSYCO, ELM_ID_UNDEAD, ELM_ID_VANITY
} from "../const/EnumElmId.js";
import {
    EQUIP_REGION_ID_ARMS, EQUIP_REGION_ID_ARMS_LEFT, EQUIP_REGION_ID_SHIELD
} from "../const/EnumEquipRegionId.js";
import { ITEM_DATA_INDEX_POWER } from "../const/EnumItemDataIndex.js";
import {
    ITEM_SP_PHYSICAL_RESIST_SIZE_SMALL, ITEM_SP_REFLECT_PHYSICAL_DAMAGE, ITEM_SP_RESIST_BOSS,
    ITEM_SP_RESIST_ELM_VANITY, ITEM_SP_RESIST_LONGRANGE, ITEM_SP_RESIST_MONSTER_ELM_VANITY, ITEM_SP_RESIST_NOTBOSS,
    ITEM_SP_RESIST_PLAYER_ALL, ITEM_SP_RESIST_PLAYER_DORAM, ITEM_SP_RESIST_PLAYER_HUMAN, ITEM_SP_RESIST_RACE_HUMAN,
    ITEM_SP_RESIST_RACE_HUMAN_NOT_PLAYER, ITEM_SP_RESIST_RACE_SOLID, ITEM_SP_RESIST_SIZE_SMALL
} from "../const/EnumItemSpId.js";
import { MONSTER_BOSSTYPE_BOSS } from "../const/EnumMonsterBossType.js";
import {
    MONSTER_DATA_EXTRA_INDEX_ATK_MAX, MONSTER_DATA_EXTRA_INDEX_ATK_MIN, MONSTER_DATA_EXTRA_INDEX_MATK_MAX, MONSTER_DATA_EXTRA_INDEX_MATK_MIN,
    MONSTER_DATA_INDEX_ID, MONSTER_DATA_INDEX_ELEMENT, MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_QUALIFIED, MONSTER_DATA_INDEX_RACE,
    MONSTER_DATA_INDEX_RANGE, MONSTER_DATA_INDEX_STR, MONSTER_DATA_INDEX_BOSS_TYPE, MONSTER_DATA_INDEX_SIZE
} from "../const/EnumMonsterDataIndex.js";
import {
    RACE_ID_ANIMAL, RACE_ID_DEMON, RACE_ID_FISH, RACE_ID_HUMAN, RACE_ID_PLANT
} from "../const/EnumRaceId.js";
import { zokusei } from "../data/element-affinity.dat.js";
import { NumSearch } from "../bridge/stallcalc-bridge.js";
import { getMonsterResistance } from "./monster-specific-bonus.js";
import {
    ITEM_ID_ABANDONED_CLOAK, ITEM_ID_ANCIENT_MEGALIS_MANT, ITEM_ID_AURORA_CURTAIN_ROBE, ITEM_ID_BLACK_VEIL,
    ITEM_ID_BURNING_FISH_CLOAK, ITEM_ID_DISCARDED_CAPE, ITEM_ID_DISTORTED_MAGIC_HOOD, ITEM_ID_DRAGON_SCALE_SHAWL,
    ITEM_ID_FROZEN_SCALE_SHAWL, ITEM_ID_GOOGLE_HAT, ITEM_ID_KETTONO_RYU_BOSHI, ITEM_ID_KIGURUMI_BEARDOLL,
    ITEM_ID_MARAN_KAIZOKUDANBO, ITEM_ID_NEKOKATAR_TSUNA, ITEM_ID_NEKORYOTEKEN_TACHIUO,
    ITEM_ID_NEKORYOTEONO_KUROMAGURO, ITEM_ID_NEKORYOTETSUE_KAZIKI, ITEM_ID_NEKOTANKEN_AZI, ITEM_ID_NEKOYUMI_KANI,
    ITEM_ID_NIZIIRONO_TSUBASA, ITEM_ID_OZ_MAGMA_HOOD, ITEM_ID_REQUIEM_BOOTS, ITEM_ID_REQUIEM_CLAYMORE,
    ITEM_ID_REQUIEM_GREATBOW, ITEM_ID_REQUIEM_KATAR, ITEM_ID_REQUIEM_LANCE, ITEM_ID_REQUIEM_MANT,
    ITEM_ID_REQUIEM_ROBE, ITEM_ID_REQUIEM_SHIELD, ITEM_ID_REQUIEM_SUIT, ITEM_ID_REQUIEM_TWOHANDAXE,
    ITEM_ID_REQUIEM_WIZARDSTUFF, ITEM_ID_SHINKAI_SEIBUTSUNO_MANT, ITEM_ID_TAURUS_HAT, ITEM_ID_USUDUKIYONO_BOSHI,
    ITEM_ID_YAGIGENO_MUFFLER, ITEM_ID_ZIKKEN_SEITAI_GOATGATA_CAP, ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_ARMOR,
    ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_BOOTS, ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_MANT,
	ITEM_ID_DARK_COUNTRY_CLOAK,
    ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_RING, ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_ROBE, ItemObjNew
} from "../equip/item.dat.js";
import { LearnedSkillSearch } from "../skill/learnedskill.js";
import {
    MOB_CONF_PLAYER_ID_SENTO_AREA, MOB_CONF_PLAYER_ID_SENTO_AREA_YE_COLOSSEUM, MOB_CONF_PLAYER_ID_SHUZOKU,
    MOB_CONF_PLAYER_ID_SHUZOKU_DORAM, MOB_CONF_PLAYER_ID_SHUZOKU_HUMAN, n_B_TAISEI
} from "../monster/mobconfplayer.js";
import { MONSTER_ID_PLAYER } from "../monster/monster.dat.js";
import { GetMonseterElmBasicType } from "../monster/monster.h.js";
import {
    MONSTER_GROUP_ID_ABYSS_LAKE_CHIKA_DOKUTSU_04, MONSTER_GROUP_ID_BALMUNT_TE_DAIYOKUZYO_MEDITATIO,
    MONSTER_GROUP_ID_BOKUTSUONO_DOKUTSU, MONSTER_GROUP_ID_CHIKA_HAISUIRO, MONSTER_GROUP_ID_EIYUENCHANT,
    MONSTER_GROUP_ID_FROZEN_MEMORY, MONSTER_GROUP_ID_GENSONO_KITA_DOKUTSU_RUWANDA,
    MONSTER_GROUP_ID_HAIKI_ZIKKENTAI_YUGIZYO_RUDUS_4F, MONSTER_GROUP_ID_HEARTHUNTER, MONSTER_GROUP_ID_JOR_BACK3,
    MONSTER_GROUP_ID_MANUKU, MONSTER_GROUP_ID_MAZINDEN, MONSTER_GROUP_ID_MOROC,
    MONSTER_GROUP_ID_MURASAKI_IRONO_SHINKAI_DOKUTSU_KASO, MONSTER_GROUP_ID_MURASAKI_IRONO_SHINKAI_DOKUTSU_ZYOSO,
    MONSTER_GROUP_ID_NEZIRIAN_TEKOKU, MONSTER_GROUP_ID_OS_NIZI_SOSAKU, MONSTER_GROUP_ID_OZNO_MEIRO,
    MONSTER_GROUP_ID_PAGE250, MONSTER_GROUP_ID_PLAINS_DISTORTED_BY_MAGIC, MONSTER_GROUP_ID_ROCKRIDGE,
    MONSTER_GROUP_ID_SEITAI, MONSTER_GROUP_ID_SPRENDED, MONSTER_GROUP_ID_SUTERARETA_ANA_01,
    MONSTER_GROUP_ID_SUTERARETA_ANA_02, MONSTER_GROUP_ID_THANATOS, MONSTER_GROUP_ID_TOKEITO, MONSTER_GROUP_ID_VERNAR,
	MONSTER_GROUP_ID_PUMPKIN_FARM,
    MONSTER_GROUP_ID_YUGANDA_MEIKYUNO_MORI, MonsterGroupObj
} from "../monster/monstergroup.dat.js";
import {
    n_A_BODY_DEF_PLUS, n_A_BodyZokusei, n_A_DEX, n_A_Equip, n_A_HEAD_DEF_PLUS, n_A_LUK, n_A_SHIELD_DEF_PLUS,
    n_A_SHOES_DEF_PLUS, n_A_SHOULDER_DEF_PLUS, n_A_Weapon2_ATKplus, n_A_Weapon_ATKplus
} from "../runtime/roro-state.js";
import {
    SKILL_ID_DEATH_BOUND, SKILL_ID_DEFENDER, SKILL_ID_DIVINE_PROTECTION, SKILL_ID_ENERGY_COAT, SKILL_ID_HASAICHU,
    SKILL_ID_HITO_DAICHINO_KENKYU, SKILL_ID_IRON_HOWLING, SKILL_ID_KONGO, SKILL_ID_NATURE_PROTECTION,
    SKILL_ID_RANGER_MAIN, SKILL_ID_REFLECT_SHIELD, SKILL_ID_SERE_SUPPORT_SKILL, SKILL_ID_SHIELD_SPELL_REFLECT,
    SKILL_ID_TAIYONO_ANRAKU, SKILL_ID_TAIYOTO_TSUKITO_HOSHINO_HI, SKILL_ID_UZUKUMARU
} from "../skill/skill.dat.js";
import { TIME_ITEM_ID_WOLF_HEZIN } from "../equip/timeitem.dat.js";
import { CBattleCalcInfo } from "./CBattleCalcInfo.js";
import { __DIG3, g_confDataNizi, g_objCharaConfCustomDef } from "../runtime/global.js";
import { CS } from "./calc-state.js";
import { GetMres, GetRes } from "../chara/hmjob.js";
import { n_A_ActiveSkill, n_A_ActiveSkillLV, n_A_BaseLV, n_SieldSp, n_tok } from "../runtime/ro4-state.js";
import {
    ID_BUFF_MANUK_ISHI, ID_BUFF_VESPER_HONEY, UsedSkillSearch, n_A_PassSkill4, n_A_PassSkill7
} from "../skill/skillstate.js";
import * as skillState from "../skill/skillstate.js";
import { BattleCalc999, DamageModifierOfArea } from "../bridge/battlecalc-bridge.js";

let wRef1 = [];
let wRef2 = [];
let wRef3 = [];

// 防御支援の手動設定がない版でも既存の装備効果は適用する。
const { ID_BUFF_STONE_SKIN, ID_BUFF_ANTI_MAGIC } = skillState;

// ウルフヘジンはストーンスキンLv6（20%）。手動設定分と重複させない。
function stoneSkinRate() {
	const manual = ID_BUFF_STONE_SKIN == null ? 0 : [0, 20, 40][n_A_PassSkill7[ID_BUFF_STONE_SKIN]] ?? 0;
	return Math.max(manual, TimeItemNumSearch(TIME_ITEM_ID_WOLF_HEZIN) ? 20 : 0);
}

export function antiMagicRate() {
	return ID_BUFF_ANTI_MAGIC == null ? 0 : [0, 20, 40, 60][n_A_PassSkill7[ID_BUFF_ANTI_MAGIC]] ?? 0;
}

// 同系統の軽減は最も大きい効果だけを適用。
function defenseBuffRate(magic) {
	let ratio = magic ? antiMagicRate() : stoneSkinRate();
	let prefetch = 0;
	if (UsedSkillSearch(SKILL_ID_KONGO)) {
		// 金剛
		ratio = Math.max(ratio, 90);
	}
	if (UsedSkillSearch(SKILL_ID_UZUKUMARU)) {
		// うずくまる
		if (!magic && n_B_TAISEI[MOB_CONF_PLAYER_ID_SENTO_AREA] == MOB_CONF_PLAYER_ID_SENTO_AREA_YE_COLOSSEUM) {
			ratio = Math.max(ratio, 50);
		} else {
			ratio = Math.max(ratio, 80);
		}
	}
	prefetch = UsedSkillSearch(SKILL_ID_NATURE_PROTECTION);
	if (prefetch > 0) {
		// ネイチャープロテクション
		ratio = Math.max(ratio, [0, 30, 45, 60, 80, 95][prefetch]);
	}
	prefetch = UsedSkillSearch(SKILL_ID_IRON_HOWLING);
	if (prefetch > 0) {
		// アイアンハウリング
		ratio = Math.max(ratio, 15 + 5 * prefetch);
	}
	return Math.min(95, ratio);
}

// パルスストライクIIで確認できた支援だけを反映する。
export function pulseBuffRate() {
	if (UsedSkillSearch(SKILL_ID_KONGO)) return 90;
	if (UsedSkillSearch(SKILL_ID_UZUKUMARU)) return 80;
	return 0;
}

// 画面描画や反射の再計算を伴わない物理ダメージ。敵スキルの手入力にも使う。
function physicalDamageRolls(charaData, mobData, skillRatioRaw, attackElementalRaw, overrides = {}) {
	let w_HiDam = [];
	/* ATK依存攻撃力: ボス耐性などの減衰を受ける */
	let mobMaxATK = mobData[MONSTER_DATA_EXTRA_INDEX_ATK_MAX];
	let mobMinATK = mobData[MONSTER_DATA_EXTRA_INDEX_ATK_MIN];
	/* STR依存攻撃力 ボス耐性などの減衰を受けない */
	let mobStATK = mobData[MONSTER_DATA_INDEX_LEVEL] * 2;
	if(mobData[MONSTER_DATA_INDEX_QUALIFIED] == 1){
		mobStATK = mobData[MONSTER_DATA_INDEX_LEVEL] + mobData[MONSTER_DATA_INDEX_STR];
	}
	if(mobMinATK <= mobStATK) mobMinATK = mobStATK;
	if(mobMinATK > mobMaxATK){
		mobMinATK = mobMaxATK - 1;
		mobStATK = mobMaxATK - 1;
	}
	mobMinATK -= mobStATK;
	mobMaxATK -= mobStATK;
	w_HiDam[0] = mobMinATK;
	w_HiDam[1] = (mobMinATK *5 + mobMaxATK) /6;
	w_HiDam[2] = (mobMinATK *4 + mobMaxATK *2) /6;
	w_HiDam[3] = (mobMinATK + mobMaxATK) /2;
	w_HiDam[4] = (mobMinATK *2 + mobMaxATK *4) /6;
	w_HiDam[5] = (mobMinATK + mobMaxATK *5) /6;
	w_HiDam[6] = mobMaxATK;
	if(mobMinATK == mobMaxATK){
		for(var i=0;i<=6;i++) w_HiDam[i] = mobMaxATK;
	}
	
	if (skillRatioRaw === undefined || attackElementalRaw === undefined) {
		return;
	}
	const skill_ratio = Math.min(60000, Math.max(100, Number(skillRatioRaw) || 100));
	const attack_elemental = Number(attackElementalRaw);
	w_HiDam = w_HiDam.map(damage => Math.floor(damage * skill_ratio / 100));
	mobStATK = Math.floor(mobStATK * skill_ratio / 100);

	const defense = skillDefense(charaData, mobData, attack_elemental, false, overrides.armorElement);
	const rule = { ranged: mobData[MONSTER_DATA_INDEX_RANGE] >= 4, ...overrides };
	return w_HiDam.map(damage => mitigateHit(damage, mobStATK, defense, rule));
}

/**
 * 被ダメージを計算する. 戻り値を持つが関数内部で被ダメージ表示も行っている
 * @param {*} charaData
 * @param {*} specData
 * @param {*} mobData
 * @param {*} attackMethodConfArray
 * @param {*} objCell
 * @param {*} skillRatioRaw 被ダメージ計算設定「敵スキル倍率」の生値（`OBJID_ENEMY_SKILL_RATIO`
 *   の`.value`。呼び出し元がDOMから読んで渡す。要素が無い場合は `undefined`）
 * @param {*} attackElementalRaw 被ダメージ計算設定「敵スキル属性」の生値
 *   （`OBJID_ENEMY_SKILL_ELEMENT` の`.value`。同上）
 * @returns {number} 回避率を考慮しない被ダメージ
 */
export function calcReceivedDamage(charaData, specData, mobData, attackMethodConfArray, objCell = null, skillRatioRaw = undefined, attackElementalRaw = undefined){
	const w_HiDam = physicalDamageRolls(charaData, mobData, skillRatioRaw, attackElementalRaw);
	if (!w_HiDam) return;
	let wBHD = w_HiDam[6];

	/** 反射ダメージの計算 */
	{
		var name64 = "平均被ダメージ(仮)";
		var wRefStr = "";
		wRef1 = new Array();
		wRef2 = new Array();
		wRef3 = new Array();

		var w_sp_rs=1;
		if(UsedSkillSearch(SKILL_ID_KONGO)) w_sp_rs = 10;
		if(UsedSkillSearch(SKILL_ID_UZUKUMARU)) w_sp_rs = 20;

		var w_MaxHP = Math.floor(charaData[CHARA_DATA_INDEX_MAXHP] * n_A_BaseLV / 100);

		if(UsedSkillSearch(SKILL_ID_REFLECT_SHIELD)){
			var wRSnum = (10 + 3 * UsedSkillSearch(SKILL_ID_REFLECT_SHIELD)) * w_sp_rs;
			wRef1[0] = Math.floor(wBHD * wRSnum / 100);
			wRef1[1] = Math.floor(w_HiDam[0] * wRSnum / 100);
			wRef1[2] = Math.floor(w_HiDam[6] * wRSnum / 100);
			for(var i=0;i<=2;i++) if(wRef1[i] > w_MaxHP) wRef1[i] = w_MaxHP;
			wRefStr += "<BR><Font color='Blue'><B>"+ __DIG3(wRef1[0]) +"("+ __DIG3(wRef1[1]) +"～"+ __DIG3(wRef1[2]) +")</B>";
			name64 += "<BR><Font color=Blue><B>反射ダメージ</B></Font>";
		}
		if(n_tok[ITEM_SP_REFLECT_PHYSICAL_DAMAGE]){
			var w = n_tok[71] * w_sp_rs;
			wRef2[0] = Math.floor(wBHD * w / 100);
			wRef2[1] = Math.floor(w_HiDam[0] * w / 100);
			wRef2[2] = Math.floor(w_HiDam[6] * w / 100);
			for(var i=0;i<=2;i++) if(wRef2[i] > w_MaxHP) wRef2[i] = w_MaxHP;
			wRefStr += "<BR><Font color='Blue'><B>"+ __DIG3(wRef2[0]) +"("+ __DIG3(wRef2[1]) +"～"+ __DIG3(wRef2[2]) +")</B>";
			name64 += "<BR><Font color=Blue><B>反射ダメージ</B></Font>";
		}
		if(UsedSkillSearch(SKILL_ID_SHIELD_SPELL_REFLECT)){
			var wRef_SP;
			if(UsedSkillSearch(SKILL_ID_SHIELD_SPELL_REFLECT) == 1) wRef_SP = (ItemObjNew[n_A_Equip[EQUIP_REGION_ID_SHIELD]][ITEM_DATA_INDEX_POWER] / 10) * w_sp_rs;
			else wRef_SP = (n_SieldSp[UsedSkillSearch(SKILL_ID_SHIELD_SPELL_REFLECT)] / 10) * w_sp_rs;
			wRef3[0] = Math.floor(wBHD * wRef_SP / 100);
			wRef3[1] = Math.floor(w_HiDam[0] * wRef_SP / 100);
			wRef3[2] = Math.floor(w_HiDam[6] * wRef_SP / 100);
			for(var i=0;i<=2;i++) if(wRef3[i] > w_MaxHP) wRef3[i] = w_MaxHP;
			wRefStr += "<BR><Font color='Blue'><B>"+ __DIG3(wRef3[0]) +"("+ __DIG3(wRef3[1]) +"～"+ __DIG3(wRef3[2]) +")</B>";
			name64 += "<BR><Font color=Blue><B>反射ダメージ</B></Font>";
		}
		// 「デスバウンド」、「破砕柱」専用の情報オブジェクト
		let battleCalcInfo = new CBattleCalcInfo();
		battleCalcInfo.skillId = n_A_ActiveSkill;
		battleCalcInfo.skillLv = n_A_ActiveSkillLV;	
		if(n_A_ActiveSkill == SKILL_ID_DEATH_BOUND){
			if(CS.n_DEATH_BOUND[3]==0){
				var wRef_DB;
				wRef_DB = (500 + 100 * n_A_ActiveSkillLV) * w_sp_rs;
				// 特定の戦闘エリアでの補正
				switch (n_B_TAISEI[MOB_CONF_PLAYER_ID_SENTO_AREA]) {
					case MOB_CONF_PLAYER_ID_SENTO_AREA_YE_COLOSSEUM:
						wRef_DB = (75 + 5 * n_A_ActiveSkillLV) * w_sp_rs;
						break;
				}
				var wRef4 = new Array();
				CS.n_DEATH_BOUND[0] = Math.floor((w_HiDam[0] * 0.7) * wRef_DB / 100);
				CS.n_DEATH_BOUND[1] = Math.floor((wBHD * 0.7) * wRef_DB / 100);
				CS.n_DEATH_BOUND[2] = Math.floor((w_HiDam[6] * 0.7) * wRef_DB / 100);
				CS.n_DEATH_BOUND[3] = 1;
				BattleCalc999(battleCalcInfo, charaData, specData, mobData, attackMethodConfArray);
				CS.n_DEATH_BOUND[3] = 0;
				wBHD = Math.floor((wBHD * 0.3) * wRef_DB / 100);
				w_HiDam[0] = Math.floor((w_HiDam[0] * 0.3) * wRef_DB / 100);
				w_HiDam[6] = Math.floor((w_HiDam[6] * 0.3) * wRef_DB / 100);
			}
		}
		if(n_A_ActiveSkill == SKILL_ID_HASAICHU){
			if(CS.n_DEATH_BOUND[3]==0){
				var wRef_DB;
				wRef_DB = (100 + 20 * n_A_ActiveSkillLV) * w_sp_rs;
				var wRef4 = new Array();
				CS.n_DEATH_BOUND[0] = Math.floor(w_HiDam[0] * wRef_DB / 100);
				CS.n_DEATH_BOUND[1] = Math.floor(wBHD * wRef_DB / 100);
				CS.n_DEATH_BOUND[2] = Math.floor(w_HiDam[6] * wRef_DB / 100);
				CS.n_DEATH_BOUND[3] = 1;
				if(attackMethodConfArray[0].GetOptionValue(2) != 0){
					CS.n_DEATH_BOUND[0] = Math.floor(attackMethodConfArray[0].GetOptionValue(2) * wRef_DB / 100);
					CS.n_DEATH_BOUND[1] = CS.n_DEATH_BOUND[0];
					CS.n_DEATH_BOUND[2] = CS.n_DEATH_BOUND[0];
				}
				BattleCalc999(battleCalcInfo, charaData, specData, mobData, attackMethodConfArray);
				CS.n_DEATH_BOUND[3] = 0;
			}
		}
	}

	if (objCell) {
		HtmlRemoveAllChild(objCell);
		HtmlCreateTextNode(__DIG3(Math.floor(wBHD)), objCell);
	}

	return wBHD;
}

// 対人設定と、敵の種族・プレイヤーを除く人間形耐性を区別する。
function raceResistance(mobData, magic) {
	const race = mobData[MONSTER_DATA_INDEX_RACE];
	if (!magic && mobData[MONSTER_DATA_INDEX_ID] == MONSTER_ID_PLAYER) {
		const all = n_tok[ITEM_SP_RESIST_PLAYER_ALL];
		switch (n_B_TAISEI[MOB_CONF_PLAYER_ID_SHUZOKU]) {
		case MOB_CONF_PLAYER_ID_SHUZOKU_HUMAN:
			return all + n_tok[ITEM_SP_RESIST_RACE_HUMAN] + n_tok[ITEM_SP_RESIST_PLAYER_HUMAN];
		case MOB_CONF_PLAYER_ID_SHUZOKU_DORAM:
			return all + n_tok[ITEM_SP_RESIST_PLAYER_DORAM];
		default:
			return all;
		}
	}
	return n_tok[ITEM_SP_RESIST_RACE_SOLID + race]
		+ (race == RACE_ID_HUMAN ? n_tok[ITEM_SP_RESIST_RACE_HUMAN_NOT_PLAYER] : 0);
}

// 物理の減算DEF後に効く職業スキル。
function physicalPassiveDefense(mobData) {
	const race = mobData[MONSTER_DATA_INDEX_RACE];
	const element = GetMonseterElmBasicType(mobData[MONSTER_DATA_INDEX_ELEMENT]);
	const level = skill => Math.max(LearnedSkillSearch(skill), UsedSkillSearch(skill));
	let flat = 0;
	if (element == ELM_ID_UNDEAD || race == RACE_ID_DEMON) {
		flat += Math.round((3 + 4 / 100 * n_A_BaseLV) * level(SKILL_ID_DIVINE_PROTECTION));
	}
	if ([RACE_ID_ANIMAL, RACE_ID_PLANT, RACE_ID_FISH].includes(race)) {
		flat += 5 * level(SKILL_ID_RANGER_MAIN);
	}
	if (element == ELM_ID_EARTH || element == ELM_ID_FIRE) {
		flat += 10 * level(SKILL_ID_HITO_DAICHINO_KENKYU);
	}
	if (UsedSkillSearch(SKILL_ID_TAIYONO_ANRAKU)) {
		const day = UsedSkillSearch(SKILL_ID_TAIYOTO_TSUKITO_HOSHINO_HI);
		if (day === 0 || day === 2 || (day === 1 && new Date().getDate() % 2 === 0)) {
			flat += Math.floor((n_A_BaseLV + n_A_LUK + n_A_DEX) / 2);
		}
	}
	return flat;
}

// 通常欄とスキル別の試算で同じ装備、支援、カスタマイズを読み取る。
// 魔法と物理の防御を混ぜない。各耐性の合計に上限を適用する。
export function skillDefense(charaData, mobData, element, magic = false, armorElement = n_A_BodyZokusei) {
	const cap = pct => Math.min(95, pct);
	const size = mobData[MONSTER_DATA_INDEX_SIZE];
	const mobElement = Math.floor(mobData[MONSTER_DATA_INDEX_ELEMENT] / 10);
	const boss = mobData[MONSTER_DATA_INDEX_BOSS_TYPE] == MONSTER_BOSSTYPE_BOSS;
	const affinity = element >= ELM_ID_VANITY ? 100 + zokusei[armorElement * 10 + 1][element] : null;
	const defender = magic ? 0 : Math.max(UsedSkillSearch(SKILL_ID_DEFENDER), g_confDataNizi[CCharaConfNizi.CONF_ID_DEFENDER]);
	return {
		hard: charaData[CHARA_DATA_INDEX_DEF_DIV], soft: charaData[CHARA_DATA_INDEX_DEF_MINUS],
		mHard: charaData[CHARA_DATA_INDEX_MDEF_DIV], mSoft: charaData[CHARA_DATA_INDEX_MDEF_MINUS],
		res: magic ? 0 : GetRes(), mres: magic ? GetMres() : 0,
		armorElement, armorRate: affinity,
		resist: {
			environment: getResistanceOfEnvironment(mobData[MONSTER_DATA_INDEX_ID]),
			size: cap(n_tok[ITEM_SP_RESIST_SIZE_SMALL + size] + (magic ? 0 : n_tok[ITEM_SP_PHYSICAL_RESIST_SIZE_SMALL + size])),
			category: cap(n_tok[boss ? ITEM_SP_RESIST_BOSS : ITEM_SP_RESIST_NOTBOSS]),
			element: cap(n_tok[ITEM_SP_RESIST_ELM_VANITY + Math.max(ELM_ID_VANITY, element)]),
			monsterElement: cap(n_tok[ITEM_SP_RESIST_MONSTER_ELM_VANITY + mobElement]),
			race: cap(raceResistance(mobData, magic)),
			longRange: magic ? 0 : cap(n_tok[ITEM_SP_RESIST_LONGRANGE]),
		},
		passive: magic ? 0 : physicalPassiveDefense(mobData),
		defenderRate: defender > 0 ? 5 + 15 * defender : 0,
		energyRate: cap(6 * Math.max(UsedSkillSearch(SKILL_ID_ENERGY_COAT), n_A_PassSkill7[50])),
		buffRate: defenseBuffRate(magic),
		penaltyRate: magic ? stoneSkinRate() : antiMagicRate(),
		zephyr: !magic && UsedSkillSearch(SKILL_ID_SERE_SUPPORT_SKILL) == 26,
		gospel: !magic && !!n_A_PassSkill4[10],
		area: amount => DamageModifierOfArea(mobData, amount),
	};
}

function magicDamage(charaData, mobData, skillRatioRaw, attackElementalRaw, matk) {
	if (skillRatioRaw === undefined || attackElementalRaw === undefined) return;
	const rate = Math.min(60000, Math.max(100, Number(skillRatioRaw) || 100));
	const defense = skillDefense(charaData, mobData, Number(attackElementalRaw), true);
	return mitigateHit(Math.floor(matk * rate / 100), 0, defense, { magic: true });
}

// 手入力の物理・魔法も、スキル別の射程と無視設定を明示したときだけ上書きする。
export function receivedDamageRange(charaData, mobData, kind, ratio, element, rule = {}) {
	if (kind === "physical") {
		const rolls = physicalDamageRolls(charaData, mobData, ratio, element, rule);
		return [rolls[0], rolls[6]];
	}
	const defense = skillDefense(charaData, mobData, element, true, rule.armorElement);
	return [MONSTER_DATA_EXTRA_INDEX_MATK_MIN, MONSTER_DATA_EXTRA_INDEX_MATK_MAX]
		.map(index => mitigateHit(Math.floor(mobData[index] * ratio / 100), 0, defense, { ...rule, magic: true }));
}

/**
 * 魔法の被ダメージを計算する.
 * @param {*} charaData
 * @param {*} mobData
 * @param {*} objCell
 * @param {*} skillRatioRaw 被ダメージ計算設定「敵魔法スキル倍率」の生値
 *   （`OBJID_ENEMY_MAGIC_SKILL_RATIO` の`.value`。呼び出し元がDOMから読んで渡す）
 * @param {*} attackElementalRaw 被ダメージ計算設定「敵魔法スキル属性」の生値
 *   （`OBJID_ENEMY_MAGIC_SKILL_ELEMENT` の`.value`）
 */
export function calcReceivedMagicDamage(charaData, mobData, objCell, skillRatioRaw = undefined, attackElementalRaw = undefined){
	const damage = magicDamage(charaData, mobData, skillRatioRaw, attackElementalRaw, mobData[MONSTER_DATA_EXTRA_INDEX_MATK_MAX]);
	if (damage === undefined) return;
	// 被ダメ表示
	HtmlRemoveAllChild(objCell);
	HtmlCreateTextNode(__DIG3(Math.floor(damage)), objCell);
}

/**
 * 公式サイトで「◯に出現するモンスターから受けるダメージ - ◯%」と表記される
 * 特定モンスター耐性を取得する
 * @param {number} mobID
 * @returns {number} 耐性値
 */
export function getResistanceOfEnvironment(mobID) {
	var confval = 0;
	let result = 0;

	result = getMonsterResistance(mobID);

	//--------------------------------
	// マヌク耐性
	//--------------------------------
	if(n_A_PassSkill7[ID_BUFF_MANUK_ISHI]){
		if (NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_MANUKU]) == 1) {
			result += 10;
		}
	}
	//--------------------------------
	// スプレンディッド耐性
	//--------------------------------
	if(n_A_PassSkill7[ID_BUFF_VESPER_HONEY]){
		if (NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SPRENDED]) == 1) {
			result += 10;
		}
	}
	//--------------------------------
	// モロク耐性　タイプ１
	//--------------------------------
	switch (n_A_Equip[EQUIP_REGION_ID_ARMS]) {
	case 2431:		// 両手剣
	case 2432:		// カタール
	case 2433:		// 杖
	case 2434:		// ハンマ－
	case 2435:		// 弓
		if(NumSearch(mobID,MonsterGroupObj[MONSTER_GROUP_ID_MOROC]) == 1){
			if(n_A_Weapon_ATKplus >= 5) result += 10;
			if(n_A_Weapon_ATKplus >= 7) result += 20;
			if(n_A_Weapon_ATKplus >= 9) result += 40;
		}
		break;
	}
	//--------------------------------
	// モロク耐性　タイプ２
	//--------------------------------
	switch (n_A_Equip[EQUIP_REGION_ID_ARMS]) {
	case 2436:		// 短剣
		if(NumSearch(mobID,MonsterGroupObj[MONSTER_GROUP_ID_MOROC]) == 1){
			if(n_A_Weapon_ATKplus >= 5) result += 5;
			if(n_A_Weapon_ATKplus >= 7) result += 10;
			if(n_A_Weapon_ATKplus >= 9) result += 20;
		}
		break;
	}
	switch (n_A_Equip[EQUIP_REGION_ID_ARMS_LEFT]) {
	case 2436:		// 短剣
		if(NumSearch(mobID,MonsterGroupObj[MONSTER_GROUP_ID_MOROC]) == 1){
			if(n_A_Weapon2_ATKplus >= 5) result += 5;
			if(n_A_Weapon2_ATKplus >= 7) result += 10;
			if(n_A_Weapon2_ATKplus >= 9) result += 20;
		}
		break;
	}
	//--------------------------------
	// フェイスワーム耐性
	//--------------------------------
	switch (mobID) {
	case 748:
	case 749:
	case 750:
	case 752:
	case 753:
	case 754:
	case 755:
	case 756:
	case 757:
		if(EquipNumSearch(2490)){
			result += 5;
			if(n_A_HEAD_DEF_PLUS >= 5) result += 10;
			if(n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if(n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
		break;
	}
	//--------------------------------
	// 生体耐性
	//--------------------------------
	switch (n_A_Equip[EQUIP_REGION_ID_ARMS]) {
	case ITEM_ID_REQUIEM_CLAYMORE:			// レクイエムクレイモア
	case ITEM_ID_REQUIEM_LANCE:				// レクイエムランス
	case ITEM_ID_REQUIEM_TWOHANDAXE:		// レクイエムツーハンドアックス
	case ITEM_ID_REQUIEM_WIZARDSTUFF:		// レクイエムウィザードスタッフ
	case ITEM_ID_REQUIEM_GREATBOW:			// レクイエムグレイトボウ
	case ITEM_ID_REQUIEM_KATAR:				// レクイエムカタール
		if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SEITAI]) == 1){
			result += 5;
			if(n_A_Weapon_ATKplus >= 5) result += 5;
			if(n_A_Weapon_ATKplus >= 6) result += 1 * (n_A_Weapon_ATKplus - 5);
		}
		break;
	}
	//--------------------------------
	// 英雄エンチャント耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_EIYUENCHANT]) == 1){
		if(CardNumSearch(CARD_ID_ENCHANT_UCHUKONGEN_GENZYU)){
			result += 20;
		}
	}
	//--------------------------------
	// 生体耐性　防具
	//--------------------------------
	// レクイエムスーツ、または、レクイエムローブ
	if(EquipNumSearch(ITEM_ID_REQUIEM_SUIT) || EquipNumSearch(ITEM_ID_REQUIEM_ROBE)){
		if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SEITAI]) == 1){
			result += 3;
			if(n_A_BODY_DEF_PLUS >= 6) result += 2;
			if(n_A_BODY_DEF_PLUS >= 8) result += 2;
		}
	}
	// レクイエムシールド
	if(EquipNumSearch(ITEM_ID_REQUIEM_SHIELD)){
		if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SEITAI]) == 1){
			result += 10;
			if(n_A_SHIELD_DEF_PLUS >= 6) result += 7;
			if(n_A_SHIELD_DEF_PLUS >= 8) result += 7;
		}
	}
	// レクイエムマント
	if(EquipNumSearch(ITEM_ID_REQUIEM_MANT)){
		if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SEITAI]) == 1){
			result += 3;
			if(n_A_SHOULDER_DEF_PLUS >= 6) result += 1;
			if(n_A_SHOULDER_DEF_PLUS >= 8) result += 1;
		}
	}
	// レクイエムブーツ
	if(EquipNumSearch(ITEM_ID_REQUIEM_BOOTS)){
		if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SEITAI]) == 1){
			result += 3;
			if(n_A_SHOES_DEF_PLUS >= 6) result += 1;
			if(n_A_SHOES_DEF_PLUS >= 8) result += 1;
		}
	}
	//--------------------------------
	// タナトス耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_THANATOS]) == 1){
		if (EquipNumSearch(ITEM_ID_USUDUKIYONO_BOSHI)) {
			result += 5;
			if (n_A_HEAD_DEF_PLUS >= 5) result += 10;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// 地下排水路耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_CHIKA_HAISUIRO]) == 1){
		if (EquipNumSearch(ITEM_ID_NEKORYOTEKEN_TACHIUO)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKOKATAR_TSUNA)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKORYOTETSUE_KAZIKI)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKORYOTEONO_KUROMAGURO)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKOYUMI_KANI)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKOTANKEN_AZI)) result += 15 * EquipNumSearch(ITEM_ID_NEKOTANKEN_AZI);
		if (EquipNumSearch(ITEM_ID_MARAN_KAIZOKUDANBO) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// 暴屈折王の洞窟耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_BOKUTSUONO_DOKUTSU]) == 1){
		if (EquipNumSearch(ITEM_ID_NEKORYOTEKEN_TACHIUO)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKOKATAR_TSUNA)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKORYOTETSUE_KAZIKI)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKORYOTEONO_KUROMAGURO)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKOYUMI_KANI)) result += 30;
		if (EquipNumSearch(ITEM_ID_NEKOTANKEN_AZI)) result += 15 * EquipNumSearch(ITEM_ID_NEKOTANKEN_AZI);
		if (EquipNumSearch(ITEM_ID_MARAN_KAIZOKUDANBO) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// 時計塔耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_TOKEITO]) == 1){
		if (EquipNumSearch(ITEM_ID_NIZIIRONO_TSUBASA) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// ハートハンター軍事基地耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_HEARTHUNTER]) == 1){
		if (EquipNumSearch(ITEM_ID_GOOGLE_HAT) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// ロックリッジ耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_ROCKRIDGE]) == 1){
		if (EquipNumSearch(ITEM_ID_TAURUS_HAT) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// ヴェルナー耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_VERNAR]) == 1){
		if (EquipNumSearch(ITEM_ID_ZIKKEN_SEITAI_GOATGATA_CAP) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// ２５０ページ耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_PAGE250]) == 1){
		if (EquipNumSearch(ITEM_ID_BLACK_VEIL) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// 魔神殿耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_MAZINDEN]) == 1){
		if (EquipNumSearch(ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_ARMOR) > 0) {
			result += 5;
		}
		if (EquipNumSearch(ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_ROBE) > 0) {
			result += 5;
		}
		if (EquipNumSearch(ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_MANT) > 0) {
			result += 5;
		}
		if (EquipNumSearch(ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_BOOTS) > 0) {
			result += 5;
		}
		if (EquipNumSearch(ITEM_SET_ID_DIAVOLOS_WING_DIAVOLOS_RING) > 0) {
			result += 5;
		}
	}
	//--------------------------------
	// オース二次捜索耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_OS_NIZI_SOSAKU]) == 1){
		if (EquipNumSearch(ITEM_ID_KETTONO_RYU_BOSHI) > 0) {
			result += 15;
			if (n_A_HEAD_DEF_PLUS >= 7) result += 15;
			if (n_A_HEAD_DEF_PLUS >= 9) result += 20;
		}
	}
	//--------------------------------
	// フローズンメモリー耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_FROZEN_MEMORY]) == 1){
		if (EquipNumSearch(ITEM_ID_FROZEN_SCALE_SHAWL) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// ネジリアン帝国耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_NEZIRIAN_TEKOKU]) == 1){
		if (EquipNumSearch(ITEM_ID_KIGURUMI_BEARDOLL) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// 幻想の北洞窟ルワンダ耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_GENSONO_KITA_DOKUTSU_RUWANDA]) == 1){
		if (EquipNumSearch(ITEM_ID_ANCIENT_MEGALIS_MANT) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// 歪んだ迷宮の森耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_YUGANDA_MEIKYUNO_MORI]) == 1){
		if (EquipNumSearch(ITEM_ID_YAGIGENO_MUFFLER) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// 紫色の深海洞窟耐性
	//--------------------------------
	if ((NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_MURASAKI_IRONO_SHINKAI_DOKUTSU_ZYOSO]) == 1)
		|| (NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_MURASAKI_IRONO_SHINKAI_DOKUTSU_KASO]) == 1)) {
		if (EquipNumSearch(ITEM_ID_SHINKAI_SEIBUTSUNO_MANT) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// アビスレイク地下洞窟04耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_ABYSS_LAKE_CHIKA_DOKUTSU_04]) == 1){
		if (EquipNumSearch(ITEM_ID_DRAGON_SCALE_SHAWL) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// 大浴場メディタティオ耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_BALMUNT_TE_DAIYOKUZYO_MEDITATIO]) == 1){
		if (EquipNumSearch(ITEM_ID_BURNING_FISH_CLOAK) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// 廃棄実験体遊技場ルドゥス4階耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_HAIKI_ZIKKENTAI_YUGIZYO_RUDUS_4F]) == 1){
		if (EquipNumSearch(ITEM_ID_DISCARDED_CAPE) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// オズの迷路耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_OZNO_MEIRO]) == 1){
		if (EquipNumSearch(ITEM_ID_OZ_MAGMA_HOOD) > 0) {
			result += 60;
		}
	}
	//--------------------------------
	// 魔力が歪んだ平原 耐性
	//--------------------------------
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_PLAINS_DISTORTED_BY_MAGIC]) == 1){
		if (EquipNumSearch(ITEM_ID_DISTORTED_MAGIC_HOOD) > 0) {
			result += 60;
		}
	}
	// 凍て付いた鱗の氷河 耐性
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_JOR_BACK3]) == 1){
		if (EquipNumSearch(ITEM_ID_AURORA_CURTAIN_ROBE) > 0) {
			result += 60;
		}
	}
	// 捨てられた穴 耐性
	if (EquipNumSearch(ITEM_ID_ABANDONED_CLOAK) > 0) {
		const condition01 = NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SUTERARETA_ANA_01]) == 1;
		const condition02 = NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_SUTERARETA_ANA_02]) == 1;
		if (condition01 || condition02) {
			result += 60;
		}
	}
	//  ニブルヘイムカボチャ農場 耐性
	if(NumSearch(mobID, MonsterGroupObj[MONSTER_GROUP_ID_PUMPKIN_FARM]) == 1){
		if (EquipNumSearch(ITEM_ID_DARK_COUNTRY_CLOAK) > 0) {
			result += 60;
		}
	}

	//--------------------------------
	// 英雄の痕跡支援
	//--------------------------------
	if(TimeItemNumSearch(72)){
		if(743 <= mobID && mobID <= 757) result += 20;
		if(769 <= mobID && mobID <= 786) result += 20;
	}
	//--------------------------------
	// 12thアニバ星座支援
	//--------------------------------
	if(TimeItemNumSearch(80)) result += 40;
	//----------------------------------------------------------------
	// 「性能カスタマイズ欄」の、地域耐性効果
	//----------------------------------------------------------------
	confval = g_objCharaConfCustomDef.GetConf(CCharaConfCustomDef.CONF_ID_RESIST_GROUP);
	if (confval != 0) {
		result += confval;
	}
	// Lv200解放アップデートでの、上限値新設への対応
	result = Math.min(95, result);

	return result;
}

// 従来のマックスペイン欄とスキル別試算で共用。個体耐性のみを参照する。
export function maxPainDefense(mobData, armorElement = n_A_BodyZokusei) {
	return {
		armorElement, ghost: armorElement === ELM_ID_PSYCO,
		resist: { individual: Math.min(95, getMonsterResistance(mobData[MONSTER_DATA_INDEX_ID])) },
		energyRate: 6 * (UsedSkillSearch(SKILL_ID_ENERGY_COAT) || n_A_PassSkill7[50] || 0),
		buffRate: defenseBuffRate(false), penaltyRate: antiMagicRate(),
		area: amount => DamageModifierOfArea(mobData, amount),
		zephyr: mobData[MONSTER_DATA_INDEX_RANGE] >= 4 && UsedSkillSearch(SKILL_ID_SERE_SUPPORT_SKILL) == 26,
		gospel: !!n_A_PassSkill4[10],
	};
}

/** 敵強化欄のマックスペインON時は与ダメージ側で既に半減している。 */
export function BattleHiDamMaxPain(charaData, specData, mobData, attackMethodConfArray, painATK, objCell = null) {
	const damage = maxPainHit(painATK, maxPainDefense(mobData));
	if (objCell) HtmlCreateTextNode(__DIG3(damage), objCell);
	return damage;
}
