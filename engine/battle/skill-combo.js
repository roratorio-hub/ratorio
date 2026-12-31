import { get } from "../runtime/engine-registry.js";
import { n_A_PassSkill } from "../skill/skillstate.js";
import { CONST_DATA_KIND_JOB } from "../const/EnumConstDataKind.js";
import { g_constDataManager, g_skillManager } from "../runtime/global.js";
import {
	SKILL_ID_DAINIGEKI_SHINNEN, SKILL_ID_DAISANGEKI_DANZAI,
	SKILL_ID_DAINIGEKI_SHINPAN, SKILL_ID_DAISANGEKI_ZYOKA,
	SKILL_ID_DAINIGEKI_METSUMANO_HI, SKILL_ID_DAISANGEKI_MEKKAGEKI,
	SKILL_ID_DAIICHIGEKI_RAKUIN, SKILL_ID_PRIMAL_CLAW, SKILL_ID_FERAL_CLAW, SKILL_ID_ALPHA_CLAW,
	SKILL_ID_TENCHI_ICHIYO, SKILL_ID_TAITEN_ICHIYO, SKILL_ID_TENYO,
	SKILL_ID_TENCHI_ICHIGETSU, SKILL_ID_TAITEN_ICHIGETSU, SKILL_ID_TENGETSU,
	SKILL_ID_TENCHI_BANSE, SKILL_ID_TENME_RAKUSE, SKILL_ID_TENSE, SKILL_ID_UNKONO_ZYOTAI, SKILL_ID_TENKINO_MI,
} from "../skill/skill.dat.js";

// 始動技 → 後続技。運行は始動技の使用回数によって変わる。
function comboPlan(id, option) {
	switch (id) {
	case SKILL_ID_DAIICHIGEKI_RAKUIN:
		return {
			name: "烙印",
			note: "各段を使用できる前提です。章や烙印の判定は行わず、気弾数は現在の設定を使います。",
			routes: [
				{ ids: [SKILL_ID_DAINIGEKI_SHINNEN, SKILL_ID_DAISANGEKI_DANZAI] },
				{ ids: [SKILL_ID_DAINIGEKI_SHINPAN, SKILL_ID_DAISANGEKI_ZYOKA] },
				{ ids: [SKILL_ID_DAINIGEKI_METSUMANO_HI, SKILL_ID_DAISANGEKI_MEKKAGEKI] },
			],
		};
	case SKILL_ID_PRIMAL_CLAW:
		return {
			name: "プライマルクロー",
			note: "ウェアウルフ状態で連携し、狂気は全段で「" + ["無し", "I・II", "III"][option] + "」とします。",
			routes: [{ ids: [SKILL_ID_FERAL_CLAW, SKILL_ID_ALPHA_CLAW], option }],
		};
	case SKILL_ID_TENCHI_ICHIYO:
	case SKILL_ID_TENCHI_ICHIGETSU: {
		const sun = id === SKILL_ID_TENCHI_ICHIYO;
		const next = sun ? SKILL_ID_TAITEN_ICHIYO : SKILL_ID_TAITEN_ICHIGETSU;
		const end = sun ? SKILL_ID_TENYO : SKILL_ID_TENGETSU;
		const states = sun ? ["日出", "正午", "日没"] : ["月出", "正子", "月没"];
		return {
			name: g_skillManager.GetSkillName(id),
			note: "天気の身と運行がない状態から開始し、始動技の回数に応じた運行で後続技を計算します。",
			states,
			routes: [
				{ count: 1, ids: [next], state: sun ? 1 : 4, option: 0 },
				{ count: 2, ids: [next], state: sun ? 2 : 5, option: 1 },
				{ count: 2, ids: [end], state: sun ? 2 : 5, option: 0 },
				{ count: 3, ids: [end], state: sun ? 3 : 6, option: 1 },
			],
		};
	}
	case SKILL_ID_TENCHI_BANSE:
		return {
			name: "天地万星",
			note: "後続技で天地万星が消えるまでの攻撃回数を指定します。後続技は持続中ずっと対象が範囲内にいる前提です。",
			ground: true,
			routes: [{ ids: [SKILL_ID_TENME_RAKUSE] }, { ids: [SKILL_ID_TENSE] }],
		};
	}
}

export function createComboButton(id) {
	const plan = comboPlan(id, 0);
	if (!plan) return null;
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = plan.name + "からのコンボを比較";
	button.addEventListener("click", openCombo);
	return button;
}

