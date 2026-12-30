// 現装備の初期条件と、使用Lv不明の技の比較を分離する。個体別の設定は変更しない。
import { ELM_ID_UNDEAD, ELM_ID_PSYCO, ELM_ID_VANITY } from "../const/EnumElmId.js";
import { calculationGroup, automaticGroup, reviewSkillModel } from "./monster-skill-defaults.js";
import { monsterSpellTables, shieldRate, withReportedLevel } from "./monster-skill-level-reports.js";
import { corruptPhysicalHit, corruptPreview, equippedSkillHit, defenseRule, tetraDamage } from "./monster-skill-damage.js";
import { bloodRates } from "./monster-field-skills.js";
import { spellRate } from "./monster-spell-ranges.js";
import { lethalRates } from "./monster-skill-observation.js";
import { otherExamples, listedExamples, describeSample, referenceRates, referenceLabel } from "./monster-skill-examples.js";
import { survival } from "./monster-skill-scenarios.js";
import { add, number, quakeTargetLabel, describeSkillElement, elementNames, fmt, formatRange, link } from "./monster-skill-view.js";

// 個体の初期値に使わず、掲載表・同名技のLvごとに命中数も変えて比較する。
const countLevels = new Map([
	["ファイアーボルト", 10], ["コールドボルト", 10], ["ライトニングボルト", 10],
	["サンダーストーム", 10], ["ユピテルサンダー", 10], ["ヘヴンズドライブ", 5],
	["アーススパイク", 5], ["ダークストライク", 10], ["ダークサンダー", 10],
	["メテオストーム", 10], ["ロードオブヴァーミリオン", 10], ["ナパームバルカン", 5],
	["アースストレイン", 5], ["インベナム", 10],
]);

const levels = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1));
const byRate = rate => ({ rate });

function alternatives(name, model, enemyLevel) {
	const { kind, perLevel, baseRate = 0, maxLevel, proposals } = model;
	if (model.report && model.observedBounds) return ["使用欄外・概算からの仮定", model.observedBounds.map(byRate)];
	if (model.initial?.sample.spirit && model.initial.rate > 0) {
		return ["上位精霊からの参考値・プレイヤー被弾未確認", [byRate(model.initial.rate)]];
	}
	if (kind === "wideBlood") return [model.label, bloodRates.map(byRate)];
	if (kind === "afterEffect") return [model.label, model.effects.map(effect => ({ effect }))];
	if (model.statusPercent) return ["狂乱成立後・最大HPの" + model.statusPercent + "%・1秒分", [{ basis: "max", rate: model.statusPercent }]];
	if (kind === "petrification") return ["石化成功後のHP減少・5秒分の仮定", [{}]];
	if (kind === "poisonTicks") return ["通常毒成立後のHP減少・1秒分の仮定", [{}]];
	if (kind === "selfDestruct" && model.trigger) {
		return ["掲載条件内の残HP1～" + fmt(model.trigger.limit), [{ enemyHp: 1 }, { enemyHp: model.trigger.limit }]];
	}
	if (kind === "earthquake") {
		return ["仮Lv1～10・倍率2説", levels(10, lv => ({ quakeTotals: [500 * (lv + 1), 1500 * (lv + 1)] }))];
	}
	if (kind === "darkBreath" || kind === "pressure" || kind === "landMine" || kind === "claymore") {
		const top = maxLevel ?? 5;
		return ["仮Lv1～" + top + "・単独", levels(top, level => ({ level }))];
	}
	// サイト既定の武器倍率をHP被害の根拠には使わない。攻撃も伴う場合の近・遠を並べる。
	if (model.contactComparison && model.chooseRange) {
		const { rate } = model.contactComparison;
		return ["HP被害を伴う場合のみ・仮" + rate + "%", [false, true].map(ranged => ({ rate, ranged }))];
	}
	const table = monsterSpellTables.get(name);
	if (table) return ["掲載表Lv1～" + table.rates.length, table.rates.map(byRate)];
	if (perLevel && maxLevel) {
		const label = model.choosePulse ? "物理版のみ・" : "";
		return [label + "仮Lv1～" + maxLevel, levels(maxLevel, lv => byRate(baseRate + lv * perLevel))];
	}
	const count = countLevels.get(name);
	if (count) {
		const cases = levels(count, level => {
			const attack = withReportedLevel(model, name, { level, database: true }, enemyLevel);
			return { rate: attack.levelReport?.rate, hits: attack.hits, rule: defenseRule(attack) };
		});
		if (cases.every(row => row.rate > 0)) {
			const unit = name === "メテオストーム" ? "・隕石1個" : name === "アースストレイン" ? "・敵Lv補正" : "";
			return ["仮Lv1～" + count + unit, cases];
		}
	}
	if (model.singleHit?.rate) return ["単発参考", [byRate(model.singleHit.rate)]];
	if (proposals?.length && (model.playerReference || name === "コンボアタック") && proposals.every(p => p.rate > 0)) {
		const label = name === "コンボアタック" ? "仮Lv別" : "同名技・比較用";
		return [label, proposals.map(p => ({ rate: p.rate, ranged: p.ranged }))];
	}
	return null;
}

