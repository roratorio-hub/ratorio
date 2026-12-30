/**
 * 敵専用スキルの比較条件。実測由来の倍率は使用名と公式モンスターキーの両方で限定する。
 * proposals は選択候補で、空なら倍率を手入力する。使用Lvや倍率の既定値にはしない。
 */
import {
	ELM_ID_VANITY, ELM_ID_WATER, ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_WIND, ELM_ID_POISON,
} from "../const/EnumElmId.js";

const diary = id => "https://siarodiary.blog.fc2.com/blog-entry-" + id + ".html";
const database = id => "https://ragnaplace.com/ja/ro/jp/skill/" + id + "/m";
const witch = "https://ro-eagle.hatenablog.com/entry/2026/11/17/191205";

function dragonBreath(key) {
	const water = key === "FROZENWOLF";
	const proposals = [];
	if (["TAFFY", "FROZENWOLF", "EP17_1_PLAGA2"].includes(key)) {
		proposals.push({ rate: 1000, title: "2020年の実測から推定", source: diary(451) });
	} else if (key === "V_G_SEYREN") {
		proposals.push({ rate: 2000, title: "三次職オーラの実測から推定", source: diary(451) });
	} else if (key === "JP_MAZEMOB_129") {
		proposals.push({ rate: 3000, title: "深海の魔女の通常・ギミック共通", source: witch });
	}
	return {
		kind: "melee", element: water ? ELM_ID_WATER : ELM_ID_FIRE,
		chooseElement: [ELM_ID_FIRE, ELM_ID_WATER], proposals,
		source: "https://ro-eagle.hatenablog.com/entry/2025/10/26/172110",
		variableHits: key === "JP_MAZEMOB_129",
		note: key === "JP_MAZEMOB_129"
			? "1発分。通常は1発、ギミックは吸収された卵の数だけ命中。全て破壊すれば無傷。火・水は仮指定。"
			: "セイフティウォールで防げる近距離物理。火・水のうち実際の攻撃属性を選択。",
	};
}

function ignitionBreak(key) {
	const source = diary(445);
	// 未完成ミグエル（ストーリー）の報告を通常ボスの MD_MIGUEL に流用しない。
	const observed = ["EP17_1_PLAGA1", "EP17_1_PLAGA2", "MD_MIGUEL_G"].includes(key);
	return {
		kind: "melee", element: ELM_ID_FIRE, source, chooseRange: true,
		proposals: observed ? [
			{ rate: 1000, title: "1セル以内", ranged: false, source },
			{ rate: 750, title: "2～3セル", ranged: false, source },
			{ rate: 500, title: "4～5セル（遠距離と仮定）", ranged: true, source },
		] : [],
		note: "2020年のプラガ等の検証では敵中心の11×11セル。距離で威力が変化。4セル以上の遠距離判定は推定。",
	};
}

// 標本環境の調整後に行われた測定。別個体の同名技には引き継がない。
const fieldReports = new Map([
	["Mダイヤモンドダスト", {
		key: "ECO_AQUA_ELEMENTAL", kind: "spell", element: ELM_ID_WATER, source: diary(942),
		divisions: 5, rate: 3000, title: "54回の実測から推定", note: "対象中心の9×9セル。ランドプロテクター上では防げるとの報告。",
	}],
	["グラウンドドライブ", {
		key: "ECO_ANCIENT_MUMMY", kind: "spell", element: ELM_ID_EARTH, source: diary(944),
		divisions: 3, rate: 9500, title: "23回の実測から推定", note: "5×5セル。受け手の足元にランドプロテクターがあれば防げるとの報告。",
	}],
	["レインオブメテオ", {
		key: "ECO_LAVA_GOLEM", kind: "spell", element: ELM_ID_FIRE, source: diary(943),
		rate: 2000, title: "50回の実測から推定", note: "隕石1発分。火炎のラーヴァゴーレムでは対象の足元に3回落下。各7×7セル。",
	}],
	["ライトニングジャッジメント", {
		key: "ECO_HILL_WIND", kind: "melee", element: ELM_ID_WIND, source: diary(941),
		rate: 2840, title: "実測平均から換算", note: "11×11セル。セイフティウォールで防御可能。",
	}],
	["Mダーククロー", {
		key: "ECO_CRAMP", kind: "melee", element: ELM_ID_VANITY, source: diary(946),
		divisions: 3, rate: 4930, title: "状態付与込みの実測平均", note: "対象中心の11×11セル。無属性耐性で軽減。後続攻撃への被害増加は計算外。",
		caution: "付与直後の増幅（約5倍）を含む総倍率です。",
	}],
]);

