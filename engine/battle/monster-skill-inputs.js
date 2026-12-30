import { fireWallContacts, fireWallSource, spellRateBounds } from "./monster-spell-ranges.js";
import { acidRate } from "./monster-physical-skills.js";
import { drawFieldSkill } from "./monster-field-panel.js";
import { maxPainDamage, maxPainSafeDamage } from "./incoming-defense.js";
import { ELM_ID_UNDEAD, ELM_ID_FIRE, ELM_ID_POISON, ELM_ID_VANITY } from "../const/EnumElmId.js";
import { corruptPhysicalHit, corruptPhysicalTrial, corruptAttackTrial, corruptPreview, equippedRules, defenseRule, equippedSkillHit, tetraDamage } from "./monster-skill-damage.js";
import { showRateScenarios, showTetraLimits, survival } from "./monster-skill-scenarios.js";
import { matchingRates, matchingLevels } from "./monster-skill-observation.js";
import { add, fmt, link, control, number, describeDefense, elementNames, formatRange, showDamage, totalForHits } from "./monster-skill-view.js";

function describeConditions(note, skill, model) {
	const { kind, source, report, divisions, hits } = model;
	if (report) {
		add(note, "span", "公式の使用欄に記載なし。", "mob-skill-caution");
		link(note, "この個体の使用報告", report);
		note.append(" ");
	}
	if (!model.flatHard) note.append(equippedRules[kind].note);
	if (model.note) note.append(" " + model.note);
	if ((model.maxHits || hits) && model.variableHits) note.append(" 最大" + (model.maxHits ?? hits) + "発で命中数を変更できます。");
	if (divisions && !model.chooseKind) note.append(" 軽減後の合計を" + divisions + "分割表示すると仮定。端数処理は未確認。");
	if (skill === "ウォーターボール" && model.levelReport?.database) {
		note.append(" 1発あたりの試算です。命中数が分かる場合は変更してください。同名のプレイヤー技の値は比較用です。");
	} else if (model.playerReference && model.levelReport) {
		note.append(" 同名のプレイヤー技の倍率を仮定。敵固有の補正は未確認です。");
	} else if (model.playerReference && model.initial) {
		note.append(" 初期倍率は被弾報告から推定。同名のプレイヤー技は比較用です。");
	} else if (model.playerReference) note.append(" 同名のプレイヤー技の値は比較用です。敵の使用Lv・倍率は未確認。");
	if (kind === "element" && model.perLevel === 100) note.append(" 仮のLv × 100%。");
	if (skill === "パルスストライク" && model.variant) {
		note.append(model.levelReport?.database ? " 掲載された技のIDから物理版と仮定。念魔法版は軽減前の1発分を指定します。"
			: model.rateCases ? " 初期の物理版は他個体の報告に基づく仮定です。" : " 初期の攻撃種別は個体別の報告から推定。");
	}
	if (source && !model.initial) link(note, "参考資料", source);
	if (model.defenseSource) link(note, "耐性別の実測", model.defenseSource);
	if (kind === "tetra") link(note, "フォグの検証", "https://siarodiary.blog.fc2.com/blog-entry-887.html");
}

function levelOptions(select, max, perLevel, baseRate = 0) {
	select.add(new Option("選択", ""));
	for (let i = 1; i <= max; i++) select.add(new Option("Lv" + i + "（" + fmt(baseRate + i * perLevel) + "%）", String(i)));
}

function drawSelfDestruct({ fields, out, defense, mob, hp, values, trial, model }) {
	const input = number(fields, "ENEMY_HP", "自爆時の敵HP", values.enemyHp ?? "", 1, mob.hp);
	const full = add(fields, "button", "敵HP満タンで比較");
	full.type = "button";
	add(fields, "small", "敵の最大HP " + fmt(mob.hp) + "。発動時の残りHPは未確認です。");
	if (model.trigger) {
		const { below, limit, source } = model.trigger;
		const compare = add(fields, "button", "掲載条件の上限で比較（HP " + fmt(limit) + "）");
		compare.type = "button";
		compare.onclick = () => { input.value = String(limit); run(); };
		const info = add(fields, "small", "攻撃中に敵HPが" + below + "%未満になると自爆するという掲載条件での試算です。詠唱中のHP変化は含みません。");
		link(info, "掲載条件・未実測", source);
	}
	describeDefense(fields, "selfDestruct", defense);
	function run() {
		values.enemyHp = input.value;
		out.replaceChildren();
		if (!input.value && input.validity.valid && model.trigger && model.damageCases) {
			const bounds = d => model.damageCases.map(({ options }) => equippedSkillHit("selfDestruct", mob, d, options)[0]);
			trial.update(bounds);
			showDamage(out, bounds(defense), 1, hp);
			add(out, "small", "発動条件内の敵残HP 1 ～ " + fmt(model.trigger.limit) + " で比較。実際の残HPを入力すると固定します。");
			return;
		}
		if (!input.value || !input.validity.valid) {
			trial.update(null);
			out.textContent = "自爆時の敵HPを1～" + fmt(mob.hp) + "の整数で入力してください。";
			return;
		}
		const hit = d => equippedSkillHit("selfDestruct", mob, d, { enemyHp: input.valueAsNumber });
		trial.update(hit);
		showDamage(out, hit(defense), 1, hp);
		if (model.fireHalfReport && defense.armorElement === ELM_ID_FIRE) {
			const alternative = Math.floor(input.valueAsNumber / 2);
			const info = add(out, "small", "この個体には火鎧で半減との記録もあります。半減の場合は "
				+ fmt(alternative) + "。正確な軽減率は未確認です。", "mob-skill-caution");
			link(info, "攻略記録", model.fireHalfReport);
		}
	}
	full.onclick = () => { input.value = String(mob.hp); run(); };
	input.oninput = run;
	run();
}

