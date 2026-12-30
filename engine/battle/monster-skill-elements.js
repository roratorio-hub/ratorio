import { add, control, elementNames, formatRange } from "./monster-skill-view.js";
import { commonRates, matchingRates, matchingLevels } from "./monster-skill-observation.js";

const elements = elementNames.map((_, i) => i);

// 変更するのは試算用の属性IDだけ。装備やカードの効果、保存値には書き込まない。
export function elementTrial(fields, out, model, values, equipped, defenseAt, redraw, controls) {
	const { kind, element } = model;
	const attack = values.attack ?? element;
	const armor = values.armor ?? equipped;
	const defense = defenseAt(attack, armor);
	const allowAttack = ["spell", "melee", "ranged", "element", "hell", "judgement", "spiral", "jack", "ghostPulse", "evilLand"].includes(kind);
	const allowArmor = model.armor !== false && !["hell", "judgement", "spiral"].includes(kind);
	if (kind === "reflect" || (!allowAttack && !allowArmor)) return { defense, attack, update() {} };
	const axes = [];
	if (allowAttack) axes.push(["攻撃属性", "attack"]);
	if (allowArmor) axes.push(["鎧属性", "armor"]);
	const details = add(fields, "details", null, "mob-skill-elements");
	const title = [
		allowAttack ? "攻撃 " + (elementNames[attack] ?? "属性なし") : null,
		allowArmor ? "鎧 " + elementNames[armor] : null,
	].filter(Boolean).join(" ／ ");
	const changed = values.armor != null || values.attack != null;
	add(details, "summary", (changed ? "仮指定中　" : "属性を比較　") + title, changed ? "mob-skill-caution" : "");
	const menu = add(details, "div", null, "mob-skill-fields");
	if (model.chooseElement) {
		const names = Array.isArray(model.chooseElement) ? model.chooseElement.map(i => elementNames[i]).join("・") : null;
		add(menu, "small", names ? "攻撃属性の候補 " + names : "攻撃属性は仮指定です。");
	}
	for (const [label, key] of axes) {
		const sel = controls?.[key] ?? control(menu, "select", key.toUpperCase(), label);
		const original = (key === "armor" ? "装備" : "初期値") + "（" + elementNames[key === "armor" ? equipped : element] + "）";
		if (controls && key === "attack") {
			sel.value = String(attack);
		} else {
			sel.add(new Option(original, ""));
			for (const id of elements) sel.add(new Option(elementNames[id], String(id)));
			sel.value = values[key] ?? "";
		}
		sel.onchange = () => {
			values[key] = sel.value ? Number(sel.value) : undefined;
			values.elementsOpen = details.open;
			redraw();
		};
	}
	if (changed) {
		const reset = add(menu, "button", "属性指定を解除");
		reset.type = "button";
		reset.onclick = () => {
			delete values.attack;
			delete values.armor;
			redraw();
		};
	}
	add(menu, "small", "属性だけを変更します。装備の耐性・セット効果はそのままです。");
	let axis = values.axis ?? axes[0][1];
	if (axes.length > 1) {
		const selector = control(menu, "select", "AXIS", "比較する項目");
		for (const [label, key] of axes) selector.add(new Option(label, key));
		selector.value = axis;
		selector.onchange = () => { axis = values.axis = selector.value; render(); };
	}
	const table = document.createElement("table");
	table.className = "mob-skill-hits mob-skill-comparison";
	table.hidden = true;
	// 入力中に倍率欄や結果が10行分移動しないよう、結果の下に表示する。
	const reference = document.createElement("div");
	reference.className = "mob-skill-reference";
	out.after(reference, table);
	const cache = new Map();
	let calculate, observedAt;
	function render() {
		reference.replaceChildren();
		table.replaceChildren();
		table.hidden = true;
		if (!details.open || !calculate) return;
		table.hidden = false;
		const min = Number(values.min), max = values.max ? Number(values.max) : min;
		const measured = observedAt && values.min && Number.isSafeInteger(min) && Number.isSafeInteger(max) && min >= 0 && max >= min;
		const attackAxis = axis === "attack";
		const history = values.observations ?? [];
		const saved = history.at(-1);
		const compare = attackAxis && saved;
		const rates = [];
		const head = table.createTHead().insertRow();
		const columns = [attackAxis ? "攻撃" : "鎧", "被ダメージ合計"];
		if (measured) columns.push(compare ? "共通倍率" : "倍率候補");
		for (const title of columns) add(head, "th", title).scope = "col";
		const body = table.createTBody();
		for (const id of elements) {
			const key = axis + id;
			if (!cache.has(key)) cache.set(key, attackAxis ? defenseAt(id, armor) : defenseAt(attack, id));
			const d = cache.get(key);
			const result = calculate(d);
			const row = body.insertRow();
			if (id === (attackAxis ? attack : armor)) row.className = "is-selected";
			const label = add(row, "th");
			label.scope = "row";
			const select = add(label, "button", elementNames[id]);
			select.type = "button";
			select.setAttribute("aria-label", (attackAxis ? "攻撃" : "鎧") + "を" + elementNames[id] + "属性に変更");
			select.onclick = () => {
				values[axis] = id;
				values.elementsOpen = true;
				redraw();
			};
			const unavailable = kind === "corrupt" && d.armorElement !== model.element;
			add(row, "td", result ? formatRange(...result) + (unavailable ? "（仮）" : "") : unavailable ? "未確認" : "未入力");
			if (measured) {
				if (unavailable) { add(row, "td", "―"); continue; }
				const current = matchingRates(rate => observedAt(d, rate), min, max);
				const interval = compare ? commonRates(saved.rates[id], current) : current;
				rates[id] = interval;
				const rate = Number(values.customRate);
				const valid = Number.isInteger(rate) && rate > 0 && rate <= 60000;
				const fits = interval && rate >= interval[0] && rate <= interval[1];
				const cell = add(row, "td", interval ? formatRange(...interval) + "%" : "該当なし");
				if (interval && model.perLevel) {
					const levels = matchingLevels(model, interval);
					add(cell, "small", levels ? "仮Lv" + formatRange(...levels) : "仮Lv式に該当なし");
				}
				if (valid) {
					cell.append(fits ? " ○" : " ×");
					cell.className = fits ? "is-safe" : "is-danger";
				}
			}
		}
		// 入力時の装備で求めた共通区間を保持する。装備を変更しても過去の測定条件は変えない。
		const action = (label, handler) => {
			const button = add(reference, "button", label);
			button.type = "button";
			button.onclick = handler;
		};
		if (saved) {
			for (const [i, entry] of history.entries()) add(reference, "small", "比較元" + (i + 1) + "　" + entry.title);
			if (history.length > 1) action("直前の追加を取り消す", () => { history.pop(); render(); });
			action("比較元を解除", () => { delete values.observations; render(); });
			if (!attackAxis) add(reference, "small", "攻撃属性の比較に戻すと共通倍率を表示します。");
			else if (!measured) add(reference, "small", "鎧や装備を変更して、同じ敵・スキルの別の実測を入力してください。");
		}
		const intervals = measured ? rates : saved?.rates;
		const candidates = elements.filter(id => intervals?.[id]);
		if (attackAxis && measured && candidates.length) {
			action(saved ? "この実測も比較元に追加" : "この実測を比較元にする", () => {
				history.push({ title: elementNames[armor] + "鎧・" + values.partLabel + " " + formatRange(min, max), rates });
				values.observations = history;
				values.min = values.max = "";
				values.checkOpen = values.elementsOpen = true;
				redraw();
			});
			if (!saved) add(reference, "small", "装備を変えて、複数の実測に合う攻撃属性と倍率を探せます。");
		}
		// 現装備での予測だけを再計算。候補の中間を勝手に初期値にしない。
		if (attackAxis && observedAt && candidates.length === 1 && (measured || (!values.min && !values.max))) {
			const id = candidates[0];
			const [low, high] = intervals[id];
			if (low !== 1 || high !== 60000) {
				const d = cache.get("attack" + id);
				const amount = formatRange(observedAt(d, low)[0], observedAt(d, high)[1]);
				const estimate = elementNames[id] + "属性 " + formatRange(low, high) + "%";
				add(reference, "small", "残った候補　" + estimate + " ／ 現在の試算条件で" + values.partLabel + " " + amount);
				if (low === high) action("この候補で試算", () => {
					values.attack = id;
					values.customRate = String(low);
					values.choiceIndex = 0;
					values.elementsOpen = true;
					redraw();
				});
			}
		}
		if (measured) {
			const caption = table.createCaption();
			const scope = history.length > 1 ? (history.length + 1) + "件すべて" : "両方";
			caption.textContent = (compare ? scope + "に合う属性 " + candidates.length + "種" : "実測欄と同じ単位で照合")
				+ (Number.isInteger(+values.customRate) && values.customRate > 0 && values.customRate <= 60000 ? "（○は入力倍率が範囲内）" : "");
		}
	}
	details.open = !!values.elementsOpen;
	details.ontoggle = () => {
		if (!details.isConnected) return;
		values.elementsOpen = details.open;
		render();
	};
	return {
		defense, attack,
		update(damage, observed) {
			calculate = damage;
			observedAt = observed;
			render();
		},
	};
}