function fieldSkill(skill, key, report) {
	const { kind, element, rate, title, source, note, caution } = report;
	const observed = key === report.key;
	const model = {
		kind, element, source, proposals: observed ? [{ rate, title, source }] : [],
		note: observed && caution ? note + " " + caution : note,
	};
	if (observed && report.divisions) model.divisions = report.divisions;
	// 比較用の表示分割は個体の入力欄や初期倍率に反映しない。
	if (!observed && report.divisions) model.comparisonDivisions = report.divisions;
	if (skill === "レインオブメテオ") {
		model.variableHits = true;
		if (observed) model.hits = 3;
	}
	return model;
}

// 第三者DBのjRO欄。効果が未確認の一律100%表記は倍率に使わない。
function databaseRates(source, rates) {
	return rates.map((rate, i) => ({ rate, title: "DB参考 Lv" + (i + 1), source }));
}

export function advancedSkill(skill, key) {
	const report = fieldReports.get(skill);
	if (report) return fieldSkill(skill, key, report);
	switch (skill) {
	case "Mドラゴンブレス":
		return dragonBreath(key);
	case "Mイグニッションブレイク":
		return ignitionBreak(key);
	case "Mアローストーム":
		return {
			kind: "ranged", element: ELM_ID_VANITY, chooseElement: true, divisions: 3,
			proposals: [], source: diary(844),
			// https://ragnaplace.com/ja/ro/jp/skill/728/m の攻撃回数 -3 に基づく分割仮説。
			note: "三次職セシルではニューマで防御可能。攻撃属性は仮指定。3分割前の合計倍率を入力。",
		};
	case "Mフェイタルメナス":
	case "Mファントムスラスト": {
		const pull = skill === "Mファントムスラスト";
		return {
			kind: pull ? "ranged" : "melee", element: ELM_ID_VANITY, chooseElement: true, chooseRange: true,
			proposals: [], source: database(pull ? 741 : 732),
			note: "第三者DBの武器攻撃分類を参考に1発分を試算。攻撃属性・距離区分は仮指定。移動効果は対象外。",
		};
	}
	case "Mマグマイラプション":
		return {
			kind: "melee", element: ELM_ID_FIRE, chooseRange: true, proposals: [], source: database(733),
			note: "第三者DBの火属性物理を仮定。初撃のみ。設置後の継続ダメージは別スキルのため除外。",
		};
	case "Mエレクトリックウォーク":
	case "Mファイアーウォーク": {
		const fire = skill === "Mファイアーウォーク";
		const source = database(fire ? 745 : 744);
		return {
			kind: "spell", element: fire ? ELM_ID_FIRE : ELM_ID_WIND, variableHits: true,
			proposals: databaseRates(source, [100, 200, 300, 400, 500]), source,
			note: "設置された攻撃1発分。第三者DBの倍率は比較用。敵の使用Lv・倍率は未確認。",
		};
	}
	case "Mポイズンバスター": {
		const source = database(742);
		return {
			kind: "spell", element: ELM_ID_POISON, proposals: databaseRates(source, [1500, 3000]), source,
			note: "第三者DBの倍率は比較用。敵の使用Lv・倍率や毒状態による差は未確認。",
		};
	}
	case "デモニックアイスブレス": {
		const source = database(765);
		return {
			kind: "ranged", element: ELM_ID_WATER, chooseRange: true, source,
			proposals: databaseRates(source, [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]),
			note: "第三者DBのデモニック版の値を比較用に掲載。距離区分・使用Lv・倍率は未確認。凍結は対象外。",
		};
	}
	case "デモニックアシッドブレス":
		return {
			kind: "ranged", element: ELM_ID_POISON, chooseRange: true, proposals: [],
			source: "https://kihomiver6.hatenablog.jp/entry/2026/11/01/131236",
			note: "毒耐性を取る攻略例から毒属性を推定。通常ブレスと同じ物理式を仮定。距離区分・倍率は未確認。",
		};
	default:
		return null;
	}
}