function defaults(model) {
	const { initial, levelReport: report, kind } = model;
	if (model.poisonLoss) return [model.label, [{}]];
	if (model.damageCases) return [model.label, model.damageCases.map(c => c.options)];
	if (kind === "earthquake") {
		if (initial?.quakeTotals) return [model.label, [{ quakeTotals: initial.quakeTotals }]];
		if (!report) return null;
		const total = 500 * (report.level + 1);
		return [model.label + "・倍率2説", [{ quakeTotals: [total, 3 * total] }]];
	}
	if (kind === "maxPain") return ["現在の与ダメージから反射", [{}]];
	if (model.gravityReport) return ["最大HP " + model.gravityReport.percent + "%・初回", [{ basis: "max", rate: model.gravityReport.percent }]];
	if (kind === "critical" || kind === "coma") return [model.label, [{}]];
	if (model.bonusPerLevel && model.rateCases) return [model.label, model.rateCases.map(c => ({
		rate: c.rate, rule: { ...defenseRule(model), weaponBonus: c.bonus },
	}))];
	if (model.compareRange) return [model.label, model.rateCases.map(({ rate, ranged }) => ({ rate, ranged }))];
	if (model.rateCases) return [model.label, model.rateCases.map(row => kind === "darkBreath" || kind === "pressure" ? { level: row.level } : byRate(row.rate))];
	if (model.spellCases) return [model.label, model.spellCases];
	if (model.hitRange) return [model.label, (model.hitChoices ?? model.hitRange).map(hits => ({ hits, rate: model.commonHit.rate }))];
	if (model.commonHit?.cases) return [model.levelTable ? model.label : model.distanceEstimate ? "別個体の仮定・1～5セル" : "距離別の報告・1～5セル", model.commonHit.cases];
	if (model.automaticInterval) return [model.label, model.automaticInterval.map(byRate)];
	if (initial?.results?.length > 1) return [model.label, initial.results];
	const fixedDamage = initial?.fixedDamage ?? model.commonHit?.fixedDamage ?? model.fixedDamage;
	if (fixedDamage != null) return [model.label, [{ fixedDamage }]];
	if (report) {
		const choices = model.variants ?? (model.chasing ? [model, model.chasing] : [model]);
		const cases = choices.map(attack => ({ ...attack.levelReport, rule: defenseRule(attack) }));
		if (report.lower) cases.push({ ...report.lower, rule: defenseRule(model) });
		return [model.label + (cases.length > 1 ? "・複数条件" : " Lv" + report.level), cases];
	}
	const rate = initial?.rate ?? model.commonHit?.rate;
	if (rate != null) return [model.label, [{ rate, ranged: initial?.ranged }]];
	if (model.rates?.length) return [model.label + (model.rates.length > 1 ? "・初期倍率" : ""), [byRate(model.rates[0])]];
	return null;
}

