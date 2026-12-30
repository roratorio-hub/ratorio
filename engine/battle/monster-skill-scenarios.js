import { add, elementNames, fmt, formatRange, link, number } from "./monster-skill-view.js";
import { monsterSpellTables } from "./monster-skill-level-reports.js";
import { lethalRates, quakeCandidates } from "./monster-skill-observation.js";
import { equippedSkillHit } from "./monster-skill-damage.js";

// 使用Lvの根拠がない間は個体の初期値を変更せず、現装備のまま比較する。
function comparison(out, title, headings) {
	const box = add(out, "details", null, "mob-skill-scenarios");
	add(box, "summary", title);
	const table = add(box, "table");
	const head = add(add(table, "thead"), "tr");
	for (const label of headings) add(head, "th", label).scope = "col";
	return add(table, "tbody");
}

export function survival([low, high], hp) {
	if (low >= hp) return "最小でも致死";
	if (high >= hp) return "乱数次第で致死";
	return "残りHP " + fmt(hp - high) + "以上";
}

// 物理と念魔法で参照する防御が異なる。攻撃の種類は未選択のまま両方の目安を出す。
export function showPulseScenarios(out, mob, hp, physical, ghost, rush) {
	const rows = comparison(out, "物理版を仮定した1発の被ダメージ", ["仮のLv", "被ダメージ", "満タンからの結果"]);
	rows.closest("details").open = true;
	for (let level = 1; level <= 5; level++) {
		const range = equippedSkillHit("hell", mob, physical, { rate: level * 100, rush });
		const tr = add(rows, "tr");
		add(tr, "th", "Lv" + level).scope = "row";
		add(tr, "td", formatRange(...range));
		add(tr, "td", survival(range, hp));
	}
	add(out, "small", "物理版はLv×100%の仮説です。" + (rush ? "爆裂を適用中。" : ""));
	const limits = lethalRates(raw => equippedSkillHit("ghostPulse", mob, ghost, { raw }), hp, 1000000000);
	if (limits) add(out, "small", "念魔法版なら軽減前 " + fmt(limits.possible) + " から満タンのHPに届きます。鎧相性・ECのみを仮定。");
}

export function showRateScenarios(out, model, hp, hits, totalAt, skill) {
	const { perLevel, maxLevel, baseRate = 0, proposals, playerReference } = model;
	const limits = lethalRates(totalAt, hp);
	if (limits) {
		const unit = model.divisions || proposals.some(p => p.divisions) ? "分割前" : "1発あたり";
		const high = limits.certain === limits.possible ? "" : limits.certain ? "、最小被弾でも" + fmt(limits.certain) + "%から" : "";
		add(out, "small", "満タンのHP " + fmt(hp) + " に届く倍率の目安（" + unit + "・" + hits
			+ "回命中）　最大被弾で" + fmt(limits.possible) + "%から" + high + "。敵の使用倍率は未確認です。");
	}
	// 距離や無視条件の切替を要する提案は、元の選択欄で操作する。
	const table = monsterSpellTables.get(skill);
	if (!table && !perLevel && (!playerReference || proposals.length < 2 || proposals.some(p => p.ranged != null))) return;
	const title = table ? "使用Lv未確認・日本版の掲載倍率で比較" : perLevel ? "使用Lv未確認・Lv別の試算" : "同名のプレイヤー技で比較（参考）";
	const rows = comparison(out, title,
		["仮の条件", "倍率", hits + "回の合計被ダメージ", "満タンからの結果"]);
	let list = proposals;
	if (table) {
		const text = add(rows.closest("details"), "small", table.note + " この個体の倍率は未確認です。");
		link(text, "掲載表", table.source);
		list = table.rates.map((rate, i) => ({ title: "Lv" + (i + 1), rate }));
	} else if (perLevel) {
		list = Array.from({ length: maxLevel }, (_, i) => ({
			title: "Lv" + (i + 1), rate: baseRate + perLevel * (i + 1),
		}));
	}
	for (const { title, rate } of list) {
		const tr = add(rows, "tr");
		add(tr, "th", title).scope = "row";
		add(tr, "td", fmt(rate) + "%");
		const damage = totalAt(rate);
		add(tr, "td", formatRange(...damage));
		add(tr, "td", survival(damage, hp));
	}
}

// 各段の鎧相性・丸めと4段合計は、倍率を直接入力したときと同じ式で評価する。
export function showTetraLimits(out, hp, damageAt) {
	const rows = comparison(out, "テトラの各段と4段合計がHP " + fmt(hp) + " に届く倍率",
		["被弾", "最大ダメージ時", "最小ダメージ時"]);
	const text = value => value == null ? "—" : fmt(value) + "%";
	const append = (title, rangeAt) => {
		const limits = lethalRates(rangeAt, hp);
		const tr = add(rows, "tr");
		add(tr, "th", title).scope = "row";
		add(tr, "td", text(limits?.possible));
		add(tr, "td", text(limits?.certain));
	};
	append("4段合計", rate => damageAt(rate).total);
	damageAt(1).hits.forEach(({ element }, i) =>
		append((i + 1) + "段目・" + elementNames[element], rate => damageAt(rate).hits[i].range));
	add(rows.closest("details"), "small", "同じ1発倍率で4段を受けた場合の合計と、各段を単独で受けた場合です。満タン開始・途中回復なし。— は60,000%までで届かない条件です。実際の使用倍率は未確認です。");
}

