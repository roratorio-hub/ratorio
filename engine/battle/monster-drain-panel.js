import { bloodRates, bloodTables, gravitySequence, grozaDetailSource, grozaRates, grozaSource, grozaTrial } from "./monster-field-skills.js";
import { equippedSkillHit } from "./monster-skill-damage.js";
import { add, control, elementNames, fmt, formatRange, link, number, showDamage } from "./monster-skill-view.js";
import { lethalRates } from "./monster-skill-observation.js";

function button(parent, label, onclick) {
	const el = add(parent, "button", label);
	el.type = "button";
	el.onclick = onclick;
}

function tableBody(out, titles) {
	const table = add(out, "table", null, "mob-skill-hits");
	const head = table.createTHead().insertRow();
	for (const title of titles) add(head, "th", title).scope = "col";
	return table.createTBody();
}

// 1使用で1回吸血。表示される被ダメージと、残HPを上限とする実際のHP減少は分ける。
export function bloodComparison({ maxHp, currentHp, ticks, recovery, observed }) {
	return bloodRates.map(rate => {
		const sequence = gravitySequence({ maxHp, currentHp, ticks, recovery, basis: "max", rate });
		const damage = sequence[0].damage;
		const remaining = sequence.at(-1).remaining;
		const levels = Object.entries(bloodTables).flatMap(([name, rates]) => {
			const index = rates.indexOf(rate);
			return index < 0 ? [] : [name + "案 仮Lv" + (index + 1)];
		});
		return { levels, rate, damage, sequence, remaining,
			total: damage * sequence.length, match: damage === observed };
	});
}

function drawGrozaSteps(out, options) {
	const { damage, sequence, minimumHeal } = grozaTrial(options);
	add(out, "b", "深層の古王グローザ（インフェルノ・3次）初回の吸血　1秒間隔で7回");
	add(out, "small", "回復を挟んだ記録からの推定。戦闘不能後の行も1回の予測値だけ表示します。");
	for (const [name, rates] of Object.entries(bloodTables)) {
		const levels = grozaRates.map(rate => rates.indexOf(rate) + 1);
		if (levels.every(Boolean)) add(out, "small", name + "案なら仮Lv" + levels.join("→") +
			"に相当します。これだけでは技名や使用Lvを確定できません。");
	}
	const body = tableBody(out, ["回", "最大HP比", "予測表示値", "直前HP", "直後HP"]);
	body.parentElement.classList.add("mob-skill-groza-steps");
	for (const [i, rate] of grozaRates.entries()) {
		const row = body.insertRow();
		const hit = sequence[i];
		add(row, "th", String(i + 1)).scope = "row";
		add(row, "td", rate + "%");
		add(row, "td", fmt(damage[i]) + (damage[i] === options.observed ? " 一致" : ""));
		add(row, "td", hit ? fmt(hit.currentHp) : "―");
		add(row, "td", hit ? fmt(hit.remaining) : "―", hit?.remaining === 0 ? "is-danger" : "");
	}
	const total = sequence.reduce((sum, hit) => sum + hit.damage, 0);
	add(out, "small", "被弾合計 " + fmt(total) + "（" + sequence.length + "回）。" +
		(minimumHeal == null ? "初回の吸血でHP 0。回復が間に合いません。"
			: "7回生き残るために各回の間に必要な回復量は、毎回同量なら最低 " + fmt(minimumHeal) + "。他の被弾は除外。"));
}