// 残HPや状態異常など別の入力を要する技は個別欄を使う。
export function summaryPlan(name, model, enemyLevel) {
	if (!model || model.hold || model.rawInput || model.variant === "ghost" || model.chooseKind ||
		model.kind === "corrupt") return null;
	const group = calculationGroup(model);
	const reference = group === "manual" || group === "single" || group === "status" || group === "spirit";
	if (!reference && !automaticGroup(group)) return null;
	if (model.kind === "reflect") {
		const target = model.magic ? "魔法" : "近接物理";
		const rate = model.reflection ?? model.levelReport?.shieldRate;
		if (model.rateCases) return { reference, label: model.label, cases: model.rateCases.map(c => byRate(c.rate)), hits: 1, unit: "近接物理の与ダメージ1回" };
		if (!rate && !model.shield) return null;
		const cases = rate ? [{ rate }] : levels(10, level => byRate(shieldRate(level)));
		const label = target + (rate ? "・反射率" + rate + "%" : "・同名技の仮Lv1～10");
		return { reference, label, cases, hits: 1, unit: "現在の与ダメージ1回" };
	}
	const data = reference && !model.levelReport?.preview ? alternatives(name, model, enemyLevel) : defaults(model);
	if (!data) return null;
	const [label, cases] = data;
	const { kind } = model;
	const hits = kind === "earthquake" ? 3 : kind === "spiral" ? 5 : model.initial?.sample.hits ?? model.hits ?? 1;
	const counts = cases.map(c => c.hits ?? hits);
	const min = Math.min(...counts), max = Math.max(...counts);
	const unit = model.stoneLoss ? "石化後5秒ごと・1～3回" : model.hitChoices ? model.hitChoices.join("・") + "発" : kind === "tetra" ? "4段" : (min === max ? String(min) : min + "～" + max) + "回";
	return { reference, label, cases, hits, unit };
}

export function summaryDamage(plan, model, mob, defense, hp, rush, attack = {}) {
	if (model.kind === "reflect" && !defense.applicable) return null;
	if (["maxPain", "reflect"].includes(model.kind) && (attack.dealt?.length !== 2 || !attack.dealt.every(n => Number.isFinite(n) && n >= 0))) return null;
	const results = plan.cases.map(row => {
		const options = {
			rule: defenseRule(model, row.ranged), rush, ...attack, currentHp: hp, maxHp: hp,
			armorAfterMdef: model.armorAfterMdef, spiralRush: model.initial?.sample.spiralRush,
			additiveRush: model.initial?.sample.additiveRush,
			...row, ...(row.undeadRate ? { rate: spellRate(row, defense.armorElement) } : {}),
		};
		if (model.kind === "reflect") {
			return equippedSkillHit("reflect", mob, null, { ...options, resistance: defense.resistance, capped: model.capped });
		}
		if (model.kind === "tetra") return tetraDamage(mob, defense, options).total;
		const hit = equippedSkillHit(model.kind, mob, defense, options);
		return hit.map(n => n * (row.hits ?? plan.hits));
	});
	const values = results.flat();
	if (!values.length || values.some(n => !Number.isSafeInteger(n) || n < 0)) return null;
	return [Math.min(...values), Math.max(...values)];
}

