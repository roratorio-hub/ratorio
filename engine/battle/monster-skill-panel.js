import { drawFieldSkill } from "./monster-field-panel.js";
import { statusEffectModel } from "./monster-field-skills.js";
import { nonDamageFor, effectLabels, drawNonDamage } from "./monster-non-damage.js";
import { drawGrozaTrial } from "./monster-drain-panel.js";
import { drawSkillSummary } from "./monster-skill-summary.js";
import { drawMvpAttacks } from "./monster-mvp-attack-panel.js";
import { drawMvpComparison } from "./monster-mvp-comparison.js";
import { bossCategory, drawBossSearch } from "./monster-boss-search.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../monster/monster-skill.dat.js";
import { ELM_ID_PSYCO, ELM_ID_VANITY, ELM_ID_UNDEAD } from "../const/EnumElmId.js";
import { n_tok } from "../runtime/ro4-state.js";
import { ITEM_SP_RESIST_STATE_STONE, ITEM_SP_RESIST_STATE_POISON, ITEM_SP_RESIST_STATE_BLEEDING } from "../const/EnumItemSpId.js";
import { n_A_BodyZokusei, n_A_VIT } from "../runtime/roro-state.js";
import { CHARA_DATA_INDEX_MAXHP, CHARA_DATA_INDEX_MAXSP } from "../const/EnumCharaDataIndex.js";
import {
	MONSTER_DATA_INDEX_ID, MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_STR, MONSTER_DATA_INDEX_HP,
	MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK, MONSTER_DATA_INDEX_INT, MONSTER_DATA_INDEX_DEX,
	MONSTER_DATA_EXTRA_INDEX_MATK_MIN, MONSTER_DATA_EXTRA_INDEX_MATK_MAX,
} from "../const/EnumMonsterDataIndex.js";
import { n_B_KYOUKA, MOB_CONF_BUF_ID_MAX_PAIN, MOB_CONF_BUF_ID_RUSH_ATTACK } from "../monster/mobconfbuf.js";
import { receivedDamageRange, skillDefense, maxPainDefense, pulseBuffRate, antiMagicRate } from "./received-damage.js";
import { criticalSlashResistance, hasGoldenThiefBug, tetraResistance, cloudResistance } from "./monster-skill-equipment.js";
import { equippedRules, equippedSkillHit, manualSkillModel } from "./monster-skill-damage.js";

import { quakeCheck, showQuakeScenarios, showRateScenarios, showPulseScenarios } from "./monster-skill-scenarios.js";
import { monsterSkillModel, calculationGroup, reviewSkillModel, reportedSkillModel } from "./monster-skill-defaults.js";
import { cloudComparison } from "./monster-rate-cases.js";
import { maxPainModel, reportedSkills } from "./monster-skill-conditions.js";
import { specificResistance } from "./monster-skill-resistances.js";
import { add, quakeTargetLabel, fmt, link, control, number, describeDefense, showDamage, elementNames, formatRange, describeSkillElement } from "./monster-skill-view.js";
import { drawConditional } from "./monster-skill-inputs.js";
import { drawSpecialDamage, reflectionConditions } from "./monster-special-panel.js";
import { attackRecord, drawRecordedHits } from "./monster-attack-records.js";
import { elementTrial } from "./monster-skill-elements.js";

// EQの各候補は3発分、固定値は1回分。集計と同じ候補で現在の防御と鎧試着を再計算。
function showDamageCases(out, cases, kind, mob, defense, hp, options, trial) {
	const hits = kind === "earthquake" ? 3 : 1;
	const ranges = d => cases.map(row => equippedSkillHit(kind, mob, d, { ...options, ...row.options }));
	const results = ranges(defense);
	const bounds = rows => [Math.min(...rows.map(r => r[0])), Math.max(...rows.map(r => r[1]))];
	showDamage(out, bounds(results), hits, hp);
	trial.update(d => bounds(ranges(d)).map(n => n * hits));
	const table = add(out, "table", null, "mob-skill-element-cases");
	const head = add(add(table, "thead"), "tr");
	for (const label of [hits === 3 ? "3発合計倍率" : "軽減前の固定値", hits === 3 ? "3発合計" : "1回の被害", "比較元"]) {
		add(head, "th", label).scope = "col";
	}
	const body = add(table, "tbody");
	cases.forEach(({ options, reports }, i) => {
		const row = add(body, "tr");
		add(row, "th", hits === 3 ? fmt(options.quakeTotals[0]) + "%" : fmt(options.fixedDamage)).scope = "row";
		add(row, "td", formatRange(...results[i].map(n => n * hits)));
		const refs = add(row, "td");
		for (const report of reports) link(add(refs, "div"), report.name + (report.official ? "（公式）" : ""), report.source);
	});
}

// 戦闘結果を再描画しても同一個体の入力は保持する。RRTRDC・セーブデータとは独立。
let current;
function rangeSelector(fields, values, allowDefault) {
	const range = control(fields, "select", "RANGE", "射程");
	if (allowDefault) range.add(new Option("敵の通常射程", "auto"));
	range.add(new Option("近距離", "melee"));
	range.add(new Option("遠距離", "ranged"));
	if (values.range) range.value = values.range;
	return range;
}

function describeCatalog(body, catalog, category) {
	if (!catalog) {
		body.textContent = "この対象の使用スキルは未確認です。";
		return;
	}
	const title = add(body, "div", null, "mob-skill-title");
	add(title, "b", catalog.name);
	if (category) add(title, "small", category);
	if (catalog.key) link(title, "公式データ", "https://rotool.gungho.jp/monster/" + encodeURIComponent(catalog.key));
	const warning = {
		"能力値に差あり": catalog.incomingStats ? "公式と敵の防御属性Lv・Res・MResに差があります。攻撃能力と属性の種類は一致しています。未実測の威力は同名技からの試算です。"
			: catalog.defenseOnly ? "公式との差は敵の防御属性・Res・MResのいずれかです。計算には登録値を使います。"
			: catalog.criticalStats ? "公式とHPなどに差があります。クリティカルスラッシュで使うAtk・Matkは一致しています。"
			: "公式値と登録値に差があります。使用名は参考情報です。計算には登録値を使います。",
		"別表記候補": "公式名と表記が異なる候補です。",
		"複数個体": "共通する使用名を表示しています。形態を選ぶと、その候補の使用名に切り替わります。",
		"形態指定": "選んだ形態の公式使用名です。計算には元の登録値を使い、他の形態の測定値は引き継ぎません。",
	}[catalog.status];
	if (warning) add(body, "small", warning, "mob-skill-caution");
	if (catalog.archive) {
		if (catalog.archive.official) link(title, "旧公式資料", catalog.archive.official);
		const historical = add(body, "small", catalog.archive.note + " ", "mob-skill-note");
		if (catalog.archive.source) link(historical, "当時の記録", catalog.archive.source);
	} else if (!catalog.skills.length) {
		const msg = !catalog.key ? "使用スキルは未確認です。" : "公式データに使用スキルの記載がありません。";
		add(body, "p", catalog.status === "複数個体" ? "共通する使用名はありません。" : msg);
	}
}

