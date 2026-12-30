import { MonsterObjNew } from "../monster/monster.dat.js";
import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";
import { reportedSkills } from "./monster-skill-conditions.js";
import { calculationGroup, monsterSkillModel, reportedSkillModel, canUseDatabase, registeredStats } from "./monster-skill-defaults.js";
import { databaseLevels, reviewLevels } from "../monster/monster-skill-levels.dat.js";
import { withReportedLevel } from "./monster-skill-level-reports.js";
import { reflectionChange } from "./monster-reference-cases.js";
import { frostExamples } from "./monster-field-skills.js";
import { formatRange } from "./monster-skill-view.js";

// 同名技の数値を試すときも装備・敵能力・防御無視は対象側から取得。
// 精霊だけの報告や任意の仮Lv、実測と不一致の条件は移さない。距離別の報告は射程と組にする。
const samples = new Map();
const listed = new Map();
let usersByName;

// 同じ敵の複数の技を表示する時も全登録の走査は初回の一度だけ。
function usersOf(name) {
	if (!usersByName) {
		usersByName = new Map();
		for (const [id] of MonsterObjNew) {
			const catalog = getMonsterSkillCatalog(id);
			for (const skill of new Set([...catalog.skills, ...reportedSkills(catalog)])) {
				if (!usersByName.has(skill)) usersByName.set(skill, []);
				usersByName.get(skill).push(id);
			}
		}
	}
	return usersByName.get(name) ?? [];
}

export function attackExamples(name) {
	if (samples.has(name)) return samples.get(name);
	const list = [], levels = [];
	for (const id of usersOf(name)) {
		const catalog = getMonsterSkillCatalog(id);
		const model = monsterSkillModel(id, catalog, name);
		const initial = model?.initial;
		const label = { id, name, enemy: catalog.name, kind: model?.kind, element: model?.element, divisions: model?.divisions };
		if (calculationGroup(model) === "database" && !model.variants && !model.chasing && !model.choosePulse &&
			model.levelReport.rate > 0 && !model.levelReport.lower && !model.rawInput) {
			const { level, source } = model.levelReport;
			levels.push({ ...label, level, source, database: true });
		}
		if (model?.rates?.length && model.key === catalog.key && model.skill === name && model.source) {
			// 旧観測表。Mジャックフロストは報告内の推定幅で比較する。
			const rates = model.kind === "jack" ? [2800, 3200] : model.rates;
			list.push({ ...label, source: model.source, hits: model.kind === "spiral" ? 5 : 1,
				unit: "1発", cases: rates.map(rate => ({ rate })), rates });
		}
		if (name === "Mイグニッションブレイク" && catalog.key === "EP17_1_PLAGA1" && initial?.results?.length === 3) {
			initial.results.forEach(({ rate, ranged }, i) => {
				list.push({ ...label, source: initial.sample.source, hits: 1, cases: [{ rate, ranged }], rates: [rate],
					unit: ["1セル以内・近接", "2～3セル・近接", "4～5セル・遠距離"][i] });
			});
		}
		if (calculationGroup(model) === "levels" && model.levelReport.rate > 0 && !model.chasing && !model.variants &&
			!model.levelReport.lower && !model.bonusPerLevel && !model.chooseRange && !model.rawInput) {
			const { rate, level, source } = model.levelReport;
			list.push({ ...label, level, source, hits: model.hits ?? 1, cases: [{ rate }], rates: [rate],
				unit: model.divisions ? model.divisions + "分割前" : "1発" });
		}
		if (!initial || !["player", "compared"].includes(calculationGroup(model)) ||
			initial.sample.conditions || model.kind === "corrupt") continue;
		const { kind, divisions } = model;
		const hits = initial.sample.hits ?? model.hits ?? 1;
		const base = { ...label, source: model.comparison?.source ?? initial.sample.source };
		if (kind === "earthquake" && initial.quakeTotals?.length) {
			list.push({ ...base, hits: 3, cases: [{ quakeTotals: initial.quakeTotals }], unit: "3発合計", rates: initial.quakeTotals });
		} else if (initial.fixedDamage != null) {
			list.push({ ...base, hits, cases: [{ fixedDamage: initial.fixedDamage }], unit: "固定値", rates: [initial.fixedDamage] });
		} else {
			const rates = model.automaticInterval ?? [initial.rate];
			if (!rates.every(n => Number.isFinite(n) && n > 0)) continue;
			const unit = kind === "tetra" ? "4段共通" : divisions ? divisions + "分割前" : "1発";
			list.push({ ...base, hits: kind === "spiral" ? 5 : hits, cases: rates.map(rate => ({ rate })), unit, rates });
		}
	}
	list.sort((a, b) => Number(!!a.level) - Number(!!b.level));
	samples.set(name, list);
	listed.set(name, levels.sort((a, b) => a.level - b.level));
	return list;
}

export function examplePlan(row, sample) {
	const m = row.model;
	if (!m || !sample || sample.name !== row.name || m.chooseKind || m.variant === "ghost" || m.hold || m.rawInput ||
		m.element !== sample.element) return null;
	if (m.divisions !== sample.divisions) {
		// 同じ検証資料の分割表示を仮定する場合のみ。対象側で分割や連打が判明していれば移さない。
		if (m.divisions || m.hits || !m.comparisonDivisions || sample.divisions !== m.comparisonDivisions ||
			sample.source !== m.source || m.kind !== sample.kind || sample.hits !== 1) return null;
		return { model: { ...m, divisions: sample.divisions }, cases: sample.cases, hits: 1 };
	}
	// Mクラウドキルの実測表は通常魔法とはMatkの使い方が異なる。
	const cloud = row.name === "Mクラウドキル" && m.kind === "cloud" && sample.kind === "spell";
	const jack = row.name === "Mジャックフロスト" && m.kind === "spell" && sample.kind === "jack";
	if (!cloud && !jack && m.kind !== sample.kind) return null;
	return { model: cloud ? { ...m, kind: "spell" } : m, cases: sample.cases, hits: sample.hits };
}