// 実際の倍率を仮定せず、被ダメージが単調増加する攻撃で生存の境界だけを求める。
// 属性・距離の初期仮定を明示。種別不明の分割技は3通りの防御をそれぞれ取得する。
export function limitPlan(model) {
	if (!model) return null;
	// 旧倍率が実測と合わない個体も、旧倍率を一切使わず致死条件だけを見る。
	if (model.hold) return model.kind === "element"
		? { field: "rate", unit: "実測不一致・初撃の仮定式のみ", hits: 1 } : null;
	if (model.choosePulse) return model.variant === "ghost"
		? { field: "raw", kind: "ghostPulse", element: ELM_ID_PSYCO, unit: "念魔法版・軽減前の1発分", hits: 1 } : null;
	const { kind, hits = 1 } = model;
	const group = calculationGroup(model);
	if (kind === "corrupt" && ["manual", "armor", "player"].includes(group)) {
		return { field: "rate", unit: "不死鎧を仮定・最大HPの割合", hits: 1 };
	}
	if (model.retainLimit && model.hitRange && !model.vitEstimate) return { field: "rate", unit: "直撃1回・1発の倍率", hits: 1 };
	if (group !== "manual" && !model.retainLimit) return null;
	if (model.chooseKind) {
		if (model.divisions !== 3 && !model.singleImpact) return null;
		const unit = model.singleImpact ? "と仮定・無属性1発" : "と仮定・3分割前";
		return { alternatives: ["melee", "ranged", "spell"].map((kind, i) => ({
			kind, field: "rate", unit: ["近接物理", "遠距離物理", "魔法"][i] + unit, hits: 1,
		})) };
	}
	if (kind === "combined" && model.halfVsPlayer) {
		return { alternatives: [1, model.maxHits].map(hits => ({
			field: "rate", unit: hits + "回命中・Vit補正込み、対人半減前の1発", hits,
		})) };
	}
	if (kind === "gravity") {
		return { alternatives: [2, 3, 5].map(hits => ({
			field: "rate", unit: "最大HP基準・回復なしで仮に" + hits + "回・1回の割合", hits,
		})) };
	}
	if (kind === "reflect") return { field: "rate", unit: "近接物理の与ダメージに対する反射率", hits: 1 };
	if (kind === "evilLand") return { alternatives: [
		{ field: "raw", hits: 1, landMode: "fixed", unit: "固定値のまま・1回" },
		{ field: "raw", hits: 1, landMode: "element", unit: "仮に" + describeSkillElement(model) + "属性・鎧相性と属性耐性・1回" },
	] };
	if (kind === "stone") return { field: "fixedDamage", unit: "1発の固定値", hits: 1 };
	if (kind === "element") return { field: "rate", unit: hits + "回命中・1発の倍率", hits };
	if (kind === "selfDestruct") return { field: "enemyHp", unit: "発動時の敵残HP", hits };
	if (kind === "fixed" || kind === "evilEye") return { field: "fixedDamage", unit: "軽減前の固定値", hits };
	if (["seedTrap", "frostField", "reverberation"].includes(kind)) {
		return { field: "raw", unit: kind === "reverberation" ? "単独・分散前の1個分" : "軽減前の1発分", hits };
	}
	if (!["spell", "melee", "ranged", "judgement", "tetra", "venom"].includes(kind)) return null;
	const distance = model.chooseRange ? (defenseRule(model).ranged ? "仮に遠距離・" : "仮に近距離・") : "";
	const unit = kind === "tetra" ? "4段共通の倍率" : model.rawInput ? hits + "回命中・軽減前の1発分" :
		model.divisions ? "分割前の倍率" : hits + "回命中・1発の倍率";
	return { field: model.rawInput ? "raw" : "rate", unit: distance + unit, hits };
}

export function limitCalculation(plan, model, mob, defense, hp, rush, attack = {}) {
	if (model.kind === "reflect") {
		if (!defense.applicable) return { inactive: true };
		if (attack.dealt?.length !== 2 || !attack.dealt.every(n => Number.isFinite(n) && n >= 0)) return null;
	}
	const options = { rule: defenseRule(model), landMode: plan.landMode, rush, armorAfterMdef: model.armorAfterMdef, basis: "max", maxHp: hp };
	if (model.kind === "corrupt") defense = { ...defense, armorElement: ELM_ID_UNDEAD };
	const totalAt = value => {
		if (model.kind === "tetra") return tetraDamage(mob, defense, { rate: value }).total;
		if (model.kind === "reflect") {
			return equippedSkillHit("reflect", mob, null, {
				rate: value, dealt: attack.dealt, resistance: defense.resistance, capped: model.capped,
			});
		}
		const hit = equippedSkillHit(model.kind, mob, defense, { ...options, [plan.field]: value });
		return hit.map(n => n * plan.hits);
	};
	const ceiling = ["gravity", "reflect"].includes(model.kind) ? 100 :
		plan.field === "enemyHp" ? mob.hp : plan.field === "rate" ? 60000 : 1000000000;
	if (!Number.isSafeInteger(ceiling) || ceiling < 1) return null;
	return { totalAt, ceiling };
}

export function skillLimits(plan, model, mob, defense, hp, rush, attack = {}) {
	const calculation = limitCalculation(plan, model, mob, defense, hp, rush, attack);
	if (!calculation?.totalAt) return calculation;
	const { totalAt, ceiling } = calculation;
	const bound = totalAt(ceiling);
	if (!bound.every(n => Number.isSafeInteger(n) && n >= 0)) return null;
	return lethalRates(totalAt, hp, ceiling) ?? { zero: bound[1] === 0 };
}

