// === AUTO-GENERATED IMPORTS ===
import { n_A_Equip, n_A_card } from "../runtime/roro-state.js";
import "../runtime/common.js";
import "../equip/item.h.js";
import "./skill.h.js";
import { g_constDataManager } from "../runtime/global.js";
import { CardObjNew } from "../equip/card.dat.js";
import { ItemObjNew } from "../equip/item.dat.js";
import { SkillObjNew } from "./skill.dat.js";
import { HtmlCreateElement, HtmlCreateTextNode } from "../runtime/util.js";
import { RegisterLearnedSkillSearch } from "../bridge/skill-search-bridge.js";
import { runWithLoadingIndicator } from "../ui/loading-indicator.js";
// === END AUTO-GENERATED IMPORTS ===
// C-6: equip.js との循環 import 回避
import { equipBridge } from "../bridge/equip-bridge.js";

// C-6: 共有 state 追加分
import {
         n_A_JOB,
} from "../runtime/roro-state.js";
import { n_A_ActiveSkill } from "../runtime/ro4-state.js";
// C-6: 再計算ポリシー（リファクタリング計画 Phase 9）
import { notifyChanged, CalcInput } from "../runtime/calc-invalidation.js";
import { CARD_DATA_INDEX_SPBEGIN } from "../const/EnumCardDataIndex.js";
import { CONST_DATA_KIND_JOB } from "../const/EnumConstDataKind.js";
import { ITEM_DATA_INDEX_SPBEGIN } from "../const/EnumItemDataIndex.js";
import { ITEM_SP_END, ITEM_SP_LEARNED_SKILL_EFFECT } from "../const/EnumItemSpId.js";
import { SKILL_DATA_INDEX_MAXLV, SKILL_DATA_INDEX_NAME, SKILL_DATA_INDEX_REFID } from "../const/EnumSkillDataIndex.js";

/**
 * 習得スキル欄の生成・更新・サーチなどの関数群
 */
export let n_SkillSWLearned = false;
export const LEARNED_SKILL_MAX_COUNT = 200;
export let n_A_LearnedSkill = new Array();
for (let dmyidx = 0; dmyidx < LEARNED_SKILL_MAX_COUNT; dmyidx++) {
	n_A_LearnedSkill[dmyidx] = 0;
}

/**
 * 任意の習得スキルに設定されているスキルLvを取得する
 * @param {Number} skillId 取得したいスキルのID
 * @returns {Number} スキルLv
 */
// CSkillManager のスキル計算式から呼べるように注入する（循環 import 回避）
RegisterLearnedSkillSearch((...a) => LearnedSkillSearch(...a));

export function LearnedSkillSearch(skillId) {
	collectingSkills?.add(skillId);
	// 設定可能な全ての習得スキルを取得する
	const learnSkillIdArray = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, n_A_JOB).GetLearnSkillIdArray();
	for (let idx = 0; idx < learnSkillIdArray.length; idx++) {
		if (learnSkillIdArray[idx] == skillId) {
			// 指定されたスキルIDが見つかったとき
			if (n_A_LearnedSkill[idx] !== undefined && !isNaN(n_A_LearnedSkill[idx])) {
				// 該当のスキルLvがundefinedでもNaNでもなければ習得済みLvを返す
				return n_A_LearnedSkill[idx];
			}
		}
	}
	// スキルIDが見つからなかったり想定外の値が設定されている場合は0を返す
	return 0;
}

// 画面の攻撃計算中に参照した習得スキルだけを記録する。
// 装備判定や別途実行されるヘッドレス計算の参照は含めない。
let collectingSkills = null;
let lastAttack = null;

export function collectAttackSkillHints(compute) {
	const previous = collectingSkills;
	const skills = new Set();
	collectingSkills = skills;
	let result;
	try {
		result = compute();
	} finally {
		collectingSkills = previous;
	}
	if (!previous) {
		const old = lastAttack?.job === n_A_JOB && lastAttack.skill === n_A_ActiveSkill ? lastAttack.skills : null;
		lastAttack = { job: n_A_JOB, skill: n_A_ActiveSkill, skills };
		if (!old || old.size !== skills.size || [...skills].some(id => !old.has(id))) {
			UpdateLearnedSkillSettingColoring();
		}
	}
	return result;
}

/**
 * 習得スキル欄を生成する
 * @returns 
 */
