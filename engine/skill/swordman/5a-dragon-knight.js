/**
 * スキル定義 swordman/5a-dragon-knight（14 件 / SKILL_ID 1002〜1295 の中から職業ツリーで再抽出）
 *
 * 旧 roro/m/js/skill/NN-*.js（SKILL_ID連番分割）を職業ツリー単位へ再分割したもの
 * （tests/split-skill-by-job.mjs）。本文は分割前と1バイトも変えていない。
 * 並び順は不問（CSkillManager.Init() は id で dataArray に格納するため実行順序に依存しない）。
 * 割当根拠は .claude/context/architecture.md 参照。
 */
import { GetTotalSpecStatus } from "../../bridge/hmjob-bridge.js";
import { n_A_BaseLV } from "../../runtime/ro4-state.js";
import { CSkillData, defineSkill } from "../CSkillData.js";
import { CHARA_DATA_INDEX_MAXHP, CHARA_DATA_INDEX_MAXSP } from "../../const/EnumCharaDataIndex.js";
import { EQUIP_REGION_ID_ARMS } from "../../const/EnumEquipRegionId.js";
import { ITEM_DATA_INDEX_WEIGHT, ITEM_DATA_INDEX_WPNLV } from "../../const/EnumItemDataIndex.js";
import {
    ITEM_KIND_AXE_2HAND, ITEM_KIND_SPEAR_2HAND, ITEM_KIND_SWORD_2HAND
} from "../../const/EnumItemKind.js";
import { MIG_PARAM_ID_POW } from "../../const/EnumMigItemParamId.js";
import { ItemObjNew } from "../../equip/item.dat.js";
import { n_A_Equip } from "../../runtime/roro-state.js";
import { UsedSkillSearch } from "../../bridge/skill-search-bridge.js";
import { MOB_CONF_DEBUF_ID_SERVANT_SIGN, n_B_IJYOU } from "../../monster/mobconfdebuf.js";
import {
    SKILL_ID_CHARGING_PIERCE, SKILL_ID_DRAGONIC_AURA, SKILL_ID_DRAGONIC_AURA_STATE, SKILL_ID_DRAGONIC_BREATH,
    SKILL_ID_DRAGONIC_PIERCE, SKILL_ID_DRAGON_TRAINING, SKILL_ID_GIANT_GROWTH, SKILL_ID_HACK_AND_SLASHER,
    SKILL_ID_MADNESS_CRUSHER, SKILL_ID_SERVANT_WEAPON, SKILL_ID_SERVANT_WEAPON_DEMOLISION,
    SKILL_ID_SERVANT_WEAPON_PHANTOM, SKILL_ID_SERVANT_WEAPON_SIGN, SKILL_ID_STORM_SLASH, SKILL_ID_TWOHAND_DEFENDING,
    SKILL_ID_VIGOR
} from "../skill.dat.js";
import { LearnedSkillSearch } from "../../bridge/skill-search-bridge.js";
import { SKILL_ID_SERVANT_WEAPON_CLEAVE } from "../skill.dat.js";