function drawLimits(box, list, button, mob, hp, prepare, rush, attack) {
	const panel = add(box, "details");
	add(panel, "summary", "威力未確認の攻撃で満タンのHPに届く条件（" + list.length + "技）");
	panel.ontoggle = () => {
		if (!panel.open || panel.childElementCount > 1) return;
		add(panel, "small", "最大・最小の被ダメージがHPに届く最初の整数値を逆算。実際の使用倍率は未確認です。属性・距離・命中数は初期仮定。探索範囲は倍率60,000%、反射率と連続するHP減少は1回100%、軽減前の値10億、自爆は敵の最大HPまで。");
		const table = add(panel, "table");
		const head = add(add(table, "thead"), "tr");
		for (const title of ["攻撃", "仮定・単位", "最大で致死", "最小でも致死"]) add(head, "th", title).scope = "col";
		const rows = add(table, "tbody");
		for (const { name, model: base, limit: plan } of list) {
			for (const limit of plan.alternatives ?? [plan]) {
				const model = limit.kind ? { ...base, kind: limit.kind, element: limit.element ?? base.element } : base;
				drawLimit(name, model, limit);
			}
		}
		function drawLimit(name, model, limit) {
			const defense = prepare(name, model);
			const result = skillLimits(limit, model, mob, defense, hp, rush, attack);
			const row = add(rows, "tr");
			const th = add(row, "th");
			th.scope = "row";
			button(th, name);
			const desc = add(row, "td", (["gravity", "corrupt", "reflect", "evilLand"].includes(model.kind) ? "" : describeSkillElement(model) + "・") + limit.unit);
			const refs = referenceRates({ name, model, limit });
			if (refs.length && result && !result.inactive) {
				const calc = limitCalculation(limit, model, mob, defense, hp, rush, attack);
				const rates = refs.map(ref => ref.rate ?? ref.raw);
				const detail = add(desc, "small", null, "mob-skill-assumption");
				if (model.kind === "frostField") {
					link(detail, referenceLabel(model), refs[0].source);
					for (const { role, raw } of refs) add(detail, "div", role + "・軽減前 " + fmt(raw) + "　被害 " + formatRange(...calc.totalAt(raw)));
				} else if (model.kind === "reflect") {
					link(detail, referenceLabel(model), refs[0].source);
					for (const rate of rates) add(detail, "div", rate + "%　被害 " + formatRange(...calc.totalAt(rate)));
				} else {
					const range = rates.flatMap(calc.totalAt);
					link(detail, referenceLabel(model) + formatRange(Math.min(...rates), Math.max(...rates)) + "%", refs[0].source);
					detail.append("　被害 " + formatRange(Math.min(...range), Math.max(...range)));
				}
			}
			const value = n => n ? fmt(n) + (limit.field === "rate" ? "%" : "") : "範囲内で未到達";
			if (result?.inactive) add(row, "td", "現在の攻撃は対象外").colSpan = 2;
			else if (!result || result.zero) add(row, "td", result ? "範囲内で被害なし" : "個別条件を確認").colSpan = 2;
			else {
				add(row, "td", value(result.possible));
				add(row, "td", value(result.certain));
			}
		}
	};
}

// 同名技の報告にある回数・倍率をこの敵の能力値と現在の防御条件で再計算。
// 同じ技でも倍率や防御無視は個体ごとに異なり得る。元の個体の設定には書き込まない。
function drawOtherExamples(parent, models, mob, hp, rush, prepare, attack) {
	const reported = [], listed = [];
	for (const [name, model] of models) {
		const examples = [];
		const defenses = new Map();
		const reports = otherExamples(mob.id, name, model);
		const trials = reports.length ? reports : listedExamples(mob.id, name, model, reports);
		for (const { sample, plan } of trials) {
			if (!defenses.has(plan.model.kind)) defenses.set(plan.model.kind, prepare(name, plan.model));
			const damage = summaryDamage(plan, plan.model, mob, defenses.get(plan.model.kind), hp, rush, attack);
			if (damage) examples.push({ damage, sample });
		}
		if (!examples.length) continue;
		const values = examples.flatMap(e => e.damage);
		(reports.length ? reported : listed).push({ name, examples, low: Math.min(...values), high: Math.max(...values) });
	}
	drawExamples(parent, reported, hp, false);
	drawExamples(parent, listed, hp, true);
}