export function OnClickSkillSWLearned(){
	let objSW = null;
	let objRoot = null;
	let objTable = null;
	let objTbody = null;
	let objTr = null;
	let objTd = null;
	let objInput = null;
	let objText = null;
	let objSpan = null;
	let objLabel = null;
	let skillId = 0;
	let skillName = "";
	let objSelect = null;
	let objOption = null;

	// チェックボックスのチェック状態を取得
	n_SkillSWLearned = false;
	objSW = document.getElementById("OBJID_SKILL_COLUMN_EXTRACT_CHECKBOX");
	if (objSW) {
		n_SkillSWLearned = objSW.checked;
	}

	// 設定欄を初期化
	objRoot = document.getElementById("ID_SKILL_LEARNED");
	while (objRoot.firstChild) {
		objRoot.removeChild(objRoot.firstChild);
	}

	// 設定欄テーブルを再構築
	objTable = document.createElement("table");
	objTable.setAttribute("border", 1);
	objRoot.appendChild(objTable);

	objTbody = document.createElement("tbody");
	objTable.appendChild(objTbody);

	// 設定欄のヘッダ部分を構築
	objTr = document.createElement("tr");
	objTbody.appendChild(objTr);

	objTd = document.createElement("td");
	objTd.setAttribute("id", "OBJID_SKILL_COLUMN_HEADER_LEARNED");
	objTd.setAttribute("class", "title");
	objTd.setAttribute("colspan", 6);
	objTr.appendChild(objTd);

	// 設定欄展開用チェックボックス
	objInput = document.createElement("input");
	objInput.setAttribute("type", "checkbox");
	objInput.setAttribute("id", "OBJID_SKILL_COLUMN_EXTRACT_CHECKBOX");
	objInput.addEventListener('click', OnClickSkillSWLearned);
	if (n_SkillSWLearned) {
		// 部品を再構築しているので、チェック状態の再設定が必要
		objInput.setAttribute("checked", "checked");
	}
	objTd.appendChild(objInput);

	objLabel = HtmlCreateElement("label", objTd);
	objLabel.setAttribute("for", "OBJID_SKILL_COLUMN_EXTRACT_CHECKBOX");
	HtmlCreateTextNode("習得スキル", objLabel);

	objSpan = document.createElement("span");
	objSpan.setAttribute("id", "OBJID_SKILL_COLUMN_USEDTEXT_LEARNED");
	objTd.appendChild(objSpan);

	objText = document.createTextNode("　　");
	objTd.appendChild(objText);

	// 習得済みスキルを発動条件に持つ装備のアノテーション
	objSpan = document.createElement("span");
	objSpan.setAttribute("id", "ID_SKILL_LEARNED_NOTICE");
	objSpan.setAttribute("style", "color : red");
	objTd.appendChild(objSpan);
	equipBridge.updateLearnedSkillNotice?.();

	// 設定欄のヘッダ部分をリフレッシュ（着色処理等）
	RefreshSkillColumnHeaderLearned(null, -1, 0);
	// 展開表示しない場合は、ここで処理終了
	if (!n_SkillSWLearned) {
		return;
	}
	// 公式スキルツリーから出力されたURLを読み込む機能
	objTbody.insertAdjacentHTML("beforeend", `
		<tr><td colspan="6" style="padding: 3px">
			<div style="display:flex">
				<div style="width:100px;margin:0 0.5em"><button type="button" id="ID_SKILL_LEARNED_LOAD" style="width:100%">URL入力</button></div>
				<div style="width:100%"><input type="text" style="width:100%;height:100%" id="ID_SKILL_LEARNED_URL" placeholder="RO公式ツール「スキルツリー」から出力したURLを貼り付けてください"></div>
				<div style="width:100px;margin:0 0.5em"><button type="button" id="ID_SKILL_LEARNED_URL_CLEAR" style="width:100%" >クリア</button></div>
			</div>
		</td></tr>
	`);
	// OnClickSkillSWLearned() は呼ばれるたび ID_SKILL_LEARNED 配下を作り直す（92-94行目）ため、
	// このボタンも毎回新しい要素になる。直接束縛でよく、再登録前の解除（旧 .off()）は不要。
	const objLoadBtn = document.getElementById("ID_SKILL_LEARNED_LOAD");
	const objClearBtn = document.getElementById("ID_SKILL_LEARNED_URL_CLEAR");
	objClearBtn.addEventListener("click", (e)=>{
		const objUrlInput = document.getElementById("ID_SKILL_LEARNED_URL");
		if (objUrlInput) objUrlInput.value = "";
		objLoadBtn.click();
	});
	objLoadBtn.addEventListener("click", (e)=>{
		let	url = location.href;
		try{
			const objUrlInput = document.getElementById("ID_SKILL_LEARNED_URL");
			url = new URL(objUrlInput?.value||location.href);
			// 各 select に値を代入しても change イベントは発火しないため、
			// 状態更新（n_A_LearnedSkill）と着色は RefreshSkillColumnHeaderLearned を
			// 直接呼んで行う（第4引数で再計算通知を抑止し、ループ後にまとめて 1 回だけ呼ぶ）。
			runWithLoadingIndicator(() => {
				for (const elm of document.querySelectorAll("#ID_SKILL_LEARNED select")) {
					const id_skill_name = elm.id.replace("SELECT","TD").replace("LEVEL","NAME");
					const skill_name = document.getElementById(id_skill_name)?.textContent ?? "";
					const skill = SkillObjNew.filter((d) => d[SKILL_DATA_INDEX_NAME].replace(/\([^)]*\)/g, "").replace(/\<[^>]*\>/g, "")==skill_name)[0];
					var skill_level = 0
					if (skill) {
						skill_level = url.searchParams.get(skill[SKILL_DATA_INDEX_REFID])||0;
					}
					elm.value = String(skill_level);
					// id 末尾の数値が n_A_LearnedSkill のインデックス
					const learnedIdx = parseInt(elm.id.replace("OBJID_SELECT_LEARNED_SKILL_LEVEL_", ""), 10);
					// 状態更新・着色のみ（再計算通知はループ後に1回だけ）
					RefreshSkillColumnHeaderLearned(elm, learnedIdx, elm.value, true);
				}
				// まとめて1回だけ再計算
				// "OnClickSkillLearnedLoad" は旧 AutoCalc のswitch文のどのcaseにも一致しない
				// 文字列だった（実質no-op、flag=3のときのみ再計算）。ここでも同じ挙動を保つため
				// kind未指定で notifyChanged する（calc-invalidation.js 冒頭コメント参照）。
				notifyChanged();
			});
		} catch(e) {}
	});
	// 設定欄内のスキルテーブルを構築
	const learnSkillIdArray = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, n_A_JOB).GetLearnSkillIdArray();
	for (let idx = 0; idx < learnSkillIdArray.length; idx++) {
		skillId = learnSkillIdArray[idx];
		const isTarget = IsLearnedSkillTarget(skillId);
		// １行あたり３個のスキル表示とする
		if ((idx % 3) == 0) {
			objTr = document.createElement("tr");
			objTbody.appendChild(objTr);
		}
		// スキル名の表示
		skillName = SkillObjNew[skillId][SKILL_DATA_INDEX_NAME];
		skillName = skillName.replace(/\([^)]*\)/g, "");
		skillName = skillName.replace(/\<[^>]*\>/g, "");
		objTd = document.createElement("td");
		objTd.setAttribute("id", "OBJID_TD_LEARNED_SKILL_NAME_" + idx);
		objTr.appendChild(objTd);
		// 習得スキル設定対象であれば、強調表示クラスに設定
		if (isTarget) {
			objTd.setAttribute("class", "CSSCLS_LEARNED_SKILL_TARGET");
		}
		objText = document.createTextNode(skillName);
		objTd.appendChild(objText);
		// スキルレベル選択部品の構築
		objTd = document.createElement("td");
		objTd.setAttribute("id", "OBJID_TD_LEARNED_SKILL_LEVEL_" + idx);
		objTr.appendChild(objTd);
		// 習得スキル設定対象であれば、強調表示クラスに設定
		if (isTarget) {
			objTd.setAttribute("class", "CSSCLS_LEARNED_SKILL_TARGET");
		}
		objSelect = document.createElement("select");
		objSelect.setAttribute("id", "OBJID_SELECT_LEARNED_SKILL_LEVEL_" + idx);
		objSelect.addEventListener('change', (e) => RefreshSkillColumnHeaderLearned(e.target, idx, e.target.value));

		// RTX API用の属性追加
		// スキル文字列ID（"SM_BASH" 等）の正本は skill.dat.js の REFID。
		// REFID を持たないスキル（「通常攻撃」等）は従来通り属性を付与しない。
		const skillRefId = SkillObjNew[skillId][SKILL_DATA_INDEX_REFID];
		if (skillRefId) {
			objSelect.setAttribute("data-rtx-learned-skill-id", skillRefId);
		}

		objTd.appendChild(objSelect);
		for (let lvIdx = 0; lvIdx <= SkillObjNew[skillId][SKILL_DATA_INDEX_MAXLV]; lvIdx++) {
			objOption = document.createElement("option");
			objOption.setAttribute("value", lvIdx);
			if (n_A_LearnedSkill[idx] == lvIdx) {
				objOption.setAttribute("selected", "selected");
			}
			objSelect.appendChild(objOption);
			objText = document.createTextNode(lvIdx);
			objOption.appendChild(objText);
		}
		// レベルが 0 でなければ、背景色を設定
		if (n_A_LearnedSkill[idx] != 0) {
			objSelect.setAttribute("class", "CSSCLS_SELECTED_LEARNED_SKILL");
		}
	}
}