function drawDarkBreath({ model, fields, out, defense, hp, values, trial }) {
	const current = number(fields, "HP", "現在HP", values.hp ?? hp, 1, hp);
	const level = control(fields, "select", "LEVEL", "仮のLv");
	levelOptions(level, model.maxLevel ?? 5, 10);
	if (model.rateCases) level.options[0].text = "他個体の割合を比較";
	level.value = values.level ?? "";
	describeDefense(fields, "darkBreath", defense);
	const observed = number(fields, "HP_LOSS", "実測したHP減少量（任意）", values.loss ?? "", 0, hp);
	observed.oninput = () => { values.loss = observed.value; run(); };
	function run() {
		values.hp = current.value;
		values.level = level.value;
		out.replaceChildren();
		trial.update(null);
		if (!current.value || !current.validity.valid) {
			out.textContent = "現在HPを1～" + fmt(hp) + "の整数で入力してください。";
			return;
		}
		const currentHp = current.valueAsNumber;
		const at = (d, lv) => equippedSkillHit("darkBreath", {}, d, { currentHp, level: lv })[0];
		if (observed.value || observed.validity.badInput) {
			const levels = Array.from({ length: model.maxLevel ?? 5 }, (_, i) => i + 1);
			const matches = levels.filter(lv => at(defense, lv) === observed.valueAsNumber);
			const message = !observed.validity.valid || observed.valueAsNumber > currentHp ? "実測値は被弾直前のHP以下の整数で入力してください。"
				: defense.armorRate <= 0 ? "無効になる鎧では割合を絞り込めません。"
				: matches.length ? "実測と一致する割合 " + matches.map(lv => lv * 10 + "%").join("・")
				: "該当なし。現在HPや同時被弾、他の軽減を確認してください。";
			add(out, "small", message);
		}
		if (!level.value && model.rateCases) {
			const range = d => {
				const amounts = model.rateCases.map(c => at(d, c.level));
				return [Math.min(...amounts), Math.max(...amounts)];
			};
			trial.update(range);
			showDamage(out, range(defense), 1, hp, { currentHp });
			const table = add(out, "table", null, "mob-skill-element-cases");
			const head = add(add(table, "thead"), "tr");
			for (const text of ["現在HPの割合", "被害", "残りHP", "比較元"]) add(head, "th", text).scope = "col";
			const body = add(table, "tbody");
			for (const c of model.rateCases) {
				const row = add(body, "tr");
				const button = add(add(row, "th"), "button", c.rate + "%");
				button.type = "button";
				button.onclick = () => { level.value = String(c.level); run(); };
				const amount = at(defense, c.level);
				add(row, "td", fmt(amount));
				add(row, "td", fmt(currentHp - amount));
				const refs = add(row, "td");
				for (const r of c.reports) link(add(refs, "div"), r.name, r.source);
			}
			return;
		}
		if (!level.value && defense.armorRate > 0) {
			add(out, "small", "仮のLvを選択してください。");
			return;
		}
		const options = { currentHp: current.valueAsNumber, level: Number(level.value) };
		const hit = d => level.value || d.armorRate <= 0 ? equippedSkillHit("darkBreath", {}, d, options) : null;
		trial.update(hit);
		showDamage(out, hit(defense), 1, hp, options);
	}
	current.oninput = level.onchange = run;
	run();
}

function rateControl(fields, model, values, run, range) {
	const { proposals, divisions, perLevel, maxLevel, playerReference, baseRate = 0 } = model;
	const useList = playerReference || proposals.length > 4;
	const label = model.kind === "corrupt" ? "不死鎧での最大HP比 (%)"
		: divisions || proposals.some(p => p.divisions) ? "合計倍率 (%)" : "1発の倍率 (%)";
	const rate = number(fields, "RATE", label, values.customRate ?? "", 1, 60000);
	rate.placeholder = "未確認";
	let choice;
	const apply = (value, proposal) => {
		if (range && proposal?.ranged != null) {
			range.value = proposal.ranged ? "ranged" : "melee";
			values.ranged = proposal.ranged;
		}
		values.customRate = rate.value = String(value);
		run();
	};
	if (perLevel || useList) {
		choice = control(fields, "select", "LEVEL", perLevel ? "仮のLv" : playerReference ? "同名技の参考値" : "比較候補");
		if (perLevel) levelOptions(choice, maxLevel, perLevel, baseRate);
		else {
			choice.add(new Option("比較用に選択", ""));
			for (const { rate, title } of proposals) choice.add(new Option(title + " " + fmt(rate) + "%", String(rate)));
		}
		choice.selectedIndex = values.choiceIndex ?? 0;
		choice.onchange = () => {
			values.choiceIndex = choice.selectedIndex;
			apply(choice.value && perLevel ? baseRate + Number(choice.value) * perLevel : choice.value,
				proposals[choice.selectedIndex - 1]);
		};
		rate.oninput = () => { values.choiceIndex = choice.selectedIndex = 0; values.customRate = rate.value; run(); };
	} else {
		rate.oninput = () => { values.customRate = rate.value; run(); };
	}
	if (!useList && proposals.length && (!model.initial || proposals.length > 1)) {
		const list = add(fields, "div", null, "mob-skill-proposals");
		for (const proposal of proposals) {
			const { title, rate: value, source } = proposal;
			const row = add(list, "div");
			const button = add(row, "button", fmt(value) + "% を試す");
			button.type = "button";
			button.onclick = () => {
				if (choice) values.choiceIndex = choice.selectedIndex = 0;
				apply(value, proposal);
			};
			if (source) link(row, title, source);
			else add(row, "span", title);
		}
	}
	return { rate, choice };
}

function showTetra(out, mob, defense, options, hp) {
	const { hits, total } = tetraDamage(mob, defense, options);
	showDamage(out, total, 1, hp, { total: true });
	const table = add(out, "table", null, "mob-skill-hits");
	const head = table.createTHead().insertRow();
	for (const text of ["順番", "鎧相性", "最小", "最大"]) add(head, "th", text).scope = "col";
	const body = table.createTBody();
	hits.forEach(({ element, armorRate, range }, i) => {
		const row = body.insertRow();
		add(row, "th", (i + 1) + " " + elementNames[element]).scope = "row";
		add(row, "td", armorRate + "%");
		for (const value of range) add(row, "td", fmt(value));
	});
}