// 約5万を1万単位に丸めたと仮定。観測時の鎧と現在の装備・分散人数を分ける。
export function krakenQuakeTotals(mob, ghost, energyRate, targets = 1) {
	const choices = quakeCandidates((quakeLevel, divisor) => {
		const [min, max] = equippedSkillHit("earthquake", mob, { resist: {}, ghost, energyRate },
			{ quakeLevel, divisor, targets });
		return min < 55000 && max >= 45000;
	});
	return [...new Set(choices.map(c => c.total))].sort((a, b) => a - b);
}

export function showQuakeScenarios(out, totalAt, hp, kraken, values = {}) {
	const rows = comparison(out, "使用Lv未確認・EQの3 Hit合計を比較", ["仮のLv", "3 Hitで等分", "毎Hitに適用", "満タンからの結果（等分／毎Hit）"]);
	for (let level = 1; level <= 10; level++) {
		const row = add(rows, "tr");
		add(row, "th", "Lv" + level).scope = "row";
		const ranges = [1, 3].map(factor => totalAt(500 * (level + 1) * factor));
		for (const range of ranges) add(row, "td", formatRange(...range));
		add(row, "td", ranges.map(range => survival(range, hp)).join("／"));
	}
	if (!kraken) return;
	const body = comparison(out, "クラーケンの約5万×3発に合う条件を比較",
		["報告時の仮定", "3発合計の候補（%）", "現在の条件で3発合計", "仮にLv2なら"]);
	const box = body.closest("details");
	box.open = true;
	const fields = add(box, "div", null, "mob-skill-fields");
	body.closest("table").before(fields);
	const reported = number(fields, "REPORTED_TARGETS", "報告時の仮の分散人数（ホムンクルス・精霊を含む）", values.reportedTargets ?? 1, 1, 100);
	const status = add(fields, "small");
	function recalculate() {
		values.reportedTargets = reported.value;
		body.replaceChildren();
		if (!reported.value || !reported.validity.valid) {
			status.textContent = "1～100の整数を入力してください。";
			return;
		}
		for (const ghost of [false, true]) {
			for (const ec of [0, 6, 12, 18, 24, 30]) {
				const totals = krakenQuakeTotals(kraken, ghost, ec, reported.valueAsNumber);
				if (!totals.length) continue;
				const tr = add(body, "tr");
				add(tr, "th", (ghost ? "念鎧" : "念鎧なし") + "・EC" + ec + "%").scope = "row";
				add(tr, "td", totals.join("・"));
				add(tr, "td", formatRange(totalAt(totals[0])[0], totalAt(totals.at(-1))[1]));
				const matches = [1500, 4500].filter(n => totals.includes(n));
				add(tr, "td", matches.map(n => n === 1500 ? "3等分" : "毎Hit").join("・") || "該当なし");
			}
		}
		status.textContent = body.children.length ? "現在の被弾人数は個別欄で指定します。" : "報告に一致する候補はありません。";
	}
	reported.oninput = recalculate;
	recalculate();
	const note = add(box, "small", "血枝の記録を爆裂なし・1発45,000以上55,000未満と仮定。左2列は報告当時の条件、合計ダメージは現在の装備と分散人数です。保留中のLv2は3等分なら合計1,500%、毎Hitなら4,500%として照合します。");
	link(note, "攻略記録", "https://blog.livedoor.jp/hurantyan495/archives/3233437.html");
}

// 個別の入力値は測定資料やモンスターの初期値に保存しない。
export function quakeCheck({ out, values, targets, rangeAt, select, kraken }) {
	const box = document.createElement("details");
	box.className = "mob-skill-check";
	out.after(box);
	add(box, "summary", "EQの実測からLvと倍率の適用方法を照合");
	const fields = add(box, "div", null, "mob-skill-fields");
	add(fields, "small", "同じ装備・分散人数で受けた1発分を入力。途中で人数やECが変化した被弾は分けてください。");
	const min = number(fields, "MIN", "1発の実測（最小）", values.min ?? "", 1, Number.MAX_SAFE_INTEGER);
	const max = number(fields, "MAX", "最大（任意）", values.max ?? "", 1, Number.MAX_SAFE_INTEGER);
	const results = add(fields, "div", null, "mob-skill-check-result");
	function check() {
		results.replaceChildren();
		values.min = min.value;
		values.max = max.value;
		if (!min.value && !max.value) return;
		const low = min.valueAsNumber;
		const high = max.value ? max.valueAsNumber : low;
		if (!targets.value || !targets.validity.valid || !min.value || !min.validity.valid || !max.validity.valid || high < low) {
			results.textContent = "人数と1発分の被ダメージを確認してください。";
			return;
		}
		const choices = quakeCandidates((level, divisor) => {
			const [a, b] = rangeAt(level, divisor);
			return a <= low && high <= b;
		});
		add(results, "small", choices.length ? "現在の条件に合う候補 " + choices.length + "件。選ぶと3発の合計を試算します。"
			: "該当なし。念鎧・EC・分散人数・爆裂の条件を確認してください。");
		for (const { level, divisor } of choices) {
			const button = add(results, "button", "Lv" + level + (divisor === 1 ? " 毎Hit" : " 3等分"));
			button.type = "button";
			button.onclick = () => select(level, divisor);
		}
	}
	if (kraken) {
		const note = add(fields, "small", "血枝で約5万×3発の記録。鎧・EC・人数が分からないため自動設定しません。");
		link(note, "攻略記録", "https://blog.livedoor.jp/hurantyan495/archives/3233437.html");
		const example = add(fields, "button", "1発50,000を現在の条件で比較");
		example.type = "button";
		example.onclick = () => { min.value = "50000"; max.value = ""; check(); };
	}
	min.oninput = max.oninput = check;
	box.open = !!values.checkOpen;
	box.ontoggle = () => { if (box.isConnected) values.checkOpen = box.open; };
	return check;
}