// 各段の単発結果を比較する。追撃に登録すると第一撃の間隔でDPSまで計上される。
function openCombo() {
	const model = get("extractModelFromDom")();
	const plan = comboPlan(model.attackMethod.skillId, model.attackMethod.optionValueArray[0] ?? 0);
	if (!plan) return;
	const calculate = get("calcFromModel");
	const dialog = document.createElement("dialog");
	dialog.setAttribute("aria-label", plan.name + "からのコンボ比較");
	dialog.style.cssText = "box-sizing:border-box; width:min(96vw, 36em); border:1px solid; border-radius:6px";
	const table = document.createElement("table");
	table.style.cssText = "width:100%; border-collapse:collapse; text-align:center; font-variant-numeric:tabular-nums";
	const caption = table.createCaption();
	caption.textContent = plan.name + "からの平均ダメージ";
	caption.style.cssText = "font-weight:bold; padding-bottom:0.6em";
	const head = table.createTHead().insertRow();
	const titles = plan.routes[0].ids.length === 2 ? ["第一撃", "第二撃", "第三撃", "合計"] : ["始動技", "後続技", "合計"];
	for (const title of titles) {
		const th = document.createElement("th");
		th.scope = "col";
		th.style.cssText = "background:#ddddee; color:#222; padding:0.25em";
		th.textContent = title;
		head.appendChild(th);
	}
	const body = table.createTBody();
	const number = new Intl.NumberFormat("ja-JP");
	const settings = document.createElement("div");
	function setting(name, options) {
		const label = document.createElement("label");
		const select = document.createElement("select");
		options.forEach((text, i) => select.add(new Option(text, String(i))));
		label.append(name + " ", select);
		settings.appendChild(label);
		return select;
	}
	const ticks = plan.ground && setting("天地万星の攻撃回数", Array.from({ length: 10 }, (_, i) => i + "回"));
	const position = plan.ground && setting("天星の位置", ["発動地点", "＋1セル", "＋2セル", "＋3セル"]);
	const rows = plan.routes.map(route => {
		const row = body.insertRow();
		row.style.borderBottom = "1px solid #bbb";
		const first = row.insertCell();
		first.append(plan.states ? plan.states[route.count - 1] : plan.name, document.createElement("br"), "Lv" + model.attackMethod.skillLv);
		const firstDamage = document.createElement("div");
		first.appendChild(firstDamage);
		if (plan.states) first.append(" ×" + route.count);
		const steps = route.ids.map(id => {
			const cell = row.insertCell();
			const name = g_skillManager.GetSkillName(id);
			const level = document.createElement("select");
			level.setAttribute("aria-label", plan.states ? plan.states[route.count - 1] + " " + name : name);
			for (let lv = g_skillManager.GetMaxLv(id); lv > 0; lv--) {
				level.add(new Option("Lv" + lv, String(lv)));
			}
			const damage = document.createElement("div");
			cell.append(name.split("：").pop(), document.createElement("br"), level, damage);
			return { id, level, damage };
		});
		const total = row.insertCell();
		total.style.fontWeight = "bold";
		for (const cell of row.cells) {
			cell.style.cssText += ";padding:0.4em 0.2em; white-space:nowrap";
		}
		return { route, firstDamage, steps, total };
	});

	function update() {
		const job = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, model.status.jobId);
		const passiveIds = job.GetPassiveSkillIdArray();
		const original = new Map();
		function setPassive(copy, skill, value) {
			const i = passiveIds.indexOf(skill);
			if (i < 0) return;
			if (!original.has(i)) original.set(i, n_A_PassSkill[i]);
			// 職固有欄が閉じている場合、HydrateFromModel は共有値をそのまま使う。
			n_A_PassSkill[i] = value;
			copy.passiveSkill[i] = value;
		}
		function run(copy, state = 0) {
			if (plan.states) {
				setPassive(copy, SKILL_ID_TENKINO_MI, 0);
				setPassive(copy, SKILL_ID_UNKONO_ZYOTAI, state);
			}
			return calculate(copy);
		}
		try {
			const first = run(structuredClone(model)).GetDamageSummaryAvePerAtk();
			for (const { route, firstDamage, steps, total } of rows) {
				let sum = first * (ticks ? Number(ticks.value) : route.count ?? 1);
				firstDamage.textContent = number.format(sum);
				for (const { id, level, damage } of steps) {
					const next = structuredClone(model);
					const option = id === SKILL_ID_TENSE ? Number(position.value) : route.option ?? 0;
					next.attackMethod = { skillId: id, skillLv: Number(level.value), sourceType: 0, optionValueArray: [option] };
					const result = run(next, route.state);
					const count = plan.ground ? result.GetActiveResult(0).GetDamageCountSummary() : 1;
					const value = result.GetDamageSummaryAvePerAtk() * count;
					damage.textContent = number.format(value);
					sum += value;
				}
				total.textContent = number.format(sum);
			}
		} finally {
			for (const [index, value] of original) n_A_PassSkill[index] = value;
			calculate(structuredClone(model));
		}
	}

	const note = document.createElement("p");
	note.style.fontSize = "0.875em";
	note.textContent = plan.note + " 消費と経過時間は含みません。比較用の設定は保存されません。";
	const close = document.createElement("button");
	close.type = "button";
	close.textContent = "閉じる";
	close.addEventListener("click", () => dialog.close());
	dialog.addEventListener("close", () => dialog.remove(), { once: true });
	dialog.addEventListener("change", update);
	const scroll = document.createElement("div");
	scroll.style.overflowX = "auto";
	scroll.appendChild(table);
	dialog.append(settings, scroll, note, close);
	update();
	document.body.appendChild(dialog);
	dialog.showModal();
}
