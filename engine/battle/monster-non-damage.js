import { statusEffects } from "./monster-field-skills.js";
import { add, fmt, link, number } from "./monster-skill-view.js";

// 攻撃名の部分一致ではマグナムブレイク、ソウルブレイカーなども拾うため使用名で列挙する。
export const nonDamageSkills = new Map([
	...statusEffects,
	["チェンジアンデッドアタック", { group: "forcedElement", effect: "プレイヤーの防御属性を不死に変更" }],
	["ブレイクアーマー", { group: "break", effect: "鎧を破壊" }],
	["ブレイクヘルム", { group: "break", effect: "兜を破壊" }],
	["ブレイクシールド", { group: "break", effect: "盾を破壊" }],
	["ウェポンブレイカー", { group: "break", effect: "武器を破壊する効果を付与" }],
	["ストリップアーマー", { group: "strip", effect: "鎧を外す" }],
	["ストリップヘルム", { group: "strip", effect: "兜を外す" }],
	["ストリップシールド", { group: "strip", effect: "盾を外す" }],
	["ストリップウェポン", { group: "strip", effect: "武器を外す" }],
	["フルストリップ", { group: "strip", effect: "武器・盾・鎧・兜を外す" }],
	["Mストリップシャドウ", { group: "strip", effect: "シャドウ装備を外す" }],
	["メンタルブレイカー", { group: "sp", effect: "最大SPに応じてSPを減らす" }],
]);

export const effectLabels = { break: "装備破壊", strip: "装備脱衣", sp: "SP減少", ailment: "状態異常付与", forcedElement: "プレイヤーの属性変更", movement: "移動（推定）" };
// 公式表記が未設定の技を、他の個体まで同じ効果とみなさない。
export function nonDamageFor(catalog, skill) {
	if (skill === "Unknown-Skill" && catalog?.key === "MARINE_SPHERE") {
		return { group: "movement", effect: "ランダム移動（推定）" };
	}
	return nonDamageSkills.get(skill);
}

const spRates = [12, 16, 25, 50, 100];
const observedSp = new Map([["NIGHTMARE", 12], ["NIGHTMARE_TERROR", 25]]);

// 1回の成立時。現在SPは減少量の上限にだけ使う。
export function mentalBreaker(maxSp, currentSp = maxSp) {
	return spRates.map((rate, i) => {
		const amount = Math.floor(maxSp * rate / 100);
		const loss = Math.min(currentSp, amount);
		return { level: i + 1, rate, amount, loss, remaining: currentSp - loss };
	});
}

export function drawNonDamage({ info, catalog, fields, out, note, maxSp, values }) {
	if (info.group === "movement") {
		add(out, "strong", info.effect);
		note.textContent = "公式表記はUnknown-Skill。日本版の掲載データではNPC_RANDOMMOVE（331）に対応。自爆はMセルフディストラクションで試算してください。";
		link(note, "公式の使用欄", "https://rotool.gungho.jp/monster/MARINE_SPHERE");
		link(note, "日本版の掲載データ", "https://ragnaplace.com/en/jro/mob/1142/1142");
		return;
	}
	if (info.group === "forcedElement") {
		add(out, "strong", info.effect);
		add(out, "span", "付与自体の直接ダメージはありません。");
		note.textContent = "付与が続く間の後続攻撃は「属性を比較」で鎧を不死にして試算できます。装備や保存データは変更しません。";
		link(note, "不死属性付与の説明", "https://ragnarokonline.gungho.jp/playmanual/novice/rearing.html");
		link(note, "使用例", "https://uisan0heal.fc2.net/blog-entry-42.html");
		return;
	}
	if (info.group !== "sp") {
		add(out, "strong", effectLabels[info.group]);
		add(out, "span", info.effect + "効果です。");
		note.textContent = "直接のHP被害はありません。装備は変更しません。後続の被ダメージは対象装備を外して比較してください。";
		return;
	}
	const measured = catalog.status === "名前・能力値一致" && observedSp.get(catalog.key);
	add(fields, "b", "最大SP " + fmt(maxSp));
	const current = number(fields, "CURRENT_SP", "被弾前のSP", values.currentSp ?? "", 0, maxSp);
	current.placeholder = "満タン";
	note.textContent = "命中して効果が成立した1回分。最大SPから端数を切り捨て、残りSPは0を下限とします。HPは減りません。";
	link(note, " Lv別の割合", "https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm");
	function run() {
		values.currentSp = current.value;
		out.replaceChildren();
		if (!current.validity.valid) {
			out.textContent = "被弾前のSPは0～" + fmt(maxSp) + "の整数で入力してください。";
			return;
		}
		const rows = mentalBreaker(maxSp, current.value === "" ? maxSp : current.valueAsNumber);
		const report = rows.find(r => r.rate === measured);
		if (report) {
			add(out, "strong", "報告値 " + report.rate + "%（Lv" + report.level + "相当）　SP減少 " +
				fmt(report.loss) + "　残りSP " + fmt(report.remaining));
			link(out, "過去の被弾記録", "https://atirl.blog.fc2.com/blog-entry-10.html");
		} else add(out, "small", "この個体の使用Lvは未確定です。LvごとのSP減少量を比較します。");
		const table = add(out, "table", null, "mob-skill-hits");
		const head = table.createTHead().insertRow();
		for (const label of ["Lv", "最大SP比", "計算値", "SP減少", "残りSP"]) add(head, "th", label).scope = "col";
		const body = table.createTBody();
		for (const row of rows) {
			const tr = body.insertRow();
			add(tr, "th", String(row.level) + (row === report ? " 報告" : "")).scope = "row";
			for (const value of [row.rate + "%", fmt(row.amount), fmt(row.loss), fmt(row.remaining)]) add(tr, "td", value);
		}
	}
	current.oninput = run;
	run();
}