function observationControl(out, model, values, rangeAt, rate, choice, run) {
	const details = document.createElement("details");
	details.className = "mob-skill-check";
	out.after(details);
	add(details, "summary", "実測値から倍率を絞り込む");
	const body = add(details, "div", null, "mob-skill-fields");
	const part = control(body, "select", "PART", "実測の単位");
	if (model.kind === "tetra") {
		["1発目 無", "2発目 地", "3発目 水", "4発目 火", "4発合計"].forEach((s, i) => part.add(new Option(s, String(i))));
	} else if (model.divisions) {
		part.add(new Option(model.divisions + "分割合計", "total"));
		part.add(new Option("分割表示の1回", "single"));
	} else if (model.proposals.some(p => p.divisions)) {
		part.add(new Option("分割前の合計", "total"));
	} else part.add(new Option("1発分", "single"));
	part.value = values.part ?? part.value;
	const min = number(body, "MIN", "実測値（最小）", values.min ?? "", 0, Number.MAX_SAFE_INTEGER);
	const max = number(body, "MAX", "最大（任意）", values.max ?? "", 0, Number.MAX_SAFE_INTEGER);
	const report = add(body, "small", null, "mob-skill-check-result");
	report.setAttribute("aria-live", "polite");
	details.open = !!values.checkOpen;
	details.ontoggle = () => { if (details.isConnected) values.checkOpen = details.open; };
	function compare() {
		values.part = part.value;
		values.partLabel = part.selectedOptions[0].text;
		values.min = min.value;
		values.max = max.value;
		if (!min.value || !min.validity.valid || !max.validity.valid || (max.value && max.valueAsNumber < min.valueAsNumber)) {
			report.textContent = "同じ条件での被ダメージを整数で入力。無効は0、回避や不発は除きます。";
			return;
		}
		const lowHit = min.valueAsNumber;
		const highHit = max.value ? max.valueAsNumber : lowHit;
		if (model.distanceEstimate || model.compareRange) {
			// 同じ倍率でも遠距離耐性によって被弾値が変わる。両方を近接の式で逆算しない。
			const ranges = values.ranged == null ? [false, true] : [values.ranged];
			const labels = [], matches = [];
			for (const ranged of ranges) {
				const bounds = matchingRates(candidate => rangeAt(candidate, part.value, ranged), lowHit, highHit);
				const label = ranged ? "遠距離" : "近距離";
				labels.push(label + (bounds ? " " + formatRange(...bounds) + "%" : " 該当なし"));
				if (!bounds) continue;
				for (const c of model.compareRange ? model.rateCases : model.proposals) {
					if (c.ranged === ranged && bounds[0] <= c.rate && c.rate <= bounds[1]) {
						matches.push((c.title ?? label) + " " + c.rate + "%");
					}
				}
			}
			report.textContent = labels.join(" ／ ") + "　" + (matches.length
				? "実測に合う距離の仮定 " + matches.join("、") : "距離別の候補に一致なし");
			return;
		}
		const interval = matchingRates(candidate => rangeAt(candidate, part.value), lowHit, highHit);
		if (!interval) {
			report.textContent = "現在の条件では実測に合う整数倍率がありません。命中数・耐性・支援も確認してください。";
			return;
		}
		const [low, high] = interval;
		report.textContent = low === 1 && high === 60000 ? "この実測だけでは倍率を絞れません。" : "実測を含む仮倍率 " + formatRange(low, high) + "%";
		if (model.perLevel && (low > 1 || high < 60000)) {
			const levels = matchingLevels(model, interval);
			if (!levels) report.append("　仮のLv式には該当なし");
			else if (levels[0] === 1 && levels[1] === model.maxLevel) report.append("　仮の全Lvが該当");
			else {
				report.append("　仮Lv" + formatRange(...levels) + "が該当 ");
				for (const level of new Set(levels)) {
					const button = add(report, "button", "Lv" + level + "で試算");
					button.type = "button";
					button.onclick = () => {
						choice.value = String(level);
						choice.dispatchEvent(new Event("change"));
					};
				}
			}
		}
		if (model.rateCases && !model.bonusPerLevel && !(model.levelTable && model.perLevel)) {
			const matches = model.rateCases.filter(c => c.rate >= low && c.rate <= high);
			if (model.levelTable) report.append(matches.length ? "　同名技の表で一致 " + matches.map(c => "Lv" + c.level + "（" + c.rate + "%）").join("・") : "　同名技のLv表に一致なし");
			else if (model.playerTableTrial) report.append(matches.length ? "　同名技の仮定で一致 " + matches.map(c => c.rate + "%").join("・") : "　同名技の仮定に一致なし");
			else report.append(matches.length ? "　他個体の候補で一致する倍率 " + matches.map(c => c.rate + "%").join("・")
				: "　他個体の候補に一致なし。上記の逆算は候補外の倍率も含みます。");
		}
		if (rate.value && rate.validity.valid) {
			const fits = rate.valueAsNumber >= low && rate.valueAsNumber <= high;
			report.append(fits ? "（入力倍率は範囲内）" : "（入力倍率は範囲外）");
		}
	}
	min.oninput = max.oninput = part.onchange = run;
	return compare;
}