// 自動で他個体を比較するのは本人の初期試算がない場合だけ。MVPの明示的な比較では両方を表示。
export function otherExamples(id, name, model, includeAutomatic = false) {
	// HXの2連撃は初期試算に含む。一覧の別列には従来の2分割・掲載Lvの比較を残す。
	if (!includeAutomatic && model?.doubleStrike) return [];
	if (!includeAutomatic && !model?.rateCases && !model?.damageCases && !model?.distanceEstimate && !["manual", "single", "spirit", "multi"].includes(calculationGroup(model))) return [];
	const matches = [];
	for (const sample of attackExamples(name)) {
		if (sample.id === id) continue;
		const plan = examplePlan({ name, model }, sample);
		if (!plan) continue;
		if (model.hitReport && model.hits) {
			matches.push({ sample: { ...sample, hits: model.hits, targetHits: true }, plan: { ...plan, hits: model.hits } });
		} else matches.push({ sample, plan });
	}
	return matches;
}

// 他個体で実際に掲載されたLvだけで比較。対象の敵Lv・分割・射程を再評価する。
// 本人の記録（保留を含む）や同名の被弾報告があれば、そちらを優先する。
export function listedExamples(id, name, model, reports = otherExamples(id, name, model)) {
	if (reports.length || !model || model.choosePulse || model.chooseKind || model.rawInput || model.initial ||
		model.singleHit || model.levelReport || model.armorReference || model.contactComparison) return [];
	const catalog = getMonsterSkillCatalog(id);
	if (model.doubleStrike || model.bonusPerLevel && model.rateCases || model.proposals?.[0]?.baseRate) model = reportedSkillModel(id, catalog, name);
	// Lv表の自動比較だけを外す。保留フラグや指定された属性・分割数は維持する。
	if (model.levelTable || model.listedElements) model = { ...model, commonHit: undefined, rateCases: undefined, distanceEstimate: false };
	if (!canUseDatabase(model, catalog, name) || databaseLevels[catalog.key]?.skills[name] || reviewLevels[catalog.key]?.skills[name]) return [];
	attackExamples(name);
	const matches = new Map();
	for (const source of listed.get(name)) {
		const { level } = source;
		if (id === source.id || matches.has(level) || model.kind !== source.kind || model.element !== source.element) continue;
		const trial = withReportedLevel(model, name, { level, database: true }, registeredStats(id).level);
		const rate = trial.levelReport?.rate;
		if (!(rate > 0) || trial.kind !== source.kind || trial.divisions !== source.divisions) continue;
		const hits = trial.hits ?? 1;
		const unit = trial.divisions ? trial.divisions + "分割前" : "1発";
		matches.set(level, { sample: { ...source, hits, rates: [rate], unit },
			plan: { model: trial, cases: [{ rate }], hits } });
	}
	return [...matches.values()];
}

export function describeSample(sample) {
	const unit = sample.unit === "固定値" ? "" : "%";
	const value = formatRange(Math.min(...sample.rates), Math.max(...sample.rates)) + unit;
	const hits = sample.kind === "earthquake" ? "・単独" : " × " + sample.hits;
	const effect = sample.name === "Mダーククロー" ? "（状態付与の増幅込み）" : "";
	return (sample.database ? "掲載Lv" + sample.level : sample.level ? "報告Lv" + sample.level : "被弾例") + "　#" + sample.id + " " + sample.enemy +
		"　" + sample.unit + value + hits + effect + (sample.targetHits ? "（命中数は対象の報告）" : "");
}

// 個体の技Lvと結び付かない掲載倍率は、被弾例や個体別の掲載Lvと混ぜない。
export function referenceLabel(model) {
	if (model.kind === "frostField") return "リゲル★4戦の2例・発動元未確認 ";
	if (model.kind === "reflect") return "他個体の公式変更前後で比較・反射率 ";
	if (model.armorReference) return "不死鎧・ガーリンの報告を仮適用 ";
	if (model.kind === "corrupt") return "不死鎧で報告の最大HP比 ";
	return "DB参考・使用Lv未確認 ";
}

export function referenceRates(row) {
	if (row.limit?.field === "raw" && row.model.kind === "frostField") return frostExamples;
	if (!row.limit || row.limit.field !== "rate") return [];
	const { model } = row;
	if (row.name === "Mリフレクトダメージ" && model.kind === "reflect" && !model.reflection) {
		// 公式の変更対象外では旧値と新値の2通りを比較。反射率を個体に設定しない。
		return model.rateCases ?? [10, 100].map(rate => ({ rate, source: reflectionChange }));
	}
	if (model.armorReport) return [model.armorReport];
	if (model.armorReference) return [model.armorReference];
	if (model.kind === "corrupt" && model.initial?.rate) return [{ rate: model.initial.rate, source: model.initial.sample.source }];
	if (model.kind !== "spell" && row.name !== "デモニックアイスブレス") return [];
	return (model.proposals ?? []).filter(p => p.rate > 0 && p.source?.startsWith("https://ragnaplace.com/"));
}
