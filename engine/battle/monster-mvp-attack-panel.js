// 現在の敵を変更せず、選んだ技だけを使用個体ごとに再計算する。
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../monster/monster-skill.dat.js";
import { corruptPhysicalHit } from "./monster-skill-damage.js";
import { ELM_ID_UNDEAD, ELM_ID_VANITY } from "../const/EnumElmId.js";
import { GetMobDataBasicAttribute, GetMobDataParameters } from "../monster/mob.js";
import { mvpAttacks, referenceRates } from "./monster-mvp-attacks.js";
import { attackExamples, describeSample, examplePlan, referenceLabel, otherExamples, listedExamples } from "./monster-skill-examples.js";
import { findBosses, switchMonster } from "./monster-boss-search.js";
import { summaryDamage, limitCalculation, skillLimits } from "./monster-skill-summary.js";
import { survival } from "./monster-skill-scenarios.js";
import { add, control, quakeTargetLabel, describeSkillElement, elementNames, fmt, formatRange, link, number } from "./monster-skill-view.js";

const labels = { preset: "既定式", player: "被弾報告", compared: "被弾照合", levels: "報告Lv", database: "掲載Lv・未実測",
	common: "初撃・共通条件の仮定", multi: "連続魔法・命中数の幅で試算", single: "単発参考", gravity: "HP割合報告", armor: "不死鎧限定",
	status: "状態成立時", spirit: "精霊参考", manual: "条件未確認", recorded: "被弾記録" };

function result(cell, range, hp) {
	if (!range || !range.every(n => Number.isSafeInteger(n) && n >= 0)) {
		cell.textContent = "条件を確認";
		return;
	}
	add(cell, "strong", formatRange(...range));
	add(cell, "div", range[0] < hp && hp <= range[1] ? "条件・乱数次第で致死" : survival(range, hp),
		range[1] >= hp ? "mob-skill-caution" : "");
}

function inverse(cell, row, data, prepare, hp, rush, attack, value) {
	for (const limit of row.limit.alternatives ?? [row.limit]) {
		const model = limit.kind ? { ...row.model, kind: limit.kind, element: limit.element ?? row.model.element } : row.model;
		const { mob, defense } = prepare(data, row.name, model);
		const args = [limit, model, mob, defense, hp, rush, attack];
		const line = add(cell, "div");
		if (model.kind === "corrupt" && defense.armorElement !== ELM_ID_UNDEAD) {
			const physical = prepare(data, row.name, { ...model, element: ELM_ID_VANITY }).defense;
			add(line, "small", elementNames[defense.armorElement] + "鎧での仮計算（無属性近接・RES無視）");
			result(line, corruptPhysicalHit(mob, physical, { rush }), hp);
			add(line, "small", "以下は不死鎧限定");
		} else if (model.kind === "corrupt") {
			add(line, "small", "現在の不死鎧");
		}
		add(line, "small", limit.unit + "　");
		const calc = limitCalculation(...args);
		if (!calc?.totalAt) {
			add(line, "span", calc?.inactive ? "現在の攻撃は対象外" : "与ダメージを入力");
		} else if (value != null) {
			if (value > calc.ceiling) add(line, "span", "入力上限 " + fmt(calc.ceiling));
			else result(line, calc.totalAt(value), hp);
		} else {
			const bounds = skillLimits(...args);
			const unit = limit.field === "rate" ? "%" : "";
			const text = bounds?.possible ? "最大被弾で " + fmt(bounds.possible) + unit + " から致死"
				: bounds?.zero ? "範囲内で被害なし" : "上限 " + fmt(calc.ceiling) + unit + " で未到達";
			add(line, "span", text);
			const references = referenceRates(row);
			if (model.kind === "frostField" && references.length) {
				link(line, referenceLabel(model), references[0].source);
				for (const { role, raw } of references) {
					const trial = add(line, "div", role + "・軽減前 " + fmt(raw) + " ");
					result(trial, calc.totalAt(raw), hp);
				}
			} else if (model.kind === "reflect" && references.length) {
				link(line, referenceLabel(model), references[0].source);
				for (const { rate } of references) {
					const trial = add(line, "div", rate + "% ");
					result(trial, calc.totalAt(rate), hp);
				}
			} else if (references.length) {
				const rates = references.map(p => p.rate);
				const range = rates.flatMap(calc.totalAt);
				link(line, referenceLabel(model) +
					formatRange(Math.min(...rates), Math.max(...rates)) + "%", references[0].source);
				result(line, [Math.min(...range), Math.max(...range)], hp);
			}
		}
	}
}