function describeComparison(box, check) {
	if (check.kind === "exactVenom") {
		add(box, "small", "被弾画像は" + fmt(check.observed) + "。鎧相性100%・ECなし・DEF合計がAtk未満・100%刻みと仮定。"
			+ (check.conditional ? "DEF合計" + fmt(check.requiredDef) + "で再現します。実際のDEFは未報告です。" : "精霊の推定と合いません。"));
	} else if (check.kind === "approximateVenom") {
		add(box, "small", "約" + formatRange(...check.observed) + "の報告。ECなしで必要なDEF合計は無属性鎧で"
			+ formatRange(...check.neutralDef) + "、闇鎧で" + formatRange(...check.darkDef) + "。鎧属性とDEFは未報告です。");
	} else if (check.kind === "cloudRange") {
		add(box, "small", "1発約" + formatRange(...check.observed) + "の報告。記載の防御条件だけで精霊の推定倍率を使うと"
			+ formatRange(...check.predicted) + "。" + (check.shared ? "" : "両方の報告に合う倍率は未確認です。"));
	} else if (check.kind === "holyResistance") {
		add(box, "small", "毒鎧・金剛で聖耐性50%→95%のとき、7分割の1発が" + fmt(check.observed.before)
			+ "→約" + formatRange(...check.observed.after) + "。"
			+ (check.shared ? "聖耐性の効果と整合します。" : "耐性の差だけでは説明できません。") + "MDEFなどが不明です。");
	}
	link(box, "被弾報告", check.source);
	if (check.image) link(box, "被弾画像", check.image);
	if (check.otherSource) link(box, "別の被弾報告", check.otherSource);
}

function describeInitial(fields, model, values, redraw) {
	const { sample, level, fixedDamage, rate, interval, quakeTotals } = model.initial;
	const box = add(fields, "div", null, "mob-skill-initial" + (sample.spirit || sample.conditional ? " mob-skill-caution" : ""));
	const start = model.automaticInterval ? "推定 " + formatRange(...model.automaticInterval) + "%" : model.initial.quakeRange
		? "1発の実効倍率 " + formatRange(...interval) + "%" : quakeTotals ? "1発 " + quakeTotals.map(n => fmt(Math.floor(n / 3)) + (n % 3 ? "…" : "") + "%").join(" または ")
		: fixedDamage ? "固定 " + fmt(fixedDamage) : (level ? "Lv" + level + "・" : "") + fmt(rate) + "%";
	const tag = model.automaticInterval || sample.conditional ? model.label : model.comparison?.conditional ? "被弾報告と照合・条件付き推定" : sample.spirit ? "精霊からの参考値" : "実測からの推定";
	add(box, "b", tag + "　" + describeSkillElement(model) + "・" + start);
	if (sample.spirit && !model.comparison) add(box, "small", "2026年6月の上位精霊への測定です。プレイヤーへの適用は未検証です。");
	if (sample.inferElement) add(box, "small", "10属性のうち、耐性の有無で両方の実測に合うのはこの属性のみです。");
	if (model.automaticInterval && sample.spirit) {
		add(box, "small", "MDEFは減算300・除算100、MRES34、ボス65%、毒95%。未記載の軽減0・敵Matk±30%で逆算した範囲です。");
		const button = add(box, "button", "精霊の推定 " + fmt(rate) + "% と比較");
		button.type = "button";
		button.onclick = () => { values.customRate = String(rate); redraw(); };
	}
	if (model.initial.levels) add(box, "small", "報告を再現する倍率 " + formatRange(...interval) +
		"% のうち、仮のLv式に合うLv" + model.initial.levels.join("～") + "で試算。使用Lvは未確定です。");
	if (!model.automaticInterval && !quakeTotals && interval && interval[0] !== interval[1]) add(box, "small", (sample.spirit ? "観測平均を含む倍率 " : "報告を再現する倍率 ") + formatRange(...interval) + "%");
	if (sample.historical) add(box, "small", "過去の測定を使用。試算には現在の耐性を適用します。");
	if (sample.note && !(sample.spirit && model.automaticInterval)) add(box, "small", sample.note);
	if (model.comparison) describeComparison(box, model.comparison);
	link(box, sample.spirit ? "精霊の測定資料" : "測定資料", sample.source);
	if (sample.otherSource) link(box, "追加資料", sample.otherSource);
	if (sample.comparisonSource) link(box, "別条件の報告", sample.comparisonSource);
	resetButton(box, "推定条件に戻す", values, redraw);
	// 入力欄を空にした場合も手動設定として維持する。
	if (model.kind === "earthquake") values.quakeLevel ??= "measured";
	else if (rate && !model.automaticInterval) values.customRate ??= String(rate);
	if (fixedDamage) values.fixedDamage ??= String(fixedDamage);
	if (level) values.choiceIndex ??= level;
	if (sample.additiveRush) values.additiveRush ??= true;
}

