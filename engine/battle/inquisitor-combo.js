import { get } from "../runtime/engine-registry.js";
import { g_skillManager } from "../runtime/global.js";
import {
	SKILL_ID_DAINIGEKI_SHINNEN, SKILL_ID_DAISANGEKI_DANZAI,
	SKILL_ID_DAINIGEKI_SHINPAN, SKILL_ID_DAISANGEKI_ZYOKA,
	SKILL_ID_DAINIGEKI_METSUMANO_HI, SKILL_ID_DAISANGEKI_MEKKAGEKI,
} from "../skill/skill.dat.js";

const routes = [
	[SKILL_ID_DAINIGEKI_SHINNEN, SKILL_ID_DAISANGEKI_DANZAI],
	[SKILL_ID_DAINIGEKI_SHINPAN, SKILL_ID_DAISANGEKI_ZYOKA],
	[SKILL_ID_DAINIGEKI_METSUMANO_HI, SKILL_ID_DAISANGEKI_MEKKAGEKI],
];

// 各段の単発結果を比較する。追撃に登録すると第一撃の間隔でDPSまで計上される。
export function openInquisitorCombo() {
	const model = get("extractModelFromDom")();
	const calculate = get("calcFromModel");
	const dialog = document.createElement("dialog");
	dialog.setAttribute("aria-label", "烙印からのコンボ比較");
	dialog.style.cssText = "box-sizing:border-box; width:min(96vw, 36em); border:1px solid; border-radius:6px";
	const table = document.createElement("table");
	table.style.cssText = "width:100%; border-collapse:collapse; text-align:center; font-variant-numeric:tabular-nums";
	const caption = table.createCaption();
	caption.textContent = "烙印からの平均ダメージ";
	caption.style.cssText = "font-weight:bold; padding-bottom:0.6em";
	const head = table.createTHead().insertRow();
	for (const title of ["第一撃", "第二撃", "第三撃", "合計"]) {
		const th = document.createElement("th");
		th.scope = "col";
		th.style.cssText = "background:#ddddee; color:#222; padding:0.25em";
		th.textContent = title;
		head.appendChild(th);
	}
	const body = table.createTBody();
	const number = new Intl.NumberFormat("ja-JP");
	const rows = routes.map(route => {
		const row = body.insertRow();
		row.style.borderBottom = "1px solid #bbb";
		const first = row.insertCell();
		first.append("烙印", document.createElement("br"), "Lv" + model.attackMethod.skillLv);
		const firstDamage = document.createElement("div");
		first.appendChild(firstDamage);
		const steps = route.map(id => {
			const cell = row.insertCell();
			const name = g_skillManager.GetSkillName(id);
			const level = document.createElement("select");
			level.setAttribute("aria-label", name);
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
		return { firstDamage, steps, total };
	});

	function update() {
		try {
			const first = calculate(structuredClone(model)).GetDamageSummaryAvePerAtk();
			for (const row of rows) {
				row.firstDamage.textContent = number.format(first);
				let sum = first;
				for (const { id, level, damage } of row.steps) {
					const next = structuredClone(model);
					next.attackMethod = { skillId: id, skillLv: Number(level.value), sourceType: 0, optionValueArray: [] };
					const value = calculate(next).GetDamageSummaryAvePerAtk();
					damage.textContent = number.format(value);
					sum += value;
				}
				row.total.textContent = number.format(sum);
			}
		} finally {
			// calcFromModel は共通の計算状態を更新するため、最後に選択中の攻撃を復元する。
			calculate(structuredClone(model));
		}
	}

	const note = document.createElement("p");
	note.style.fontSize = "0.875em";
	note.textContent = "各段を使用できる前提で、現在の装備・支援・気弾数のまま単発の平均を合算します。章や烙印の判定、消費、経過時間は含みません。比較用のLvは保存されません。";
	const close = document.createElement("button");
	close.type = "button";
	close.textContent = "閉じる";
	close.addEventListener("click", () => dialog.close());
	dialog.addEventListener("close", () => dialog.remove(), { once: true });
	table.addEventListener("change", update);
	const scroll = document.createElement("div");
	scroll.style.overflowX = "auto";
	scroll.appendChild(table);
	dialog.append(scroll, note, close);
	update();
	document.body.appendChild(dialog);
	dialog.showModal();
}