function drawMaxPain({ fields, out, defense, hp, values, trial, dealtRange, dealtAverage, painActive, forcedPain }) {
	if (forcedPain) add(fields, "small", "敵強化で指定中。この個体が使用するかは未確認です。", "mob-skill-caution");
	const amount = number(fields, "DEALT", "与ダメージ（1回）", values.amount ?? "", 1, Number.MAX_SAFE_INTEGER);
	amount.placeholder = "現在の攻撃を使用";
	const stage = control(fields, "select", "STAGE", "与ダメージの条件");
	stage.add(new Option("発動前（半減して計算）", "before"));
	stage.add(new Option("発動中（半減済み）", "active"));
	const reset = add(fields, "button", "現在の攻撃に戻す");
	reset.type = "button";
	const summary = add(fields, "small");
	describeDefense(fields, "maxPain", defense);
	function run() {
		out.replaceChildren();
		trial.update(null);
		values.amount = amount.value;
		const manual = !!amount.value;
		const reduced = manual ? !!values.reduced : painActive;
		stage.disabled = reset.disabled = !manual;
		stage.value = reduced ? "active" : "before";
		const dealt = manual ? [amount.valueAsNumber, amount.valueAsNumber] : dealtRange;
		if (!amount.validity.valid || dealt?.length !== 2 || !dealt.every(n => Number.isFinite(n) && n >= 0)) {
			summary.textContent = "";
			out.textContent = "与ダメージを正の整数で入力してください。";
			return;
		}
		const basis = reduced ? dealt : dealt.map(n => Math.floor(n / 2));
		summary.textContent = (manual ? "手入力 " : "現在の攻撃 ") + formatRange(...dealt)
			+ (reduced ? "（半減済み）" : " → 半減後 " + formatRange(...basis));
		const hit = d => equippedSkillHit("maxPain", {}, d, { dealt, alreadyReduced: reduced });
		trial.update(hit);
		showDamage(out, hit(defense), 1, hp);
		if (!manual && Number.isFinite(dealtAverage)) {
			add(out, "small", "平均与ダメージからの反射 " + fmt(maxPainDamage(dealtAverage, defense, reduced)));
		}
		const safe = maxPainSafeDamage(hp, defense, reduced);
		if (safe === Infinity) add(out, "small", "現在の条件では反射を無効化");
		else if (safe != null) add(out, "small", "満タンから反射1回に耐えられる" + (reduced ? "発動中" : "発動前")
			+ "の与ダメージは " + fmt(safe) + " まで");
	}
	amount.oninput = run;
	stage.onchange = () => { values.reduced = stage.value === "active"; run(); };
	reset.onclick = () => { amount.value = ""; delete values.reduced; run(); };
	run();
}

function drawSpecial({ model, fields, out, defense, hp, values, trial, mob }) {
	const amount = number(fields, "RAW", "軽減前の1発分", values.amount ?? "", 1, Number.MAX_SAFE_INTEGER);
	const hits = model.rawInput ? null : number(fields, "HITS", "命中数", values.hits ?? 1, 1, 5);
	const rule = defenseRule(model);
	describeDefense(fields, model.kind, defense, rule.ranged, trial.attack, rule);
	function run() {
		out.replaceChildren();
		trial.update(null);
		values.amount = amount.value;
		if (hits) values.hits = hits.value;
		if (!amount.validity.valid || !amount.value || (hits && (!hits.value || !hits.validity.valid))) {
			out.textContent = hits ? "軽減前のダメージと命中数を指定してください。" : "軽減前の1発分を入力してください。";
			return;
		}
		const times = hits?.valueAsNumber ?? model.hits ?? 1;
		const hit = d => equippedSkillHit(model.kind, mob, d, { raw: amount.valueAsNumber, rule });
		trial.update(d => hit(d).map(value => value * times));
		showDamage(out, hit(defense), times, hp);
	}
	amount.oninput = run;
	if (hits) hits.oninput = run;
	run();
}

function rangeControl(fields, model, values, run) {
	if (!model.chooseRange) return null;
	const select = control(fields, "select", "RANGE", "仮の射程");
	if (model.compareRange) select.add(new Option("近距離・遠距離を比較", "both"));
	if (model.distanceEstimate) select.add(new Option(model.levelTable ? "Lv別の射程で比較" : "1～5セルを比較", "both"));
	select.add(new Option("近距離", "melee"));
	select.add(new Option("遠距離", "ranged"));
	select.value = (values.ranged ?? model.ranged ?? model.kind === "ranged") ? "ranged" : "melee";
	if ((model.distanceEstimate || model.compareRange) && values.ranged == null) select.value = "both";
	select.onchange = () => {
		values.ranged = select.value === "both" ? undefined : select.value === "ranged";
		run();
	};
	return select;
}

