import { stoneImmunity, fieldRules, frostExamples, effectDamage, gravitySequence, petrificationSequence, poisonSequence } from "./monster-field-skills.js";
import { drawBlood, drawLand } from "./monster-drain-panel.js";
import { equippedSkillHit } from "./monster-skill-damage.js";
import { add, control, fmt, formatRange, link, number, showDamage } from "./monster-skill-view.js";

const valid = input => !input || !!input.value && input.validity.valid;

function action(parent, text, handler) {
	const button = add(parent, "button", text);
	button.type = "button";
	button.onclick = handler;
}

function showSequence(out, sequence, beforeLabel, lossLabel) {
	add(out, "span", "初回の" + lossLabel);
	add(out, "strong", fmt(sequence[0].damage));
	const last = sequence.at(-1);
	add(out, "small", last.remaining ? sequence.length + "回後の残りHP " + fmt(last.remaining)
		: sequence.length + "回目でHPが0になります", last.remaining ? "is-safe" : "is-danger");
	const table = add(out, "table", null, "mob-skill-hits");
	const header = table.createTHead().insertRow();
	for (const name of ["回", beforeLabel, lossLabel, "残りHP"]) add(header, "th", name);
	const body = table.createTBody();
	for (const [index, tick] of sequence.entries()) {
		const row = body.insertRow();
		add(row, "th", String(index + 1)).scope = "row";
		for (const value of [tick.currentHp, tick.damage, tick.remaining]) add(row, "td", fmt(value));
	}
}

function drawStatusLoss({ model, fields, hp, values, out, defense }) {
	const poison = model.kind === "poisonTicks";
	const max = poison ? 60 : 3;
	const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
	if (poison) {
		add(box, "b", "通常毒のHP減少");
		add(box, "small", "旧資料から毎秒最大HPの1.5%＋3と仮定。持続時間は指定した減少回数で比較します。");
		link(box, "毒の参考値", "https://ro-garm-ginshari.jimdofree.com/銀シャリ学園/2限目-状態異常/毒/");
	} else {
		add(box, "b", "石化成立後のHP減少");
		add(box, "small", "旧資料から5秒ごとに最大HPの1%ずつ、1～3回と仮定。現在の減少量・間隔・回数は未確認です。");
		link(box, "旧資料の石化条件", "https://www5e.biglobe.ne.jp/~takumi_/RO/jyoutai.html");
	}
	const blocked = poison ? defense.poisonResistance >= 100 && "装備の毒状態耐性100%以上" : stoneImmunity(defense);
	if (poison) add(box, "small", "装備の毒状態耐性 " + (defense.poisonResistance ?? 0) +
		"%。毒属性耐性は使いません。100%未満は成功した場合の減少量を表示します。");
	if (!poison) {
		add(box, "small", "装備の石化耐性 " + (defense.stoneResistance ?? 0) +
			"%。100%未満は成立後の減少量を変えません。ステータスやLv差による成功率は未計算です。");
	}
	const current = number(fields, "HP", "現在HP", values.hp ?? hp, 1, hp);
	const ticks = number(fields, "HITS", "減少回数（1～" + max + "）", values.hits ?? (model.poisonLoss ? 1 : ""), 1, max);
	add(fields, "small", "最大HP " + fmt(hp) + "。減少量の端数は切り捨て、下限の25%は切り上げてHP "
		+ fmt(Math.ceil(hp / 4)) + "と仮定します。");
	function run() {
		values.hp = current.value;
		values.hits = ticks.value;
		out.replaceChildren();
		if (blocked) {
			add(out, "span", blocked + (poison ? "で通常毒無効と仮定。HP減少量 " : "で石化無効と仮定。HP減少量 "));
			add(out, "strong", "0");
			return;
		}
		if (model.stoneLoss && !ticks.value && ticks.validity.valid && valid(current)) {
			const start = current.valueAsNumber;
			const sequence = petrificationSequence({ maxHp: hp, currentHp: start, ticks: max });
			add(out, "span", "石化が続いた場合の合計HP減少量（1～3回）");
			add(out, "strong", formatRange(sequence[0].damage, start - sequence.at(-1).remaining));
			for (const [index, tick] of sequence.entries()) {
				add(out, "small", (index + 1) + "回後　累計 " + fmt(start - tick.remaining) + "　残りHP " + fmt(tick.remaining));
			}
			return;
		}
		if (!valid(current) || !valid(ticks)) {
			out.textContent = "現在HPは1～最大HP、減少回数は1～" + max + "の整数を指定してください。";
			return;
		}
		const sequence = (poison ? poisonSequence : petrificationSequence)({ maxHp: hp, currentHp: current.valueAsNumber, ticks: ticks.valueAsNumber });
		showSequence(out, sequence, "減少前HP", "HP減少量");
	}
	if (model.stoneLoss) {
		ticks.placeholder = "1～3回を比較";
		action(box, "1～3回の比較に戻す", () => { current.value = String(hp); ticks.value = ""; run(); });
	}
	current.disabled = ticks.disabled = !!blocked;
	current.oninput = ticks.oninput = run;
	run();
}

