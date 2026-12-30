/**
 * 上位精霊と同じ個体・使用名で、プレイヤー側の数値も読めたもの。
 * 防御不明の報告を精霊の observations に混ぜない。ここで仮定した装備・支援は
 * 照合だけに使い、画面の被ダメージは常にプレイヤーの現在の装備で計算する。
 */
import { equippedSkillHit } from "./monster-skill-damage.js";
import { matchingRates, commonRates } from "./monster-skill-observation.js";
import { ELM_ID_DARK, ELM_ID_POISON, ELM_ID_VANITY } from "../const/EnumElmId.js";
import { zokusei } from "../data/element-affinity.dat.js";

const eagle = "https://ro-eagle.hatenablog.com/entry/";
const affinity = (armor, element) => 100 + zokusei[armor * 10 + 1][element];

function airboat({ sample, rate }) {
	const observed = 186963;
	const armorRate = affinity(ELM_ID_VANITY, sample.element);
	const { atk } = sample.stats;
	// 鎧相性100%・ECなし・DEF合計が0以上かつAtk未満・100%刻みと仮定。
	// その範囲で被弾から得られる整数倍と精霊の逆算結果を別々に求める。
	const multiple = Math.ceil(observed / atk);
	const requiredDef = atk * multiple - observed;
	const [hit] = equippedSkillHit("venom", sample.stats, {
		resist: {}, armorRate, energyRate: 0, hard: requiredDef, soft: 0,
	}, { rate });
	return {
		source: eagle + "2025/08/11/183028",
		image: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20250811/20250811155122.png",
		kind: "exactVenom", observed, requiredDef, hit,
		conditional: armorRate === 100 && rate === multiple * 100 && hit === observed,
	};
}

function tumbleRing({ sample, rate }) {
	// 概数は乱数の上下限ではない。ceil((Atk × 倍率 − DEF) × 相性) が
	// 報告範囲に入るために必要な整数DEFの範囲を鎧ごとに求める。
	const observed = [6000, 7000];
	function requiredDef(armor) {
		const base = sample.stats.atk * rate / 100;
		const factor = affinity(armor, sample.element) / 100;
		return [Math.ceil(base - observed[1] / factor), Math.ceil(base - (observed[0] - 1) / factor) - 1];
	}
	return {
		source: "https://blog.livedoor.jp/alstroemeria72ck/archives/30418698.html",
		kind: "approximateVenom", observed, neutralDef: requiredDef(ELM_ID_VANITY), darkDef: requiredDef(ELM_ID_DARK),
	};
}

function aquila({ sample }) {
	// 金剛90%を仮定し、分割後の表示値を照合。未報告のMDEF・装備補正が
	// 混じるので共通範囲は基礎倍率として採用しない。別キャラの報告も独立。
	const armorRate = affinity(ELM_ID_POISON, sample.element);
	const effective = (element, category, buffRate, low, high = low) => matchingRates(rate =>
		equippedSkillHit("spell", sample.stats, { armorRate, resist: { element, category }, buffRate }, { rate })
			.map(hit => Math.floor(hit / 7)), low, high);
	const observed = { before: 14490, after: [949, 1300], other: 5000 };
	const before = effective(50, 0, 90, observed.before);
	const after = effective(95, 0, 90, ...observed.after);
	return {
		source: "https://ameblo.jp/ro-chucky/entry-12891206008.html",
		otherSource: eagle + "2025/08/19/110159",
		kind: "holyResistance", observed, before, after, shared: commonRates(before, after),
		other: effective(95, 40, 0, observed.other),
	};
}

function fallenAngel({ sample, rate, interval }) {
	// ステータス欄のMDEFは左が減算、右が除算。記載のない軽減を加えない。
	const defense = { mSoft: 300, mHard: 100, mres: 34, armorRate: 100, resist: { category: 65, element: 95 } };
	const rangeAt = rate => equippedSkillHit("spell", sample.stats, defense, { rate });
	const observed = [10000, 15000];
	const compatible = matchingRates(rangeAt, ...observed);
	return {
		kind: "cloudRange", source: eagle + "2025/10/04/101719", observed, predicted: rangeAt(rate),
		compatible, shared: commonRates(compatible, interval),
	};
}

const comparisons = new Map([
	["MD_Airboat_Boss/ベナムフォグ", airboat],
	["EP18_TUMBLE_RING/ベナムフォグ", tumbleRing],
	["EP19_MD_AQUILA/Mレイオブジェネシス", aquila],
	["MD_EP20_FALLENANGEL/Mクラウドキル", fallenAngel],
]);

export function compareSpirit(initial) {
	const { sample } = initial;
	if (!sample.spirit) return null;
	return comparisons.get(sample.key + "/" + sample.skill)?.(initial) ?? null;
}
