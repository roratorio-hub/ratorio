import { ELM_ID_FIRE, ELM_ID_VANITY } from "../const/EnumElmId.js";
import { defenseRule, equippedSkillHit } from "./monster-skill-damage.js";

const fourth = "https://ro-eagle.hatenablog.com/entry/2026/07/24/111530";
const vitTest = "https://siarodiary.blog.fc2.com/blog-entry-699.html";

// 同名プレイヤー技の説明。NPC版にはこのLv表がない。先頭4つの識別子は説明の更新時に照合する。
export const physicalReferences = new Map([
	["Mマグマイラプション", { ref: "NC_MAGMA_ERUPTION", id: 5006, npc: "NPC_MAGMA_ERUPTION", npcId: 733,
		max: 5, rate: lv => 450 + 50 * lv, kind: "melee", element: ELM_ID_FIRE,
		note: "初撃だけを比較。4thで報告された継続1,250は加算しません。" }],
	["Mアローストーム", { ref: "RA_ARROWSTORM", id: 2233, npc: "NPC_ARROWSTORM", npcId: 728,
		max: 10, rate: lv => 1000 + 80 * lv, kind: "ranged", element: ELM_ID_VANITY, divisor: 100,
		note: "無属性・遠距離の仮定。軽減後に3分割表示。ワシの目の補正は含みません。" }],
	["Mファントムスラスト", { ref: "RK_PHANTOMTHRUST", id: 2020, npc: "NPC_PHANTOMTHRUST", npcId: 741,
		max: 5, rate: lv => 50 * lv, kind: "ranged", element: ELM_ID_VANITY, divisor: 150,
		note: "引き寄せ時の物理1発を仮定。槍修練の加算は0とします。" }],
	["Mフェイタルメナス", { ref: "SC_FATALMENACE", id: 2284, npc: "NPC_FATALMENACE", npcId: 732,
		max: 10, rate: lv => 100 + 100 * lv, kind: "melee", element: ELM_ID_VANITY, divisor: 100,
		note: "短剣補正なしの物理1発を仮定。移動や命中補正は対象外です。" }],
]);

// 4thの取り巻き(2)の概数。測定者のVit・RES・減算DEF・EC等は不明。
// 記事中の念鎧、DEF1000、ボス70%を仮定し、概数を含む候補だけ残す。
export const fourthReports = new Map([
	["Mマグマイラプション", { id: 1829, key: "JP_E_MONSTER_417", atk: 18611, str: 957, value: 12000 }],
	["Mアローストーム", { id: 1830, key: "JP_E_MONSTER_419", atk: 19286, str: 877, value: 5000, divisions: 3 }],
]);

function matchesFourth(row, stats, id, key) {
	return id === row.id && key === row.key && stats.level === 270 && stats.hp === 150000000 &&
		stats.atk === row.atk && stats.str === row.str;
}

export function physicalReference(model, name, stats, id, key) {
	if (!(stats.atk > 0 && stats.level > 0) || model.proposals?.length) return null;
	if (name === "アシッドデモンストレーション" && model.kind === "combined" && model.halfVsPlayer &&
		model.maxHits === 10 && stats.matk > 0 && model.element === ELM_ID_VANITY) {
		const maya = id === 1716 && key === "JP_MAZEMOB_124" && model.report &&
			stats.hp === 803123156 && stats.level === 225 && stats.str === 753 && stats.int === 966 &&
			stats.atk === 125420 && stats.matk === 184420;
		if (model.report && !maya) return null;
		const merchant = matchesFourth(fourthReports.get("Mマグマイラプション"), stats, id, key) &&
			stats.matk === 13356 && stats.int === 426;
		const reported = merchant || maya;
		const counts = reported ? [10] : [1, 10];
		return { ...model, vitEstimate: true, reportedCasts: maya ? 3 : undefined, retainLimit: true, hits: reported ? 10 : undefined,
			...(reported ? {} : { hitRange: counts }),
			label: "Vit比例の仮説・上限120・" + (reported ? "報告10発" : "仮1～10発"),
			damageCases: counts.map(hits => ({ options: { fromVit: true, hits } })),
			commonHit: { source: vitTest, otherSource: merchant ? fourth : model.source,
				note: "敵版でVit0はMiss、50→100は防御補正を戻して約1.97倍。係数14と上限120は計算機のプレイヤー版を仮定。" +
					(maya ? "幻影80階で敵HP50%未満。念鎧・ボス75%・無属性15%・ECで1発約7～8万、10発ずつ3連打の報告。測定者のVitは不明です。" :
					merchant ? "この敵は念鎧・ボス70%で約15,000×10の報告。測定者のVitは不明です。" : "敵の使用Lv・倍率は未確認です。") } };
	}
	const t = physicalReferences.get(name);
	if (!t || model.kind !== t.kind || model.element !== t.element || (name === "Mアローストーム" && model.divisions !== 3)) return null;
	const sample = fourthReports.get(name);
	const check = sample && (sample.id === id || sample.key === key);
	if (check && !matchesFourth(sample, stats, id, key)) return null;
	const source = "https://rotool.gungho.jp/skill/" + t.ref;
	const rates = new Map();
	function include(rate, basis) {
		if (rate < 1) return;
		if (check) {
			const defense = { hard: 1000, soft: 0, res: 0, resist: { category: 70 }, armorRate: t.element === ELM_ID_FIRE ? 100 : 25 };
			const [min, max] = equippedSkillHit(t.kind, stats, defense, { rule: defenseRule(model), rate });
			const parts = sample.divisions ?? 1;
			if (Math.floor(min / parts) > sample.value || Math.floor(max / parts) < sample.value) return;
		}
		if (!rates.has(rate)) rates.set(rate, []);
		rates.get(rate).push({ source, name: "プレイヤー版", basis });
	}
	for (let level = 1; level <= t.max; level++) {
		const base = t.rate(level);
		include(base, "Lv" + level + " 基本");
		if (t.divisor && stats.level !== t.divisor) include(Math.floor(base * stats.level / t.divisor),
			"Lv" + level + " × 敵Lv/" + t.divisor);
	}
	if (!rates.size) return null;
	const rateCases = [...rates].sort(([a], [b]) => a - b).flatMap(([rate, reports]) =>
		model.chooseRange ? [false, true].map(ranged => ({ rate, reports, ranged })) : [{ rate, reports }]);
	const basis = check ? "4thの概数に合う同名技の候補" : "同名技の仮Lv1～" + t.max + (t.divisor ? "・敵Lv補正あり／なし" : "");
	return { ...model, rateCases, compareRange: !!model.chooseRange, retainLimit: true, playerTableTrial: true,
		label: basis + (model.divisions ? "・3分割合計" : "・初撃"),
		commonHit: { source, otherSource: check ? fourth : model.source,
			note: (check ? "念鎧・DEF1,000・ボス70%、他の軽減なしで約" + sample.value + (sample.divisions ? "×3" : "") + "に合う表の候補です。" : "") +
				t.note + " 敵版の使用Lv・倍率は未確認。表示範囲外の威力もあり得ます。" } };
}
