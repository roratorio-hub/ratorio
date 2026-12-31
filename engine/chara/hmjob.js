// === AUTO-GENERATED IMPORTS ===
import { n_A_Equip } from "../runtime/roro-state.js";
import "../runtime/common.js";
import "../data/mig.itemsp.h.js";
import "../equip/item.h.js";
import "../monster/monster.h.js";
import { GetBaseLevelMax, GetBaseLevelMin, GetStatusMax, IsDualArmsJob, IsReincarnatedJob, IsSameJobGroup, IsYojiJob } from "../data/mig.job.h.js";
import { CSaveDataConst } from "../savedata/CSaveDataConst.js";
import { HtmlGetObjectValueByIdAsInteger, ValueRangeModify } from "../runtime/util.js";
import { CCharaConfCustomSpecStatus } from "./CCharaConfCustomSpecStatus.js";
import { CCharaConfNizi } from "./CCharaConfNizi.js";
import { CCharaConfYozi } from "./CCharaConfYozi.js";
import { EquipNumSearch } from "./chara.js";
import { changeJobSettings } from "../equip/equip.js";
import { GetRndOptTotalValue } from "../equip/hmrndopt.js";
import { runWithLoadingIndicator } from "../ui/loading-indicator.js";
import {
         ITEM_ID_MICHINARU_SHUCHUNO_BOOTS, ITEM_ID_MICHINARU_SOZONO_BOOTS,
         ITEM_ID_NOEQUIP_SHIELD
} from "../equip/item.dat.js";
import { LEARNED_SKILL_MAX_COUNT, LearnedSkillSearch, OnClickSkillSWLearned, n_A_LearnedSkill } from "../skill/learnedskill.js";
import { MOB_CONF_DEBUF_ID_JACK_FROST_NOVA, MOB_CONF_DEBUF_ID_TOXIN_OF_MANDARA, n_B_IJYOU } from "../monster/mobconfdebuf.js";
import {
         SKILL_ID_ABYSS_SLAYER, SKILL_ID_ARUGUTUS_VITA, SKILL_ID_ATTACK_STANCE,
         SKILL_ID_CHUZITSUNA_SHINNEN, SKILL_ID_CLIMAX_HURRICANE_STATE,
         SKILL_ID_COMPETENTIA, SKILL_ID_DOKUGAKU_MADOGAKU, SKILL_ID_DOKUGAKU_SENTOGAKU,
         SKILL_ID_DONKI_HON_SHUREN, SKILL_ID_FIDOS_ANIMUS, SKILL_ID_GOFU_SHUREN,
         SKILL_ID_GUARD_STANCE, SKILL_ID_HIDDEN_CARD, SKILL_ID_HOLY_SHIELD,
         SKILL_ID_HYOHO_SHUREN, SKILL_ID_INTENSIVE_AIM, SKILL_ID_KENKONA_SHINNEN,
         SKILL_ID_KYOZINNA_SHINNEN, SKILL_ID_MAHOKEN_SHUREN, SKILL_ID_MAHO_HON_SHUREN,
         SKILL_ID_PFI, SKILL_ID_POTENT_VENOM, SKILL_ID_PRESENSE_AKYACE,
         SKILL_ID_RUSH_STATE, SKILL_ID_RYOTETUSE_SHUREN, SKILL_ID_SANREI_ITTAI,
         SKILL_ID_SHADOW_SENSE, SKILL_ID_SHIHO_FU_ZYOTAI, SKILL_ID_SHIHO_GOGYO_ZIN,
         SKILL_ID_SHINKONO_ISHI, SKILL_ID_SPIRIT_MASTERY, SKILL_ID_STAGE_MANNER,
         SKILL_ID_TANKEN_YUMI_SHUREN, SKILL_ID_TATE_SHUREN, SKILL_ID_TWOHAND_DEFENDING,
         SKILL_ID_TWO_AXE_DEFENDING, SKILL_ID_YARI_KATATE_KEN_SHUREN,
         SKILL_ID_GOLDENE_TONE, SKILL_ID_NATURE_AID, SKILL_ID_OVERCOMING_CRISIS, SKILL_ID_SIXTH_SENSE,
         SKILL_ID_TEMPERING, SKILL_ID_WILD_WALK,
} from "../skill/skill.dat.js";
import { SKILL_ID_VENOM_IGNITION } from "../skill/skill.dat.js";
import { UsedSkillSearch, n_A_PassSkill, n_A_PassSkill8 } from "../skill/skillstate.js";
// === END AUTO-GENERATED IMPORTS ===
// C-6: engine-registry（CSaveController.js との循環 import 回避）
import { get as registryGet } from "../runtime/engine-registry.js";

// C-6: 共有 state 追加分
import {
         n_A_JOB,
} from "../runtime/roro-state.js";

// C-6: global.js 管理の共有 conf state
import {
         g_confDataNizi, g_confDataYozi, g_objCharaConfCustomSpecStatus,
} from "../runtime/global.js";

// C-6: battlecalc.js 公開関数（head-bridge 経由）
import {
         calc, ApplyPhysicalSpecializeMonster,
} from "../bridge/battlecalc-bridge.js";
// C-6: 再計算ポリシー（リファクタリング計画 Phase 9）
import { notifyChanged } from "../runtime/calc-invalidation.js";

// C-6: stallcalc.js 公開関数（foot-bridge 経由）
import {
         GetEquippedTotalSPEquip, GetEquippedTotalSPCardAndElse, InitJobInfo, StAllCalc,
} from "../bridge/stallcalc-bridge.js";
// ↑ GetEquippedTotalSPEquip/GetEquippedTotalSPCardAndElse の実体は equipped-sp.js へ
//   移動済み。equipped-sp.js が g_pureStatus を本ファイル(hmjob.js)から import しているため、
//   本ファイルから equipped-sp.js への直接 import は 2 ファイル間の循環になり不可
//   （実際に全消費先で直接 import を試みたところ既存の循環グループが 5→1・34→49ファイルに
//   合体した。ブリッジ経由に統一して回避している）。

// C-6: ro4 側共有 state（旧 battlecalc.js window 変数）
import {
         n_A_ActiveSkill, n_A_ActiveSkillLV, n_tok,
} from "../runtime/ro4-state.js";

// C-6: 共有 state（旧 stallcalc.js window 変数）
import {
         SU_STR, SU_AGI, SU_VIT, SU_DEX,
         SU_INT, SU_LUK, n_A_WeaponType,
} from "../runtime/roro-state.js";

import { CAttackMethodAreaComponentManager } from "../battle/CAttackMethodAreaComponentManager.js";
import { set_n_Nitou } from "../runtime/global.js";
export let g_pureStatus = [];
export let g_bonusStatus = [];
// リファクタリング計画 Phase 12: STR/AGI/VIT/INT/DEX/LUK（classic 6ステータス）のボーナス値。
// POW/STA/WIS/SPL/CON/CRT（特性ステータス）は g_bonusStatus に保存されるが、classic 6 は
// 従来 DisplayStatusBonusAll() への引数渡しのみでDOM書き込み以外に保存先が無かった
// （saveimage.js がDOMスクレイプに頼らざるを得なかった原因）。StoreBasicStatusBonusAll() で保存する。
export let g_basicBonusStatus = [];
// リファクタリング計画 Phase 12: 残ステータスポイント（A_STPOINT表示の値）。
// 従来 CalcStatusPoint() 内で DOM 書き込みのみが行われ、保存先が無かった。
export let g_statusPointRemain = 0;
// リファクタリング計画 Phase 12（マージ前レビュー指摘対応）: 残特性ステータスポイント
// （OBJID_SPAN_STATUS_T_STATUS_POINT表示の値）。saveimage.js は当初 GetTStatusPoint(baseLv)
// を画像生成時に都度再計算していたが、baseLv はDOMの最新値を渡す一方 GetTStatusPoint 内部の
// g_pureStatus は直近の CalcStatusPoint() 実行時点のままのため、ベースLv欄だけ変更して
// 再計算がまだ走っていないタイミングでは画面表示（DOM書き込み時点の値）と食い違いうる。
// g_statusPointRemain と対称に、CalcStatusPoint() が書き込むタイミングでスナップショットを
// 保存することで、画面と画像で常に同じ値を参照するようにする。
export let g_tStatusPointRemain = 0;
// マージ前レビュー指摘（R6と同一の欠陥クラス）対応: P.Atk/S.Matk/C.Rate/Res/Mres/H.Plus は
// GetPAtk() 等の呼び出しごとに g_pureStatus/g_bonusStatus 等の"直近の再計算時点"の値から
// 都度再計算される。saveimage.js が画像生成時にこれらを直接呼ぶと、g_pureStatus が古い場合に
// 画面表示（DisplayReferStatusAll() 書き込み時点の値）とズレうる。DisplayReferStatusAll() が
// 書き込むタイミングでスナップショットを保存する。
export let g_referStatusDisplay = {};

// 設定値の保存領域
export let g_STR = 0;
export let g_AGI = 0;
export let g_VIT = 0;
export let g_INT = 0;
export let g_DEX = 0;
export let g_LUK = 0;
export let g_POW = 0;
export let g_STA = 0;
export let g_WIS = 0;
export let g_SPL = 0;
export let g_CON = 0;
export let g_CRT = 0;
export let g_BaseLV = 0;


export function RebuildStatusSelect(jobId) {
	// 職業IDが引数で渡されなかった時用のコード
	if (typeof jobId === "undefined" || jobId === null) {
		jobId = document.getElementById("OBJID_SELECT_JOB").value;
	}
	// セレクトボックスの value は mig ID の数値文字列
	const migId = parseInt(jobId, 10);

	// 基本ステータス
	let inputStr = document.getElementById("OBJID_SELECT_STATUS_STR");
	let inputAgi = document.getElementById("OBJID_SELECT_STATUS_AGI");
	let inputVit = document.getElementById("OBJID_SELECT_STATUS_VIT");
	let inputInt = document.getElementById("OBJID_SELECT_STATUS_INT");
	let inputDex = document.getElementById("OBJID_SELECT_STATUS_DEX");
	let inputLuk = document.getElementById("OBJID_SELECT_STATUS_LUK");

	let statusBaseMax = GetStatusMax(migId, n_A_PassSkill8[13]);

	inputStr.max = statusBaseMax;
	inputAgi.max = statusBaseMax;
	inputVit.max = statusBaseMax;
	inputInt.max = statusBaseMax;
	inputDex.max = statusBaseMax;
	inputLuk.max = statusBaseMax;

	inputStr.value = 1;
	inputAgi.value = 1;
	inputVit.value = 1;
	inputInt.value = 1;
	inputDex.value = 1;
	inputLuk.value = 1;

	// 特性ステータス
	let inputPow = document.getElementById("OBJID_SELECT_STATUS_POW");
	let inputSta = document.getElementById("OBJID_SELECT_STATUS_STA");
	let inputWis = document.getElementById("OBJID_SELECT_STATUS_WIS");
	let inputSpl = document.getElementById("OBJID_SELECT_STATUS_SPL");
	let inputCon = document.getElementById("OBJID_SELECT_STATUS_CON");
	let inputCrt = document.getElementById("OBJID_SELECT_STATUS_CRT");

	statusBaseMax = 120;

	inputPow.max = statusBaseMax;
	inputSta.max = statusBaseMax;
	inputWis.max = statusBaseMax;
	inputSpl.max = statusBaseMax;
	inputCon.max = statusBaseMax;
	inputCrt.max = statusBaseMax;

	inputPow.value = 0;
	inputSta.value = 0;
	inputWis.value = 0;
	inputSpl.value = 0;
	inputCon.value = 0;
	inputCrt.value = 0;

	// 四次職出ない場合は、特性ステータス欄は非表示
	if (GetBaseLevelMin(migId) < 200) {
		document.getElementById("OBJID_TABLE_SPEC_STATUS").style.display = "none";
	} else {
		document.getElementById("OBJID_TABLE_SPEC_STATUS").style.display = "table";
	}
}

