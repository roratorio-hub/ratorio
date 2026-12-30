import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";
import { frostExamples } from "./monster-field-skills.js";
import { monsterSpellTables, shieldRate } from "./monster-skill-level-reports.js";
import { stormGustRate } from "./monster-skill-conditions.js";
import { pressureDamage } from "./monster-special-damage.js";

const odile = "https://siarodiary.blog.fc2.com/blog-entry-345.html";
export const reflectionChange = "https://ragnarokonline.gungho.jp/cms/news/286";

// 各個体の実測、採用Lv、保留中の掲載値がない時だけ比較する。範囲の端は実戦の上下限ではない。
export function referenceEstimate(model, skill, reportedSkillModel, stats) {
	if (["tetra", "spell"].includes(model.kind) && !(stats.matk > 0)) return null;
	if (model.kind === "melee" && !(stats.atk > 0)) return null;
	if (model.kind === "judgement" && skill === "デモニックヘルジャッジメント") {
		const catalog = getMonsterSkillCatalog(1567);
		const ref = reportedSkillModel(1567, catalog, skill);
		if (!(stats.atk > 0) || ref?.kind !== model.kind || ref.element !== model.element || ref.rates?.[0] !== 1000) return null;
		const older = "https://siarodiary.blog.fc2.com/blog-entry-811.html";
		const rateCases = [
			{ rate: 1000, reports: [{ id: 1567, name: catalog.name, source: ref.source, basis: "約70回の被弾から推定" }] },
			{ rate: 10000, reports: [{ id: 1347, name: "堕落の魔眼（三次職）", source: older, basis: "2025年1月の旧実測" }] },
		];
		const rows = model.chooseRange ? rateCases.flatMap(c => [false, true].map(ranged => ({ ...c, ranged }))) : rateCases;
		return { ...model, rateCases: rows, compareRange: model.chooseRange, retainLimit: true, label: "別条件の10倍・旧100倍を仮定",
			commonHit: { source: ref.source, otherSource: older, note: "2025年7月の使用Lv調整前を含む比較です。現在の倍率は未確認。" +
				(model.chooseRange ? "近距離と遠距離で耐性を分けます。" : "調整対象のため遠距離で計算します。") } };
	}
	if (model.kind === "reflect" && model.shield && skill === "リフレクトシールド") {
		const rateCases = Array.from({ length: 10 }, (_, i) => ({ level: i + 1, rate: shieldRate(i + 1) }));
		return { ...model, rateCases, label: "同名技の仮Lv1～10・近接反射",
			commonHit: { source: model.source, otherSource: "https://rotool.gungho.jp/skill/CR_REFLECTSHIELD",
				note: "同名技のLv別に、現在の与ダメージ・反射耐性と敵の反射上限で比較します。使用Lvは未確認です。" } };
	}
	if (model.kind === "frostField" && skill === "フロストフィールド") {
		const damageCases = frostExamples.map(({ role, raw }) => ({ role, options: { raw } }));
		return { ...model, damageCases, retainLimit: true, label: "別戦闘の被弾2例を仮定・この敵は未実測",
			commonHit: { source: frostExamples[0].source, note: "壁役と支援役の報告を別々に水耐性適用前へ戻して試算します。発動元・他の軽減は不明で、表示値は威力の上限ではありません。" } };
	}
	if (skill === "インベナム" && model.kind === "melee" && model.playerReference &&
		model.bonusPerLevel === 15 && model.proposals[0]?.rate === 100) {
		const rateCases = Array.from({ length: 10 }, (_, i) => ({ level: i + 1, rate: 100, bonus: (i + 1) * model.bonusPerLevel }));
		return { ...model, rateCases, label: "毒属性1発・仮Lv1～10の加算",
			commonHit: { source: model.source, note: "同名技の基本倍率100%にLv別の追加ダメージを仮定。使用Lv・敵側の加算順は未確認。倍率と加算量は別々に指定できます。" } };
	}
	if (model.kind === "pressure" && skill === "プレッシャー") {
		const rateCases = Array.from({ length: 5 }, (_, i) => ({ level: i + 1, fixedDamage: pressureDamage(i + 1) }));
		return { ...model, rateCases, label: "同名技の仮Lv1～5・使用Lv未確認",
			commonHit: { source: model.source, note: "固定ダメージと現在SPの減少をLv別に比較します。敵版の威力は未確認です。" } };
	}
	if (model.kind === "reflect" && skill === "Mリフレクトダメージ" && !model.reflection && !model.shield) {
		return { ...model, rateCases: [10, 100].map(rate => ({ rate, source: reflectionChange })), retainLimit: true,
			label: "他個体の反射率10%・100%で比較",
			commonHit: { source: reflectionChange, note: "公式変更対象の8体での変更後・変更前の値です。この敵の反射率と上限は未確認です。" } };
	}
	if (skill === "Mストームガスト" && model.kind === "spell" && model.variableHits) {
		const { source, rates } = monsterSpellTables.get(skill);
		const rateCases = rates.map((rate, i) => ({ rate, reports: [{ name: "敵用掲載表", source, basis: "Lv" + (i + 1) }] }));
		// 精霊からの推定は通常版Lv相当。敵専用のLvとは別に表示する。
		for (let lv = 8; lv <= 10; lv++) {
			rateCases.push({ rate: stormGustRate(lv), reports: [{ name: "旧オディール・精霊から推定", source: odile, basis: "通常版Lv" + lv + "相当" }] });
		}
		return { ...model, rateCases: rateCases.sort((a, b) => a.rate - b.rate), label: "水魔法1発の候補・使用Lv未確認",
			commonHit: { source, otherSource: odile, note: "2018年の精霊への報告は同名プレイヤー技の現在の倍率に換算した参考値です。凍結や移動で変わる命中数を指定できます。" } };
	}
	const tetra = skill === "テトラボルテックス" && model.kind === "tetra";
	const impulse = skill === "ダークインパルス" && model.kind === "melee" && model.divisions === 3;
	if (!tetra && !impulse) return null;
	const id = tetra ? 1559 : 2332;
	const origin = getMonsterSkillCatalog(id);
	const reference = reportedSkillModel(id, origin, skill);
	const initial = reference?.initial;
	if (!initial?.interval || reference.kind !== model.kind || reference.element !== model.element ||
		initial.sample.spirit || initial.sample.observations.length < (tetra ? 4 : 6)) return null;
	const { rate, interval: [low, high], sample: { source } } = initial;
	if (!(0 < low && low <= rate && rate <= high)) return null;
	if (impulse && (!reference.resBeforeRate || low !== high || reference.divisions !== 3)) return null;
	const rateCases = [...new Set([low, rate, high])].map(value => ({
		rate: value, reports: [{ id, name: origin.name, source, basis: value === rate ? "被弾から推定" : value === low ? "逆算下端" : "逆算上端" }],
	}));
	const note = tetra
		? "デミフレイヤの念鎧4条件から推定した1段の倍率を仮定。無・地・水・火の順に鎧相性を計算し、回復なしで合計します。"
		: "迷宮のダークロードの調整前の闇鎧6条件と同じくRES軽減後に倍率を適用する仮説。闇鎧以外の武器Atk部分は未検証です。3分割の合計で、連射は含みません。";
	return { ...model, ...(impulse ? { resBeforeRate: true } : {}), rateCases, retainLimit: true,
		label: (tetra ? "デミフレイヤの4段" : "迷宮のダークロードの旧倍率") + "を仮定・この敵は未実測",
		commonHit: { source, otherSource: model.source, note } };
}
