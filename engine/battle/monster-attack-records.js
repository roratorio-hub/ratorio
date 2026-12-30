// 記録値は軽減後の1発分。装備補正や別スキルの倍率をもう一度適用しない。
// 同名スキルの仮定、被弾報告、詳細不明の攻撃候補を区別して残す。
import { nonDamageFor } from "./monster-non-damage.js";
import { add, control, fmt, link, number, showDamage } from "./monster-skill-view.js";

const oldBoss = "https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm";
export const attackRecords = new Map([
	["イービルランド", {
		note: "RR後に回復のみになったとの記録あり。旧仕様でダメージが発生した場合のみ比較。", source: oldBoss,
		options: Array.from({ length: 7 }, (_, i) => [i === 6 ? "旧Lv7～10" : "旧Lv" + (i + 1), Math.min(666, (i + 1) * 100)]),
	}],
	["デモニックイービルランド", {
		note: "設置中の被弾を1回ずつ集計。通常のイービルランドの旧固定値は使いません。",
		source: "https://siarodiary.blog.fc2.com/blog-entry-573.html",
	}],
	["M不協和音", { note: "敵版の倍率や防御条件は未確認。物理・魔法の仮定とは別に被弾を集計します。" }],
	["フレイムクロス", {
		note: "十字状の攻撃。火ブレスと同程度との記録がありますが、軽減条件は不明です。",
		source: "https://ro-eagle.hatenablog.com/entry/2026/03/17/160245",
	}],
	["マレフィックノヴァ", {
		note: "範囲と命中数は別です。攻撃種別・倍率は未確認。",
	}],
	["ワイドブラッド", { note: "1使用＝1回の表示ダメージを記録。最大HPに対する割合は計算方法を切り替えて照合できます。" }],
	["イクスパルシオン", { note: "対象を強制テレポート。転送時の直接ダメージの有無は資料により異なります。被弾ログと使用した敵・装備条件の情報を募集中です。", source: oldBoss, other: "https://w.atwiki.jp/cardinalred/pages/144.html" }],
	["Mホワイトインプリズン", {
		note: "解除時の固定値を比較。敵版の範囲や上限Lvはプレイヤー版と異なり、同じダメージになるかは未確認。",
		source: "https://rotool.gungho.jp/skill/WL_WHITEIMPRISON", other: "https://siarodiary.blog.fc2.com/blog-entry-948.html",
		options: Array.from({ length: 5 }, (_, i) => ["プレイヤー版Lv" + (i + 1), 400 * (i + 1)]),
	}],
	["Mポイズンスモーク", { note: "毒の種類により効果が異なります。HP減少があった場合のみ集計します。", source: "https://siarodiary.blog.fc2.com/blog-entry-947.html" }],
	["Unknown-Skill", { note: "公式の使用名が未特定です。自爆や他の攻撃とは結び付けていません。" }],
]);

export function attackRecord(catalog, skill) {
	if (!catalog?.skills.includes(skill) || nonDamageFor(catalog, skill)) return null;
	if (catalog.status === "名前・能力値一致" && catalog.key === "MD_C_AMDARAIS" && skill === "デモニックイービルランド") {
		return { ...attackRecords.get(skill),
			note: "呪殺のアムダライスで約2万と3万の報告あり。固定値かどうかは未確認です。",
			options: [["毎秒約2万の報告", 20000], ["3万の報告", 30000]],
			other: "https://gemma.mmobbs.com/test/read.cgi/ragnarok/1611661556/896-905" };
	}
	return attackRecords.get(skill) ?? null;
}

export function drawRecordedHits({ fields, out, note, hp, values, record }) {
	const box = add(fields, "div", null, "mob-skill-initial mob-skill-caution");
	add(box, "b", "被弾値から合計と残りHPを確認");
	add(box, "small", record.note);
	if (record.source) link(box, "参考資料", record.source);
	if (record.other) link(box, "追加資料", record.other);
	const amount = number(fields, "FIXED", "軽減後の1回分", values.amount ?? "", 0, 2147483647);
	const count = number(fields, "HITS", "被弾回数", values.count ?? 1, 1, 100);
	note.textContent = "入力した値を回数分合計します。防御・装備耐性の再適用や途中の回復はありません。";
	function run() {
		values.amount = amount.value;
		values.count = count.value;
		out.replaceChildren();
		if (!amount.value || !amount.validity.valid || !count.value || !count.validity.valid) {
			out.textContent = "1回分は0～2,147,483,647、回数は1～100の整数で入力してください。";
			return;
		}
		showDamage(out, [amount.valueAsNumber, amount.valueAsNumber], count.valueAsNumber, hp);
	}
	if (record.options) {
		const choices = control(fields, "select", "REFERENCE", "比較候補");
		choices.add(new Option("手入力", ""));
		for (const [label, damage] of record.options) choices.add(new Option(label + "（" + fmt(damage) + "）", String(damage)));
		choices.value = values.reference ?? "";
		choices.onchange = () => {
			amount.value = values.reference = choices.value;
			run();
		};
		amount.oninput = () => {
			choices.value = values.reference = "";
			run();
		};
	} else amount.oninput = run;
	count.oninput = run;
	run();
}