function describePartialHit(fields, model, values, redraw) {
	const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
	const hit = model.commonHit ?? model.singleHit;
	if (model.hitReport) {
		add(box, "b", model.hitCondition + "での報告　" + model.hits + " Hit");
		add(box, "small", "倍率は未確認です。仮の値を入力してください。");
		link(box, "被弾報告", model.hitReport);
		resetButton(box, "報告の命中数に戻す", values, redraw);
		return;
	}
	if (model.spellCases || model.distanceEstimate || model.rateCases || model.damageCases) {
		add(box, "b", model.label + (model.kind === "reflect" || model.kind === "pressure" ? "" : "　" + describeSkillElement(model)));
	} else if (model.automaticInterval) {
		add(box, "b", model.label + "　" + describeSkillElement(model) + "・" + formatRange(...model.automaticInterval) + "%");
	} else if (hit.fixedDamage != null) {
		values.fixedDamage ??= String(hit.fixedDamage);
		add(box, "b", model.label + "　固定 " + fmt(hit.fixedDamage));
	} else {
		values.customRate ??= String(hit.rate);
		add(box, "b", model.label + "　" + describeSkillElement(model) + "・" + hit.rate + "%");
	}
	add(box, "small", hit.note ?? (model.commonHit
		? "単独で命中した場合の初撃のみ。現在の個体での倍率は未検証です。"
		: "同名のプレイヤー技で仮計算。敵の倍率と総命中数は未確認です。命中数は変更できます。"));
	if (model.hitRange) {
		add(box, "small", "命中数が空欄の間は " + formatRange(...model.hitRange) + " 発で比較します。この敵の使用Lv・倍率は未確認で、表示範囲は実戦の上限ではありません。");
	}
	if (hit.source) link(box, model.vitEstimate ? "敵版のVit検証" : model.rateCases || model.damageCases ? "同名技の資料" : model.kind === "grandCross" ? "別個体の被弾報告" : model.hitRange ? "命中数の資料" : "初撃の根拠", hit.source);
	if (hit.otherSource) link(box, "照合資料", hit.otherSource);
	resetButton(box, "初期条件に戻す", values, redraw);
}

function describeLevelReport(fields, model, values, redraw) {
	const { level, source, otherSource, note, rate, shieldRate, fixedDamage, special, database } = model.levelReport;
	const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
	const split = model.divisions ?? model.proposals?.find(p => p.rate === rate)?.divisions;
	const unit = split ? "（合計・" + split + "分割）" + (model.levelReport.hits > 1 ? " × " + model.levelReport.hits + "回" : "") : model.levelReport.hits > 1 ? " × " + model.levelReport.hits + " Hit" : "";
	const amount = fixedDamage ? "固定 " + fmt(fixedDamage) : shieldRate ? "反射率 " + shieldRate + "%" : rate ? describeSkillElement(model) + "・" + fmt(rate) + "%" + unit : "";
	const lower = model.levelReport.lower;
	const title = model.levelReport.preview ? "比較専用・公式の使用欄に差あり" : lower ? "攻略報告の推定範囲　Lv" + lower.level + "～" + level + "・初期値" :
		database ? "未実測・掲載Lvから試算" : "使用Lvの報告から試算";
	add(box, "b", title + "　Lv" + level + (amount ? "・" + amount : ""));
	add(box, "small", note ?? "過去の攻略記録と行動別の使用Lvを照合。現在の被ダメージは未検証です。");
	link(box, database ? "RagnaPlace（jRO）" : "使用報告", source);
	if (otherSource) link(box, otherSource.includes("/jp/skill/") ? "掲載倍率・命中数" : otherSource.startsWith("https://ragnaplace.com/") ? "RagnaPlace（jRO）" : "照合資料", otherSource);
	resetButton(box, database ? "掲載Lvに戻す" : "報告のLvに戻す", values, redraw);
	if (model.levelReport.quake) {
		values.quakeLevel ??= String(level);
		values.divisor ??= "both";
	}
	if (special) values.level ??= String(level);
	if (fixedDamage) values.fixedDamage ??= String(fixedDamage);
	if (shieldRate) {
		values.rate ??= String(shieldRate);
		values.shieldRate ??= String(shieldRate);
	}
	if (rate && !model.levelReport.undeadRate) {
		values.customRate ??= String(rate);
		// 同名のプレイヤー版の選択肢には敵専用Lvがない場合がある。
		if ((model.perLevel && level <= model.maxLevel) || model.proposals?.[level - 1]?.rate === rate) values.choiceIndex ??= level;
	}
}

function resetButton(box, label, values, redraw) {
	const reset = add(box, "button", label);
	reset.type = "button";
	reset.onclick = () => {
		// 自分で入力した実測値と比較元は残す。
		for (const key of ["quakeLevel", "divisor", "customRate", "choiceIndex", "fixedDamage", "hits", "attack", "armor", "ranged", "additiveRush", "spread", "fog", "bonusLevel", "level", "rate", "shieldRate", "amount", "enemyHp"]) delete values[key];
		redraw();
	};
}

function attackerStats(mobData) {
	return {
		id: mobData[MONSTER_DATA_INDEX_ID], hp: mobData[MONSTER_DATA_INDEX_HP], dex: mobData[MONSTER_DATA_INDEX_DEX],
		atk: mobData[MONSTER_DATA_INDEX_ATK], matk: mobData[MONSTER_DATA_INDEX_MATK],
		matkMin: mobData[MONSTER_DATA_EXTRA_INDEX_MATK_MIN], matkMax: mobData[MONSTER_DATA_EXTRA_INDEX_MATK_MAX],
		str: mobData[MONSTER_DATA_INDEX_STR], int: mobData[MONSTER_DATA_INDEX_INT], level: mobData[MONSTER_DATA_INDEX_LEVEL],
	};
}