function drawGravity({ model, fields, hp, values, out }) {
	const report = model.gravityReport;
	const status = model.statusPercent;
	const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
	if (report) {
		add(box, "b", "攻略報告から試算　" + (report.note ? "HPの約" : "毎秒最大HPの約") + report.percent + "% × " + report.ticks + "回");
		add(box, "small", report.note ?? "敵の残りHPが少ない時の報告。軽減や端数処理は未確認です。");
	} else if (status) {
		add(box, "b", "狂乱が成立した場合の1秒分");
		add(box, "small", "初期値は最大HPの1%です。現在HP基準とも比較できます。敵版の基準・端数・HP下限は未検証です。");
		link(box, "アルフォシオの狂乱の記録", "https://idavollpanda.blog.fc2.com/?no=501");
	} else if (model.flyReport) {
		add(box, "small", "ノーマルのヘルフライ群で毎秒約30%の報告。どの個体の攻撃か、HPの基準や回数は未確認です。");
		link(box, "攻略記録", model.flyReport);
	} else {
		add(box, "small", "この個体の割合と回数は未確認です。回復量は次の被弾前に適用します。");
	}
	const basis = control(fields, "select", "BASIS", "割合の基準");
	basis.add(new Option("最大HP", "max"));
	basis.add(new Option("現在HP", "current"));
	basis.value = values.basis ?? "max";
	const current = number(fields, "HP", "現在HP", values.hp ?? hp, 1, hp);
	const rate = number(fields, "RATE", "1回の割合 (%)", values.rate ?? report?.percent ?? status ?? "", 1, 100);
	const ticks = number(fields, "HITS", status ? "経過秒数" : "被弾回数", values.hits ?? report?.ticks ?? 1, 1, 30);
	const heal = number(fields, "HEAL", "合間の回復量", values.heal ?? 0, 0, hp);
	add(fields, "small", "最大HP " + fmt(hp) + "。HPが0になるか、指定回数に達するまで計算します。");
	function run() {
		Object.assign(values, { hp: current.value, basis: basis.value, rate: rate.value, hits: ticks.value, heal: heal.value });
		out.replaceChildren();
		if (![current, rate, ticks, heal].every(valid)) {
			out.textContent = "現在HPは1～最大HP、割合は1～100%、回数は1～30、回復量は0～最大HPの整数を指定してください。";
			return;
		}
		const sequence = gravitySequence({
			maxHp: hp, currentHp: current.valueAsNumber, ticks: ticks.valueAsNumber,
			basis: basis.value, rate: rate.valueAsNumber, recovery: heal.valueAsNumber,
		});
		showSequence(out, sequence, status ? "減少前HP" : "被弾前HP", status ? "HP減少量" : "被ダメージ");
	}
	if (report || status) action(box, status ? "毎秒1%の条件に戻す" : "報告の条件に戻す", () => {
		basis.value = "max";
		rate.value = String(report?.percent ?? status);
		ticks.value = String(report?.ticks ?? 1);
		current.value = String(hp);
		heal.value = "0";
		run();
	});
	if (model.flyReport) action(box, "30%を試す", () => { rate.value = "30"; run(); });
	basis.onchange = run;
	for (const field of [current, rate, ticks, heal]) field.oninput = run;
	run();
}

