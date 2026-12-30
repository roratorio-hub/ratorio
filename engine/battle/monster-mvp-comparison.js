// 詳細を開いた時だけ、現在のキャラクターを変えずに各候補の防御条件を読み直す。
import { GetMobDataBasicAttribute, GetMobDataParameters } from "../monster/mob.js";
import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";
import { findBosses } from "./monster-boss-search.js";
import { calculationGroup, monsterSkillModel } from "./monster-skill-defaults.js";
import { monsterSpellTables } from "./monster-skill-level-reports.js";
import { defenseRule, equippedSkillHit } from "./monster-skill-damage.js";
import { survival } from "./monster-skill-scenarios.js";
import { add, control, quakeTargetLabel, fmt, formatRange, number, link } from "./monster-skill-view.js";

const attacks = new Map([
	["パルスストライク", "hell"], ["Mクラウドキル", "cloud"],
	["Mレイオブジェネシス", "spell"], ["アースクエイク", "earthquake"],
]);

export function drawMvpComparison(body, hp, rush, prepare) {
	const box = add(body, "details", null, "mob-skill-scenarios mob-mvp-comparison");
	add(box, "summary", "MVPの未確定4技を同じ装備で比較");
	box.ontoggle = () => {
		if (!box.open || box.querySelector("select")) return;
		const fields = add(box, "div", null, "mob-skill-fields");
		const scope = control(fields, "select", "COMPARE_SCOPE", "対象");
		scope.add(new Option("MVP・自動試算なし", "mvpPending"));
		scope.add(new Option("MVP・命中数・距離・他個体の倍率の仮定のみ", "mvpRange"));
		scope.add(new Option("この技が未確定のMVP", "mvp"));
		scope.add(new Option("この技が未確定のボス属性", "all"));
		scope.value = "mvpRange";
		const skill = control(fields, "select", "COMPARE_SKILL", "攻撃");
		for (const name of attacks.keys()) skill.add(new Option(name, name));
		const level = control(fields, "select", "COMPARE_LEVEL", "仮のLv");
		const extras = add(fields, "div");
		const note = add(box, "div");
		const result = add(box, "div");
		function change() {
			const name = skill.value;
			const kind = attacks.get(name);
			const quake = kind === "earthquake";
			const table = monsterSpellTables.get(name);
			const rates = table?.rates ?? (quake ? Array.from({ length: 10 }, (_, i) => 500 * (i + 2)) : [100, 200, 300, 400, 500]);
			level.replaceChildren(new Option("全Lvの最小～最大", ""));
			rates.forEach((rate, i) => level.add(new Option("Lv" + (i + 1) + "（" + fmt(rate) + "%）", String(rate))));
			extras.replaceChildren();
			note.replaceChildren();
			const amount = quake ? number(extras, "COMPARE_TARGETS", quakeTargetLabel, 1, 1, 100)
				: kind === "cloud" ? number(extras, "COMPARE_HITS", "命中回数", 1, 1, 100)
				: null;
			const custom = table ? number(extras, "COMPARE_RATE", "仮倍率（%）", "", 1, 60000) : null;
			const split = quake ? control(extras, "select", "COMPARE_DIVISOR", "倍率の適用") : null;
			if (split) split.replaceChildren(new Option("両方の幅", ""), new Option("毎Hit", "1"), new Option("3等分", "3"));
			add(note, "small", "現在の装備・支援で比較します。使用Lvは未確認です。形態限定の技や精霊の参考値は除きます。" +
				comparisonNote(kind, rush));
			if (table) link(note, "掲載倍率表", table.source);
			const enemies = [];
			function updateEnemies() {
				enemies.length = 0;
				for (const { id, name: enemy, skills } of findBosses("", scope.value)) {
					if (!skills.includes(name)) continue;
					const catalog = getMonsterSkillCatalog(id);
					if (!catalog.skills.includes(name)) continue;
					const selected = monsterSkillModel(id, catalog, name);
					// この比較表は入力倍率を全行で通常式に統一する。表記Matkの実測倍率を流用しない。
					const model = selected?.originalCloud && selected.rateCases
						? { kind: "cloud", element: selected.element, manualRate: true } : selected;
					if (model?.kind !== kind || (calculationGroup(model) !== "manual" && !model.rateCases && !model.damageCases) || model.variant === "ghost") continue;
					const data = [];
					GetMobDataBasicAttribute(id, data);
					GetMobDataParameters(id, data);
					const { mob, defense } = prepare(data, model, name);
					enemies.push({ id, enemy, mob, defense, rule: defenseRule(model) });
				}
				run();
			}
			function run() {
				result.replaceChildren();
				if ((amount && (!amount.value || !amount.validity.valid)) || (custom && !custom.validity.valid)) {
					result.textContent = "入力範囲を確認してください。";
					return;
				}
				const selected = custom?.value ? [custom.valueAsNumber] : level.value ? [Number(level.value)] : rates;
				const count = amount?.valueAsNumber ?? 1;
				add(result, "small", enemies.length + "体・現在の最大HP " + fmt(hp));
				if (!enemies.length) {
					add(result, "small", "この絞り込みには該当する個体がいません。対象を「この技が未確定のMVP」に変更すると、他の技を試算できる個体も比較できます。");
					return;
				}
				const grid = add(result, "table");
				const head = add(add(grid, "thead"), "tr");
				const unit = quake ? "3発合計" : kind === "cloud" ? count + "回合計" : kind === "spell" ? "7分割前" : "1発";
				for (const title of ["MVP", "被ダメージ（" + unit + "）", "満タンからの結果"]) add(head, "th", title).scope = "col";
				const rows = add(grid, "tbody");
				for (const { id, enemy, mob, defense, rule } of enemies) {
					const damage = selected.flatMap(rate => {
						const options = { rate, rush, rule };
						if (quake) {
							options.targets = count;
							options.quakeTotals = split.value ? [rate * 3 / Number(split.value)] : [rate, rate * 3];
						}
						return equippedSkillHit(kind, mob, defense, options).map(n => n * (quake ? 3 : count));
					});
					const range = [Math.min(...damage), Math.max(...damage)];
					const tr = add(rows, "tr");
					add(tr, "th", "#" + id + " " + enemy).scope = "row";
					add(tr, "td", formatRange(...range));
					add(tr, "td", range[0] < hp && range[1] >= hp && (selected.length > 1 || (quake && !split.value))
						? "条件・乱数次第で致死" : survival(range, hp));
				}
			}
			level.onchange = () => { if (custom) custom.value = ""; run(); };
			if (custom) custom.oninput = () => { if (custom.value) level.value = ""; run(); };
			if (amount) amount.oninput = run;
			if (split) split.onchange = run;
			scope.onchange = updateEnemies;
			updateEnemies();
		}
		skill.onchange = change;
		change();
	};
}

function comparisonNote(kind, rush) {
	if (kind === "hell") return "物理版のみ。念魔法版は個別画面で比較してください。" + (rush ? "爆裂を適用中。" : "");
	if (kind === "earthquake") return "分散人数は3発とも同じと仮定。" + (rush ? "爆裂を適用中。" : "");
	return "掲載表を超える実測もあります。仮倍率の入力を優先します。";
}