async function openAttack(row, th) {
	if (!await switchMonster(row.id)) {
		add(th, "small", "選択できませんでした");
		return;
	}
	const form = document.getElementById("OBJID_MOB_SKILL_FORM");
	if (form && form.value !== (row.form ? row.key : "")) {
		form.value = row.form ? row.key : "";
		form.dispatchEvent(new Event("change"));
	}
	const skill = document.getElementById("OBJID_MOB_SKILL_NAME");
	if (skill && Array.from(skill.options).some(option => option.value === row.name)) {
		skill.value = row.name;
		skill.dispatchEvent(new Event("change"));
		skill.focus();
	}
}

export function drawMvpAttacks(body, hp, rush, defenseFor) {
	const box = add(body, "details", null, "mob-skill-scenarios mob-mvp-attacks");
	add(box, "summary", "MVPの攻撃を敵別・スキル別に比較（全技）");
	box.ontoggle = () => {
		if (!box.open || box.childElementCount > 1) return;
		const rows = mvpAttacks();
		const supported = rows.filter(r => !r.reportOnly && !r.recorded);
		const ready = new Set(supported.filter(r => r.automatic).map(r => r.id));
		const estimates = new Set(findBosses("", "mvpRange").map(r => r.id));
		const bySkill = new Map(), byEnemy = new Map();
		for (const row of rows) {
			if (!bySkill.has(row.name)) bySkill.set(row.name, []);
			bySkill.get(row.name).push(row);
			if (!byEnemy.has(row.id)) byEnemy.set(row.id, []);
			byEnemy.get(row.id).push(row);
		}
		add(box, "small", "現在の装備・最大HP " + fmt(hp) + (rush ? "・爆裂あり" : "") +
			"。MVP " + new Set(supported.map(r => r.id)).size + "体、公式使用欄の試算対象 " + fmt(supported.length) +
			"組。被弾記録のみの技と報告のみの技は別枠です。");
		const fields = add(box, "div", null, "mob-skill-fields");
		const order = control(fields, "select", "MVP_ORDER", "表示");
		order.add(new Option("同じ技を使うMVP", "skill"));
		order.add(new Option("1体の攻撃一覧", "enemy"));
		const filter = control(fields, "select", "MVP_SCOPE", "対象");
		for (const [key, text] of [["all", "全MVP"], ["pending", "自動試算なしのMVP"], ["range", "命中数・距離・他個体の倍率の仮定のみのMVP"], ["unknown", "この技が未確定"],
			["auto", "自動試算あり"], ["record", "被弾記録のみ"]]) filter.add(new Option(text, key));
		const skill = control(fields, "select", "MVP_ATTACK", "攻撃");
		const boss = control(fields, "select", "MVP_ENEMY", "MVP");
		const armor = control(fields, "select", "MVP_ARMOR", "鎧属性の仮定");
		armor.add(new Option("現在の装備", ""));
		elementNames.forEach((name, id) => armor.add(new Option(name + "属性", String(id))));
		const prepare = (data, name, model) => defenseFor(data, name, model, armor.value === "" ? undefined : Number(armor.value));
		const options = add(box, "div", null, "mob-skill-fields");
		const description = add(box, "div");
		const output = add(box, "div");
		let current = new Map();
		function filterRows() {
			const byId = order.value === "enemy";
			boss.parentElement.hidden = !byId;
			skill.parentElement.hidden = byId;
			const select = byId ? boss : skill;
			const selected = select.value || "アースクエイク";
			current = new Map();
			select.replaceChildren();
			const entries = byId ? byEnemy : [...bySkill].sort(([a], [b]) => a.localeCompare(b, "ja"));
			for (const [key, candidates] of entries) {
				const group = candidates.filter(r => {
					switch (filter.value) {
					case "pending": return !ready.has(r.id);
					case "range": return estimates.has(r.id);
					case "unknown": return !r.automatic || r.reportOnly;
					case "auto": return r.automatic && !r.reportOnly;
					case "record": return r.recorded;
					default: return true;
					}
				});
				if (!group.length) continue;
				current.set(String(key), group);
				const label = byId ? "#" + key + " " + group[0].enemy : key;
				select.add(new Option(label + "（" + group.length + (byId ? "技" : "体") + "）", key));
			}
			if (current.has(selected)) select.value = selected;
			changeSkill();
		}
		function changeSkill() {
			options.replaceChildren();
			description.replaceChildren();
			output.replaceChildren();
			const byId = order.value === "enemy";
			const group = current.get(byId ? boss.value : skill.value);
			if (!group) return;
			// 属性付与は攻撃一覧から除外しているため、使用スキル全体から後続攻撃の注意を判定する。
			const hasUndeadChange = byId && [getMonsterSkillCatalog(group[0].id), ...getMonsterSkillVariants(group[0].id)]
				.some(form => form.skills.includes("チェンジアンデッドアタック"));
			const examples = byId ? [] : attackExamples(skill.value).filter(s => group.some(r => examplePlan(r, s)));
			const compare = examples.length ? control(options, "select", "MVP_EXAMPLE", "同名技の比較") : null;
			if (compare) {
				compare.add(new Option("個体の初期条件だけ表示", ""));
				examples.forEach((s, i) => compare.add(new Option(describeSample(s), String(i))));
				compare.onchange = update;
			}
			const includeExamples = byId ? control(options, "input", "MVP_EXAMPLES", "同名技の報告例・掲載Lvも比較") : null;
			if (includeExamples) {
				includeExamples.type = "checkbox";
				includeExamples.onchange = update;
			}
			const review = group.some(r => r.review) ? control(options, "input", "MVP_REVIEW", "保留中の掲載Lvも比較") : null;
			if (review) {
				review.type = "checkbox";
				review.onchange = update;
			}
			const limits = group.flatMap(r => r.limit ? r.limit.alternatives ?? [r.limit] : []);
			const units = new Set(limits.map(l => l.field));
			const reflect = group.some(r => ["reflect", "maxPain"].includes(r.model?.kind));
			const recorded = !byId && group.every(r => r.recorded);
			const input = byId ? null : recorded ? "軽減後の被弾値" : units.size === 1 ? ({
				rate: "仮の割合・倍率（%）", fixedDamage: "仮の固定値", raw: "軽減前の1発分", enemyHp: "自爆時の敵HP",
			})[limits[0].field] : null;
			const amount = input ? number(options, "MVP_VALUE", input, "", recorded ? 0 : 1, units.has("rate") ? 60000 : 2147483647) : null;
			const count = recorded ? number(options, "MVP_COUNT", "被弾回数", 1, 1, 100) : null;
			const targets = group.some(row => row.model?.kind === "earthquake")
				? number(options, "MVP_TARGETS", quakeTargetLabel, 1, 1, 100) : null;
			const dealt = reflect ? number(options, "MVP_DEALT", "反射対象の与ダメージ", "", 1, Number.MAX_SAFE_INTEGER) : null;
			if (amount && !recorded) amount.placeholder = "空欄で致死条件";
			for (const field of [amount, count, dealt, targets]) if (field) field.oninput = update;
			const enemies = group.map(row => {
				const data = [];
				GetMobDataBasicAttribute(row.id, data);
				GetMobDataParameters(row.id, data);
				return { row, data };
			});
			function update() {
				description.replaceChildren();
				output.replaceChildren();
				if ((targets && !targets.value) || [amount, count, dealt, targets].some(f => f && !f.validity.valid) || (count && !count.value)) {
					description.textContent = "入力範囲を確認してください。";
					return;
				}
				if (armor.value !== "") add(description, "small", "鎧属性だけを" + elementNames[Number(armor.value)] +
					"属性と仮定中。現在の耐性や保存データは変更しません。不死鎧限定の逆算は常に不死属性です。", "mob-skill-caution");
				if (hasUndeadChange) {
					add(description, "small", "不死属性付与後の後続攻撃は「鎧属性の仮定」で不死属性を選んでください。");
				}
				const value = amount?.value ? amount.valueAsNumber : null;
				const sample = compare?.value ? examples[Number(compare.value)] : null;
				const attack = dealt?.value ? { dealt: [dealt.valueAsNumber, dealt.valueAsNumber] } : {};
				if (targets) attack.targets = targets.valueAsNumber;
				if (sample) {
					add(description, "small", "右列だけに報告例の威力と回数を適用。敵の能力値と装備による軽減は各行で計算します。別個体での一致は未確認です。 ", "mob-skill-caution");
					link(description, "比較元", sample.source);
				}
				if (includeExamples?.checked) add(description, "small", "他個体の同名技の被弾例や報告Lvを優先し、該当例がなければ掲載Lvでも比較します。出典を開いて各報告の条件を確認できます。この敵の実測範囲ではありません。", "mob-skill-caution");
				if (review?.checked) add(description, "small", "公式の使用欄と掲載表に差がある個体です。掲載Lvの結果は参考値で、初期値には使いません。", "mob-skill-caution");
				if (byId) add(description, "small", "技名を選ぶと敵を切り替え、個別の設定を開きます。各行は独立した被弾例です。");
				if (limits.length && !byId) add(description, "small", " 仮入力は逆算対象の行だけに適用。個別入力や保存データは変更しません。");
				if (recorded) add(description, "small", "直接のHP被害や軽減条件が未確認の候補を含みます。入力済みの被弾値に耐性は再適用しません。");
				const table = add(output, "table");
				const head = add(add(table, "thead"), "tr");
				for (const title of [byId ? "攻撃" : "MVP", "根拠・条件", "被ダメージ／致死条件", ...(sample ? ["選択した報告例で仮定"] : []), ...(review?.checked ? ["保留中の掲載Lv"] : []), ...(includeExamples?.checked ? ["他個体の報告・掲載Lvで仮定"] : [])]) add(head, "th", title).scope = "col";
				const tbody = add(table, "tbody");
				for (const { row, data } of enemies) {
					const tr = add(tbody, "tr");
					const th = add(tr, "th");
					th.scope = "row";
					const button = add(th, "button", byId ? row.name : "#" + row.id + " " + row.enemy);
					button.type = "button";
					button.title = "#" + row.id + " " + row.enemy + " の「" + row.name + "」に切り替えて再計算";
					button.onclick = () => openAttack(row, th);
					if (row.form) add(th, "small", row.form);
					const detail = add(tr, "td", (row.reportOnly ? "報告のみ・" : "") + (row.model?.rateCases || row.model?.damageCases ? row.model.label : row.model?.distanceEstimate ? "別個体の距離別倍率を仮定" : labels[row.group]));
					const cell = add(tr, "td");
					if (row.model && !row.model.chooseKind && !row.model.armorReport && !["afterEffect", "petrification", "poisonTicks", "gravity", "reflect", "maxPain", "coma", "wideBlood", "evilLand", "corrupt"].includes(row.model.kind)) {
						const element = describeSkillElement(row.model);
						if (element) add(detail, "small", (row.model.chooseElement ? "仮の属性 " : "") + element);
					}
					if (row.recorded) {
						add(detail, "div", row.recorded.note);
						if (row.recorded.source) link(detail, "資料", row.recorded.source);
						if (row.recorded.other) link(detail, "追加資料", row.recorded.other);
						if (row.recorded.options) {
							for (const [label, damage] of row.recorded.options) {
								const entry = add(cell, "div");
								add(entry, "small", label + "・1回");
								result(entry, [damage, damage], hp);
							}
						}
						if (value == null) add(cell, "small", byId ? "個別欄で被弾値を指定" : "被弾値を入力");
						else result(cell, [value * count.valueAsNumber, value * count.valueAsNumber], hp);
					} else if (row.plan) {
						const { mob, defense } = prepare(data, row.name, row.model);
						add(detail, "div", row.plan.label + "・" + row.plan.unit);
						if (row.model.kind === "reflect" && !defense.applicable) cell.textContent = "現在の攻撃は対象外";
						else if (["reflect", "maxPain"].includes(row.model.kind) && !attack.dealt) cell.textContent = "与ダメージを入力";
						else result(cell, summaryDamage(row.plan, row.model, mob, defense, hp, rush, attack), hp);
					} else if (row.limit) inverse(cell, row, data, prepare, hp, rush, attack, value);
					if (sample) {
						const trial = examplePlan(row, sample);
						const other = add(tr, "td");
						if (!trial) other.textContent = "条件が異なるため対象外";
						else {
							const { mob, defense } = prepare(data, row.name, trial.model);
							result(other, summaryDamage(trial, trial.model, mob, defense, hp, rush, attack), hp);
						}
					}
					if (review?.checked) {
						const trial = row.review;
						const other = add(tr, "td");
						if (!trial) other.textContent = "対象外";
						else renderReview(other, trial, row, data);
					}
					if (includeExamples?.checked) {
						const cell = add(tr, "td");
						const outcomes = [];
						const sources = add(cell, "details");
						const heading = add(sources, "summary");
						const reports = otherExamples(row.id, row.name, row.model, true);
						const trials = reports.length ? reports : listedExamples(row.id, row.name, row.model, reports);
						for (const { sample: example, plan: trial } of trials) {
							const { mob, defense } = prepare(data, row.name, trial.model);
							const range = summaryDamage(trial, trial.model, mob, defense, hp, rush, attack);
							if (!range) continue;
							outcomes.push(range);
							const source = add(sources, "div");
							link(source, describeSample(example), example.source);
							add(source, "div", formatRange(...range));
						}
						if (outcomes.length) {
							heading.textContent = (reports.length ? "比較元 " : "他個体の掲載Lv・未実測 ") + outcomes.length + "件";
							const values = outcomes.flat();
							result(cell, [Math.min(...values), Math.max(...values)], hp);
						} else cell.textContent = "該当例なし";
					}
				}
				function renderReview(other, trial, row, data) {
					const { mob, defense } = prepare(data, row.name, trial.model);
					const report = trial.model.levelReport;
					link(other, "未実測 Lv" + report.level + "・" + trial.plan.unit, report.source);
					if (trial.model.kind === "reflect" && !defense.applicable) add(other, "div", "現在の攻撃は対象外");
					else if (trial.model.kind === "reflect" && !attack.dealt) add(other, "div", "与ダメージを入力");
					else result(other, summaryDamage(trial.plan, trial.model, mob, defense, hp, rush, attack), hp);
				}
			}
			armor.onchange = update;
			update();
		}
		order.onchange = filterRows;
		boss.onchange = changeSkill;
		filter.onchange = filterRows;
		skill.onchange = changeSkill;
		filterRows();
	};
}