/**
 * ステータスポイントを計算する
 * @param bIgnoreAutoCalc 自動計算回避フラグ
 * @param bIgnorePointCap ポイントキャップチェックをスキップするフラグ（ロード時に使用）
 */
export function CalcStatusPoint(bIgnoreAutoCalc, bIgnorePointCap = false) {

	const _cf = document.calcForm;
	// ベースレベルの自動計算チェックボックスの状態を取得
	if (_cf.BLVauto.checked == 0) {
		bIgnoreAutoCalc = true;
	}

	// 職業ＩＤを取得する
	var selectJob = document.getElementById("OBJID_SELECT_JOB");
	var jobId = selectJob.value;

	// ベースレベルを取得する
	var blvSelected = eval(_cf.A_BaseLV.value);

	// ステータス値を取得する
	var stValSTR = eval(_cf.A_STR.value);
	var stValAGI = eval(_cf.A_AGI.value);
	var stValVIT = eval(_cf.A_VIT.value);
	var stValINT = eval(_cf.A_INT.value);
	var stValDEX = eval(_cf.A_DEX.value);
	var stValLUK = eval(_cf.A_LUK.value);

	// 特性ステータス値を取得する
	var stValPOW = eval(_cf.A_POW.value);
	var stValSTA = eval(_cf.A_STA.value);
	var stValWIS = eval(_cf.A_WIS.value);
	var stValSPL = eval(_cf.A_SPL.value);
	var stValCON = eval(_cf.A_CON.value);
	var stValCRT = eval(_cf.A_CRT.value);

	// セレクトボックスの value は mig ID の数値文字列
	const migJobIdNum = parseInt(jobId, 10);

	// 消費ステータスポイントを計算する
	var stPointUsed = 0;
	stPointUsed += GetStatusTotalCost(stValSTR);
	stPointUsed += GetStatusTotalCost(stValAGI);
	stPointUsed += GetStatusTotalCost(stValVIT);
	stPointUsed += GetStatusTotalCost(stValINT);
	stPointUsed += GetStatusTotalCost(stValDEX);
	stPointUsed += GetStatusTotalCost(stValLUK);

	// 消費特性ステータスポイントを計算する
	var stTSPointUsed = 0;
	stTSPointUsed += stValPOW;
	stTSPointUsed += stValSTA;
	stTSPointUsed += stValWIS;
	stTSPointUsed += stValSPL;
	stTSPointUsed += stValCON;
	stTSPointUsed += stValCRT;

	// 職業の基本情報を設定する
	InitJobInfo();

	// ベースレベル情報の取得
	var blvMin = GetBaseLevelMin(migJobIdNum);
	var blvMax = GetBaseLevelMax(migJobIdNum);

	// 初期ステータスポイントの決定
	var stPointEarned = 48;
	if (IsReincarnatedJob(migJobIdNum) && n_A_PassSkill8[13] == 0) {
		stPointEarned = 100;
	}

	// 初期特性ステータスポイントの決定
	var stTSPointEarned = 7;

	// レベルの自動計算をしない場合
	if (bIgnoreAutoCalc) {
		for (var blv = 1; blv <= blvSelected; blv++) {
			stPointEarned += GetEarningStatusPoint(blv);
		}
		if (IsYojiJob(migJobIdNum)) {
			for (blv = blvSelected; (stTSPointEarned < stTSPointUsed) && (blv <= blvSelected); blv++) {
				stTSPointEarned = GetEarningTSStatusPoint(blv);
			}
		}
	}
	// レベルの自動計算をする場合
	else {
		// 最低レベルまでは強制的に上げる
		for (blv = 1; blv <= blvMin; blv++) {
			stPointEarned += GetEarningStatusPoint(blv);
		}
		// ４次職の場合
		if (IsYojiJob(migJobIdNum)) {
			// 獲得した特性ステータスポイントが消費ステータスポイント未満の間
			// かつ、最大レベル以下の間、レベルを上げる
			for (blv; (stTSPointEarned < stTSPointUsed) && (blv <= blvMax); blv++) {
				stTSPointEarned = GetEarningTSStatusPoint(blv);
			}
		}
		// ４次職ではない場合
		else {
			// 獲得ステータスポイントが、消費ステータスポイント未満の間
			// かつ、最大レベル以下の間、レベルを上げる
			for (blv; (stPointEarned < stPointUsed) && (blv <= blvMax); blv++) {
				stPointEarned += GetEarningStatusPoint(blv);
			}
		}
		// ベースレベルの値を設定する
		document.calcForm.A_BaseLV.value = blv - 1;
	}

	// ポイントキャップをチェック（ロード時はスキップ）
	let bPointCap = registryGet('CSaveController').getSettingProp(CSaveDataConst.propNamePointCap);
	if (bPointCap && !bIgnorePointCap) {
		// ステータスポイントを超えていたら値を戻す
		if (((stPointEarned - stPointUsed) < 0) || ((stTSPointEarned - stTSPointUsed) < 0)) {
			_cf.A_STR.value = g_STR;
				_cf.A_AGI.value = g_AGI;
				_cf.A_VIT.value = g_VIT;
				_cf.A_INT.value = g_INT;
				_cf.A_DEX.value = g_DEX;
				_cf.A_LUK.value = g_LUK;
				_cf.A_POW.value = g_POW;
				_cf.A_STA.value = g_STA;
				_cf.A_WIS.value = g_WIS;
				_cf.A_SPL.value = g_SPL;
				_cf.A_CON.value = g_CON;
				_cf.A_CRT.value = g_CRT;
				_cf.A_BaseLV.value = g_BaseLV;
			CalcStatusPoint(true, true);
			return;
		}
		else {
			// 空白の箇所は初期値に戻す
			if (_cf.A_STR.value == "") {
					_cf.A_STR.value = 1;
					stValSTR = 1;
				}
				if (_cf.A_AGI.value == "") {
					_cf.A_AGI.value = 1;
					stValAGI = 1;
				}
				if (_cf.A_VIT.value == "") {
					_cf.A_VIT.value = 1;
					stValVIT = 1;
				}
				if (_cf.A_INT.value == "") {
					_cf.A_INT.value = 1;
					stValINT = 1;
				}
				if (_cf.A_DEX.value == "") {
					_cf.A_DEX.value = 1;
					stValDEX = 1;
				}
				if (_cf.A_LUK.value == "") {
					_cf.A_LUK.value = 1;
					stValLUK = 1;
				}
				if (_cf.A_POW.value == "") {
					_cf.A_POW.value = 0;
					stValPOW = 0;
				}
				if (_cf.A_STA.value == "") {
					_cf.A_STA.value = 0;
					stValSTA = 0;
				}
				if (_cf.A_WIS.value == "") {
					_cf.A_WIS.value = 0;
					stValWIS = 0;
				}
				if (_cf.A_SPL.value == "") {
					_cf.A_SPL.value = 0;
					stValSPL = 0;
				}
				if (_cf.A_CON.value == "") {
					_cf.A_CON.value = 0;
					stValCON = 0;
				}
				if (_cf.A_CRT.value == "") {
					_cf.A_CRT.value = 0;
					stValCRT = 0;
				}
		}
	}
	g_STR = stValSTR;
	g_AGI = stValAGI;
	g_VIT = stValVIT;
	g_INT = stValINT;
	g_DEX = stValDEX;
	g_LUK = stValLUK;
	g_POW = stValPOW;
	g_STA = stValSTA;
	g_WIS = stValWIS;
	g_SPL = stValSPL;
	g_CON = stValCON;
	g_CRT = stValCRT;
	g_BaseLV = Number(_cf.A_BaseLV.value);

	g_statusPointRemain = stPointEarned - stPointUsed;
	document.getElementById("A_STPOINT").textContent = g_statusPointRemain;
	g_tStatusPointRemain = stTSPointEarned - stTSPointUsed;
	document.getElementById("OBJID_SPAN_STATUS_T_STATUS_POINT").textContent = g_tStatusPointRemain;

	// 特性ステータス仮処理
	g_pureStatus = [];
	g_pureStatus[MIG_PARAM_ID_POW] = HtmlGetObjectValueByIdAsInteger("OBJID_SELECT_STATUS_POW", 0);
	g_pureStatus[MIG_PARAM_ID_STA] = HtmlGetObjectValueByIdAsInteger("OBJID_SELECT_STATUS_STA", 0);
	g_pureStatus[MIG_PARAM_ID_WIS] = HtmlGetObjectValueByIdAsInteger("OBJID_SELECT_STATUS_WIS", 0);
	g_pureStatus[MIG_PARAM_ID_SPL] = HtmlGetObjectValueByIdAsInteger("OBJID_SELECT_STATUS_SPL", 0);
	g_pureStatus[MIG_PARAM_ID_CON] = HtmlGetObjectValueByIdAsInteger("OBJID_SELECT_STATUS_CON", 0);
	g_pureStatus[MIG_PARAM_ID_CRT] = HtmlGetObjectValueByIdAsInteger("OBJID_SELECT_STATUS_CRT", 0);
}

/**
 * 指定のステータス値に上げるために必要なコストを取得する.
 * @param statusValue ステータス値
 * @return 必要コスト
 */
export function GetStatusIncrementCost(statusValue) {
	if(statusValue <= 100) return Math.floor((statusValue - 2) /10) + 2;
	if(statusValue <= 105) return 16;
	if(statusValue <= 110) return 20;
	if(statusValue <= 115) return 24;
	if(statusValue <= 120) return 28;
	if(statusValue <= 125) return 32;
	if(statusValue <= 130) return 36;
}

/**
 * 指定のステータス値に上げるために必要なコストの総和を取得する.
 * @param statusValue ステータス値
 * @return 必要コストの相和
 */
export function GetStatusTotalCost(statusValue) {

	var statusPoint = 0;

	// ２から指定の値まで、コストを合算（１は初期値なので不要）
	for(var stVal = 2; stVal <= statusValue; stVal++) {
		statusPoint += GetStatusIncrementCost(stVal);
	}

	return statusPoint;
}