export const skills = [
		// ----------------------------------------------------------------
		// サーヴァントウェポン
		// ----------------------------------------------------------------
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-972.html
		// SKILL_ID_SERVANT_WEAPON
		defineSkill(SKILL_ID_SERVANT_WEAPON, function() {
			this.name = "(×)サーヴァントウェポン";	// 公式サイトでは「サーヴァントウェポンアタック」と表記
			this.kana = "サアウアントウエホン";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_SHORT;
			}
			this.hitCount = function(skillLv) {							// ヒット数
				return 1;
			}
			this.Power = function(skillLv, charaData) {       			// スキル倍率
				let ratio = 0;
				let used_lv_vigor = UsedSkillSearch(SKILL_ID_VIGOR);
				if (used_lv_vigor > 0) {
					ratio = [0, 5250, 5900, 6600, 7300, 8000][skillLv];
					ratio += 30 * GetTotalSpecStatus(MIG_PARAM_ID_POW);	// TODO: 2026-12-01 係数未調査（公式: ヴィゴール状態のPowはLv1で減少・Lv3以上で増加）
				} else {
					ratio = [0, 4750, 5450, 6150, 6800, 7500][skillLv];
					ratio += 24 * GetTotalSpecStatus(MIG_PARAM_ID_POW);	// TODO: 2026-12-01 係数未調査（公式: 非ヴィゴール状態のPowはLv4以下で減少・Lv5で増加）
				}
				ratio += 300 * Math.max(used_lv_vigor, LearnedSkillSearch(SKILL_ID_VIGOR));	// TODO: 2026-12-01 係数未調査（公式: ヴィゴール習得Lvの影響は増加）
				// オートスペルとして通常攻撃から呼び出されるのでoptionで分岐させることが出来ない
				if (n_B_IJYOU[MOB_CONF_DEBUF_ID_SERVANT_SIGN]) {
					ratio *= 1.5;
				}
				ratio = Math.floor(ratio * n_A_BaseLV / 100); 
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 210;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 0;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 0;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 60 * 1000;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return [0, 240, 180, 120, 90, 60][skillLv] * 1000;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// サーヴァントウェポン：サイン
		// ----------------------------------------------------------------
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-974.html
		// SKILL_ID_SERVANT_WEAPON_SIGN
		defineSkill(SKILL_ID_SERVANT_WEAPON_SIGN, function() {
			this.name = "サーヴァントウェポン：サイン";
			this.kana = "サアウアントウエホンサイン";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_SHORT;
			}
			this.Power = function(skillLv, charaData) {       			// スキル倍率
				let ratio = 1200 + 1200 * skillLv;
				ratio += 24 * GetTotalSpecStatus(MIG_PARAM_ID_POW);
				return Math.floor(ratio * n_A_BaseLV / 100);
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 60;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 0;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 500 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 3500 + 500 * skillLv;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// サーヴァントウェポン：ファントム
		// ----------------------------------------------------------------
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-1014.html
		// SKILL_ID_SERVANT_WEAPON_PHANTOM
		defineSkill(SKILL_ID_SERVANT_WEAPON_PHANTOM, function() {
			this.name = "サーヴァントウェポン：ファントム";
			this.kana = "サアウアントウエホンファントム";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_SHORT;
			}
			this.hitCount = function(skillLv, option) {	// ヒット数
				return option.GetOptionValue(0);
			}
			this.Power = function(skillLv, charaData) {      		 	// スキル倍率
				let ratio = 0;
				ratio += [0, 3850, 4250, 4650, 5000, 5400][skillLv];
				ratio += [0, 13, 14, 15, 17, 18][skillLv] * GetTotalSpecStatus(MIG_PARAM_ID_POW);
				ratio = Math.floor(ratio * n_A_BaseLV / 100);
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 190;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 1000 + 200 * skillLv;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 1000 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 2000;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// サーヴァントウェポン：デモリッション
		// ----------------------------------------------------------------
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-976.html
		// SKILL_ID_SERVANT_WEAPON_DEMOLISION
		defineSkill(SKILL_ID_SERVANT_WEAPON_DEMOLISION, function() {
			this.name = "(×)サーヴァントウェポン：デモリッション";
			this.kana = "サアウアントウエホンテモリツシヨン";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_SHORT;
			}
			this.hitCount = function(skillLv, option) {	// ヒット数
				return option.GetOptionValue(0);
			}
			this.Power = function(skillLv, charaData) {       // スキル倍率
				let ratio = 0;
				ratio += [0, 3850, 4250, 4650, 5000, 5400][skillLv];
				ratio += 16 * GetTotalSpecStatus(MIG_PARAM_ID_POW);	// TODO: 2026-12-01 係数未調査（公式: PowはLv3以下で減少・Lv4以上で増加）
				ratio = Math.floor(ratio * n_A_BaseLV / 100);
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 190;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 0;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 1000 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// チャージングピアース
		// ----------------------------------------------------------------
		// SKILL_ID_CHARGING_PIERCE
		defineSkill(SKILL_ID_CHARGING_PIERCE, function() {
			this.name = "チャージングピアース";
			this.kana = "チヤアシンクヒアアス";
			this.maxLv = 10;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.range = CSkillData.RANGE_SHORT;
			this.element = CSkillData.ELEMENT_VOID;
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 210;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 200 * skillLv;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 200 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 60 * 1000;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return (250 - 10 * skillLv) * 1000;
			}
		}),

		// ----------------------------------------------------------------
		// ツーハンドディフェンディング
		// ----------------------------------------------------------------
		// SKILL_ID_TWOHAND_DEFENDING
		defineSkill(SKILL_ID_TWOHAND_DEFENDING, function() {
			this.name = "(△)ツーハンドディフェンディング";
			this.kana = "ツウハントテイフエンテインク";
			this.maxLv = 10;
			this.type = CSkillData.TYPE_PASSIVE;
			this.range = CSkillData.RANGE_SHORT;
			this.element = CSkillData.ELEMENT_VOID;
		}),

		// ----------------------------------------------------------------
		// ハックアンドスラッシャー
		// ----------------------------------------------------------------
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-1018.html
		// SKILL_ID_HACK_AND_SLASHER
		defineSkill(SKILL_ID_HACK_AND_SLASHER, function() {
			this.name = "ハックアンドスラッシャー";
			this.kana = "ハツクアントスラツシヤア";
			this.maxLv = 10;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return (weapon === ITEM_KIND_SWORD_2HAND) ? CSkillData.RANGE_SHORT : CSkillData.RANGE_LONG;
			}
			this.WeaponCondition = function(weapon) {
				return [ITEM_KIND_SWORD_2HAND, ITEM_KIND_SPEAR_2HAND].includes(weapon);
			}
			this.hitCount = function(skillLv) {							// ヒット数
				return 2;
			}
			this.Power = function(skillLv, charaData, option, mobData, weapon) { // スキル倍率
				let ratio = 0;
				ratio = [0, 4000, 4350, 4700, 5050, 5400, 5800, 6150, 6500, 6850, 7200][skillLv];
				ratio += [0, 13, 15, 16, 17, 18, 19, 20, 22, 23, 24][skillLv] * GetTotalSpecStatus(MIG_PARAM_ID_POW);
				ratio = Math.floor(ratio * n_A_BaseLV / 100);
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 190;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 200 * skillLv;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 200 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// ドラゴニックオーラ
		// ----------------------------------------------------------------
		// SKILL_ID_DRAGONIC_AURA
		defineSkill(SKILL_ID_DRAGONIC_AURA, function() {
			this.name = "ドラゴニックオーラ";
			this.kana = "トラコニツクオオラ";
			this.maxLv = 10;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_LONG;
			}
			this.Power = function(skillLv, charaData) {					// スキル倍率
				let ratio = 0;
				ratio = 10000 + 2900 * skillLv;
				ratio += 130 * GetTotalSpecStatus(MIG_PARAM_ID_POW);
				ratio = Math.floor(ratio * n_A_BaseLV / 100);
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 190;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 5;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 0;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 3000;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 60 * 1000;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// マッドネスクラッシャー
		// ----------------------------------------------------------------
		// SKILL_ID_MADNESS_CRUSHER
		defineSkill(SKILL_ID_MADNESS_CRUSHER, function() {
			this.name = "マッドネスクラッシャー";
			this.kana = "マツトネスクラツシヤア";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_LONG;
			}
			this.WeaponCondition = function(weapon) {
				return [ITEM_KIND_SWORD_2HAND, ITEM_KIND_SPEAR_2HAND].includes(weapon);
			}
			this.Power = function(skillLv, charaData, option) {					// スキル倍率
				let ratio = 0;
				const wpnLv = ItemObjNew[n_A_Equip[EQUIP_REGION_ID_ARMS]][ITEM_DATA_INDEX_WPNLV] % 10;
				const weight = ItemObjNew[n_A_Equip[EQUIP_REGION_ID_ARMS]][ITEM_DATA_INDEX_WEIGHT];
				ratio += 3850 + 3250 * skillLv;
				ratio += weight * wpnLv;
				ratio += (12 + 11 * skillLv) * GetTotalSpecStatus(MIG_PARAM_ID_POW);	// Pow係数
				ratio = Math.floor(ratio * n_A_BaseLV / 100);
				// チャージングピアースがONの時、与えるダメージ + 10% x スキルレベル
				ratio = ratio * (1 + 0.1 * option.GetOptionValue(0));
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 190;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 1000 + 200 * skillLv;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 1000 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 200 * skillLv;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// ヴィゴール
		// ----------------------------------------------------------------
		// SKILL_ID_VIGOR
		defineSkill(SKILL_ID_VIGOR, function() {
			this.name = "ヴィゴール";
			this.kana = "ウイコオル";
			this.maxLv = 10;
			this.type = CSkillData.TYPE_ACTIVE;
			this.range = CSkillData.RANGE_SHORT;
			this.element = CSkillData.ELEMENT_VOID;
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 320;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 20 + 3 * skillLv;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 0;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 3000;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 120 * 1000;
			}
		}),

		// ----------------------------------------------------------------
		// ストームスラッシュ
		// ----------------------------------------------------------------
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-1020.html
		// SKILL_ID_STORM_SLASH
		defineSkill(SKILL_ID_STORM_SLASH, function() {
			this.name = "ストームスラッシュ";
			this.kana = "ストオムスラツシユ";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_SHORT;
			}
			this.WeaponCondition = function(weapon) {
				return [ITEM_KIND_SWORD_2HAND, ITEM_KIND_AXE_2HAND].includes(weapon);
			}
			this.hitCount = function(skillLv, charaDataManger) {       	// ヒット数
				return skillLv;
			}
			this.Power = function(skillLv, charaDataManger, option) {       	// スキル倍率
				let ratio = 0;
				// ジャイアントグロース(スリサズルーンストーン)はスキル倍率だけでなく基礎ステータスにも影響を与えるので職固有自己支援で設定する
				const state_giant_growth = UsedSkillSearch(SKILL_ID_GIANT_GROWTH) === 1;
				ratio += [0, 2150, 2300, 2450, 2550, 2700][skillLv];
				ratio += 9 * GetTotalSpecStatus(MIG_PARAM_ID_POW);
				if (state_giant_growth) {
					ratio *= 2;
				}
				ratio = Math.floor(ratio * n_A_BaseLV / 100);
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 110;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 0;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 500 + (500 * skillLv);
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

		// ----------------------------------------------------------------
		// ドラゴニックオーラ状態
		// ----------------------------------------------------------------
		// SKILL_ID_DRAGONIC_AURA_STATE
		defineSkill(SKILL_ID_DRAGONIC_AURA_STATE, function() {

			this.name = "ドラゴニックオーラ状態";
			this.kana = "トラコニツクオオラシヨウタイ";
			this.maxLv = 10;
			this.type = CSkillData.TYPE_ACTIVE;
			this.range = CSkillData.RANGE_SHORT;
			this.element = CSkillData.ELEMENT_VOID;
		}),

		// ----------------------------------------------------------------
		// ドラゴニックブレス
		// ----------------------------------------------------------------
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-1019.html
		// SKILL_ID_DRAGONIC_BREATH
		defineSkill(SKILL_ID_DRAGONIC_BREATH, function() {
			this.name = "ドラゴニックブレス";
			this.kana = "トラコニツクフレス";
			this.maxLv = 10;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.element = CSkillData.ELEMENT_VOID;
			this.range = function(weapon) {
				return CSkillData.RANGE_LONG;
			}
			this.WeaponCondition = function(weapon) {
				// 武器種ではなく騎乗状態によって判定される
				// トレーニング未習得でもドラゴンに乗れるので LearnedSkillSearch に置き換えられない
				return UsedSkillSearch(SKILL_ID_DRAGON_TRAINING) > 0;
			}
			this.Power = function(skillLv, charaData) {					// スキル倍率
				let ratio = 0;
				if (UsedSkillSearch(SKILL_ID_DRAGONIC_AURA_STATE) > 1) {
					// ドラゴニックオーラ時
					ratio = 6500 + 1000 * skillLv;
					ratio += 55 * GetTotalSpecStatus(MIG_PARAM_ID_POW);
					ratio += Math.floor(charaData[CHARA_DATA_INDEX_MAXHP] / 24);
					ratio += charaData[CHARA_DATA_INDEX_MAXSP] / 2;
				} else {
					// 通常時
					ratio = 5200 + 800 * skillLv;
					ratio += 44 * GetTotalSpecStatus(MIG_PARAM_ID_POW);
					ratio += Math.floor(charaData[CHARA_DATA_INDEX_MAXHP] / 30);
					ratio += charaData[CHARA_DATA_INDEX_MAXSP] / 2.5;
				}
				ratio = Math.floor(ratio * n_A_BaseLV / 100);
				return ratio;
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 230;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 3500;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 500;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 500 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.genericFormula = true;
		}),

		/** ドラゴニックピアース */
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-1021.html
		// SKILL_ID_DRAGONIC_PIERCE
		defineSkill(SKILL_ID_DRAGONIC_PIERCE, function() {
			this.name = "ドラゴニックピアース";
			this.kana = "ドラゴニックピアース";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.range = CSkillData.RANGE_LONG;			
			this.element = CSkillData.ELEMENT_VOID;
			this.WeaponCondition = function(weapon) {
				const mutch_weapon = ITEM_KIND_SPEAR_2HAND === weapon;
				return mutch_weapon;
			}
			this.Power = function(skillLv, charaData, option) {       // スキル倍率
				let ratio = 0;
				const state_dragonic_aura = option.GetOptionValue(0);
				if (state_dragonic_aura == 0) {
					ratio += [0, 15450, 16950, 18500, 20050, 21600][skillLv];
					ratio += [0, 51, 57, 62, 67, 72][skillLv] * GetTotalSpecStatus(MIG_PARAM_ID_POW);
				} else {
					ratio += [0, 19300, 21200, 23150, 25050, 27000][skillLv];
					ratio += [0, 64, 71, 77, 84, 90][skillLv] * GetTotalSpecStatus(MIG_PARAM_ID_POW);
				}
				return Math.floor(ratio * n_A_BaseLV / 100);
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 110;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 400 * skillLv;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 500 + 500 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

		/** サーヴァントウェポン：クリーブ */
		// 参照 https://siarodiary.blog.fc2.com/blog-entry-964.html
		// SKILL_ID_SERVANT_WEAPON_CLEAVE
		defineSkill(SKILL_ID_SERVANT_WEAPON_CLEAVE, function() {
			this.name = "(×)サーヴァントウェポン：クリーブ";
			this.kana = "サアウアントウエホンクリイフ";
			this.maxLv = 5;
			this.type = CSkillData.TYPE_ACTIVE | CSkillData.TYPE_PHYSICAL;
			this.range = CSkillData.RANGE_SHORT;
			this.element = CSkillData.ELEMENT_VOID;
			this.Power = function(skillLv, charaData, option) {       // スキル倍率
				let ratio = 0;
				const state_vigor = UsedSkillSearch(SKILL_ID_VIGOR) > 0;
				const vigor_lv = Math.max(LearnedSkillSearch(SKILL_ID_VIGOR), UsedSkillSearch(SKILL_ID_VIGOR));
				if (state_vigor) {
					ratio += [0, 7850, 8900, 9900, 10950, 12000][skillLv];
					ratio += 45 * GetTotalSpecStatus(MIG_PARAM_ID_POW);	// TODO: 2026-12-01 係数未調査（公式: ヴィゴール状態のPowはLv2以下で減少・Lv3以上で増加）
				} else {
					ratio += 6150 + 1050 * skillLv;
					ratio += 36 * GetTotalSpecStatus(MIG_PARAM_ID_POW);	// TODO: 2026-12-01 係数未調査（公式: 非ヴィゴール状態のPowはLv4以下で減少・Lv5で増加）
				}
				ratio += 450 * vigor_lv;	// TODO: 2026-12-01 係数未調査（公式: ヴィゴール習得Lvの影響は増加）
				// サーヴァントウェポンの定義に合わせて意図的にデバフで分岐させている
				if (n_B_IJYOU[MOB_CONF_DEBUF_ID_SERVANT_SIGN]) {
					ratio *= 1.5;
				}
				return Math.floor(ratio * n_A_BaseLV / 100);
			}
			this.CostFixed = function(skillLv, charaDataManger) {       // 消費SP
				return 110;
			}
			this.CostAP = function(skillLv, charaDataManger) {          // 消費AP
				return 0;
			}
			this.CastTimeVary = function(skillLv, charaDataManger) {    // 変動詠唱
				return 0;
			}
			this.CastTimeFixed = function(skillLv, charaDataManger) {   // 固定詠唱
				return 0;
			}
			this.DelayTimeCommon = function(skillLv, charaDataManger) { // ディレイ
				return 500 * skillLv;
			}
			this.CoolTime = function(skillLv, charaDataManger) {        // クールタイム
				return 500;
			}
			this.LifeTime = function(skillLv, charaDataManger) {        // 持続時間
				return 0;
			}
			this.CriActRate = (skillLv, charaData, specData, mobData) => {              // クリティカル発生率
				return this._CriActRate100(skillLv, charaData, specData, mobData);
			}
			this.CriDamageRate = (skillLv, charaData, specData, mobData) => {           // クリティカルダメージ倍率
				return this._CriDamageRate100(skillLv, charaData, specData, mobData) / 2;
			}
			this.genericFormula = true;
		}),

];