function drawCorruptTrial({ fields, hp, mob, defense, defenseAt, rush, values, model }, changed) {
	const box = add(fields, "details", null, "mob-skill-scenarios mob-skill-corrupt");
	add(box, "summary", "仮説を比較　不死鎧は最大HPの150% ／ それ以外はAtkの15%＋Lv＋Str");
	box.open = values.corruptOpen ?? [ELM_ID_UNDEAD, ELM_ID_POISON].includes(defense.armorElement);
	box.ontoggle = () => { values.corruptOpen = box.open; };
	const ec = defense.energyRate ?? 0;
	add(box, "small", "敵Atk " + fmt(mob.atk) + (rush ? "（爆裂でAtkを3倍と仮定）" : "") +
		" ／ 最大HP " + fmt(hp) + "。不死鎧を仮定し、DEF・RES・装備耐性・鎧相性を無視。小数点以下は切り捨てます。");
	const table = add(box, "table");
	const head = table.createTHead().insertRow();
	for (const title of ["不死鎧の仮説", "ECなし", "現在のEC " + ec + "%"]) add(head, "th", title).scope = "col";
	const body = table.createTBody();
	for (const row of corruptAttackTrial(mob, hp, ec, rush)) {
		const tr = body.insertRow();
		add(tr, "th", row.label).scope = "row";
		for (const range of [row.before, row.after]) add(tr, "td", formatRange(...range));
	}
	// 不死鎧を選択中も、物理式の比較には報告のある毒鎧を使う。
	const armor = defense.armorElement === ELM_ID_UNDEAD ? ELM_ID_POISON : defense.armorElement;
	add(box, "div", elementNames[armor] + "鎧の仮説　Atkの15%＋Lv＋StrにDEF・耐性・ECを適用");
	add(box, "small", "毒鎧での被弾例から推定。Atk部分だけに乱数（80～120%）と鎧相性を適用し、Lv＋Str " +
		fmt(mob.level + mob.str) + " を加算します。以下の設定は不死鎧以外の試算と属性比較に反映します。");
	const menu = add(box, "div", null, "mob-skill-fields");
	const element = control(menu, "select", "CORRUPT_ELEMENT", "仮の攻撃属性");
	for (const id of [ELM_ID_VANITY, ELM_ID_UNDEAD]) element.add(new Option(elementNames[id], String(id)));
	element.value = String(values.corruptElement ?? ELM_ID_VANITY);
	const range = control(menu, "select", "CORRUPT_RANGE", "仮の射程");
	range.add(new Option("近接物理", "melee"));
	range.add(new Option("遠距離物理", "ranged"));
	range.value = values.corruptRange ?? "melee";
	const ignore = control(menu, "input", "CORRUPT_IGNORE_RES", "RES無視（仮定）");
	ignore.type = "checkbox";
	ignore.checked = values.corruptIgnoreRes ?? true;
	const output = add(box, "div", null, "mob-skill-corrupt-physical");
	const estimates = new Map();
	const options = () => ({ rush, ranged: values.corruptRange === "ranged", ignoreRes: values.corruptIgnoreRes });
	function update() {
		estimates.clear();
		values.corruptElement = Number(element.value);
		values.corruptRange = range.value;
		values.corruptIgnoreRes = ignore.checked;
		const ranged = range.value === "ranged";
		const physical = defenseAt(values.corruptElement, armor);
		output.replaceChildren();
		describeDefense(output, range.value, physical, ranged, values.corruptElement, { ...equippedRules[range.value], ignoreRes: ignore.checked });
		const table = add(output, "table");
		const body = table.createTBody();
		for (const row of corruptPhysicalTrial(mob, physical, options())) {
			if (row.selected) estimates.set(armor, row.damage);
			const tr = body.insertRow();
			add(tr, "th", row.label + (row.selected ? "（仮採用）" : "")).scope = "row";
			add(tr, "td", formatRange(...row.damage));
		}
	}
	element.onchange = range.onchange = ignore.onchange = () => { update(); changed(); };
	update();
	if (model.initial?.sample.key === "GARLING") {
		add(box, "div", "ガーリンの記録　不死鎧・最大HP 188,022で282,033（EC30%で197,424）。毒鎧では装備も異なります。");
		link(box, "毒鎧の画像（1,632）", "https://blog-imgs-98.fc2.com/s/i/a/siarodiary/20251026_003.jpg");
	}
	return id => {
		if (!estimates.has(id)) {
			const d = defenseAt(values.corruptElement, id);
			estimates.set(id, corruptPhysicalHit(mob, d, options()));
		}
		return estimates.get(id);
	};
}

