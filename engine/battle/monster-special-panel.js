import { CSkillData } from "../skill/CSkillData.js";
import { n_Enekyori } from "../runtime/ro4-state.js";
import { equippedRules, equippedSkillHit } from "./monster-skill-damage.js";
import { reflectionResistance } from "./monster-skill-equipment.js";
import { mirrorSource, reflectSource, reflectionLimit, pressureDamage, pressureSpPercent } from "./monster-special-damage.js";
import { survival } from "./monster-skill-scenarios.js";
import { shieldRate } from "./monster-skill-level-reports.js";
import { add, fmt, link, control, number, formatRange, showDamage } from "./monster-skill-view.js";

function compareSpecial(out, hp, rows, input, event) {
	const values = rows.flatMap(row => row.damage);
	showDamage(out, [Math.min(...values), Math.max(...values)], 1, hp);
	const table = add(out, "table", null, "mob-skill-element-cases");
	const head = table.createTHead().insertRow();
	for (const title of ["仮定", "被ダメージ", "満タン時"]) add(head, "th", title).scope = "col";
	const body = table.createTBody();
	for (const { value, label, damage } of rows) {
		const row = body.insertRow();
		const button = add(add(row, "th"), "button", label);
		button.type = "button";
		button.onclick = () => {
			input.value = String(value);
			input.dispatchEvent(new Event(event));
		};
		add(row, "td", formatRange(...damage));
		add(row, "td", survival(damage, hp), damage[1] >= hp ? "mob-skill-caution" : "");
	}
	add(out, "small", "仮定を押すとその条件に固定します。入力欄を空にすると比較に戻ります。");
}

export function reflectionConditions(model) {
	return {
		applicable: n_Enekyori === (model.magic ? CSkillData.RANGE_MAGIC : CSkillData.RANGE_SHORT),
		resistance: reflectionResistance(),
	};
}

// 反射対象の与ダメージは装備再計算ごとに取得。手入力時のみ固定する。
function drawReflection({ fields, out, note, model, mob, hp, values, dealtRange }) {
	const { applicable, resistance } = reflectionConditions(model);
	const amount = number(fields, "DEALT", "反射対象の与ダメージ", values.dealt ?? "", 1, Number.MAX_SAFE_INTEGER);
	const target = model.magic ? "魔法" : "近接物理";
	amount.placeholder = applicable ? "現在の攻撃を使用" : target + "の1回分";
	let rate, level;
	if (model.reflection != null) {
		add(fields, "small", "反射率 " + model.reflection + "%");
	} else {
		rate = number(fields, "RATE", "仮の反射率 (%)", values.rate ?? "", 1, 100);
		if (model.shield) {
			level = control(fields, "select", "LEVEL", "同名のプレイヤースキル");
			level.add(new Option("仮のLvを選択", ""));
			for (let i = 1; i <= 10; i++) {
				const pct = shieldRate(i);
				level.add(new Option("Lv" + i + "（" + pct + "%）", String(pct)));
			}
			level.value = values.shieldRate ?? "";
			level.onchange = () => { values.shieldRate = rate.value = level.value; run(); };
			rate.oninput = () => { values.shieldRate = level.value = ""; run(); };
		} else rate.oninput = run;
	}
	const summary = add(fields, "div", null, "mob-skill-applied");
	add(fields, "small", "反射耐性 " + resistance + "%" + (model.capped ? " ・ 反射上限 " + fmt(reflectionLimit(mob)) : " ・ 上限未確認"), "mob-skill-defense");
	note.append(" " + target + "の攻撃1回をまとめて反射すると仮定。複数発の攻撃は1発分を手入力して比較できます。");
	if (!model.capped) note.append(" Mリフレクトダメージへの反射耐性の適用と距離判定は仮定です。");
	if (model.capped && model.source !== mirrorSource) link(note, "反射上限", mirrorSource);
	if (model.source !== reflectSource) link(note, "反射耐性の対象", reflectSource);
	function run() {
		values.dealt = amount.value;
		if (rate) values.rate = rate.value;
		out.replaceChildren();
		summary.replaceChildren();
		const dealt = amount.value ? [amount.valueAsNumber, amount.valueAsNumber] : applicable ? dealtRange : null;
		if (amount.validity.badInput || !amount.validity.valid || dealt?.length !== 2 || !dealt.every(v => Number.isFinite(v) && v >= 0)) {
			out.textContent = (!applicable ? "現在の攻撃は" + target + "ではありません。" : "") + "反射対象の与ダメージを入力してください。";
			return;
		}
		summary.textContent = (amount.value ? "手入力 " : "現在の" + target + "攻撃 ") + formatRange(...dealt);
		if (rate && !rate.value && rate.validity.valid && model.rateCases) {
			return compareSpecial(out, hp, model.rateCases.map(c => ({
				value: c.rate, label: c.level ? "Lv" + c.level + "（反射 " + c.rate + "%）" : "反射 " + c.rate + "%",
				damage: equippedSkillHit(model.kind, mob, null, { dealt, rate: c.rate, resistance, capped: model.capped }),
			})), level ?? rate, level ? "change" : "input");
		}
		if (rate && (!rate.value || !rate.validity.valid)) {
			out.textContent = "敵の反射率は未確認です。1～100%の整数で指定してください。";
			return;
		}
		const hit = equippedSkillHit(model.kind, mob, null, {
			dealt, rate: model.reflection ?? rate.valueAsNumber, resistance, capped: model.capped,
		});
		showDamage(out, hit, 1, hp);
	}
	amount.oninput = run;
	run();
}

