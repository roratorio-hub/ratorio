// 使用Lvが不明でも、1発の倍率とLv別の命中数を照合できた連続魔法。
// 上限は今回の比較対象。実戦でこれを超えないという保証はない。
import { ELM_ID_DARK, ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_PSYCO, ELM_ID_UNDEAD, ELM_ID_WATER, ELM_ID_WIND } from "../const/EnumElmId.js";
import { withReportedLevel } from "./monster-skill-level-reports.js";

const celia = "https://siarodiary.blog.fc2.com/blog-entry-208.html";
const coelacanth = "https://ro-eagle.hatenablog.com/entry/2026/08/04/190433";
export const repeatedSpells = new Map([
	["ソウルストライク", {
		id: 13, ref: "MG_SOULSTRIKE", element: ELM_ID_PSYCO, maxLevel: 10, variableRate: true,
		exclude: ["CELIA", "G_CELIA", "B_CELIA"],
		source: "https://ragnaplace.com/en/ro/jp/skill/13/13",
		note: "同名技Lv1～10。通常100%、不死鎧では105～150%。2Lvごとに1発増加。Lv20の掲載例がある転生二次職セリア3体には適用しません。",
	}],
	["ナパームバルカン", {
		id: 400, ref: "HW_NAPALMVULCAN", element: ELM_ID_PSYCO, maxLevel: 5, variableRate: true,
		source: "https://siarodiary.blog.fc2.com/blog-entry-653.html",
		note: "カトリーヌで5発の実測。同名技Lv1～5で1発80～120%、Lvと同数の命中を仮定。単独被弾時の比較です。",
	}],
	["ダークストライク", {
		id: 340, ref: "NPC_DARKSTRIKE", element: ELM_ID_DARK, maxLevel: 10,
		source: "https://ro-eagle.hatenablog.com/entry/2026/08/23/185424",
		note: "闇魔法の掲載表で2Lvごとに1発増加。幻影のファラオで5発の報告。掲載100%を1発分と仮定。",
	}],
	["サンダーストーム", {
		id: 21, ref: "MG_THUNDERSTORM", element: ELM_ID_WIND, maxLevel: 10, extraLevel: 20,
		source: "https://mincoo.livedoor.blog/archives/21200574.html",
		note: "同名技の1～10発に加え、プラズマラットと幻影オークヒーローの20発を比較。1回の発動分。",
	}],
	["アーススパイク", {
		id: 90, ref: "WZ_EARTHSPIKE", element: ELM_ID_EARTH, maxLevel: 5, source: celia,
		note: "セリアの5発の実測から逆算した92～127%に含まれる、同名技の100%を仮定。",
	}],
	["ヘヴンズドライブ", {
		id: 91, ref: "WZ_HEAVENDRIVE", element: ELM_ID_EARTH, maxLevel: 5, rate: 125,
		// ガーデンでは通常上限を超すLv20の掲載例がある。周辺の同系個体も対象外。
		exclude: ["I_HORN_SCARABA", "I_HORN_SCARABA2", "I_ANTLER_SCARABA", "I_RAKE_SCARABA", "I_QUEEN_SCARABA"],
		source: "https://ro-eagle.hatenablog.com/entry/2026/08/22/172046",
		otherSource: "https://ragnaplace.com/en/jro/skill/91",
		note: "幻影の無口なマヤーで5発の報告。同名技の通常Lv1～5、1発125%を仮定。上位Lvの有無は未確認です。",
	}],
	["ファイアーボルト", {
		id: 19, ref: "MG_FIREBOLT", element: ELM_ID_FIRE, maxLevel: 10,
		source: "https://ro-eagle.hatenablog.com/entry/2025/08/08/150734", otherSource: celia,
		note: "夜間闘技場のフェンリルで10発、逆算62～113%に含まれる同名技の100%を仮定。セリアの実測では105～131%で一致しません。通常Lv1～10を比較します。",
	}],
	["コールドボルト", {
		id: 14, ref: "MG_COLDBOLT", element: ELM_ID_WATER, maxLevel: 10,
		source: celia, otherSource: coelacanth,
		note: "セリアの10発の実測から逆算した98～120%に含まれる、同名技の100%を仮定。幻影の暴虐のシーラカンスにも10発の報告。",
	}],
	["ユピテルサンダー", {
		id: 84, ref: "WZ_JUPITEL", element: ELM_ID_WIND, maxLevel: 10, extraLevel: 28,
		source: "https://ro-eagle.hatenablog.com/entry/2022/07/18/065100", otherSource: coelacanth,
		note: "同名技の3～12発に加え、ミストレスと幻影の暴虐のシーラカンスの30発を比較。連続詠唱は含めない。",
	}],
]);