/**
 * 指定のレベルで獲得するステータスポイントを取得する.
 * @param baseLevel ベースレベル
 * @return 獲得ステー足すポイント
 */
export function GetEarningStatusPoint(baseLevel) {

	if (baseLevel <= 1) {
		return 0;
	}

	if (baseLevel <= 100) {
		return Math.floor( (baseLevel - 1) / 5) + 3;
	}

	if (baseLevel <= 150) {
		return Math.floor( (baseLevel - 101) / 10) + 23;
	}

	if (baseLevel <= 157) {
		return 28;
	}

	if (baseLevel <= 164) {
		return 29;
	}

	if (baseLevel <= 171) {
		return 30;
	}

	if (baseLevel <= 178) {
		return 31;
	}

	if (baseLevel <= 185) {
		return 32;
	}

	if (baseLevel <= 192) {
		return 33;
	}

	if (baseLevel <= 199) {
		return 34;
	}

	if (baseLevel <= 200) {
		return 35;
	}

	return 0;

}

/**
 * ステータス補正を画面出力する.
 */
export function DisplayStatusBonusAll(baseLv, valSTR, valAGI, valVIT, valINT, valDEX, valLUK, valPOW, valSTA, valWIS, valSPL, valCON, valCRT) {

	var valWork = 0;
	var objStatus = null;

	// STR
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_STR");
	if (objStatus != null) objStatus.innerHTML = ((valSTR >= 0) ? "+" : "") + valSTR;

	// AGI
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_AGI");
	if (objStatus != null) objStatus.innerHTML = ((valAGI >= 0) ? "+" : "") + valAGI;

	// VIT
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_VIT");
	if (objStatus != null) objStatus.innerHTML = ((valVIT >= 0) ? "+" : "") + valVIT;

	// INT
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_INT");
	if (objStatus != null) objStatus.innerHTML = ((valINT >= 0) ? "+" : "") + valINT;

	// DEX
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_DEX");
	if (objStatus != null) objStatus.innerHTML = ((valDEX >= 0) ? "+" : "") + valDEX;

	// LUK
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_LUK");
	if (objStatus != null) objStatus.innerHTML = ((valLUK >= 0) ? "+" : "") + valLUK;


	// 特性ステータス対応

	// POW
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_POW");
	if (objStatus != null) objStatus.innerHTML = ((valPOW >= 0) ? "+" : "") + valPOW;

	// STA
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_STA");
	if (objStatus != null) objStatus.innerHTML = ((valSTA >= 0) ? "+" : "") + valSTA;

	// WIS
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_WIS");
	if (objStatus != null) objStatus.innerHTML = ((valWIS >= 0) ? "+" : "") + valWIS;

	// SPL
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_SPL");
	if (objStatus != null) objStatus.innerHTML = ((valSPL >= 0) ? "+" : "") + valSPL;

	// CON
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_CON");
	if (objStatus != null) objStatus.innerHTML = ((valCON >= 0) ? "+" : "") + valCON;

	// CRT
	objStatus = document.getElementById("OBJID_SPAN_STATUS_BONUS_CRT");
	if (objStatus != null) objStatus.innerHTML = ((valCRT >= 0) ? "+" : "") + valCRT;


	// 導出ステータス
	// ＋の場合、符号はつけない

	// T.Status Point
	valWork = GetTStatusPoint(baseLv);
	g_tStatusPointRemain = valWork;
	objStatus = document.getElementById("OBJID_SPAN_STATUS_T_STATUS_POINT");
	if (objStatus != null) objStatus.innerHTML = "" + valWork;
}

/**
 * 導出ステータスを画面出力する.
 */
export function DisplayReferStatusAll() {

	var valWork = 0;
	var objStatus = null;

	// 導出ステータス
	// ＋の場合、符号はつけない

	// P.Atk
	valWork = GetPAtk();
	g_referStatusDisplay.pAtk = valWork;
	objStatus = document.getElementById("OBJID_SPAN_STATUS_P_ATK");
	if (objStatus != null) objStatus.innerHTML = "" + valWork;

	// S.Matk
	valWork = GetSMatk();
	g_referStatusDisplay.sMatk = valWork;
	objStatus = document.getElementById("OBJID_SPAN_STATUS_S_MATK");
	if (objStatus != null) objStatus.innerHTML = "" + valWork;

	// C.Rate
	valWork = GetCRate();
	g_referStatusDisplay.cRate = valWork;
	objStatus = document.getElementById("OBJID_SPAN_STATUS_C_RATE");
	if (objStatus != null) objStatus.innerHTML = "" + valWork;

	// Res
	valWork = GetRes();
	g_referStatusDisplay.res = valWork;
	objStatus = document.getElementById("OBJID_SPAN_STATUS_RES");
	if (objStatus != null) objStatus.innerHTML = "" + valWork;

	// Mres
	valWork = GetMres();
	g_referStatusDisplay.mres = valWork;
	objStatus = document.getElementById("OBJID_SPAN_STATUS_MRES");
	if (objStatus != null) objStatus.innerHTML = "" + valWork;

	// H.Plus
	valWork = GetHPlus();
	g_referStatusDisplay.hPlus = valWork;
	objStatus = document.getElementById("OBJID_SPAN_STATUS_H_PLUS");
	if (objStatus != null) objStatus.innerHTML = "" + valWork;
}

/**
 * 純粋な基本ステータスの全合計を取得する.
 * @reutnr 純粋な基本ステータスの全合計
 */
export function GetTotalPureBasicStatus() {
	return (SU_STR + SU_AGI + SU_VIT + SU_DEX + SU_INT + SU_LUK);
}

//================================================================================================================================
//
// classic 6ステータス系（STR/AGI/VIT/INT/DEX/LUK）
//
//================================================================================================================================

/**
 * classic 6ステータス（STR/AGI/VIT/INT/DEX/LUK）のボーナス値を保存する.
 * StoreSpecStatusBonusAll（特性ステータス側）と対称の構造。
 * リファクタリング計画 Phase 12: 従来 DisplayStatusBonusAll() への引数渡しのみだった値を、
 * DOM非依存で取得できるようにするため保存する。
 * @returns {number[]} 保存した値の配列（STR, AGI, VIT, INT, DEX, LUKの順）
 */
export function StoreBasicStatusBonusAll(valSTR, valAGI, valVIT, valINT, valDEX, valLUK) {

	g_basicBonusStatus = [];
	g_basicBonusStatus[MIG_PARAM_ID_STR] = valSTR;
	g_basicBonusStatus[MIG_PARAM_ID_AGI] = valAGI;
	g_basicBonusStatus[MIG_PARAM_ID_VIT] = valVIT;
	g_basicBonusStatus[MIG_PARAM_ID_INT] = valINT;
	g_basicBonusStatus[MIG_PARAM_ID_DEX] = valDEX;
	g_basicBonusStatus[MIG_PARAM_ID_LUK] = valLUK;

	return [
		g_basicBonusStatus[MIG_PARAM_ID_STR],
		g_basicBonusStatus[MIG_PARAM_ID_AGI],
		g_basicBonusStatus[MIG_PARAM_ID_VIT],
		g_basicBonusStatus[MIG_PARAM_ID_INT],
		g_basicBonusStatus[MIG_PARAM_ID_DEX],
		g_basicBonusStatus[MIG_PARAM_ID_LUK],
	];
}

/**
 * classic 6ステータス（STR/AGI/VIT/INT/DEX/LUK）のボーナス値を取得する.
 * @param {*} paramId MIG_PARAM_ID_{STR|AGI|VIT|INT|DEX|LUK}
 * @returns {number}
 */
export function GetBasicStatusBonus(paramId) {
	return g_basicBonusStatus[paramId] ?? 0;
}

/**
 * 残ステータスポイント（A_STPOINT表示の値）を取得する.
 * リファクタリング計画 Phase 12: saveimage.js 等がDOMスクレイプせずに参照できるようにする。
 * @returns {number}
 */
export function GetStatusPointRemain() {
	return g_statusPointRemain;
}

/**
 * 残特性ステータスポイント（OBJID_SPAN_STATUS_T_STATUS_POINT表示の値）を取得する.
 * リファクタリング計画 Phase 12（マージ前レビュー指摘対応）: saveimage.js 等がDOMスクレイプせずに
 * 参照できるようにする。GetTStatusPoint(baseLv) の都度再計算ではなく、画面表示と同じ
 * スナップショットタイミング（CalcStatusPoint/DisplayStatusBonusAll の最後の書き込み）を返す。
 * @returns {number}
 */
export function GetTStatusPointRemain() {
	return g_tStatusPointRemain;
}

// P.Atk/S.Matk/C.Rate/Res/Mres/H.Plus の画面表示値（DisplayReferStatusAll() 書き込み時点の
// スナップショット）を取得する. GetPAtk() 等の都度再計算ではなく画面と同じ値を返す
// （マージ前レビュー指摘対応。GetTStatusPointRemain と同じ理由）。
export function GetDisplayedPAtk()  { return g_referStatusDisplay.pAtk  ?? 0; }
export function GetDisplayedSMatk() { return g_referStatusDisplay.sMatk ?? 0; }
export function GetDisplayedCRate() { return g_referStatusDisplay.cRate ?? 0; }
export function GetDisplayedRes()   { return g_referStatusDisplay.res   ?? 0; }
export function GetDisplayedMres()  { return g_referStatusDisplay.mres  ?? 0; }
export function GetDisplayedHPlus() { return g_referStatusDisplay.hPlus ?? 0; }

//================================================================================================================================
//
// 特性ステータス系
//
//================================================================================================================================

export function StoreSpecStatusBonusAll(valPOW, valSTA, valWIS, valSPL, valCON, valCRT) {

	var value = 0;

	g_bonusStatus = [];
	g_bonusStatus[MIG_PARAM_ID_POW] = valPOW;
	g_bonusStatus[MIG_PARAM_ID_STA] = valSTA;
	g_bonusStatus[MIG_PARAM_ID_WIS] = valWIS;
	g_bonusStatus[MIG_PARAM_ID_SPL] = valSPL;
	g_bonusStatus[MIG_PARAM_ID_CON] = valCON;
	g_bonusStatus[MIG_PARAM_ID_CRT] = valCRT;

	return [
		g_bonusStatus[MIG_PARAM_ID_POW],
		g_bonusStatus[MIG_PARAM_ID_STA],
		g_bonusStatus[MIG_PARAM_ID_WIS],
		g_bonusStatus[MIG_PARAM_ID_SPL],
		g_bonusStatus[MIG_PARAM_ID_CON],
		g_bonusStatus[MIG_PARAM_ID_CRT],
	];
}

/**
 * 特性ステータスの基礎値（素の入力値）を取得する.
 * リファクタリング計画 Phase 12: saveimage.js 等がDOMスクレイプせずに参照できるようにする。
 * @param {*} paramId MIG_PARAM_ID_{POW|STA|WIS|SPL|CON|CRT}
 * @returns {number}
 */
export function GetPureStatus(paramId) {
	return g_pureStatus[paramId] ?? 0;
}