// 画面表示、装備比較、実測照合は同じ式を使用。総量の分割と独立した複数発を区別する。
export function drawConditional(context) {
	const { skill, model, fields, out, note, values, mob, defense, hp, rush, trial } = context;
	const { kind, variableHits, divisions } = model;
	let corruptDamage;
	describeConditions(note, skill, model);
	if (trial.attack !== model.element) note.prepend("攻撃属性を仮に" + elementNames[trial.attack] + "に変更中。以下は元の条件です。");
	if (drawFieldSkill(context)) return;
	if (kind === "selfDestruct") return drawSelfDestruct(context);
	if (kind === "darkBreath") return drawDarkBreath(context);
	if (kind === "venom" && model.rateCases && defense.armorRate <= 0) {
		describeDefense(fields, kind, defense);
		showDamage(out, [0, 0], 1, hp);
		trial.update(d => {
			const rates = values.customRate ? [Number(values.customRate)] : model.rateCases.map(c => c.rate);
			if (!rates.every(n => Number.isSafeInteger(n) && n >= 1 && n <= 60000)) return null;
			const damage = rates.map(rate => equippedSkillHit(kind, mob, d, { rate })[0]);
			return [Math.min(...damage), Math.max(...damage)];
		});
		return;
	}
	if (kind === "maxPain") return drawMaxPain(context);
	if (kind === "ghostPulse" || model.rawInput) return drawSpecial(context);
	const range = rangeControl(fields, model, values, run);
	const { rate, choice } = rateControl(fields, model, values, run, range);
	if (model.vitEstimate) {
		rate.placeholder = "自動 " + acidRate(defense.vit) + "%";
		add(fields, "small", "現在のVit " + defense.vit + "。倍率が空欄なら14 × min(Vit, 120) ＝ " +
			acidRate(defense.vit) + "%で試算します。手入力の倍率にはVitを再適用しません。");
	}
	const hits = variableHits ? number(fields, "HITS", divisions ? "攻撃回数" : "命中数",
		values.hits ?? model.initial?.sample.hits ?? (model.hitRange ? "" : model.hits ?? 1), 1, model.maxHits ?? model.hits ?? 100) : null;
	if (hits && model.hitRange) hits.placeholder = model.hitRange.join("～");
	if (hits) hits.oninput = () => { values.hits = hits.value; run(); };
	if (kind === "grandCross" || kind === "combined") {
		add(fields, "small", "敵Str " + fmt(mob.str) + "・Atk " + fmt(mob.atk) + "（±20%）・Int " + fmt(mob.int) + "・Matk " + fmt(mob.matk) + "（±30%）");
		if (rush) add(fields, "small", "爆裂中（Atk部分だけ3倍と仮定）");
	} else if (equippedRules[kind].magic) {
		const spread = control(fields, "select", "SPREAD", "敵Matk " + fmt(mob.matk));
		for (const n of [30, 20]) spread.add(new Option("仮の幅 ±" + n + "%", String(n)));
		spread.value = String(values.spread ?? 30);
		spread.onchange = () => { values.spread = Number(spread.value); run(); };
		if (kind === "tetra") {
			const fog = control(fields, "input", "FOG", "ウォールオブフォグ（仮に25%減）");
			fog.type = "checkbox";
			fog.checked = !!values.fog;
			fog.onchange = () => { values.fog = fog.checked; run(); };
		}
	} else if (kind === "corrupt") {
		add(fields, "small", "最大HP " + fmt(hp));
		corruptDamage = drawCorruptTrial(context, run);
	} else if (kind === "pulseII") {
		add(fields, "small", "敵Atk " + fmt(mob.atk));
	} else {
		add(fields, "small", "敵Lv " + mob.level + "・Str " + fmt(mob.str) + "・Atk " + fmt(mob.atk));
		if (kind === "venom") add(fields, "small", "毒沼の1回分。爆裂補正は未確認のため除外。");
		else if (rush && kind === "element") {
			const method = control(fields, "select", "RUSH", "爆裂の仮説");
			method.add(new Option("Atkを3倍", "triple"));
			method.add(new Option("Atk部分の倍率に200ポイント加算", "add"));
			method.value = values.additiveRush ? "add" : "triple";
			method.onchange = () => { values.additiveRush = method.value === "add"; run(); };
		} else if (rush) add(fields, "small", model.initial?.sample.spiralRush
			? "爆裂中（入力した基礎倍率に200ポイント加算）" : "爆裂中（Atkを3倍と仮定）");
	}
	const applied = add(fields, "div", null, "mob-skill-applied");
	const bonus = model.bonusPerLevel ? control(fields, "select", "BONUS_LEVEL", "追加ダメージの仮定") : null;
	if (bonus) {
		if (model.rateCases) bonus.add(new Option("Lv1～10を比較", ""));
		bonus.add(new Option("加算なし", "0"));
		for (let lv = 1; lv <= 10; lv++) bonus.add(new Option("Lv" + lv + "（＋" + model.bonusPerLevel * lv + "）", String(lv)));
		bonus.value = values.bonusLevel ?? (model.rateCases ? "" : String(model.levelReport?.level ?? 0));
		bonus.onchange = () => { values.bonusLevel = bonus.value; run(); };
	}
	const rule = () => {
		const result = defenseRule(model, range ? range.value === "ranged" : undefined);
		if (bonus) result.weaponBonus = model.bonusPerLevel * Number(bonus.value);
		return result;
	};
	const options = rate => ({
		rate, spread: values.spread, fog: values.fog, armorAfterMdef: model.armorAfterMdef,
		rush, additiveRush: values.additiveRush, spiralRush: model.initial?.sample.spiralRush, rule: rule(), maxHp: hp,
	});
	const supported = d => kind !== "corrupt" || d.armorElement === ELM_ID_UNDEAD;
	const immune = d => d.magicImmune || (!rule().ignoreResists && d.skillResistance >= 100) || (rule().magic && rule().armor !== false && d.armorRate <= 0);
	const split = () => divisions ?? model.proposals.find(p => p.rate === rate.valueAsNumber)?.divisions;
	const bonusRange = (d, candidate) => [1, 10].map((level, i) => {
		const params = options(candidate);
		params.rule.weaponBonus = model.bonusPerLevel * level;
		return equippedSkillHit(kind, mob, d, params)[i];
	});
	const observed = (d, candidate, part) => {
		if (bonus?.value === "") return bonusRange(d, candidate);
		if (kind === "tetra") {
			const result = tetraDamage(mob, d, options(candidate));
			return result.hits[Number(part)]?.range ?? result.total;
		}
		const range = equippedSkillHit(kind, mob, d, options(candidate));
		return divisions && part === "single" ? range.map(n => Math.floor(n / divisions)) : range;
	};
	const compare = !supported(defense) ? () => {} : observationControl(out, model, values, (candidate, part, ranged) => {
		if (ranged != null) return equippedSkillHit(kind, mob, defense, { ...options(candidate), rule: defenseRule(model, ranged) });
		return observed(defense, candidate, part);
	}, rate, choice, run);

	function run() {
		out.replaceChildren();
		applied.replaceChildren();
		const comparing = model.distanceEstimate && !rate.value && !rate.validity.badInput;
		const both = (model.distanceEstimate || model.compareRange) && range.value === "both";
		if (both) add(applied, "small", comparing || model.compareRange && !rate.value ? "近距離・遠距離の耐性を各距離に適用" : "手入力の倍率は近距離で試算。遠距離は射程を変更してください。");
		if (!both || (!comparing && !(model.compareRange && !rate.value))) describeDefense(applied, kind, defense, rule().ranged, trial.attack, rule());
		if (both && values.min) add(applied, "small", "属性別の倍率も逆算する場合は、仮の射程で近距離か遠距離を選んでください。");
		compare();
		const validRate = rate.value && rate.validity.valid;
		const useRange = model.hitRange && hits && !hits.value && !hits.validity.badInput;
		const validHits = !hits || useRange || (hits.value && hits.validity.valid);
		const count = useRange ? model.hitRange : hits?.valueAsNumber ?? model.hits ?? 1;
		const autoSpell = model.spellCases || model.levelReport?.undeadRate;
		const bounded = (model.vitEstimate || model.automaticInterval || model.rateCases || autoSpell || comparing) && !rate.value && !rate.validity.badInput;
		const bounds = d => autoSpell ? spellRateBounds(model, d.armorElement, useRange ? null : count) : model.automaticInterval;
		const rows = model.compareRange && !both ? model.rateCases.filter(c => c.ranged === rule().ranged) : model.rateCases;
		const candidateHit = (d, candidate, ranged) => {
			const params = options(immune(d) ? 0 : candidate);
			if (ranged != null) params.rule = defenseRule(model, ranged);
			return kind === "tetra" ? tetraDamage(mob, d, params).total : equippedSkillHit(kind, mob, d, params);
		};
		const single = d => {
			if (bounded && model.vitEstimate && !immune(d)) {
				return equippedSkillHit(kind, mob, d, { ...options(), fromVit: true });
			}
			if (bonus && model.rateCases) {
				const pct = bounded ? model.rateCases[0].rate : rate.valueAsNumber;
				return bonus.value === "" ? bonusRange(d, pct) : candidateHit(d, pct);
			}
			if (comparing && !immune(d)) {
				const values = model.commonHit.cases.filter(c => both || c.ranged === rule().ranged)
					.flatMap(c => equippedSkillHit(kind, mob, d, { ...options(c.rate), rule: defenseRule(model, c.ranged) }));
				return [Math.min(...values), Math.max(...values)];
			}
			if (bounded && model.rateCases && !immune(d)) {
				const hits = rows.flatMap(c => candidateHit(d, c.rate, model.compareRange ? c.ranged : undefined));
				return [Math.min(...hits), Math.max(...hits)];
			}
			if (bounded && !immune(d)) {
				return bounds(d).map((candidate, i) => equippedSkillHit(kind, mob, d, options(candidate))[i]);
			}
			return equippedSkillHit(kind, mob, d, options(immune(d) ? 0 : rate.valueAsNumber));
		};
		trial.update(d => {
			if (!supported(d)) return corruptDamage(d.armorElement);
			if (!validHits || (bounded && autoSpell && !bounds(d)) || (!immune(d) && !validRate && !bounded)) return null;
			if (kind === "tetra" && !bounded) return tetraDamage(mob, d, options(immune(d) ? 0 : rate.valueAsNumber)).total;
			return totalForHits(single(d), count);
		}, both ? undefined : (d, candidate) => supported(d) ? observed(d, candidate, values.part) : null);
		if (!supported(defense)) {
			add(out, "small", elementNames[defense.armorElement] + "鎧での仮計算　Atk × 15% ＋ Lv ＋ Str・" + elementNames[values.corruptElement] +
				"属性" + (values.corruptRange === "ranged" ? "遠距離" : "近接") + "・" + (values.corruptIgnoreRes ? "RES無視" : "RES適用"));
			showDamage(out, corruptDamage(defense.armorElement), 1, hp);
			const trial = validRate && corruptPreview(model, defense, hp, rate.valueAsNumber);
			if (trial) {
				add(out, "div", "鎧属性だけ不死と仮定　最大HPの" + trial.rate + "%・EC " + fmt(defense.energyRate) + "%適用後 " +
					formatRange(...trial.damage) + "　" + survival(trial.damage, hp), "mob-skill-caution");
			}
			link(out, "推定の根拠　ガーリンの毒鎧での被弾例（1,632）", "https://siarodiary.blog.fc2.com/blog-entry-881.html");
			return;
		}
		if (!immune(defense) && !validRate && !bounded) {
			out.textContent = (kind === "corrupt" ? "最大HPに対する割合" : divisions || model.proposals.some(p => p.divisions) ? "分割前の合計倍率" : "1発分の仮倍率")
				+ "を1～60,000%の整数で指定してください。";
			if (kind === "tetra" && !rate.value && !rate.validity.badInput && !model.initial) {
				showTetraLimits(out, hp, candidate => tetraDamage(mob, defense, options(candidate)));
			}
			if (!rate.value && !rate.validity.badInput && validHits && !model.hold && !model.initial && !model.levelReport &&
				!model.commonHit && !model.singleHit && !["corrupt", "pulseII", "tetra"].includes(kind)) {
				showRateScenarios(out, model, hp, count, candidate =>
					equippedSkillHit(kind, mob, defense, options(candidate)).map(n => n * count), skill);
			}
			return;
		}
		if (!validHits) {
			out.textContent = "命中数を1～" + hits.max + "の整数で入力してください。";
			return;
		}
		if (bounded && autoSpell && !bounds(defense)) {
			out.textContent = "表にない命中数です。1発の倍率も指定してください。";
			return;
		}
		if (bounded && autoSpell) add(out, "small", "鎧・命中数に対応する1発の倍率 " + formatRange(...bounds(defense)) + "%");
		if (kind === "tetra" && !bounded) return showTetra(out, mob, defense, options(immune(defense) ? 0 : rate.valueAsNumber), hp);
		const one = single(defense);
		showDamage(out, one, count, hp, { divisions: split(), total: kind === "tetra" });
		if (model.reportedCasts) {
			const total = totalForHits(one, count).map(n => n * model.reportedCasts);
			add(out, "small", "上の合計は1回使用分。同じ条件で" + model.reportedCasts +
				"連打・途中の回復なしなら " + formatRange(...total) + "　" + survival(total, hp));
		}
		if (model.vitEstimate && model.hitRange) {
			const box = add(out, "div", "命中数別の合計（使用Lvは未確認）", "mob-skill-contacts");
			for (const n of [1, 3, 5, 10]) {
				const line = add(box, "div");
				const button = add(line, "button", n + "発");
				button.type = "button";
				button.onclick = () => { hits.value = String(n); hits.dispatchEvent(new Event("input")); };
				const total = totalForHits(one, n);
				add(line, "span", " " + formatRange(...total) + "　" + survival(total, hp));
			}
			add(box, "small", "1発と、エミュール各種の掲載Lv3・5・10を命中数と仮定した比較です。命中数を空にすると1～10発の幅に戻ります。");
			for (const [lv, gameId] of [[3, 3234], [5, 3227], [10, 2222]]) {
				link(box, "掲載Lv" + lv, "https://ragnaplace.com/en/ro/jp/mob/" + gameId + "/" + gameId);
			}
		}
		if (hits && (model.hitChoices || (skill === "ファイアーウォール" && model.playerReference && (model.hitRange || model.singleHit || model.levelReport)))) {
			const level = model.levelReport?.level ?? 10;
			const box = model.hitChoices ? add(out, "div", "直撃回数の比較", "mob-skill-contacts")
				: add(out, "div", "火柱1本の比較（同名技Lv" + level + "を仮定）", "mob-skill-wall");
			const contacts = model.hitChoices?.map(n => [n, n + "発"]) ?? fireWallContacts(level);
			for (const [n, label] of contacts) {
				const line = add(box, "div");
				const button = add(line, "button", label);
				button.type = "button";
				button.onclick = () => {
					hits.value = String(n);
					hits.dispatchEvent(new Event("input"));
				};
				const damage = totalForHits(one, n);
				add(line, "span", " " + formatRange(...damage) + "　" + survival(damage, hp));
			}
			add(box, "small", "回数を押すと固定します。" + (model.hitRange ? "命中数を空にすると範囲表示に戻ります。" : ""));
			if (!model.hitChoices) link(box, "プレイヤー技の接触回数の検証", fireWallSource);
		}
		if (bonus && model.rateCases && bonus.value === "") {
			const pct = bounded ? model.rateCases[0].rate : rate.valueAsNumber;
			const table = add(out, "table", null, "mob-skill-element-cases");
			const head = table.createTHead().insertRow();
			for (const title of ["追加ダメージ", "被ダメージ（" + pct + "%）", "満タン時"]) add(head, "th", title).scope = "col";
			const body = table.createTBody();
			for (const c of model.rateCases) {
				const params = options(pct);
				params.rule.weaponBonus = c.bonus;
				const damage = equippedSkillHit(kind, mob, defense, params);
				const row = body.insertRow();
				const button = add(add(row, "th"), "button", "Lv" + c.level + "（＋" + c.bonus + "）");
				button.type = "button";
				button.onclick = () => { bonus.value = String(c.level); bonus.dispatchEvent(new Event("change")); };
				add(row, "td", formatRange(...damage));
				add(row, "td", survival(damage, hp));
			}
		}
		if (bounded && model.vitEstimate) add(out, "small", defense.vit > 0 ? "Vitを反映した1発分を軽減してから命中数を掛けます。" : "Vit 0ではMissの報告があります。");
		else if (bounded && bonus) add(out, "small", "基本倍率100%の仮定。追加ダメージは軽減前に1回だけ加えます。");
		else if (bounded && model.rateCases) {
			const table = add(out, "table", null, "mob-skill-element-cases");
			const head = add(add(table, "thead"), "tr");
			const total = (candidate, ranged) => totalForHits(candidateHit(defense, candidate, ranged), count);
			for (const text of ["仮倍率", kind === "tetra" ? "4段合計" : count > 1 ? count + "発合計" : "被ダメージ", "満タン時", model.levelTable ? "同名技の条件" : "比較元"]) add(head, "th", text).scope = "col";
			const body = add(table, "tbody");
			for (const candidate of rows) {
				const distance = model.compareRange ? (candidate.ranged ? "遠距離 " : "近距離 ") : "";
				const damage = total(candidate.rate, model.compareRange ? candidate.ranged : undefined);
				const row = add(body, "tr");
				const button = add(add(row, "th"), "button", distance + candidate.rate + "%");
				button.type = "button";
				button.onclick = () => {
					if (model.compareRange) {
						values.ranged = candidate.ranged;
						range.value = candidate.ranged ? "ranged" : "melee";
					}
					if (model.levelTable && !model.perLevel) {
						choice.value = String(candidate.rate);
						choice.dispatchEvent(new Event("change"));
					} else if (model.perLevel) {
						choice.value = String((candidate.rate - (model.baseRate ?? 0)) / model.perLevel);
						choice.dispatchEvent(new Event("change"));
					} else {
						rate.value = String(candidate.rate);
						rate.dispatchEvent(new Event("input"));
					}
				};
				add(row, "td", formatRange(...damage));
				add(row, "td", survival(damage, hp), damage[1] >= hp ? "mob-skill-caution" : "");
				const refs = add(row, "td");
				if (model.levelTable) refs.textContent = "仮Lv" + candidate.level + (candidate.divisions ? "・" + candidate.divisions + "分割" : "");
				else for (const entry of candidate.reports) link(add(refs, "div"), entry.name + "（" + entry.basis + "）", entry.source);
			}
			add(out, "small", "倍率を押すとその条件に固定します。倍率欄を空にすると比較に戻ります。");
			if (kind === "tetra") showTetraLimits(out, hp, candidate => tetraDamage(mob, defense, options(candidate)));
			else if (!both) showRateScenarios(out, model, hp, count, total, skill);
		} else if (bounded && !autoSpell && !comparing) add(out, "small", "倍率欄が空の間は推定範囲の両端を使用。1回ごとに軽減してから合計します。");
		if (model.levelReport?.lower && trial.attack === model.element) {
			for (const entry of [model.levelReport.lower, model.levelReport]) {
				const damage = equippedSkillHit(kind, mob, defense, options(immune(defense) ? 0 : entry.rate));
				add(out, "small", "報告の候補 Lv" + entry.level + "（" + entry.rate + "%）　" + formatRange(...damage));
			}
		}
		// 未報告の軽減を0とした比較用。代表値を決め打ちせず、両端を現在の装備で再計算。
		const interval = !bounded && model.comparison?.compatible;
		if (interval && trial.attack === model.element && !immune(defense) && (values.spread ?? 30) === 30) {
			const bounds = interval.map((candidate, i) => equippedSkillHit(kind, mob, defense, options(candidate))[i]);
			add(out, "small", "被弾報告から逆算した仮の倍率 " + formatRange(...interval)
				+ "% での試算は1発 " + formatRange(...bounds) + "（未報告の軽減を0と仮定）", "mob-skill-caution");
		}
		if (immune(defense) && defense.armorRate <= 0 && rule().armor !== false) add(out, "small", "鎧の属性相性で無効");
	}
	run();
}