// 属性試着の鎧で再評価する。命中数を指定した場合はその回数に対応するLvだけ残す。
export function spellRate(row, armorElement) {
	return armorElement === ELM_ID_UNDEAD && row.undeadRate ? row.undeadRate : row.rate;
}

export function spellRateBounds(model, armorElement, hits) {
	const rows = model.spellCases ?? [model.levelReport];
	const matching = hits && model.spellCases ? rows.filter(row => row.hits === hits) : rows;
	if (!matching.length) return null;
	return [spellRate(matching[0], armorElement), spellRate(matching.at(-1), armorElement)];
}

export function repeatedSpellModel(model, name, key) {
	const entry = repeatedSpells.get(name);
	if (!entry || entry.exclude?.includes(key) || model.kind !== "spell" || model.element !== entry.element || !model.variableHits ||
		model.hits || model.divisions || model.initial || model.hitReport || model.levelReport || model.hold ||
		model.report || model.automaticInterval || !model.conditional) return null;
	if (entry.variableRate) {
		if (!model.playerReference) return null;
		const cases = Array.from({ length: entry.maxLevel }, (_, i) =>
			withReportedLevel(model, name, { level: i + 1, database: true }).levelReport);
		if (cases.some((row, i) => !row || row.hits < 1 || !Number.isInteger(row.hits) ||
			(i > 0 && (row.hits < cases[i - 1].hits || row.rate < cases[i - 1].rate)) ||
			(name === "ナパームバルカン" && row.rate !== 80 + 10 * i))) return null;
		return { ...model, label: "命中数の幅・使用Lv未確認", hitRange: [1, cases.at(-1).hits],
			spellCases: cases, commonHit: { source: entry.source, otherSource: model.source, note: entry.note } };
	}
	if (name === "ダークストライク" ? model.proposals?.length :
		!model.playerReference || model.proposals?.length !== 1 || model.proposals[0].rate !== (entry.rate ?? 100)) return null;
	// 既存のLv換算を使う。上位の掲載例（20、28）と通常Lvの間は補間しない。
	const at = level => withReportedLevel(model, name, { level, database: true }).levelReport;
	const first = at(1), last = at(entry.extraLevel ?? entry.maxLevel);
	if (first?.rate !== (entry.rate ?? 100) || last?.rate !== first.rate || !Number.isInteger(first.hits) ||
		!Number.isInteger(last.hits) || first.hits < 1 || last.hits <= first.hits) return null;
	return { ...model, label: "命中数の幅・使用Lv未確認", hitRange: [first.hits, last.hits],
		commonHit: { rate: first.rate, source: entry.source, otherSource: entry.otherSource ?? first.otherSource ??
			"https://rotool.gungho.jp/skill/" + entry.ref, note: entry.note } };
}

export const fireWallSource = "https://siarodiary.blog.fc2.com/blog-entry-500.html";

export function fireWallContacts(level = 10) {
	if (!Number.isInteger(level) || level < 1 || level > 10) return [];
	const cases = [[1, "1回接触"]];
	// 通常時の14回はLv10の検証のみ。Lv1～10の6～15回はノックバックなし。
	if (level === 10) cases.push([14, "通常14回"]);
	cases.push([level + 5, "ノックバックなし" + (level + 5) + "回"]);
	return cases;
}

export function fireWallEstimate(model) {
	if (model.kind !== "spell" || model.element !== ELM_ID_FIRE || !model.variableHits || !model.playerReference ||
		model.proposals.length !== 1 || model.proposals[0].rate !== 50 || model.hits || model.divisions) return null;
	return {
		...model, label: "火柱1本・接触回数を仮定・未実測", hitRange: [1, 15],
		commonHit: {
			rate: 50, source: fireWallSource, otherSource: model.source,
			note: "同名のプレイヤー技はLv10で通常14回、ノックバックなしで15回の測定。敵の倍率・使用Lvは未確認です。複数の火柱では実際に受けた回数を入力できます。",
		},
	};
}