/**
 * 特性ステータスのボーナス値を取得する.
 * リファクタリング計画 Phase 12: saveimage.js 等がDOMスクレイプせずに参照できるようにする。
 * @param {*} paramId MIG_PARAM_ID_{POW|STA|WIS|SPL|CON|CRT}
 * @returns {number}
 */
export function GetSpecStatusBonus(paramId) {
	return g_bonusStatus[paramId] ?? 0;
}

/**
 * 特性ステータスの基本＋ボーナスの合計値を取得する
 * @param {*} paramId MIG_PARAM_ID_{POW|STA|WIS|SPL|CON|CRT}
 * @returns
 */
export function GetTotalSpecStatus(paramId) {

	var value = 0;

	// 基礎値
	switch (paramId) {
	case MIG_PARAM_ID_POW:
	case MIG_PARAM_ID_STA:
	case MIG_PARAM_ID_WIS:
	case MIG_PARAM_ID_SPL:
	case MIG_PARAM_ID_CON:
	case MIG_PARAM_ID_CRT:
		value += g_pureStatus[paramId] + g_bonusStatus[paramId];
	}

	return value;
}

/**
 * 指定のレベルで獲得する特性ステータスポイントを取得する.
 * @param baseLevel ベースレベル
 * @return 獲得ステータスポイント
 */
export function GetEarningTSStatusPoint (baseLv) {
	var stPoint = 0;
	if (baseLv < 200) {
		return 0;
	}
	// 全所持ポイントを計算
	stPoint = 3 * (1 + (baseLv - 200));
	stPoint += 4 * (1 + Math.floor((baseLv - 200) / 5));
	return stPoint;
}

export function GetTStatusPoint(baseLv) {
	var stPoint;
	stPoint = GetEarningTSStatusPoint(baseLv);
	// 消費ポイントを計算
	stPoint -= g_pureStatus[MIG_PARAM_ID_POW];
	stPoint -= g_pureStatus[MIG_PARAM_ID_STA];
	stPoint -= g_pureStatus[MIG_PARAM_ID_WIS];
	stPoint -= g_pureStatus[MIG_PARAM_ID_SPL];
	stPoint -= g_pureStatus[MIG_PARAM_ID_CON];
	stPoint -= g_pureStatus[MIG_PARAM_ID_CRT];

	return stPoint;
}

/**
 * 四次特性ステータス適用関数.
 */
export function ApplySpecStatusModifications(charaData, n_tok) {
	charaData[CHARA_DATA_INDEX_STATUS_ATK] += 5 * GetTotalSpecStatus(MIG_PARAM_ID_POW);

	charaData[CHARA_DATA_INDEX_HIT] += 2 * GetTotalSpecStatus(MIG_PARAM_ID_CON);
	charaData[CHARA_DATA_INDEX_FLEE] += 2 * GetTotalSpecStatus(MIG_PARAM_ID_CON);
}

// 元の処理の構造上、同時に処理できないもの
export function ApplySpecStatusModifyMATK(charaData, n_tok) {
	charaData[CHARA_DATA_INDEX_STATUS_MATK] += 5 * GetTotalSpecStatus(MIG_PARAM_ID_SPL);
}

/**
 * 特性ステータスに加えて
 * 公式サイトで「P.Atk + ◯」と表記される装備、スキルの加算値を考慮した
 * 最終P.Atkを取得する
 * @returns 
 */
export function GetPAtk() {
	let value = 0;
	let sklLv = 0;
	let bufLv = 0;
	// ステータス値
	value += Math.floor(GetTotalSpecStatus(MIG_PARAM_ID_POW) / 3);
	value += Math.floor(GetTotalSpecStatus(MIG_PARAM_ID_CON) / 5);
	// 装備効果
	value += GetEquippedTotalSPEquip(ITEM_SP_P_ATK_PLUS);
	value += GetEquippedTotalSPCardAndElse(ITEM_SP_P_ATK_PLUS);
	value += GetRndOptTotalValue(ITEM_SP_P_ATK_PLUS);
	// 性能カスタマイズ
	value += g_objCharaConfCustomSpecStatus.GetConf(CCharaConfCustomSpecStatus.CONF_ID_P_ATK_PLUS)
	// 「インペリアルガード」スキル「アタックスタンス」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_ATTACK_STANCE)) > 0) {
		value += [0, 1, 3, 5, 10, 15][sklLv];
	}
	// 「アビスチェイサー」スキル「アビススレイヤー」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_ABYSS_SLAYER)) > 0) {
		value += 2 * sklLv;
	}
	// 「インクイジター」スキル「強靭な信念」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_KYOZINNA_SHINNEN)) > 0) {
		value += [0, 1, 3, 5, 10, 15][sklLv];
	}
	// 「トルバドゥール／トルヴェール」スキル「ステージマナー」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_STAGE_MANNER), UsedSkillSearch(SKILL_ID_STAGE_MANNER))) > 0) {
		// 弓・楽器・鞭装備時装備時限定
		switch (n_A_WeaponType) {
		case ITEM_KIND_BOW:
		case ITEM_KIND_MUSICAL:
		case ITEM_KIND_WHIP:
			value += [0, 1, 3, 5, 10, 15][sklLv];
			break;
		}
	}
	// 「天帝」スキル「兵法修練」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_HYOHO_SHUREN), UsedSkillSearch(SKILL_ID_HYOHO_SHUREN))) > 0) {
		value += (1 * Math.min(5, sklLv)) + (2 * Math.min(5, Math.max(0, sklLv - 5)));
	}
	// 四次職支援「コンペテンティア」による効果
	// SKILL_ID_COMPETENTIA
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_COMPETENTIA]) > 0) {
		value += 20 + 2 * bufLv;
	}
	// 四次職支援「プロンテラマーチ」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_PRONTERA_MARCH]) > 0) {
		let values = [0, 1, 3, 5, 8, 12];
		if (g_confDataYozi[CCharaConfYozi.CONF_ID_MUSICAL_PARTNER] > 0) {
			// パートナーが居るときは効果量が1.5倍になる
			values = values.map(v => Math.ceil(v * 1.5));
		}
		if (bufLv < values.length) {
			value += values[bufLv];
		}
	}
	// 四次職支援「武士符」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_BUSHI_FU]) > 0) {
		value += 3 * bufLv;
	}
	// 「スピリットハンドラー」スキル「スピリットマスタリー」による効果
	if (( sklLv = Math.max(LearnedSkillSearch(SKILL_ID_SPIRIT_MASTERY), UsedSkillSearch(SKILL_ID_SPIRIT_MASTERY)) ) > 0) {
		value += [0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 15][sklLv];
	}
	// 「スピリットハンドラー」スキル「三霊一体」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_SANREI_ITTAI)) > 0) {
		value += 5 + 5 * sklLv;
	}
	// 「スピリットハンドラー」スキル「にゃんブレッシング」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_NYAN_BRESSING]) > 0) {
		value += 5 * bufLv;
	}
	// 「ハイパーノービス」スキル「独学 -戦闘学-」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_DOKUGAKU_SENTOGAKU), UsedSkillSearch(SKILL_ID_DOKUGAKU_SENTOGAKU))) > 0) {
		value += [0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 15][sklLv];
	}
	// 「ナイトウォッチ」スキル「P.F.I」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_PFI), UsedSkillSearch(SKILL_ID_PFI))) > 0) {
		// 銃装備時のみ
		switch (n_A_WeaponType) {
			case ITEM_KIND_HANDGUN:
			case ITEM_KIND_RIFLE:
			case ITEM_KIND_SHOTGUN:
			case ITEM_KIND_GATLINGGUN:
			case ITEM_KIND_GRENADEGUN:
				value += sklLv;
				break;
			}	
	}
	// 「ナイトウォッチ」スキル「ヒドゥンカード」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_HIDDEN_CARD)) > 0) {
		value += sklLv + 5;
	}
	/** バイオロ固有支援「テンパリング」によるP.Atk + 効果 */
	if ((sklLv = UsedSkillSearch(SKILL_ID_TEMPERING)) > 0) {
		value += 5 + sklLv;
	}
	/** ハイパーノービス固有支援「オーバーカミングクライシス」によるP.Atk + 効果 */
	if ((sklLv = UsedSkillSearch(SKILL_ID_OVERCOMING_CRISIS)) > 0) {
		value += 5 + 5 * sklLv;
	}
	/** アリテア「シックスセンス」による P.Atk + 効果 */
	value += 2 * LearnedSkillSearch(SKILL_ID_SIXTH_SENSE);	

	return value;
}