function drawTrap({ model, fields, mob, hp, values, defense, trial, out }) {
	const { kind, seedReport } = model;
	const mine = kind === "landMine" || kind === "claymore";
	const dispersed = kind === "claymore" || kind === "reverberation";
	const level = mine ? control(fields, "select", "LEVEL", "仮の罠Lv") : null;
	if (level) {
		level.add(new Option("選択してください", ""));
		for (let i = 1; i <= 5; i++) level.add(new Option("Lv" + i, String(i)));
		level.value = values.level ?? "";
		add(fields, "small", "敵Lv " + mob.level + "・Dex " + mob.dex + "・Int " + mob.int + "（仮の幅 ±10%）");
	}
	const raw = mine ? null : number(fields, "RAW", dispersed ? "分散前の1個分" : "軽減前の1発分", values.amount ?? "", 1, 10000000000);
	const players = dispersed ? number(fields, "PLAYERS", "分散人数", values.players ?? 1, 1, 100) : null;
	const hits = kind === "reverberation" ? number(fields, "HITS", "踏んだ個数", values.hits ?? 1, 1, 100) : null;
	const lines = ["鎧相性 " + fmt(defense.armorRate) + "%"];
	if (kind === "seedTrap") lines.push(defense.magicImmune ? "黄金蟲カードで無効" : "EC " + fmt(defense.energyRate) + "%");
	if (kind === "frostField") lines.push("水属性耐性 " + fmt(defense.resist.element) + "%");
	add(fields, "small", lines.join(" ・ "), "mob-skill-defense");
	if (kind === "frostField") {
		const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
		link(box, "リゲル★4戦の被弾報告", frostExamples[0].source);
		add(box, "small", "別の戦闘条件での参考値です。念鎧・水耐性のみで逆算しても一致しないため、発動元や倍率は未確定です。");
		for (const { role, element, observed, raw: value } of frostExamples) {
			const row = add(box, "div");
			add(row, "small", role + "・水耐性" + element + "%で約" + fmt(observed) + " ");
			action(row, "軽減前" + fmt(value) + "を試す", () => { raw.value = String(value); run(); });
		}
	}
	if (seedReport) {
		const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
		add(box, "small", "★4の支援役で念鎧時に約25万の報告。発動元とECの有無が不明なため、念鎧だけで軽減した場合の例です。");
		link(box, "被弾報告", seedReport);
		action(box, "軽減前100万を試す", () => { raw.value = "1000000"; run(); });
	}
	function run() {
		if (raw) values.amount = raw.value;
		if (level) values.level = level.value;
		if (players) values.players = players.value;
		if (hits) values.hits = hits.value;
		out.replaceChildren();
		if (kind === "frostField" && model.damageCases && !raw.value && raw.validity.valid) {
			const examples = d => model.damageCases.map(({ options }) => equippedSkillHit(kind, mob, d, options)[0]);
			const bounds = d => [Math.min(...examples(d)), Math.max(...examples(d))];
			trial.update(bounds);
			showDamage(out, bounds(defense), 1, hp);
			examples(defense).forEach((damage, i) => {
				add(out, "div", model.damageCases[i].role + "の例を今の装備で受ける場合　" + fmt(damage));
			});
			return;
		}
		if (![level, raw, players, hits].every(valid)) {
			trial.update(null);
			if (defense.magicImmune && kind === "seedTrap") {
				showDamage(out, [0, 0], 1, hp);
				trial.update(() => [0, 0]);
				return;
			}
			out.textContent = !valid(level) ? "比較する罠のLvを選択してください。"
				: !valid(raw) ? "軽減前の値を1～100億の整数で入力してください。" : "人数と個数は1～100の整数で指定してください。";
			return;
		}
		const options = { level: Number(level?.value), raw: raw?.valueAsNumber, divisor: players?.valueAsNumber ?? 1 };
		const count = hits?.valueAsNumber ?? 1;
		const hit = d => equippedSkillHit(kind, mob, d, options);
		trial.update(d => hit(d).map(value => value * count));
		showDamage(out, hit(defense), count, hp);
	}
	if (level) level.onchange = run;
	for (const field of [raw, players, hits]) if (field) field.oninput = run;
	run();
}

function drawAfterEffect({ fields, model, values, hp, out, defense }) {
	const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
	add(box, "b", model.label);
	add(box, "small", model.note);
	link(box, "効果の資料", model.source);
	link(box, " 比較資料", model.otherSource);
	if (model.bleeding) {
		add(box, "small", "装備の出血耐性 " + (defense.bleedingResistance ?? 0) +
			"%。100%以上なら出血を防ぐと仮定。100%未満は出血した場合の減少量です。他の状態異常は対象外です。");
	}
	const ticks = number(fields, "HITS", "減少回数（1効果ごと）", values.ticks ?? 1, 1, 100);
	function run() {
		values.ticks = ticks.value;
		out.replaceChildren();
		if (!valid(ticks)) {
			out.textContent = "減少回数は1～100の整数で指定してください。";
			return;
		}
		add(out, "small", "各行を独立に試算。成功率・回復・途中解除は含みません。");
		const table = add(out, "table", null, "mob-skill-hits");
		const head = table.createTHead().insertRow();
		for (const text of ["仮の条件", "1回分", "合計", "満タンからの残りHP"]) add(head, "th", text);
		const rows = table.createTBody();
		for (const effect of model.effects) {
			const row = rows.insertRow();
			const [min, max] = effectDamage(effect, hp, defense);
			const lo = min * ticks.valueAsNumber, hi = max * ticks.valueAsNumber;
			add(row, "th", effect.name).scope = "row";
			add(row, "td", formatRange(min, max));
			add(add(row, "td"), "strong", formatRange(lo, hi));
			add(row, "td", formatRange(Math.max(0, hp - hi), Math.max(0, hp - lo)), hi >= hp ? "is-danger" : "");
		}
	}
	ticks.oninput = run;
	run();
}

export function drawFieldSkill(context) {
	const { kind } = context.model;
	if (!fieldRules[kind]) return false;
	if (kind === "wideBlood") drawBlood(context);
	else if (kind === "evilLand") drawLand(context);
	else if (kind === "afterEffect") drawAfterEffect(context);
	else if (kind === "gravity") drawGravity(context);
	else if (kind === "petrification" || kind === "poisonTicks") drawStatusLoss(context);
	else drawTrap(context);
	return true;
}