export function drawBlood({ fields, hp, values, out, groza = false }) {
	const prefix = groza ? "GROZA_" : "BLOOD_";
	const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
	add(box, "b", "未検証の仮説　1使用で最大HPの一定割合を1回吸収");
	add(box, "small", "各回で端数を切り捨て、次の使用直前に回復します。使用間隔と敵の回復量は未確認です。");
	for (const [name, rates] of Object.entries(bloodTables)) {
		add(box, "small", name + "案　仮Lv1～" + rates.length + "　" + rates.join("・") + "%");
	}
	if (groza) {
		add(box, "small", "深層グローザの初回を1秒間隔で7回とし、同じ割合で毎秒1回使う仮説と比較します。7回のHP減少が技の7回使用か、通常の古王やボミと同じ技かは未確認です。");
		link(box, "初回の割合の推定", grozaDetailSource);
		link(box, "　約半分ずつ6～7回の報告", grozaSource);
	}
	const max = number(fields, prefix + "MAX", "最大HP", values.max ?? hp, 1, 2147483647);
	const current = number(fields, prefix + "HP", "被弾前HP", values.hp ?? "", 1, max.valueAsNumber || hp);
	current.placeholder = "満タン";
	const times = number(fields, prefix + "USES", "同じ割合での連続使用回数", values.uses ?? 1, 1, 100);
	const heal = number(fields, prefix + "HEAL", "各回の間の回復量", values.heal ?? 0, 0, max.valueAsNumber || hp);
	const actual = number(fields, prefix + "OBSERVED", "実測の表示ダメージ（1回分）", values.observed ?? "", 0, 2147483647);
	actual.placeholder = "任意";
	const menu = add(fields, "div");
	for (const n of groza ? [1, 6, 7] : [1, 5, 10]) button(menu, n + "回使用", () => { times.value = String(n); run(); });
	button(menu, "現在の装備の最大HPに戻す", () => { max.value = String(hp); current.value = ""; run(); });
	add(fields, "small", "現在の装備の最大HP " + fmt(hp) + "。最大HP欄は実測時の値に変更できます。被弾前HPが低くても1回の表示値は同じと仮定します。");
	function run() {
		out.replaceChildren();
		if (max.value && max.validity.valid) current.max = heal.max = max.value;
		Object.assign(values, { max: max.value === String(hp) ? undefined : max.value, hp: current.value,
			uses: times.value, heal: heal.value, observed: actual.value });
		if (![max, times, heal].every(input => input.value && input.validity.valid) || !current.validity.valid || !actual.validity.valid) {
			out.textContent = "HP・回復量・1回の実測値は整数、使用回数は1～100で入力してください。";
			return;
		}
		const options = { maxHp: max.valueAsNumber, currentHp: current.valueAsNumber || max.valueAsNumber,
			ticks: times.valueAsNumber, recovery: heal.valueAsNumber, observed: actual.valueAsNumber };
		if (groza) drawGrozaSteps(out, options);
		const cases = bloodComparison(options);
		add(out, "b", "ワイドブラッドの仮説　同じ割合で" + options.ticks + "回使用");
		if (actual.value) {
			const matches = cases.filter(c => c.match);
			const percent = (100 * actual.valueAsNumber / max.valueAsNumber).toFixed(3);
			add(out, "strong", "実測は最大HPの" + percent + "%　" + (matches.length
				? matches.map(c => c.levels.join("／") + "（" + c.rate + "%）").join("・") + "と一致"
				: "両案とも一致なし（切り捨て仮定）"));
			if (matches.flatMap(c => c.levels).length > 1) add(out, "small", "この被弾値だけでは候補を絞り切れません。");
		}
		add(out, "small", "合計は戦闘不能までの表示ダメージ。HPが0になった後の使用と回復は含みません。");
		const body = tableBody(out, ["候補", "最大HP比", "1使用の被ダメージ", "被弾合計", "結果"]);
		for (const c of cases) {
			const row = body.insertRow();
			add(row, "th", c.levels.join("／") + (c.match ? " 一致" : "")).scope = "row";
			add(row, "td", c.rate + "%");
			add(row, "td", fmt(c.damage));
			add(row, "td", fmt(c.total));
			add(row, "td", c.remaining ? "残りHP " + fmt(c.remaining) : c.sequence.length + "回目でHP 0", c.remaining ? "" : "is-danger");
		}
		if (times.valueAsNumber > 1) {
			const label = "使用ごとの残りHP";
			const details = add(out, "details");
			add(details, "summary", label);
			for (const [name, rates] of Object.entries(bloodTables)) {
				const group = cases.filter(c => rates.includes(c.rate));
				const rows = tableBody(details, [name + "案", ...group.map(c => c.rate + "%")]);
				for (let i = 0; i < Math.max(...group.map(c => c.sequence.length)); i++) {
					const row = rows.insertRow();
					add(row, "th", (i + 1) + "回目").scope = "row";
					for (const c of group) add(row, "td", c.sequence[i] ? fmt(c.sequence[i].remaining) : "―");
				}
			}
		}
	}
	for (const input of [max, current, times, heal, actual]) input.oninput = run;
	run();
}