export function GetSMatk() {

	var value = 0;
	var sklLv = 0;
	var bufLv = 0;
	var valWork = 0;

	// ステータス値
	value += Math.floor(GetTotalSpecStatus(MIG_PARAM_ID_SPL) / 3);
	value += Math.floor(GetTotalSpecStatus(MIG_PARAM_ID_CON) / 5);

	// 装備効果
	value += GetEquippedTotalSPEquip(ITEM_SP_S_MATK_PLUS);
	value += GetEquippedTotalSPCardAndElse(ITEM_SP_S_MATK_PLUS);
	value += GetRndOptTotalValue(ITEM_SP_S_MATK_PLUS);

	// 性能カスタマイズ
	value += g_objCharaConfCustomSpecStatus.GetConf(CCharaConfCustomSpecStatus.CONF_ID_S_MATK_PLUS)

	// 「アークメイジ」スキル「両手杖修練」によるS.Matk加算効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_RYOTETUSE_SHUREN), UsedSkillSearch(SKILL_ID_RYOTETUSE_SHUREN))) > 0) {
		// 両手杖時限定
		if (n_A_WeaponType == ITEM_KIND_STUFF) {
			if (n_tok[ITEM_SP_STUFF2HAND]) {
				value += [0, 5, 10, 15, 25, 35, 50, 65, 85, 105, 130][sklLv];
			}
		}
	}

	// 「インペリアルガード」スキル「アタックスタンス」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_ATTACK_STANCE)) > 0) {
		value += [0, 1, 3, 5, 10, 15][sklLv];
	}

	// 「アビスチェイサー」スキル「アビススレイヤー」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_ABYSS_SLAYER)) > 0) {
		value += 2 * sklLv;
	}

	// 「トルバドゥール／トルヴェール」スキル「ステージマナー」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_STAGE_MANNER), UsedSkillSearch(SKILL_ID_STAGE_MANNER))) > 0) {

		// 弓・楽器・鞭装備時装備時限定
		switch (n_A_WeaponType) {
		case ITEM_KIND_BOW:
		case ITEM_KIND_MUSICAL:
		case ITEM_KIND_WHIP:
			value += [0, 1, 3, 5, 10, 15][sklLv];
			break;
		}
	}

	// 「ソウルアセティック」スキル「護符修練」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_GOFU_SHUREN), UsedSkillSearch(SKILL_ID_GOFU_SHUREN))) > 0) {
		value += sklLv;
	}

	// 「ソウルアセティック」スキル「四方五行陣状態」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_SHIHO_FU_ZYOTAI)) >= 4) {
		if (n_A_ActiveSkill === SKILL_ID_SHIHO_GOGYO_ZIN) {
			// 「四方五行陣」のダメージはS.Matkのバフが付与された後に計算されるため、個別処理しています
			value += 2 * n_A_ActiveSkillLV;
		} else {
			value += 2 * (sklLv - 4);
		}
	}

	// 四次職支援「コンペテンティア」による効果
	// SKILL_ID_COMPETENTIA
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_COMPETENTIA]) > 0) {
		value += 20 + 2 * bufLv;
	}

	// 四次職支援「スペルエンチャンティング」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_SPELL_ENCHANTING]) > 0) {
		value += 5 * bufLv;
	}

	// 四次職支援「夕焼けのセレナーデ」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_YUYAKENO_SERENADE]) > 0) {
		let values = [0, 1, 3, 5, 8, 12];
		if (g_confDataYozi[CCharaConfYozi.CONF_ID_MUSICAL_PARTNER] > 0) {
			// パートナーが居るときは効果量が1.5倍になる
			values = values.map(v => Math.ceil(v * 1.5));
		}
		if (bufLv < values.length) {
			value += values[bufLv];
		}
	}

	// 四次職支援「法師符」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_HOSHI_FU]) > 0) {
		value += 3 * bufLv;
	}

	// 「スピリットハンドラー」スキル「スピリットマスタリー」による効果
	if (( sklLv = Math.max(LearnedSkillSearch(SKILL_ID_SPIRIT_MASTERY), UsedSkillSearch(SKILL_ID_SPIRIT_MASTERY)) ) > 0) {
		value += [0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 15][sklLv];
	}

	// 「スピリットハンドラー」スキル「三霊一体」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_SANREI_ITTAI)) > 0) {
		value += 5 + 5 * sklLv;
	}

	// 「スピリットハンドラー」スキル「にゃんブレッシング」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_NYAN_BRESSING]) > 0) {
		value += 5 * bufLv;
	}

	// 「ハイパーノービス」スキル「独学 -魔導学-」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_DOKUGAKU_MADOGAKU), UsedSkillSearch(SKILL_ID_DOKUGAKU_MADOGAKU))) > 0) {
		value += [0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 15][sklLv];
	}
	/** ハイパーノービス固有支援「オーバーカミングクライシス」によるS.Matk + 効果 */
	if ((sklLv = UsedSkillSearch(SKILL_ID_OVERCOMING_CRISIS)) > 0) {
		value += 5 + 5 * sklLv;
	}
	/** アリテア「ネイチャーエイド」によるS.Matk + 効果 */
	if ((sklLv = LearnedSkillSearch(SKILL_ID_NATURE_AID)) > 0) {
		value += [0, 1, 3, 6, 10, 15][sklLv];
	}


	return value;
}

export function GetCRate() {

	var value = 0;
	var bufLv = 0;


	// ステータス値
	value += Math.floor(GetTotalSpecStatus(MIG_PARAM_ID_CRT) / 3);

	// 装備効果
	value += GetEquippedTotalSPEquip(ITEM_SP_C_RATE_PLUS);
	value += GetEquippedTotalSPCardAndElse(ITEM_SP_C_RATE_PLUS);
	value += GetRndOptTotalValue(ITEM_SP_C_RATE_PLUS);

	// 性能カスタマイズ
	value += g_objCharaConfCustomSpecStatus.GetConf(CCharaConfCustomSpecStatus.CONF_ID_C_RATE_PLUS)

	// 四次職支援「プレセンスアキエース」による効果
	// SKILL_ID_PRESENSE_AKYACE
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_PRESENSE_AKYACE]) > 0) {
		value += 5 * bufLv;
	}


	return value;
}

/**
 * 特性ステータスに加えて
 * 公式サイトで「Res + ◯」と表記される装備、スキルの加算値を考慮した
 * 最終RESを取得する
 * @returns RESの値
 */
export function GetRes() {
	let value = 0;
	let sklLv = 0;
	let bufLv = 0;
	// ステータス値
	value += GetTotalSpecStatus(MIG_PARAM_ID_STA);
	value += 5 * Math.floor(GetTotalSpecStatus(MIG_PARAM_ID_STA) / 3);
	// 装備効果
	value += n_tok[ITEM_SP_RES_PLUS];
	value += GetRndOptTotalValue(ITEM_SP_RES_PLUS);
	// 性能カスタマイズ
	value += g_objCharaConfCustomSpecStatus.GetConf(CCharaConfCustomSpecStatus.CONF_ID_RES_PLUS)
	// 「インペリアルガード」スキル「盾修練」による効果
	if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_TATE_SHUREN), UsedSkillSearch(SKILL_ID_TATE_SHUREN))) > 0) {
		// 盾装備時限定
		if (n_A_Equip[EQUIP_REGION_ID_SHIELD] != ITEM_ID_NOEQUIP_SHIELD) {
			value += 10 * sklLv;
		}
	}
	// 「インクイジター」スキル「堅固な信念」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_KENKONA_SHINNEN)) > 0) {
		value += [0, 10, 20, 40, 70, 100][sklLv];
	}
	// 四次職支援「防御装置有効化」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_BOGYO_SOCHI_YUKOKA]) > 0) {
		value += [0, 20, 30, 40, 60, 100][bufLv];
	}
	// 四次職支援「ミュージカルインタールード」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_MUSICAL_INTERLUDE]) > 0) {
		let values = [0, 20, 30, 40, 60, 100];
		if (g_confDataYozi[CCharaConfYozi.CONF_ID_MUSICAL_PARTNER] > 0) {
			// パートナーが居るときは効果量が1.5倍になる
			values = values.map(v => Math.ceil(v * 1.5));
		}
		value += values[bufLv];
	}
	/** バイオロ固有支援「ゴールデントーン」によるRes + 効果 */
	if ((bufLv = UsedSkillSearch(SKILL_ID_GOLDENE_TONE)) > 0) {
		value += 50 + 5 * bufLv
	}

	return value;
}

/**
 * 特性ステータスに加えて
 * 公式サイトで「Mres + ◯」と表記される装備、スキルの加算値を考慮した
 * 最終MRESを取得する
 * @returns 
 */
export function GetMres() {
	let value = 0;
	let bufLv = 0;
	// ステータス値
	value += GetTotalSpecStatus(MIG_PARAM_ID_WIS);
	value += 5 * Math.floor(GetTotalSpecStatus(MIG_PARAM_ID_WIS) / 3);
	// 装備効果
	value += n_tok[ITEM_SP_MRES_PLUS];
	value += GetRndOptTotalValue(ITEM_SP_MRES_PLUS);
	/** バイオロ固有支援「ゴールデントーン」によるMres + 効果 */
	if ((bufLv = UsedSkillSearch(SKILL_ID_GOLDENE_TONE)) > 0) {
		value += 50 + 5 * bufLv
	}
	// 性能カスタマイズ
	value += g_objCharaConfCustomSpecStatus.GetConf(CCharaConfCustomSpecStatus.CONF_ID_MRES_PLUS)
	return value;
}

/**
 * 公式サイトで「」と表記されるバフを考慮した
 * 最終的なH.Plusを取得する
 * @returns 
 */
export function GetHPlus() {
	let value = 0;
	let sklLv = 0;
	// ステータス値
	value += GetTotalSpecStatus(MIG_PARAM_ID_CRT);

	// 装備効果
	value += n_tok[ITEM_SP_H_PLUS_PLUS];
	value += GetRndOptTotalValue(ITEM_SP_H_PLUS_PLUS);

	// 「スピリットハンドラー」スキル「三霊一体」による効果
	if ((sklLv = UsedSkillSearch(SKILL_ID_SANREI_ITTAI)) > 0) {
		value += 5 + 5 * sklLv;
	}

	// 性能カスタマイズ
	value += g_objCharaConfCustomSpecStatus.GetConf(CCharaConfCustomSpecStatus.CONF_ID_H_PLUS_PLUS)

	return value;
}

/**
 * 公式サイトで「Res - ◯」と表記されるデバフを考慮した
 * 最終的なモンスターのResを取得する
 * @param {*} mobData 
 * @returns 
 */
export function GetMobRes(mobData) {
	let value = 0;
	let bufLv = 0;

	// 基礎値
	value = mobData[MONSTER_DATA_INDEX_RES];

	// -------------------------------------
	// 割合減少効果
	// -------------------------------------
	let ratio = 0;
	// アイテム特性による効果（全種族＋対象モンスターの種族別）
	ratio += n_tok[ITEM_SP_IGNORE_RES_RACE_ALL];
	ratio += n_tok[ITEM_SP_IGNORE_RES_RACE_SOLID + mobData[MONSTER_DATA_INDEX_RACE]];
	// 四次職支援「アルグトゥステルム」による効果
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_ARUGUTUS_TERUM]) > 0) {
		ratio += 5 * bufLv;
	}
	// シャドウクロス「ポテントベナム」による効果
	if ((bufLv = UsedSkillSearch(SKILL_ID_POTENT_VENOM)) > 0) {
		ratio += 20 + bufLv;
	}
	// RES無視効果の上限は５０％
	ratio = Math.min(50, ratio);
	value -= Math.floor(value * ratio / 100);

	// -------------------------------------
	// 固定減少効果
	// -------------------------------------
	let diff = 0;
	// モンスター状態異常設定「トキシンオブマンドラ」による Res - 効果
	if ((bufLv = n_B_IJYOU[MOB_CONF_DEBUF_ID_TOXIN_OF_MANDARA]) > 0) {
		diff += 25 + 5 * bufLv;
	}

	value = Math.max(0, value - diff);
	return value;
}

export function GetMobMres(mobData) {

	var value = 0;
	var bufLv = 0;
	var ignore = 0;

	// 基礎値
	value = mobData[MONSTER_DATA_INDEX_MRES];

	// Mres無視効果
	ignore = 0;

	// アイテム特性による効果（全種族＋対象モンスターの種族別）
	ignore += n_tok[ITEM_SP_IGNORE_MRES_RACE_ALL];
	ignore += n_tok[ITEM_SP_IGNORE_MRES_RACE_SOLID + mobData[MONSTER_DATA_INDEX_RACE]];

	// 四次職支援「アルグトゥスヴィタ」による効果
	// SKILL_ID_ARUGUTUS_VITA
	if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_ARUGUTUS_VITA]) > 0) {
		ignore += 5 * bufLv;
	}

	// MRES無視効果の上限は５０％
	ignore = Math.min(50, ignore);
	
	// 無視効果適用
	value -= Math.floor(value * ignore / 100);
	value = Math.max(0, value);

	return value;
}

/**
 * 導出特性ステータス P.Atk による物理ダメージ増幅効果の適用.
 */
export function ApplyPAtkAmplify(dmg, trace) {

	var patk = 0;
	var amped = 0;


	// 最終 P.Atk を取得する
	patk = GetPAtk();
	trace?.push({ label: "P.Atk", percent: 100 + patk });

	// 増幅後のダメージを計算
	amped = (dmg * (100 + patk)) / 100;


	return amped;
}