export function renderSkillPanel(body, charaData, mobData, dealtRange, dealtAverage) {
	body.replaceChildren();
	const id = mobData[MONSTER_DATA_INDEX_ID];
	if (current?.id !== id) current = { id, form: "", skill: "", values: new Map() };
	const common = getMonsterSkillCatalog(id);
	const forms = getMonsterSkillVariants(id);
	const catalog = forms.find(row => row.key === current.form) ?? common;
	const category = bossCategory(id);
	describeCatalog(body, catalog, category);
	if (forms.length) {
		const fields = add(body, "div", null, "mob-skill-fields");
		const form = control(fields, "select", "FORM", "形態・個体");
		form.add(new Option("全候補に共通（" + common.skills.length + "件）", ""));
		for (const row of forms) {
			const suffix = forms.some(r => r !== row && r.name === row.name) ? " " + row.key : "";
			form.add(new Option(row.name + suffix + "（" + row.skills.length + "件）", row.key));
		}
		form.value = current.form;
		form.onchange = () => {
			current = { id, form: form.value, skill: "", values: new Map() };
			renderSkillPanel(body, charaData, mobData, dealtRange, dealtAverage);
		};
	}
	drawBossSearch(body, id);
	const hp = charaData[CHARA_DATA_INDEX_MAXHP];
	drawGrozaTrial(body, hp, current.groza ??= {});
	const rush = !!n_B_KYOUKA[MOB_CONF_BUF_ID_RUSH_ATTACK];
	function defenseFor(name, model, enemy = mobData) {
		const { kind } = model;
		const rule = equippedRules[kind];
		const skillResistance = kind === "tetra" ? tetraResistance(charaData)
			: name === "Mクラウドキル" ? cloudResistance(charaData) : specificResistance(name);
		return (attack, armor = n_A_BodyZokusei) => {
			if (kind === "reflect") return reflectionConditions(model);
			if (kind === "maxPain") return maxPainDefense(enemy, armor);
			const d = skillDefense(charaData, enemy, attack, !!rule.magic, armor);
			if (kind === "poisonTicks") d.poisonResistance = n_tok[ITEM_SP_RESIST_STATE_POISON] ?? 0;
			if (model.bleeding) d.bleedingResistance = n_tok[ITEM_SP_RESIST_STATE_BLEEDING] ?? 0;
			if (kind === "petrification") d.stoneResistance = n_tok[ITEM_SP_RESIST_STATE_STONE] ?? 0;
			if (kind === "grandCross") {
				// 魔法として受けるが、Atk部分は物理側の無属性耐性を参照する。
				d.magicResist = d.resist;
				d.resist = skillDefense(charaData, enemy, ELM_ID_VANITY, false, armor).resist;
			} else if (kind === "combined") {
				if (model.vitEstimate) d.vit = n_A_VIT;
				// デモンストレーションは物理側の耐性だけ無属性。合計の鎧相性は火属性。
				const magic = skillDefense(charaData, enemy, attack, true, armor);
				d.mres = magic.mres;
				d.magicResist = magic.resist;
				if (attack !== ELM_ID_VANITY) {
					d.resist.element = skillDefense(charaData, enemy, ELM_ID_VANITY, false, armor).resist.element;
				}
			}
			d.ghost = armor === ELM_ID_PSYCO;
			if (kind === "critical") d.criticalResistance = criticalSlashResistance(charaData);
			if (kind === "pulseII") d.pulseBuff = pulseBuffRate();
			if (kind === "evilEye") d.antiMagic = antiMagicRate();
			else if (rule.magic && kind !== "ghostPulse") d.magicImmune = hasGoldenThiefBug(charaData);
			d.skillResistance = skillResistance;
			return d;
		};
	}
	drawMvpAttacks(body, hp, rush, (data, name, model, armor) => ({
		mob: attackerStats(data), defense: defenseFor(name, model, data)(model.element, armor),
	}));
	drawMvpComparison(body, hp, rush, (data, model, name) => {
		const magic = !!equippedRules[model.kind].magic;
		const defense = skillDefense(charaData, data, model.element, magic);
		defense.ghost = defense.armorElement === ELM_ID_PSYCO;
		if (magic) defense.magicImmune = hasGoldenThiefBug(charaData);
		defense.skillResistance = model.kind === "cloud" ? cloudResistance(charaData) : specificResistance(name);
		return { mob: attackerStats(data), defense };
	});
	const painActive = !!n_B_KYOUKA[MOB_CONF_BUF_ID_MAX_PAIN];
	const extra = catalog ? reportedSkills(catalog) : [];
	if (!catalog?.skills.length && !extra.length && !painActive) {
		if (category && !catalog.key && !forms.length) {
			add(body, "small", "この登録には確認済みの使用技がありません。個体を選び直すか、上の手入力欄で条件を指定してください。", "mob-skill-caution");
		}
		return;
	}
	const state = current;
	const painName = "マックスペイン";
	const activated = painActive && !state.painActive;
	state.painActive = painActive;
	const mob = attackerStats(mobData);
	const models = new Map([...(catalog?.skills ?? []), ...extra].map(s => [s, monsterSkillModel(id, catalog, s)]));
	let refreshSummary;
	if (Array.from(models.values()).some(Boolean)) {
		const attack = { dealt: dealtRange, alreadyReduced: painActive, targets: state.targets ?? 1 };
		refreshSummary = drawSkillSummary(body, models, mob, hp, rush, attack, (name, model) => defenseFor(name, model)(model.element), (name, review) => {
			select.value = name;
			switchSkill();
			if (review && preview) { mode.value = "preview"; draw(); }
			select.focus();
		}, catalog, value => {
			state.targets = value;
			const input = body.querySelector("#OBJID_MOB_SKILL_TARGETS");
			if (input) { input.value = value; input.dispatchEvent(new Event("input")); }
			return !!input;
		});
	}
	const choices = add(body, "div", null, "mob-skill-fields");
	const select = control(choices, "select", "NAME", "使用スキル");
	const groups = { preset: [], player: [], levels: [], gravity: [], database: [], compared: [], armor: [], status: [], spirit: [], manual: [], common: [], multi: [], single: [], recorded: [], break: [], strip: [], sp: [], ailment: [], forcedElement: [], movement: [], unknown: [] };
	for (const [name, model] of models) {
		const group = nonDamageFor(catalog, name)?.group ?? (!model && attackRecord(catalog, name) ? "recorded" : calculationGroup(model));
		if (!extra.includes(name)) groups[group].push(name);
	}
	if (catalog?.skills.length && groups.unknown.length === catalog.skills.length && !extra.length) {
		add(body, "small", "使用名のみ収録。直接の被ダメージを試算できる技は確認できていません。", "mob-skill-note");
	}
	// 敵強化でオンにしただけの個体は、公式掲載スキルの集計に加えない。
	const forcedPain = painActive && !models.has(painName);
	if (forcedPain) models.set(painName, maxPainModel());
	for (const [label, options] of [
		["敵強化で指定（使用未確認）", forcedPain ? [painName] : []],
		["試算式あり", groups.preset], ["実測から自動試算", groups.player],
		["使用Lvの報告から試算", groups.levels], ["攻略報告のHP割合で試算", groups.gravity],
		["RagnaPlaceから試算（未実測）", groups.database],
		["初撃・共通条件から試算", groups.common], ["連続魔法・命中数の幅で試算", groups.multi], ["1発参考（同名技・掲載倍率）", groups.single],
		["被弾報告と照合して自動試算（条件付き）", groups.compared], ["不死鎧で自動試算", groups.armor],
		["状態異常成立後のHP減少", groups.status], ["条件を指定して試算", groups.manual], ["精霊から参考試算", groups.spirit],
		["被弾値で比較（計算式未確認）", groups.recorded],
		...Object.entries(effectLabels).map(([key, label]) => [label, groups[key]]),
		["プレイヤー報告のみ", extra], ["使用名のみ確認", groups.unknown],
	]) {
		if (!options.length) continue;
		const group = add(select, "optgroup");
		group.label = label;
		for (const skill of options) group.append(new Option(skill, skill));
	}
	if (activated) {
		select.value = painName;
		const saved = state.values.get(painName);
		if (saved) saved.mode = "model";
	} else if (models.has(state.skill)) select.value = state.skill;
	const mode = control(choices, "select", "MODE", "計算方法");
	const panel = add(body, "div");

	let preview;
	function switchSkill() {
		state.skill = select.value;
		const model = models.get(state.skill);
		const record = attackRecord(catalog, state.skill);
		mode.replaceChildren();
		const info = nonDamageFor(catalog, state.skill);
		if (info) mode.add(new Option(effectLabels[info.group], "effect"));
		else if (model) mode.add(new Option(model.armor === false ? model.label : "装備反映（" + model.label + "）", "model"));
		else if (!record) mode.add(new Option("計算式未確認", "unknown"));
		preview = model && reviewSkillModel(id, catalog, state.skill);
		if (preview) mode.add(new Option("保留中の掲載Lv" + preview.levelReport.level + "を仮定（未実測）", "preview"));
		if (record) mode.add(new Option("被弾値・回数で比較", "recorded"));
		// 毒沼とクラウドキルは専用の耐性判定を維持したまま倍率だけを指定できる。
		if (model?.kind === "venom" && model.rates) {
			mode.add(new Option("毒沼・倍率入力", "customVenom"));
		} else if (model?.kind === "cloud" && model.manualRate) {
			mode.add(new Option("毒魔法・実測から逆算（表記Matk）", "measuredCloud"));
		} else if (model?.originalCloud) {
			mode.add(new Option("毒魔法・通常式で倍率入力", "customCloud"));
		} else if (!info && !model?.manualRate && !["fixed", "evilEye"].includes(model?.kind)) {
			mode.add(new Option("物理・手入力", "physical"));
			mode.add(new Option("魔法・手入力", "magical"));
		}
		// 呪殺のアムダライスで報告済みの値は軽減後の値。これまで通り記録欄から開く。
		if (!state.values.has(state.skill)) state.values.set(state.skill, { mode: model?.demonic && record?.options ? "recorded" : mode.value });
		mode.value = state.values.get(state.skill).mode;
		if (mode.selectedIndex < 0) mode.selectedIndex = 0;
		draw();
	}

	function draw() {
		const stateForSkill = state.values.get(state.skill);
		stateForSkill.mode = mode.value;
		let values = mode.value === "preview" ? (stateForSkill.preview ??= {})
			: mode.value === "customCloud" ? (stateForSkill.customCloud ??= {}) : stateForSkill;
		if (mode.value === "measuredCloud") values = stateForSkill.measuredCloud ??= {};
		let model = mode.value === "customVenom" ? manualSkillModel(catalog, state.skill)
			: mode.value === "measuredCloud" ? cloudComparison(id, catalog, reportedSkillModel)
			: mode.value === "customCloud" ? { kind: "cloud", element: models.get(state.skill).element, manualRate: true }
			: mode.value === "preview" ? preview
			: mode.value === "model" ? models.get(state.skill) : null;
		panel.replaceChildren();
		if (mode.value === "unknown") {
			add(panel, "small", "使用Lv・倍率・攻撃種別は未確認です。攻撃スキルは計算方法で物理か魔法を選び、倍率を入力して試算できます。", "mob-skill-note");
			return;
		}
		const fields = add(panel, "div", null, "mob-skill-fields");
		const out = add(panel, "div", null, "mob-skill-output");
		out.id = "OBJID_MOB_SKILL_RESULT";
		out.setAttribute("aria-live", "polite");
		const note = add(panel, "small", null, "mob-skill-note");
		if (mode.value === "effect") {
			const info = nonDamageFor(catalog, state.skill);
			const loss = statusEffectModel(catalog, state.skill);
			if (loss) {
				add(fields, "b", info.effect + "。スキル自体の直接ダメージはありません。");
				note.textContent = "以下は状態異常が成立した後のHP減少の参考値です。";
				const defense = defenseFor(state.skill, loss)(loss.element);
				drawFieldSkill({ model: loss, fields, out, hp, values, defense });
				return;
			}
			drawNonDamage({ info, catalog, fields, out, note,
				maxSp: charaData[CHARA_DATA_INDEX_MAXSP], values });
			const followUp = models.get("コラプトアンデッド");
			if (info.group === "forcedElement" && followUp?.kind === "corrupt") {
				const defense = defenseFor("コラプトアンデッド", followUp)(followUp.element, ELM_ID_UNDEAD);
				const damage = equippedSkillHit("corrupt", mob, defense, { rate: 150, maxHp: hp });
				const box = add(out, "div", null, "mob-skill-caution");
				add(box, "b", "不死付与中にコラプトアンデッドを受けた場合");
				add(box, "small", "両方の使用記録あり。連続発動と個体別倍率は未確認。最大HPの150%・現在のEC " + fmt(defense.energyRate) + "%で仮計算。");
				showDamage(box, damage, 1, hp);
				link(box, "150%の根拠（ガーリン）", "https://siarodiary.blog.fc2.com/blog-entry-881.html");
			}
			return;
		}
		if (mode.value === "recorded") {
			drawRecordedHits({ fields, out, note, hp, values: values.recorded ??= {}, record: attackRecord(catalog, state.skill) });
			return;
		}
		let run;
		if (model) {
			if (model.variants) {
				const listed = model.levelReport.database;
				const select = control(fields, "select", "ACTION", listed ? "掲載Lvの候補" : "発動条件");
				model.variants.forEach(({ levelReport }, index) => {
					const condition = listed ? "" : index === 0 ? "通常時 " : "ギミック時 ";
					select.add(new Option(condition + "Lv" + levelReport.level, String(levelReport.level)));
				});
				const variants = model.variants;
				select.value = stateForSkill.variant ?? select.options[0].value;
				if (select.selectedIndex < 0) select.selectedIndex = 0;
				select.onchange = () => { stateForSkill.variant = select.value; draw(); };
				model = variants[select.selectedIndex];
				values = stateForSkill["variant_" + select.value] ??= {};
				if (listed) add(fields, "small", "使用Lvと発動率は未確認。掲載された最高Lvを最初に表示します。");
			} else if (model.chasing) {
				const action = control(fields, "select", "ACTION", "発動時の行動");
				action.add(new Option("攻撃中 Lv" + model.levelReport.level, "attack"));
				action.add(new Option("追跡中 Lv" + model.chasing.levelReport.level, "chase"));
				action.value = stateForSkill.action ?? "attack";
				action.onchange = () => { stateForSkill.action = action.value; draw(); };
				if (action.value === "chase") model = model.chasing;
				values = stateForSkill[action.value] ??= {};
			}
			let trialValues = values;
			if (model.doubleStrike) {
				const mode = control(fields, "select", "HIT_METHOD", "2回表示の扱い");
				mode.add(new Option("1発ごとに軽減して2回命中", "double"));
				mode.add(new Option("合計を軽減して2分割", "split"));
				mode.value = values.hitMethod ?? "double";
				mode.onchange = () => { values.hitMethod = mode.value; draw(); };
				if (mode.value === "split") {
					model = { ...model, hits: undefined, divisions: 2, note: "合計倍率に軽減を1回適用し、2分割で表示します。" };
					trialValues = values.holySplit ??= {};
				}
			}
			if (model.comparisonDivisions && !model.initial && !model.levelReport && !model.divisions) {
				const split = control(fields, "select", "DISPLAY_SPLIT", "表示の仮定");
				split.add(new Option("1発分", "single"));
				split.add(new Option("他個体と同じ" + model.comparisonDivisions + "分割", "split"));
				split.value = values.displaySplit ?? "single";
				split.onchange = () => { values.displaySplit = split.value; draw(); };
				if (split.value === "split") {
					model = { ...model, divisions: model.comparisonDivisions };
					trialValues = values.splitTrial ??= {};
					add(fields, "small", "分割前に1回だけ軽減します。実測は合計と表示1回を区別してください。この敵での分割数・倍率は未確認です。");
				}
			}
			if (model.chooseKind) {
				const type = control(fields, "select", "KIND", "仮の攻撃種別");
				type.add(new Option("選択してください", ""));
				type.add(new Option("近距離物理", "melee"));
				type.add(new Option("遠距離物理", "ranged"));
				type.add(new Option("魔法", "spell"));
				type.value = values.kind ?? "";
				type.onchange = () => { values.kind = type.value; draw(); };
				if (!type.value) {
					out.textContent = (model.singleImpact ? "1発分" : "3分割前の合計") + "を試算します。攻撃の種類を選び、属性と倍率を指定してください。";
					link(note, model.singleImpact ? "無属性耐性に言及した投稿" : "公式の分割変更", model.source);
					return;
				}
				model = { ...model, kind: type.value };
				trialValues = values["kind_" + type.value] ??= {};
			}
			if (model.choosePulse) {
				const type = control(fields, "select", "VARIANT", "攻撃の種類");
				type.add(new Option("選択してください", ""));
				type.add(new Option("物理版", "physical"));
				type.add(new Option("念魔法版", "ghost"));
				type.value = values.variant ?? model.variant;
				type.onchange = () => { values.variant = type.value; draw(); };
				if (!type.value) {
					out.textContent = "同名の攻撃が2種類あります。調べたい種類を選んでください。";
					const physical = skillDefense(charaData, mobData, ELM_ID_VANITY, false);
					physical.skillResistance = specificResistance(state.skill);
					showPulseScenarios(out, mob, hp, physical, skillDefense(charaData, mobData, ELM_ID_PSYCO, true), rush);
					link(note, "パルスストライクの報告", model.source);
					return;
				}
				trialValues = values["pulse_" + type.value] ??= {};
				if (type.value === "ghost") {
					model = { kind: "ghostPulse", element: ELM_ID_PSYCO, conditional: true, source: model.source, report: model.report };
				}
			}
			// 同名のパルスストライクの物理版と念魔法版は、初期値も手入力も分ける。
			if (model.armorReference) {
				trialValues.customRate ??= String(model.armorReference.rate);
				const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
				add(box, "b", "ガーリンでの実測を仮適用・この敵では未確認");
				add(box, "small", "不死鎧の場合に限り、最大HPの150%からECで軽減する参考値です。");
				link(box, "ガーリンの実測", model.armorReference.source);
				resetButton(box, "参考値に戻す", trialValues, draw);
			}
			if (model.armorReport) {
				trialValues.customRate ??= String(model.armorReport.rate);
				const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
				add(box, "b", "不死鎧で最大HPの" + model.armorReport.rate + "%（攻略報告・未実測）");
				add(box, "small", "ECによる軽減はガーリンの測定と同じと仮定。この割合は不死鎧限定です。");
				link(box, "攻略報告", model.armorReport.source);
				resetButton(box, "報告の割合に戻す", trialValues, draw);
			}
			if (model.initial) describeInitial(fields, model, trialValues, draw);
			if (model.commonHit || model.singleHit || model.hitReport) describePartialHit(fields, model, trialValues, draw);
			if (model.levelReport) describeLevelReport(fields, model, trialValues, draw);
			const { kind, source, rates, levels } = model;
			if (["reflect", "coma", "pressure", "stone"].includes(kind)) {
				drawSpecialDamage({ model, fields, out, note, values, mob, hp, dealtRange });
				return;
			}
			const rule = equippedRules[kind];
			const defenseAt = defenseFor(state.skill, model);
			const trial = elementTrial(fields, out, model, trialValues, n_A_BodyZokusei, defenseAt, draw);
			const { defense } = trial;
			if (model.conditional) {
				drawConditional({ skill: state.skill, model, fields, out, note, values: trialValues, mob, defense, defenseAt, hp, rush, trial, dealtRange, dealtAverage, painActive, forcedPain });
				return;
			}
			const options = { rush };
			const hits = kind === "spiral" ? 5 : kind === "earthquake" ? 3 : 1;
			let targets, checkQuake;
			if (kind === "earthquake") {
				const level = control(fields, "select", "LEVEL", "仮のLv");
				level.add(new Option(model.damageCases ? "他個体のEQを比較" : "選択", ""));
				if (model.initial) level.add(new Option("被弾報告に合う候補", "measured"));
				for (let i = 1; i <= 10; i++) level.add(new Option("Lv" + i + "（" + fmt(500 * (i + 1)) + "%）", String(i)));
				const split = control(fields, "select", "DIVISOR", "倍率の適用");
				split.add(new Option("選択", ""));
				split.add(new Option("両方を比較", "both"));
				split.add(new Option("毎Hitに適用", "1"));
				split.add(new Option("3 Hitで等分", "3"));
				targets = number(fields, "TARGETS", quakeTargetLabel, state.targets ?? 1, 1, 100);
				targets.oninput = () => {
					state.targets = targets.validity.valid ? targets.value : "";
					refreshSummary?.(state.targets);
					run();
				};
				level.value = values.quakeLevel ?? "";
				const updateSplit = () => {
					split.disabled = level.value === "measured" || (!!model.damageCases && !level.value);
					split.value = split.disabled ? "" : values.divisor ?? "";
				};
				updateSplit();
				checkQuake = quakeCheck({
					out, targets, values, kraken: id === 592 && catalog.key === "KRAKEN",
					rangeAt: (quakeLevel, divisor) => equippedSkillHit(kind, mob, defense,
						{ rush, targets: targets.valueAsNumber, quakeLevel, divisor }),
					select: (lv, divisor) => {
						values.quakeLevel = level.value = String(lv);
						values.divisor = String(divisor);
						updateSplit();
						run();
					},
				});
				level.onchange = split.onchange = () => {
					values.quakeLevel = level.value;
					if (!split.disabled) values.divisor = split.value;
					updateSplit();
					run();
				};
			}
			let manualRate;
			if (model.manualRate && defense.armorRate > 0 && !defense.magicImmune && defense.skillResistance < 100) {
				manualRate = number(fields, "RATE", "仮の倍率 (%)", values.customRate ?? "", 1, 60000);
				manualRate.placeholder = "1～60000";
				manualRate.oninput = () => { values.customRate = manualRate.value; run(); };
			}
			if (rates) {
				const rate = control(fields, "select", "RATE", "倍率候補");
				rates.forEach((n, i) => rate.add(new Option(fmt(n) + "%" + (levels ? "（推定Lv" + levels[i] + "）" : ""), String(n))));
				if (values.rate) rate.value = values.rate;
				options.rate = Number(rate.value);
				rate.onchange = () => {
					values.rate = rate.value;
					options.rate = Number(rate.value);
					run();
				};
			}
			if (kind === "critical") {
				const lex = control(fields, "input", "LEX", "レックスエーテルナ");
				lex.type = "checkbox";
				lex.checked = options.lex = !!values.lex;
				lex.onchange = () => { values.lex = options.lex = lex.checked; run(); };
			}
			if (kind === "judgement") {
				const range = rangeSelector(fields, values, false);
				options.ranged = range.value === "ranged";
				range.onchange = () => {
					values.range = range.value;
					options.ranged = range.value === "ranged";
					run();
				};
			}
			if (["element", "spiral", "judgement", "critical", "earthquake"].includes(kind)) {
				add(fields, "small", rush ? "ラッシュアタック中（推定3倍）" : "ラッシュアタックなし");
			}
			let fixedDamage;
			if (kind === "fixed" || kind === "evilEye") {
				if (model.manualFixed) {
					fixedDamage = number(fields, "FIXED", "軽減前の固定値", values.fixedDamage ?? "", 1, Number.MAX_SAFE_INTEGER);
					fixedDamage.oninput = () => { values.fixedDamage = fixedDamage.value; run(); };
					if (model.priorAura) {
						const help = add(fields, "small", "チャレンジは緩和前のインフェルノがベースです。この個体の固定値は未確認です。");
						link(help, "変更告知", model.priorAura.source);
						const button = add(fields, "button", "緩和前の固定値 " + fmt(model.priorAura.value) + " で試す");
						button.type = "button";
						button.onclick = () => {
							fixedDamage.value = String(model.priorAura.value);
							fixedDamage.dispatchEvent(new Event("input"));
						};
					}
				} else {
					add(fields, "small", "軽減前の固定値 " + fmt(model.fixedDamage));
				}
			}
			if (kind === "critical") add(fields, "small", "敵Atk " + fmt(mob.atk) + " ＋ Matk " + fmt(mob.matk));
			else if (kind === "cloud") add(fields, "small", "敵Matk " + fmt(mob.matkMin) + " ～ " + fmt(mob.matkMax));
			else if (kind === "jack") add(fields, "small", "敵Matk " + fmt(mob.matk));
			else if (rates || kind === "earthquake" || kind === "venom") {
				const stats = kind === "venom" ? "" : "敵Lv " + mob.level + "・Str " + fmt(mob.str) + "・";
				add(fields, "small", stats + "Atk " + fmt(mob.atk));
			}
			const applied = add(fields, "div", null, "mob-skill-applied");
			note.textContent = rule.note + " ";
			if (trial.attack !== model.element) note.prepend("攻撃属性を仮に" + elementNames[trial.attack] + "に変更中。以下は元の条件です。");
			if (source && !model.initial) link(note, kind === "fixed" ? "固定値の根拠" : "倍率の根拠", source);
			if (kind === "venom" || kind === "cloud") {
				link(note, "毒属性耐性の参考", "https://spica.tokyo.jp/spica_ro/ro-return/6673/");
			} else if (kind !== "jack" && kind !== "fixed" && kind !== "evilEye") {
				link(note, "防御の参考", kind === "earthquake" ? "https://siarodiary.blog.fc2.com/blog-entry-560.html"
					: "https://ro-eagle.hatenablog.com/entry/2025/10/26/172110");
			}
			run = () => {
				out.replaceChildren();
				applied.replaceChildren();
				trial.update(null);
				describeDefense(applied, kind, defense, options.ranged ?? rule.ranged, trial.attack);
				if (manualRate) {
					if (!manualRate.value || !manualRate.validity.valid) {
						out.textContent = "1回分の仮の倍率を1～60000%の整数で入力してください。";
						if (!manualRate.value && !manualRate.validity.badInput && kind === "cloud") {
							showRateScenarios(out, { proposals: [] }, hp, hits, rate => equippedSkillHit(kind, mob, defense, { ...options, rate }), state.skill);
						}
						return;
					}
					options.rate = manualRate.valueAsNumber;
				}
				if (fixedDamage) {
					if (model.damageCases && !fixedDamage.value && !fixedDamage.validity.badInput) {
						return showDamageCases(out, model.damageCases, kind, mob, defense, hp, options, trial);
					}
					if (!fixedDamage.value || !fixedDamage.validity.valid) {
						out.textContent = "軽減前の1回分を正の整数で入力してください。";
						return;
					}
					options.fixedDamage = fixedDamage.valueAsNumber;
				}
				if (targets) {
					checkQuake();
					if (!targets.value || !targets.validity.valid) {
						out.textContent = "分散人数は自分を含めて1～100の整数で入力してください。";
						return;
					}
					options.targets = targets.valueAsNumber;
				}
				if (kind === "earthquake" && model.initial && values.quakeLevel === "measured") {
					delete options.quakeLevel;
					delete options.divisor;
					options.quakeTotals = model.initial.quakeTotals;
				} else if (kind === "earthquake") {
					delete options.quakeTotals;
					if (model.damageCases && !values.quakeLevel) {
						showDamageCases(out, model.damageCases, kind, mob, defense, hp, options, trial);
						showQuakeScenarios(out, total => equippedSkillHit(kind, mob, defense,
							{ rush, targets: options.targets, quakeTotals: [total] }).map(n => n * hits), hp, null);
						return;
					}
					if (!values.quakeLevel || !values.divisor) {
						out.textContent = "仮のLvと倍率の適用方法を選択してください。";
						if (!values.quakeLevel && !model.initial && !model.levelReport) {
							showQuakeScenarios(out, total => equippedSkillHit(kind, mob, defense,
								{ rush, targets: options.targets, quakeTotals: [total] }).map(n => n * hits),
								hp, id === 592 && catalog.key === "KRAKEN" && mob.atk === 4323 && mob.str === 196 && mob.level === 130 ? mob : null, values);
						}
						return;
					}
					options.quakeLevel = Number(values.quakeLevel);
					if (values.divisor === "both") {
						const total = 500 * (options.quakeLevel + 1);
						options.quakeTotals = [total, 3 * total];
					} else options.divisor = Number(values.divisor);
				}
				if (model.manualRate && !manualRate && Number.isInteger(Number(values.customRate)) && values.customRate > 0 && values.customRate <= 60000) options.rate = Number(values.customRate);
				const hit = equippedSkillHit(kind, mob, defense, options);
				showDamage(out, hit, hits, hp);
				if (kind === "earthquake" && options.quakeTotals?.length === 1) {
					add(out, "small", "3発合計の倍率 " + fmt(options.quakeTotals[0]) + "%");
				}
				if (kind === "earthquake" && options.quakeTotals?.length > 1) {
					for (const total of options.quakeTotals) {
						const range = equippedSkillHit(kind, mob, defense, { ...options, quakeTotals: [total] });
						const label = model.initial?.quakeRange && values.quakeLevel === "measured"
							? (total === options.quakeTotals[0] ? "推定下限 " : "推定上限 ") : "";
						add(out, "small", label + "合計倍率 " + fmt(total) + "% の場合　" + formatRange(...range.map(n => n * hits)) + "（3 Hit）");
					}
				}
				trial.update(d => {
					if (model.manualRate && !options.rate && !d.magicImmune && d.skillResistance < 100 && d.armorRate > 0) return null;
					return equippedSkillHit(kind, mob, d, options).map(n => n * hits);
				});
				if (kind === "critical" && hit[0] !== hit[1]) {
					add(out, "small", "端数処理が未確定のため切り捨てと切り上げを併記。");
				}
			};
		} else {
			// 上の入力欄と同じ属性候補を使用。元の欄や保存値には書き込まない。
			const physical = mode.value === "physical";
			const manual = values[mode.value] ??= {};
			const rate = number(fields, "RATE", "倍率 (%)", manual.rate ?? "", 100, 60000);
			rate.placeholder = "100～60000";
			const element = control(fields, "select", "ELEMENT", "攻撃属性");
			const base = document.getElementById(physical ? "OBJID_ENEMY_SKILL_ELEMENT" : "OBJID_ENEMY_MAGIC_SKILL_ELEMENT");
			for (const option of base.options) element.add(new Option(option.text, option.value));
			const armor = control(fields, "select", "ARMOR", "鎧属性");
			const trial = elementTrial(fields, out, { kind: physical ? "melee" : "spell", element: Number(base.value) },
				manual, n_A_BodyZokusei, (attack, armorElement) => ({ attack, armorElement }), draw, { attack: element, armor });
			const hits = number(fields, "HITS", "Hit数", manual.hits ?? 1, 1, 100);
			note.textContent = "1 Hitごとの倍率を使う汎用式。反射・デスバウンドは含みません。補助スキルや特殊なダメージには使えません。";
			const range = physical ? rangeSelector(fields, manual, true) : null;
			const advanced = add(fields, "details", null, "mob-skill-ignore");
			add(advanced, "summary", "防御・耐性を無視する場合");
			const name = physical ? "DEF" : "MDEF";
			const checks = {};
			for (const [key, title] of [
				["ignoreHard", "除算" + name], ["ignoreSoft", "減算" + name],
				["ignoreRes", physical ? "RES" : "MRES"], ["ignoreResists", "装備耐性（鎧相性を除く）"],
				["ignoreArmor", "鎧の属性相性"],
			]) {
				const el = control(advanced, "input", key.toUpperCase(), title);
				el.type = "checkbox";
				el.checked = !!manual[key];
				checks[key] = el;
				el.onchange = () => { manual[key] = el.checked; run(); };
			}
			advanced.open = Object.values(checks).some(el => el.checked);
			run = () => {
				out.replaceChildren();
				manual.rate = rate.value;
				manual.hits = hits.value;
				trial.update(null);
				if (range) manual.range = range.value;
				if (!rate.value || !rate.validity.valid || !hits.value || !hits.validity.valid) {
					out.textContent = "倍率は100～60000%、Hit数は1～100の整数で入力してください。";
					return;
				}
				const rule = {
					ignoreHard: manual.ignoreHard, ignoreSoft: manual.ignoreSoft, ignoreRes: manual.ignoreRes,
					ignoreResists: manual.ignoreResists, armor: !manual.ignoreArmor,
				};
				if (range && range.value !== "auto") rule.ranged = range.value === "ranged";
				const damage = ({ attack, armorElement }) => receivedDamageRange(charaData, mobData, mode.value,
					rate.valueAsNumber, attack, { ...rule, armorElement });
				showDamage(out, damage(trial.defense), hits.valueAsNumber, hp);
				trial.update(d => damage(d).map(value => value * hits.valueAsNumber));
				if (Object.values(checks).some(el => el.checked)) add(out, "small", "防御・耐性の無視を指定中");
			};
			rate.oninput = hits.oninput = run;
			if (range) range.onchange = run;
		}
		run();
	}
	select.onchange = switchSkill;
	mode.onchange = draw;
	switchSkill();
}