function drawExamples(parent, rows, hp, database) {
	if (!rows.length) return;
	const block = add(parent, "div", null, database ? "mob-skill-reports mob-skill-listed" : "mob-skill-reports mob-skill-observed");
	add(block, "b", (database ? "他の敵の掲載Lvで比較・未実測" : "同名技の報告から試算") + "（" + rows.length + "技）");
	add(block, "small", (database ? "他の敵に掲載されたLvを1例ずつ選び、現在の敵の能力と装備で試算します。この敵の使用Lvは不明です。"
		: "他の敵で報告された倍率や命中数を、選択中の敵と装備に適用した参考値です。") +
		"実際に受ける最大値は未確認です。技名を開くと出典と条件が分かります。", "mob-skill-caution");
	for (const { name, examples, low, high } of rows.sort((a, b) => b.high - a.high)) {
		const line = add(block, "details");
		const head = add(line, "summary", name + "　");
		add(head, "strong", formatRange(low, high));
		add(head, "span", "　" + (low < hp && hp <= high ? "条件次第で致死" : survival([low, high], hp)),
			high >= hp ? "mob-skill-caution" : "");
		for (const { sample, damage } of examples) {
			const row = add(line, "div");
			link(row, describeSample(sample), sample.source);
			add(row, "span", "　" + formatRange(...damage));
		}
	}
}

// 公式欄と掲載表の行動が一致しない個体を、自動採用した技と混ぜずに比較する。
function drawReviewRows(parent, models, catalog, mob, hp, rush, attack, prepare, choose) {
	let table;
	for (const [name, base] of models) {
		const model = base && reviewSkillModel(mob.id, catalog, name);
		const plan = model && summaryPlan(name, model, mob.level);
		if (!plan) continue;
		const defense = prepare(name, model);
		const damage = summaryDamage(plan, model, mob, defense, hp, rush, attack);
		if (!table) {
			const block = add(parent, "div", null, "mob-skill-review");
			add(block, "b", "保留中の掲載Lvで比較（未実測）");
			add(block, "small", "公式の使用欄と行動一覧に差があります。技名からこの仮定を試せます。", "mob-skill-caution");
			table = add(block, "table");
			const head = table.createTHead().insertRow();
			for (const title of ["攻撃", "仮の条件", "合計被ダメージ", "満タン時"]) add(head, "th", title).scope = "col";
			table.createTBody();
		}
		const row = table.tBodies[0].insertRow();
		const button = add(add(row, "th"), "button", name);
		button.type = "button";
		button.onclick = () => choose(name, true);
		const { level, source, rate } = model.levelReport;
		const detail = add(row, "td");
		link(detail, "Lv" + level + "・" + plan.unit, source);
		if (model.kind === "earthquake") add(detail, "small", "3発合計・毎Hitの両説、" + attack.targets + "体で分散");
		else if (rate != null) add(detail, "small", fmt(rate) + "%");
		add(row, "td", damage ? formatRange(...damage) : "対象の攻撃を確認");
		add(row, "td", damage ? survival(damage, hp) : "―", damage && damage[1] >= hp ? "mob-skill-caution" : "");
	}
}