/**
 * 攻撃計算または装備が参照する習得スキルかを調べる
 * @param {Number} skillId  
 * @returns {boolean} 強調表示の対象ならtrue
 */
export function IsLearnedSkillTarget (skillId) {
	if (lastAttack?.job === n_A_JOB && lastAttack.skill === n_A_ActiveSkill && lastAttack.skills.has(skillId)) {
		return true;
	}
	let idx = 0;
	let itemId = 0;
	let cardId = 0;
	let spidx = 0;
	// 全ての装備を走査し、習得スキル設定対象がないかをチェック
	for (idx = 0; idx < n_A_Equip.length; idx++) {
		itemId = n_A_Equip[idx];
		spidx = ITEM_DATA_INDEX_SPBEGIN;
		while (ItemObjNew[itemId][spidx] != ITEM_SP_END) {
			if (ItemObjNew[itemId][spidx] == ITEM_SP_LEARNED_SKILL_EFFECT) {
				if (ItemObjNew[itemId][spidx + 1] == skillId) {
					return true;
				}
			}
			spidx += 2;
		}
	}
	// 全てのカードを走査し、習得スキル設定対象がないかをチェック
	for (idx = 0; idx < n_A_card.length; idx++) {

		cardId = n_A_card[idx];

		spidx = CARD_DATA_INDEX_SPBEGIN;

		while (CardObjNew[cardId][spidx] != ITEM_SP_END) {
			if (CardObjNew[cardId][spidx] == ITEM_SP_LEARNED_SKILL_EFFECT) {
				if (CardObjNew[cardId][spidx + 1] == skillId) {
					return true;
				}
			}

			spidx += 2;
		}
	}
	return false;
}