// 登録のないイベント戦でも比較できる。選択中の敵の使用技には追加しない。
export function drawGrozaTrial(parent, hp, values) {
	const box = add(parent, "details", null, "mob-skill-drain");
	add(box, "summary", "吸血の実測照合（深層グローザ・ワイドブラッドの仮説）");
	box.open = !!values.open;
	function render() {
		values.open = box.open;
		if (!box.open || box.childElementCount > 1) return;
		const fields = add(box, "div", null, "mob-skill-fields");
		const out = add(box, "div", null, "mob-skill-output");
		out.setAttribute("aria-live", "polite");
		drawBlood({ fields, out, hp, values, groza: true });
	}
	box.ontoggle = render;
	if (box.open) render();
}

const landModes = [["fixed", "固定値のまま"], ["armor", "鎧相性のみ"], ["element", "鎧相性と属性耐性"]];

// 整数の段階丸めで同じ被害になる範囲を求める。軽減後の報告を基礎値に直接転用しない。
export function landBasis(hit, observed) {
	const ceiling = 1000000000;
	const first = observed === 0 ? 1 : lethalRates(hit, observed, ceiling)?.possible;
	if (!first || hit(first)[0] !== observed) return null;
	return [first, (lethalRates(hit, observed + 1, ceiling)?.possible ?? ceiling + 1) - 1];
}

export function drawLand({ model, fields, out, hp, values, trial, defense, mob }) {
	const raw = number(fields, "RAW", "軽減前の仮の固定値（1回）", values.raw ?? "", 1, 1000000000);
	const ticks = number(fields, "HITS", "被弾回数（毎秒1回と仮定）", values.hits ?? 1, 1, 100);
	const observed = number(fields, "LAND_OBSERVED", "実測の被ダメージ（1回）", values.observed ?? "", 0, 2147483647);
	const mode = control(fields, "select", "LAND_MODE", "属性比較表の条件");
	for (const [id, label] of landModes) mode.add(new Option(label, id));
	mode.value = values.landMode ?? "element";
	add(fields, "small", "攻撃 " + elementNames[trial.attack] + "属性の仮定。鎧相性 " + defense.armorRate +
		"%、属性耐性 " + (defense.resist.element ?? 0) + "%。属性を比較するには上の「属性を比較」を開きます。");
	if (!model.demonic) {
		const box = add(fields, "div");
		add(box, "small", "通常版の旧資料を仮の基礎値として試す");
		for (let lv = 1; lv <= 7; lv++) button(box, lv === 7 ? "Lv7～10（666）" : "Lv" + lv, () => {
			raw.value = String(Math.min(lv * 100, 666)); run();
		});
	}
	add(fields, "small", "実測値だけを入力すると、各仮説で必要な軽減前の値を逆算します。比較する装備で同じ値になるか確認してください。");
	function run() {
		Object.assign(values, { raw: raw.value, hits: ticks.value, observed: observed.value, landMode: mode.value });
		out.replaceChildren();
		trial.update(null);
		if (!raw.validity.valid || !ticks.value || !ticks.validity.valid || !observed.validity.valid || (!raw.value && !observed.value)) {
			out.textContent = "仮の固定値か実測値のどちらかと、1～100の被弾回数を指定してください。";
			return;
		}
		const hit = (d, landMode, value) => equippedSkillHit("evilLand", mob, d, { raw: value, landMode });
		const times = ticks.valueAsNumber;
		if (raw.value) {
			const one = d => hit(d, mode.value, raw.valueAsNumber);
			trial.update(d => one(d).map(n => n * times));
			showDamage(out, one(defense), times, hp);
		}
		const rows = tableBody(out, ["仮説", "1回", "合計", "実測から逆算した軽減前の値"]);
		for (const [id, label] of landModes) {
			const row = rows.insertRow();
			add(row, "th", label).scope = "row";
			const calc = value => hit(defense, id, value);
			const one = raw.value ? calc(raw.valueAsNumber)[0] : null;
			add(row, "td", one == null ? "―" : fmt(one));
			add(row, "td", one == null ? "―" : fmt(one * times));
			const cell = add(row, "td");
			if (!observed.value) { cell.textContent = "未入力"; continue; }
			const range = landBasis(calc, observed.valueAsNumber);
			cell.textContent = range ? formatRange(...range) + (one === observed.valueAsNumber ? " 一致" : "") : "該当なし";
		}
		add(out, "small", "逆算範囲は1～10億。被害0は不発や設置解除でも起こり得ます。回数は戦闘不能で打ち切らずに合計します。");
	}
	raw.oninput = ticks.oninput = observed.oninput = mode.onchange = run;
	run();
}