/**
 * 導出特性ステータス S.Matk による魔法ダメージ増幅効果の適用.
 */
export function ApplySMatkAmplify(dmg, trace) {

	var smatk = 0;
	var amped = 0;

	// 最終 S.Matk を取得する
	smatk = GetSMatk();
	trace?.push({ label: "S.Matk", percent: 100 + smatk });

	// 増幅後のダメージを計算
	amped = (dmg * (100 + smatk)) / 100;

	// 小数点切り捨て
	amped = Math.floor(amped);

	return amped;
}

/**
 * 導出特性ステータス C.Rate によるクリティカルダメージ増幅効果の適用.
 */
export function ApplyCRateAmplify(criDmgRate) {

	var crate = 0;
	var amped = 0;


	// 最終 C.Rate を取得する
	crate = GetCRate();


	// 増幅後のクリティカルダメージ増幅量を計算
	amped = criDmgRate + crate;


	return amped;
}

/**
 * 導出特性ステータス Res によるダメージ減衰効果の適用.
 */
export function ApplyResResist(mobData, dmg, trace) {
	var res = 0;
	var resistedRatio = 0;
	var resisted = 0;

	// 敵の Res を取得する
	res = GetMobRes(mobData);

	// 実測との誤差から、減少量を計算→小数切り捨て→元ダメージから減算、という順序の模様
	// 減衰率の計算
	resistedRatio = 1 - (2000 + res) / (2000 + (5 * res));

	// 減衰ダメージを計算
	resisted = Math.floor(dmg * resistedRatio);
	trace?.push({ label: "RES", percent: 100 * (1 - resistedRatio) });

	return (dmg - resisted);
}

/**
 * 導出特性ステータス Mres によるダメージ減衰効果の適用.
 */
export function ApplyMresResist(mobData, dmg, trace) {

	var mres = 0;
	var resistedRatio = 0;
	var resisted = 0;


	// 敵の Mres を取得する
	mres = GetMobMres(mobData);


	// 実測との誤差から、減少量を計算→小数切り捨て→元ダメージから減算、という順序の模様

	// 減衰率の計算
	resistedRatio = 1 - (2000 + mres) / (2000 + (5 * mres));

	// 減衰ダメージを計算
	resisted = Math.floor(dmg * resistedRatio);
	trace?.push({ label: "MRES", percent: 100 * (1 - resistedRatio) });


	return (dmg - resisted);
}

/**
 * 左手ステータスATKのP.Atkペナルティ
 */
export function ApplyPAtkLeftHandPenalty(charaData, specData, mobData, dmg) {

	// TODO: 何かおかしい
	return dmg;


	// TODO: ApplyPhysicalSpecializeMonster() 内部の切り捨て処理のせいか、1 誤差が出ることがある


	// 特性ステータスPOWによるATK増加効果が乗らない
	var powAtk = Math.ceil(ApplyPAtkAmplify(5 * GetTotalSpecStatus(MIG_PARAM_ID_POW)));

	// モンスター特化適用（たぶん計算に含まれてる）
	powAtk = ApplyPhysicalSpecializeMonster(charaData, specData, mobData, powAtk);

	return Math.max(0, (dmg - powAtk));
}

/**
 * 特性データの補正を適用する.
 * @remarks stallcalc.js を移植したくなかったため、無理やり分離した
 * @remarks ただ、呼び出し側も途中で追加計算していたりするため、特性ごとに個別に呼び出し処理をかかないといけない
 */