export function drawSpecialDamage(context) {
	const { model, fields, out, note, values, hp, mob } = context;
	note.textContent = equippedRules[model.kind].note + " ";
	link(note, "参考資料", model.source);
	if (model.kind === "reflect") return drawReflection(context);
	const coma = model.kind === "coma";
	const pressure = model.kind === "pressure";
	let input;
	if (coma) {
		input = number(fields, "HP", "現在HP", values.currentHp ?? hp, 1, hp);
		input.oninput = () => { values.currentHp = input.value; run(); };
	} else if (pressure) {
		input = control(fields, "select", "LEVEL", "仮のLv");
		input.add(new Option(model.rateCases ? "全Lvを比較" : "選択してください", ""));
		for (let level = 1; level <= 5; level++) {
			input.add(new Option("Lv" + level + "（" + fmt(pressureDamage(level)) + "）", String(level)));
		}
		input.value = values.level ?? "";
		input.onchange = () => { values.level = input.value; run(); };
	} else {
		input = number(fields, "FIXED", "仮の固定値", values.fixedDamage ?? "", 1, Number.MAX_SAFE_INTEGER);
		const button = add(fields, "button", "同名スキルの50で比較");
		button.type = "button";
		button.onclick = () => { input.value = values.fixedDamage = "50"; run(); };
		input.oninput = () => { values.fixedDamage = input.value; run(); };
	}
	function run() {
		out.replaceChildren();
		if (pressure && !input.value && model.rateCases) {
			return compareSpecial(out, hp, model.rateCases.map(({ level }) => ({
				value: level, label: "Lv" + level + "（現在SP −" + pressureSpPercent(level) + "%）",
				damage: equippedSkillHit(model.kind, mob, null, { level }),
			})), input, "change");
		}
		if (!input.value || !input.validity.valid) {
			out.textContent = coma ? "現在HPを1～" + fmt(hp) + "の整数で入力してください。"
				: pressure ? "敵の使用Lvは未確認です。仮のLvを選択してください。" : "1発の固定値を指定してください。";
			return;
		}
		const value = Number(input.value);
		const options = coma ? { currentHp: value } : pressure ? { level: value } : { fixedDamage: value };
		const hit = equippedSkillHit(model.kind, mob, null, options);
		showDamage(out, hit, 1, hp, options);
		if (pressure) add(out, "small", "同名スキルの効果で現在SPが" + pressureSpPercent(value) + "%減少すると仮定。");
	}
	run();
}