/**
 * トリガー条件になっている習得スキルを強調表示する
 * 判定関数として内部でIsLearnedSkillTargetを呼び出す
 * @returns 
 */
export function UpdateLearnedSkillSettingColoring() {
	if (!n_SkillSWLearned) return;
	const ids = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, n_A_JOB).GetLearnSkillIdArray();
	for (let idx = 0; idx < ids.length; idx++) {
		const isTarget = IsLearnedSkillTarget(ids[idx]);
		for (const column of ["NAME", "LEVEL"]) {
			const cell = document.getElementById("OBJID_TD_LEARNED_SKILL_" + column + "_" + idx);
			cell?.classList.toggle("CSSCLS_LEARNED_SKILL_TARGET", isTarget);
		}
	}
}

/**
 * 習得スキルの変更を反映する
 * @param {*} objSelect
 * @param {*} changedIdx
 * @param {*} newValue
 * @param {boolean} [bSuppressAutoCalc=false] true のとき状態更新・着色のみ行い再計算通知しない
 *        （URL一括ロードのように複数 select をまとめて反映してから1回だけ通知したい場合に使う）
 */
export function RefreshSkillColumnHeaderLearned(objSelect, changedIdx, newValue, bSuppressAutoCalc = false) {
	if (0 <= changedIdx) {
		n_A_LearnedSkill[changedIdx] = parseInt(newValue);
		if (!bSuppressAutoCalc) {
			notifyChanged(CalcInput.CHARA);
		}
	}
	// 背景設定
	if (objSelect) {
		if (0 != newValue) {
			objSelect.setAttribute("class", "CSSCLS_SELECTED_LEARNED_SKILL");
		} else {
			objSelect.setAttribute("class", "");
		}
	}
	let sColorCode = "#ddddff";
	let sUsedText = "";
	for (let idx = 0; idx < n_A_LearnedSkill.length; idx++) {
		if (n_A_LearnedSkill[idx] != 0) {
			sColorCode = "#ff7777";
			sUsedText = "　設定中";
			break;
		}
	}
	let objHeader = null;
	let objUsedText = null;
	let objText = null;
	objHeader = document.getElementById("OBJID_SKILL_COLUMN_HEADER_LEARNED");
	objHeader.setAttribute("bgcolor", sColorCode);
	objUsedText = document.getElementById("OBJID_SKILL_COLUMN_USEDTEXT_LEARNED");
	while (objUsedText.firstChild) {
		objUsedText.removeChild(objUsedText.firstChild);
	}
	objText = document.createTextNode(sUsedText);
	objUsedText.appendChild(objText);
}