export function ApplySpecModify(spid, spVal) {

	var sklLv = 0;
	var bufLv = 0;
	var itemCount = 0;
	var valWork = 0;
	var arrayWork = null;

	switch (spid) {

	case ITEM_SP_HIT_PLUS:

		// 「インペリアルガード」スキル「槍＆片手剣修練」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_YARI_KATATE_KEN_SHUREN), UsedSkillSearch(SKILL_ID_YARI_KATATE_KEN_SHUREN))) > 0) {

			// 片手剣・片手槍・両手槍装備時限定
			switch (n_A_WeaponType) {
			case ITEM_KIND_SWORD:
			case ITEM_KIND_SPEAR:
			case ITEM_KIND_SPEAR_2HAND:
				spVal += 10 * sklLv;
				break;
			}
		}

		// 「アビスチェイサー」スキル「アビススレイヤー」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_ABYSS_SLAYER)) > 0) {
			spVal += 50 * Math.floor((sklLv + 1) / 2);
		}

		// 「天帝」スキル「兵法修練」による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_HYOHO_SHUREN), UsedSkillSearch(SKILL_ID_HYOHO_SHUREN))) > 0) {
			spVal += [0, 3, 6, 9, 12, 15, 20, 25, 30, 40, 50][sklLv];
		}

		// 「シャドウクロス」スキル「ベナムイグニッション」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_VENOM_IGNITION)) > 0) {
			spVal += 50 * sklLv;
		}

		// 「ナイトウォッチ」スキル「インテンシブエイム」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_INTENSIVE_AIM)) > 0) {
			spVal += 250;
		}

		break;

	case ITEM_SP_FLEE_PLUS:

		// 「ウィンドホーク」スキル「ワイルドウォーク」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_WILD_WALK)) > 0) {
			spVal += 30 * sklLv;
		}

		// 「シャドウクロス」スキル「シャドウセンス」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_SHADOW_SENSE), UsedSkillSearch(SKILL_ID_SHADOW_SENSE))) > 0) {

			spVal += 10 * sklLv;
			if (sklLv >= 8) {
				spVal += 5 * (sklLv - 7);
			}
			if (sklLv >= 10) {
				spVal += 35;
			}
		}
		break;

	case ITEM_SP_CRI_PLUS:

		// 「シャドウクロス」スキル「シャドウセンス」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_SHADOW_SENSE), UsedSkillSearch(SKILL_ID_SHADOW_SENSE))) > 0) {

			// 右手短剣、カタール装備時限定
			switch (n_A_WeaponType) {
			case ITEM_KIND_KNIFE:
			case ITEM_KIND_KATAR:

				valWork = 1 * sklLv;
				if (sklLv >= 8) {
					valWork += 2;
				}
				if (sklLv >= 9) {
					valWork += 4;
				}
				if (sklLv >= 10) {
					valWork += 9;
				}

				if (n_A_WeaponType == ITEM_KIND_KNIFE) {
					valWork = [0, 4, 8, 12, 16, 20, 24, 28, 45, 70, 120][sklLv];
				}

				spVal += valWork;
				break;
			}
		}

		// 「ナイトウォッチ」スキル「インテンシブエイム」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_INTENSIVE_AIM)) > 0) {
			spVal += 50;
		}

		break;

	case ITEM_SP_MAXHP_UP:

		// 「インクイジター」スキル「堅固な信念」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_KENKONA_SHINNEN)) > 0) {
			spVal += 10;
		}
		break;

	case ITEM_SP_ATK_PLUS:
		// 「インペリアルガード」スキル「ガードスタンス」による効果（ペナルティ）
		if ((sklLv = UsedSkillSearch(SKILL_ID_GUARD_STANCE)) > 0) {
			// 盾装備時限定
			if (n_A_Equip[EQUIP_REGION_ID_SHIELD] != ITEM_ID_NOEQUIP_SHIELD) {
				spVal -= 10 * sklLv;
			}
		}
		// 「インクイジター」スキル「強靭な信念」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_KYOZINNA_SHINNEN)) > 0) {
			spVal += 100;
		}
		// 「ナイトウォッチ」スキル「インテンシブエイム」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_INTENSIVE_AIM)) > 0) {
			spVal += 100;
		}
		// 「二次職支援　イムポシティオマヌス」の効果
		// 念相手には効果がないことが実証出来たため修練ATKから武器ATKへ移動
		if(g_confDataNizi[CCharaConfNizi.CONF_ID_IMPOSITIO_MANUS]) {
			spVal += g_confDataNizi[CCharaConfNizi.CONF_ID_IMPOSITIO_MANUS] * 5;
		}
		break;

	case ITEM_SP_DEF_PLUS:

		// 「インペリアルガード」スキル「ガードスタンス」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_GUARD_STANCE)) > 0) {

			// 盾装備時限定
			if (n_A_Equip[EQUIP_REGION_ID_SHIELD] != ITEM_ID_NOEQUIP_SHIELD) {
				spVal += 50 * sklLv;
				if (sklLv >= 5) {
					spVal += 50 * (sklLv - 4);
				}
			}
		}

		// 「インペリアルガード」スキル「アタックスタンス」による効果（ペナルティ）
		if ((sklLv = UsedSkillSearch(SKILL_ID_ATTACK_STANCE)) > 0) {

			// 盾装備時限定
			if (n_A_Equip[EQUIP_REGION_ID_SHIELD] != ITEM_ID_NOEQUIP_SHIELD) {
				spVal -= 10 * sklLv;
			}
		}

		// 四次職支援「クライマックスインパクト」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_CLIMAX_IMPACT]) > 0) {
			spVal += 300;
		}

		// 四次職支援「防御装置有効化」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_BOGYO_SOCHI_YUKOKA]) > 0) {
			spVal += 300;
		}
		break;

	case ITEM_SP_MDEF_PLUS:
		// 四次職支援「クライマックスインパクト」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_CLIMAX_IMPACT]) > 0) {
			spVal += 50;
		}
		break;
	
	case ITEM_SP_LONGRANGE_DAMAGE_UP:
		// 「マイスター」スキル「ラッシュ状態」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_RUSH_STATE)) > 0) {
			spVal += 2 * sklLv;
		}
		// 「未知なる集中のブーツ」の純粋なステータスによる効果
		if ((itemCount = EquipNumSearch(ITEM_ID_MICHINARU_SHUCHUNO_BOOTS)) > 0) {
			if (g_pureStatus[MIG_PARAM_ID_CON] >= 100) {
				spVal += 30 * itemCount;
			}
		}
		// 四次職支援「天地神霊」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_TENCHI_SHINRE]) > 0) {
			spVal += 10 + bufLv;
		}
		// 「ナイトウォッチ」スキル「ヒドゥンカード」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_HIDDEN_CARD)) > 0) {
			spVal += 100 + sklLv * 15;
		}		
		break;

	case ITEM_SP_PHYSICAL_DAMAGE_UP_SIZE_SMALL:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_SIZE_MEDIUM:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_SIZE_LARGE:
		// 「カーディナル」スキル「鈍器＆本修練」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_DONKI_HON_SHUREN), UsedSkillSearch(SKILL_ID_DONKI_HON_SHUREN))) > 0) {
			// 鈍器、本装備時限定
			if ([ITEM_KIND_CLUB, ITEM_KIND_BOOK].indexOf(n_A_WeaponType) >= 0) {
				spVal += [0, 1, 2, 3, 4, 5, 7, 9, 11, 15, 20][sklLv];
			}
		}
		// 「アビスチェイサー」スキル「短剣＆弓修練」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_TANKEN_YUMI_SHUREN), UsedSkillSearch(SKILL_ID_TANKEN_YUMI_SHUREN))) > 0) {
			// 短剣、弓装備時限定
			if ([ITEM_KIND_KNIFE, ITEM_KIND_BOW].indexOf(n_A_WeaponType) >= 0) {
				spVal += [0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 15][sklLv];
			}
		}
		break;

	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_SOLID:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_UNDEAD:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_ANIMAL:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_PLANT:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_INSECT:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_FISH:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_DEMON:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_HUMAN:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_ANGEL:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_DRAGON:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_HUMAN_NOT_PLAYER:
		// 「インクイジター」スキル「信仰の意志」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_SHINKONO_ISHI), UsedSkillSearch(SKILL_ID_SHINKONO_ISHI))) > 0) {
			// 爪を装備しているとき
			if (n_A_WeaponType === ITEM_KIND_FIST) {
				// 不死種族・悪魔種族に対する物理ダメージが増加する
				if ([ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_UNDEAD, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_DEMON].indexOf(spid) >= 0) {
					spVal += [0, 1, 2, 3, 4, 5, 7, 9, 11, 15, 20][sklLv];
				}
			}
		}

	case ITEM_SP_RESIST_ELM_WATER:

		// 四次職支援「クライマックスインパクト」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_CLIMAX_IMPACT]) > 0) {
			spVal += 25;
		}
		break;

	case ITEM_SP_RESIST_ELM_DARK:
	case ITEM_SP_RESIST_ELM_UNDEAD:

		// 「インペリアルガード」スキル「ホーリーシールド」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_HOLY_SHIELD)) > 0) {

			// 盾装備時限定
			if (n_A_Equip[EQUIP_REGION_ID_SHIELD] != ITEM_ID_NOEQUIP_SHIELD) {

				// 闇、不死耐性
				if ([ITEM_SP_RESIST_ELM_DARK, ITEM_SP_RESIST_ELM_UNDEAD].indexOf(spid) >= 0) {
					spVal += 3 * sklLv;
				}
			}
		}
		break;

	case ITEM_SP_CRITICAL_DAMAGE_UP:

		// 「未知なる創造のブーツ」の純粋なステータスによる効果
		if ((itemCount = EquipNumSearch(ITEM_ID_MICHINARU_SOZONO_BOOTS)) > 0) {
			if (g_pureStatus[MIG_PARAM_ID_CRT] >= 100) {
				spVal += 30 * itemCount;
			}
		}
		break;

	case ITEM_SP_PERFECT_ATTACK_UP:

		// 「インクイジター」スキル「忠実な信念」習得による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_CHUZITSUNA_SHINNEN)) > 0) {
			sklLv = ValueRangeModify(sklLv, 0, 5);
			spVal += [0, 1, 3, 5, 10, 15][sklLv];
		}
		break;

	case ITEM_SP_MATK_PLUS_TYPE_NOT_WEAPON:

		// 「アークメイジ」スキル「クライマックスハリケーン状態」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_CLIMAX_HURRICANE_STATE)) > 0) {
			spVal += 200;
		}
		break;

	case ITEM_SP_ASPD_PLUS:

		// 「インクイジター」スキル「忠実な信念」習得による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_CHUZITSUNA_SHINNEN)) > 0) {
			spVal += 1;
		}
		break;

	case ITEM_SP_PHYSICAL_RESIST_SIZE_SMALL:
	case ITEM_SP_PHYSICAL_RESIST_SIZE_MEDIUM:
	case ITEM_SP_PHYSICAL_RESIST_SIZE_LARGE:

		// 「ドラゴンナイト」スキル「ツーハンドディフェンディング」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_TWOHAND_DEFENDING), UsedSkillSearch(SKILL_ID_TWOHAND_DEFENDING))) > 0) {
			// 両手武器装備時限定
			switch (n_A_WeaponType) {
			case ITEM_KIND_SWORD_2HAND:
			case ITEM_KIND_SPEAR_2HAND:
			case ITEM_KIND_AXE_2HAND:
				spVal += sklLv;
				break;
			}
		}

		// 「マイスター」スキル「ツーアックスディフェンディング」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_TWO_AXE_DEFENDING), UsedSkillSearch(SKILL_ID_TWO_AXE_DEFENDING))) > 0) {
			// 両手斧装備時限定
			switch (n_A_WeaponType) {
			case ITEM_KIND_AXE_2HAND:
				spVal += sklLv;
				break;
			}
		}
		break;

	case ITEM_SP_MAGICAL_DAMAGE_UP_SIZE_SMALL:
	case ITEM_SP_MAGICAL_DAMAGE_UP_SIZE_MEDIUM:
	case ITEM_SP_MAGICAL_DAMAGE_UP_SIZE_LARGE:
		// 「アビスチェイサー」スキル「魔法剣修練」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_MAHOKEN_SHUREN), UsedSkillSearch(SKILL_ID_MAHOKEN_SHUREN))) > 0) {
			// 短剣、片手剣装備時限定
			switch (n_A_WeaponType) {
			case ITEM_KIND_KNIFE:
			case ITEM_KIND_SWORD:
				valWork = 1 * sklLv;
				if (sklLv >= 6) {
					valWork += 1 * (sklLv - 5);
				}
				spVal += valWork;
				break;
			}
		}
		break;

	case ITEM_SP_SHORTRANGE_DAMAGE_UP:

		// 四次職支援「天地神霊」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_TENCHI_SHINRE]) > 0) {
			spVal += 10 + bufLv;
		}
		// 「マイスター」スキル「ラッシュ状態」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_RUSH_STATE)) > 0) {
			spVal += 2 * sklLv;
		}
		break;		

	case ITEM_SP_P_ATK_PLUS:
	case ITEM_SP_S_MATK_PLUS:
		// GetSMatk(), GetPAtk()中の処理と重複するのでここで加算する場合は既存のコードを変更すること

	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_SOLID:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_UNDEAD:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_ANIMAL:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_PLANT:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_INSECT:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_FISH:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_DEMON:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_HUMAN:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_ANGEL:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_DRAGON:
	case ITEM_SP_MAGICAL_DAMAGE_UP_RACE_HUMAN_NOT_PLAYER:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_VANITY:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WATER:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_EARTH:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_FIRE:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WIND:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_POISON:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_HOLY:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_DARK:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_PSYCO:
	case ITEM_SP_MAGICAL_DAMAGE_UP_ELM_UNDEAD:
		// 「カーディナル」スキル「フィドスアニムス」習得による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_FIDOS_ANIMUS), UsedSkillSearch(SKILL_ID_FIDOS_ANIMUS))) > 0) {
			// 聖属性魔法ダメージが増加する
			if ([ITEM_SP_MAGICAL_DAMAGE_UP_ELM_HOLY].indexOf(spid) >= 0) {
				spVal += [0, 1, 2, 3, 4, 5, 7, 9, 12, 15, 20][sklLv];
			}
		}

		// 「アークメイジ」スキル「クライマックスハリケーン状態」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_CLIMAX_HURRICANE_STATE)) > 0) {
			// 風属性魔法
			if ([ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WIND].indexOf(spid) >= 0) {
				spVal += 50;
			}
		}

		// 「インペリアルガード」スキル「ホーリーシールド」による効果
		if ((sklLv = UsedSkillSearch(SKILL_ID_HOLY_SHIELD)) > 0) {
			// 盾装備時限定
			if (n_A_Equip[EQUIP_REGION_ID_SHIELD] != ITEM_ID_NOEQUIP_SHIELD) {
				// 聖属性魔法
				if ([ITEM_SP_MAGICAL_DAMAGE_UP_ELM_HOLY].indexOf(spid) >= 0) {
					spVal += 5 * sklLv;
				}
			}
		}

		// 「エレメンタルマスター」スキル「魔法本修練」による効果
		if ((sklLv = Math.max(LearnedSkillSearch(SKILL_ID_MAHO_HON_SHUREN), UsedSkillSearch(SKILL_ID_MAHO_HON_SHUREN))) > 0) {
			// 本装備時限定
			switch (n_A_WeaponType) {
			case ITEM_KIND_BOOK:
				arrayWork = [
					ITEM_SP_MAGICAL_DAMAGE_UP_ELM_FIRE,
					ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WATER,
					ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WIND,
					ITEM_SP_MAGICAL_DAMAGE_UP_ELM_EARTH,
					ITEM_SP_MAGICAL_DAMAGE_UP_ELM_POISON,
				];
				// 火・水・風・地・毒属性魔法
				if (arrayWork.indexOf(spid) >= 0) {
					spVal += 1 * sklLv;
					if (sklLv >= 6) {
						spVal += 2 * (sklLv - 5);
					}
				}
			}
		}

		// 四次職支援「クライマックスインパクト」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_CLIMAX_IMPACT]) > 0) {
			// 水属性魔法
			if ([ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WATER].indexOf(spid) >= 0) {
				spVal += 25;
			}
		}

		// 四次職支援「天地神霊」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_TENCHI_SHINRE]) > 0) {
			arrayWork = [
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_VANITY,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WATER,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_EARTH,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_FIRE,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WIND,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_POISON,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_HOLY,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_DARK,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_PSYCO,
				ITEM_SP_MAGICAL_DAMAGE_UP_ELM_UNDEAD
			];
			if (arrayWork.indexOf(spid) >= 0) {
				spVal += 10 + bufLv;
			}
		}

		// 「ハイパーノービス」スキル「ジャックフロストノヴァ」によるデバフ効果
		if (n_B_IJYOU[MOB_CONF_DEBUF_ID_JACK_FROST_NOVA]) {
			if ([ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WATER].indexOf(spid) >= 0) {
				spVal += 15;
			}
		}
		
		break;

	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_VANITY:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_WATER:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_EARTH:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_FIRE:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_WIND:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_POISON:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_HOLY:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_DARK:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_PSYCO:
	case ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_UNDEAD:
		// 四次職支援「五行符」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_GOGYO_FU]) > 0) {
			arrayWork = [
				ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_FIRE,
				ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_WATER,
				ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_WIND,
				ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_EARTH,
				ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_VANITY,
			];
			// 火・水・風・地・無属性モンスター
			if (arrayWork.indexOf(spid) >= 0) {
				spVal += 2 * bufLv;
			}
		}
		break;

	// 属性攻撃ダメージ増加
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_VANITY:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_WATER:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_EARTH:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_FIRE:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_WIND:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_POISON:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_HOLY:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_DARK:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_PSYCO:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_UNDEAD:

		// 「ハイパーノービス」スキル「ジャックフロストノヴァ」によるデバフ効果
		if (n_B_IJYOU[MOB_CONF_DEBUF_ID_JACK_FROST_NOVA]) {
			if ([ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_WATER].indexOf(spid) >= 0) {
				spVal += 15;
			}
		}

		break;


	// 属性モンスターへの物理ダメージ増加
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_VANITY:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_WATER:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_EARTH:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_FIRE:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_WIND:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_POISON:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_HOLY:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_DARK:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_PSYCO:
	case ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_UNDEAD:
		// 四次職支援「五行符」による効果
		if ((bufLv = g_confDataYozi[CCharaConfYozi.CONF_ID_GOGYO_FU]) > 0) {
			arrayWork = [
				ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_VANITY,
				ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_WATER,
				ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_EARTH,
				ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_FIRE,
				ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_WIND,
			];
			// 火・水・風・地・無属性モンスター
			if (arrayWork.indexOf(spid) >= 0) {
				spVal += 2 * bufLv;
			}
		}
		break;
	}

	return spVal;
}