export function drawSkillSummary(body, models, mob, hp, rush, attack, prepare, choose, catalog, setTargets) {
	const box = add(body, "details", null, "mob-skill-scenarios mob-skill-summary");
	add(box, "summary", "この敵の攻撃を現在の装備でまとめて試算");
	const targets = models.get("アースクエイク")?.kind === "earthquake"
		? number(box, "SUMMARY_TARGETS", quakeTargetLabel, attack.targets ?? 1, 1, 100) : null;
	const fixed = box.childElementCount;
	if (targets) targets.oninput = () => {
		if (!setTargets?.(targets.validity.valid ? targets.value : "")) refresh(targets.value);
	};
	function refresh(value) {
		if (targets && targets.value !== String(value)) targets.value = value;
		while (box.childElementCount > fixed) box.lastElementChild.remove();
		if (box.open) render();
	}
	box.ontoggle = () => {
		if (box.open && box.childElementCount === fixed) render();
	};
	function render() {
		if (targets && (!targets.value || !targets.validity.valid)) {
			add(box, "small", "EQの分散人数は1～100の整数で入力してください。");
			return;
		}
		if (targets) attack.targets = targets.valueAsNumber;
		const known = [], reference = [], other = [], limits = [];
		for (const [name, model] of models) {
			if (!model) continue;
			const plan = summaryPlan(name, model, mob.level);
			const defense = plan && prepare(name, model);
			const damage = plan && summaryDamage(plan, model, mob, defense, hp, rush, attack);
			if (!damage) {
				const limit = limitPlan(model);
				if (limit) limits.push({ name, model, limit });
				else other.push({ name, target: model.kind === "reflect" && plan && !defense.applicable ? (model.magic ? "魔法" : "近接物理") : null });
				continue;
			}
			// 掲載倍率で自動試算できるようになった技でも、1発の致死条件を引き続き確認できる。
			if (model.retainLimit) limits.push({ name, model, limit: limitPlan(model) });
			(plan.reference ? reference : known).push({ name, model, damage, plan, defense });
		}
		add(box, "small", "現在の装備・最大HP " + fmt(hp) + (rush ? "・爆裂あり" : "") +
			"。各技の初期条件で試算。EQの分散人数だけ個別欄と共有します。技名から詳細を開けます。");
		const button = (parent, name) => {
			const b = add(parent, "button", name);
			b.type = "button";
			b.onclick = () => choose(name);
		};
		for (const list of [known, reference]) {
			if (!list.length) continue;
			add(box, "b", (list === known ? "初期条件で試算（未実測の仮定を含む）" : "仮の条件・参考値で比較") + "（" + list.length + "技）");
			if (list === reference) add(box, "small", "表の範囲外の被弾報告もあります。最大値は実戦での上限ではありません。", "mob-skill-caution");
			const table = add(box, "table");
			const head = add(add(table, "thead"), "tr");
			for (const title of ["攻撃", "仮定・根拠", "合計被ダメージ", "満タンからの結果"]) add(head, "th", title).scope = "col";
			const rows = add(table, "tbody");
			for (const { name, model, damage, plan, defense } of list.sort((a, b) => b.damage[1] - a.damage[1])) {
				const row = add(rows, "tr");
				const th = add(row, "th");
				th.scope = "row";
				button(th, name);
				const element = ["petrification", "poisonTicks", "gravity", "afterEffect", "wideBlood"].includes(model.kind) ? "" : describeSkillElement(model);
				const desc = add(row, "td", plan.label + "・" + (element ? element + "・" : "") + plan.unit);
				const amount = add(row, "td");
				if (model.contactComparison && plan.reference) {
					link(desc, " 掲載表の既定値", model.contactComparison.source);
					for (const c of plan.cases) {
						const range = summaryDamage({ ...plan, cases: [c] }, model, mob, defense, hp, rush, attack);
						add(amount, "div", (c.ranged ? "遠 " : "近 ") + formatRange(...range));
					}
				} else amount.textContent = formatRange(...damage);
				const text = plan.cases.length > 1 && damage[0] < hp && hp <= damage[1] ? "条件次第で致死" : survival(damage, hp);
				add(row, "td", text, damage[1] >= hp ? "mob-skill-caution" : "");
			}
		}
		for (const { name, model } of limits) {
			if (model.kind !== "corrupt") continue;
			const defense = prepare(name, model);
			if (defense.armorElement !== ELM_ID_UNDEAD) {
				const physical = prepare(name, { ...model, element: ELM_ID_VANITY });
				const damage = corruptPhysicalHit(mob, physical, { rush });
				const line = add(box, "div", null, "mob-skill-caution");
				button(line, name);
				line.append(" " + elementNames[defense.armorElement] + "鎧での仮計算（無属性近接・RES無視） " + formatRange(...damage) + "　" + survival(damage, hp));
				continue;
			}
			const trial = corruptPreview(model, defense, hp);
			if (!trial) continue;
			const line = add(box, "div", null, "mob-skill-caution");
			button(line, name);
			line.append(" 現在の不死鎧　");
			link(line, referenceLabel(model) + trial.rate + "%", model.armorReport?.source ?? model.armorReference?.source ?? model.initial?.sample.source);
			line.append("・EC " + fmt(defense.energyRate) + "%適用後 " + formatRange(...trial.damage) + "　" + survival(trial.damage, hp));
		}
		if (limits.length) drawLimits(box, limits, button, mob, hp, prepare, rush, attack);
		if (catalog) drawReviewRows(box, models, catalog, mob, hp, rush, attack, prepare, choose);
		if (Number.isInteger(mob.id)) drawOtherExamples(box, models, mob, hp, rush, prepare, attack);
		if (other.length) {
			const rest = add(box, "div", "個別条件を確認　");
			for (const { name, target } of other) {
				button(rest, name);
				if (target) add(rest, "span", "（" + target + "のみ・現在は対象外）");
			}
		}
	}
	return refresh;
}