/**
 * ステータス、装備、その他の設定を維持したまま任意の職に変更する
 * @param {string} jobId
 */
export function migrateOtherJob(jobId) {
	// セレクトボックスの value は mig ID の数値文字列
	const migId = parseInt(jobId, 10);

	const recentJobMigId = n_A_JOB;
	let dataURL = "";
	let funcModifySaveData = function (saveDataArrayF) {
		// 職業ID
		saveDataArrayF[1] = migId;
		// 自動レベル調整は強制OFF
		saveDataArrayF[11] = 0;
		return saveDataArrayF;
	};
	// インジケーター表示 → 描画確認後に処理実行
	runWithLoadingIndicator(() => {
		// 変更後の職業の二刀流可能性に合わせる
		set_n_Nitou(IsDualArmsJob(migId));
		// 状態から直接組み立てたユニット配列のCHARAユニットの職業ID・自動レベル調整を
		// 差し替えてからURLへ出力し、同じURLを読み込み直す（装備・シャドウ装備・超越段階値・
		// ランダムオプション・プレイヤー状態異常設定等、旧形式には存在しなかった入力項目も
		// 維持されるようになった。旧: SaveSystem()のfuncSaveDataModify経由でSaveData[1]/[11]
		// を書き換えていたが、その経路はSaveData[1936]分の旧形式スロットしか運べなかった）。
		const dataURL = registryGet('CSaveController').getSaveDataManagerCur().encodeToURL((charaUnit) => {
			charaUnit.setProp(CSaveDataConst.propNameJobID, migId);
			charaUnit.setProp(CSaveDataConst.propNameSubAutoAdjustBaseLv, 0);
		});
		// URL入力を実行
		registryGet('CSaveController').loadFromURL(dataURL);
		// 異なる職業系列へ変更する場合
		if (!IsSameJobGroup(migId, recentJobMigId)) {
			// 習得スキルの初期化
			for (let dmyidx = 0; dmyidx < LEARNED_SKILL_MAX_COUNT; dmyidx++) {
				n_A_LearnedSkill[dmyidx] = 0;
			}
			OnClickSkillSWLearned();
			// 職固有自己支援・パッシブ持続系の初期化
			n_A_PassSkill.fill(0);
			const objA1SkillSw = document.getElementById("OBJID_CHECK_A1_SKILL_SW");
			if (objA1SkillSw) {
				objA1SkillSw.checked = true;
				objA1SkillSw.click();
			}
		}
		// 再計算
		calc();
	});
}

/**
 * OBJID_SELECT_JOB の状態が変更された時に呼び出されるエントリ関数
 * @param {string} jobId
 */
export function OnChangeJob(jobId) {
	if (document.getElementById("OBJID_CHK_MIGRATE_SETTING").checked) {
		migrateOtherJob(jobId);
	} else {
		changeJobSettings(jobId);
		StAllCalc();
		CalcStatusPoint(false);
		notifyChanged();
	}
}

/**
 * debounceユーティリティ。最後の呼び出しから delay ms 後に fn を実行する。
 * @param {Function} fn 遅延実行する関数
 * @param {number} delay 遅延時間（ミリ秒）
 * @returns {Function} debounce済みの関数
 */
function _debounce(fn, delay) {
	let timer = null;
	return function() {
		clearTimeout(timer);
		timer = setTimeout(fn, delay);
	};
}

/**
 * BaseLV 入力の onChange ハンドラ（debounce済み）。
 * calcx.html の A_BaseLV フィールドから呼び出される。
 */
export const OnChangeBaseLV = _debounce(function() {
	CalcStatusPoint(true);
	StAllCalc();
	CAttackMethodAreaComponentManager.RebuildControls();
	notifyChanged();
}, 200);

/**
 * ステータス入力の onChange ハンドラ（debounce済み）。
 * calcx.html の A_STR〜A_CRT フィールドから呼び出される。
 */
export const OnChangeStatus = _debounce(function() {
	CalcStatusPoint(false);
	StAllCalc();
	notifyChanged();
}, 200);

import { register } from "../runtime/engine-registry.js";
register('RebuildStatusSelect', RebuildStatusSelect);
import { __registerHmjobFunctions } from "../bridge/hmjob-bridge.js";
import { CHARA_DATA_INDEX_FLEE, CHARA_DATA_INDEX_HIT, CHARA_DATA_INDEX_STATUS_ATK, CHARA_DATA_INDEX_STATUS_MATK } from "../const/EnumCharaDataIndex.js";
import { EQUIP_REGION_ID_SHIELD } from "../const/EnumEquipRegionId.js";
import {
    ITEM_KIND_AXE_2HAND, ITEM_KIND_BOOK, ITEM_KIND_BOW, ITEM_KIND_CLUB, ITEM_KIND_FIST, ITEM_KIND_GATLINGGUN,
    ITEM_KIND_GRENADEGUN, ITEM_KIND_HANDGUN, ITEM_KIND_KATAR, ITEM_KIND_KNIFE, ITEM_KIND_MUSICAL, ITEM_KIND_RIFLE,
    ITEM_KIND_SHOTGUN, ITEM_KIND_SPEAR, ITEM_KIND_SPEAR_2HAND, ITEM_KIND_STUFF, ITEM_KIND_SWORD, ITEM_KIND_SWORD_2HAND,
    ITEM_KIND_WHIP,
} from "../const/EnumItemKind.js";
import {
    ITEM_SP_ASPD_PLUS, ITEM_SP_ATK_PLUS, ITEM_SP_CRITICAL_DAMAGE_UP, ITEM_SP_CRI_PLUS, ITEM_SP_C_RATE_PLUS, ITEM_SP_DEF_PLUS,
    ITEM_SP_FLEE_PLUS, ITEM_SP_HIT_PLUS, ITEM_SP_H_PLUS_PLUS, ITEM_SP_IGNORE_MRES_RACE_ALL, ITEM_SP_IGNORE_MRES_RACE_SOLID, ITEM_SP_IGNORE_RES_RACE_ALL, ITEM_SP_IGNORE_RES_RACE_SOLID, ITEM_SP_LONGRANGE_DAMAGE_UP,
    ITEM_SP_MAGICAL_DAMAGE_UP_ELM_DARK, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_EARTH, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_FIRE, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_HOLY, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_POISON, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_PSYCO,
    ITEM_SP_MAGICAL_DAMAGE_UP_ELM_UNDEAD, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_VANITY, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WATER, ITEM_SP_MAGICAL_DAMAGE_UP_ELM_WIND, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_DARK, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_EARTH,
    ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_FIRE, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_HOLY, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_POISON, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_PSYCO, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_UNDEAD, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_VANITY,
    ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_WATER, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_WIND, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_ANGEL, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_ANIMAL, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_DEMON, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_DRAGON,
    ITEM_SP_MAGICAL_DAMAGE_UP_RACE_FISH, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_HUMAN, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_HUMAN_NOT_PLAYER, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_INSECT, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_PLANT, ITEM_SP_MAGICAL_DAMAGE_UP_RACE_SOLID,
    ITEM_SP_MAGICAL_DAMAGE_UP_RACE_UNDEAD, ITEM_SP_MAGICAL_DAMAGE_UP_SIZE_LARGE, ITEM_SP_MAGICAL_DAMAGE_UP_SIZE_MEDIUM, ITEM_SP_MAGICAL_DAMAGE_UP_SIZE_SMALL, ITEM_SP_MATK_PLUS_TYPE_NOT_WEAPON, ITEM_SP_MAXHP_UP,
    ITEM_SP_MDEF_PLUS, ITEM_SP_MRES_PLUS, ITEM_SP_PERFECT_ATTACK_UP, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_DARK, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_EARTH, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_FIRE,
    ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_HOLY, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_POISON, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_PSYCO, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_UNDEAD, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_VANITY, ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_WATER,
    ITEM_SP_PHYSICAL_DAMAGE_UP_ELM_WIND, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_DARK, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_EARTH, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_FIRE, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_HOLY, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_POISON,
    ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_PSYCO, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_UNDEAD, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_VANITY, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_WATER, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_WIND, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_ANGEL,
    ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_ANIMAL, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_DEMON, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_DRAGON, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_FISH, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_HUMAN, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_HUMAN_NOT_PLAYER,
    ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_INSECT, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_PLANT, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_SOLID, ITEM_SP_PHYSICAL_DAMAGE_UP_RACE_UNDEAD, ITEM_SP_PHYSICAL_DAMAGE_UP_SIZE_LARGE, ITEM_SP_PHYSICAL_DAMAGE_UP_SIZE_MEDIUM,
    ITEM_SP_PHYSICAL_DAMAGE_UP_SIZE_SMALL, ITEM_SP_PHYSICAL_RESIST_SIZE_LARGE, ITEM_SP_PHYSICAL_RESIST_SIZE_MEDIUM, ITEM_SP_PHYSICAL_RESIST_SIZE_SMALL, ITEM_SP_P_ATK_PLUS, ITEM_SP_RESIST_ELM_DARK,
    ITEM_SP_RESIST_ELM_UNDEAD, ITEM_SP_RESIST_ELM_WATER, ITEM_SP_RES_PLUS, ITEM_SP_SHORTRANGE_DAMAGE_UP, ITEM_SP_STUFF2HAND, ITEM_SP_S_MATK_PLUS,
} from "../const/EnumItemSpId.js";
import {
    MIG_PARAM_ID_CON, MIG_PARAM_ID_CRT, MIG_PARAM_ID_POW, MIG_PARAM_ID_SPL, MIG_PARAM_ID_STA, MIG_PARAM_ID_WIS,
    MIG_PARAM_ID_STR, MIG_PARAM_ID_AGI, MIG_PARAM_ID_VIT, MIG_PARAM_ID_INT, MIG_PARAM_ID_DEX, MIG_PARAM_ID_LUK,
} from "../const/EnumMigItemParamId.js";
import { MONSTER_DATA_INDEX_MRES, MONSTER_DATA_INDEX_RACE, MONSTER_DATA_INDEX_RES } from "../const/EnumMonsterDataIndex.js";
__registerHmjobFunctions({
	ApplySpecModify, GetTotalPureBasicStatus, GetTotalSpecStatus, GetBasicStatusBonus, GetStatusPointRemain,
	GetPureStatus, GetSpecStatusBonus, GetPAtk, GetSMatk, GetCRate, GetRes, GetMres, GetHPlus, GetTStatusPoint,
	GetTStatusPointRemain, GetDisplayedPAtk, GetDisplayedSMatk, GetDisplayedCRate, GetDisplayedRes,
	GetDisplayedMres, GetDisplayedHPlus,
});
