import { ELM_ID_DARK, ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_VANITY, ELM_ID_UNDEAD, ELM_ID_WATER } from "../const/EnumElmId.js";
import { subtractPercent } from "./incoming-defense.js";

const rigel = "https://ameblo.jp/romecha/entry-12961528194.html";
const fly = "https://note.com/ihsaraza/n/n24b339c84467";
const hunter = "https://rrenewal-ro.daa.jp/skill_rb_hunter.html";

// 1回あたりのHP減少率と回数の報告。使用スキルLvやAtk倍率には変換しない。
export const gravityReports = [
	{ id: 1873, key: "JP_E_MONSTER_220" },
	{ id: 1874, key: "JP_E_MONSTER_221" },
	{ id: 1875, key: "JP_E_MONSTER_222" },
].map(row => ({
	...row, skill: "グラデュアルグラビティ", level: 270, hp: 666666666, percent: 90, ticks: 3,
	source: "https://idavollpanda.blog.fc2.com/blog-entry-482.html",
}));
gravityReports.push({
	id: 1997, key: "MD_S_HELL_FLY", skill: "ブレイジングイラプション", level: 320, hp: 66666666,
	percent: 90, ticks: 1, source: fly,
	note: "ノーマルの赤いハエで目印が付いた時にHPの約9割を失った報告。この技と仮定。最大HPと現在HPのどちらが基準かは未確定です。",
});

export function applyGravityReport(model, id, catalog, stats) {
	const entry = gravityReports.find(r => r.id === id && r.key === catalog.key &&
		r.skill === model.hpSkill && catalog.skills.includes(r.skill));
	if (!entry || entry.level !== stats.level || entry.hp !== stats.hp) return model;
	return { ...model, gravityReport: entry, label: "攻略報告のHP割合で試算", source: entry.source };
}

// 状態が成立した場合の1回分。成功率、付与時の攻撃、装備の状態異常耐性は扱わない。
const statusGuide = "https://ragnarokonline.gungho.jp/playmanual/novice/rearing.html";
const poisonReport = "https://siarodiary.blog.fc2.com/blog-entry-947.html";
const bleeding = {
	kind: "afterEffect", bleeding: true, armor: false, element: ELM_ID_VANITY, label: "出血成立後・10秒ごとの仮定",
	source: statusGuide, otherSource: "https://wikiwiki.jp/mobbreeder/状態異常",
	effects: [{ name: "出血（10秒ごと）", damage: [200, 800], bleeding: true }],
	note: "公式ではHP25%以下でも減り戦闘不能になる効果です。間隔と減少量は旧資料の概数です。",
};

const petrification = {
	kind: "petrification", element: ELM_ID_VANITY, armor: false, label: "石化後のHP減少を試算",
	source: "https://ragnarokonline.gungho.jp/playmanual/novice/rearing.html",
};

// 技自体はHPを減らさない。成立後の状態異常だけを個別欄で比較する。
export const statusEffects = new Map([
	["ワイドストーン", { group: "ailment", effect: "範囲内に石化を付与", loss: petrification }],
	["ワイドブリーディング", { group: "ailment", effect: "範囲内に出血を付与", loss: bleeding }],
	["ドラゴンフィアー", { group: "ailment", effect: "状態異常を付与（出血が成立した場合のみ下記を適用）", loss: bleeding }],
]);

export function statusEffectModel(catalog, skill) {
	const model = statusEffects.get(skill)?.loss;
	if (!model || !catalog?.skills.includes(skill)) return null;
	if (model.kind === "petrification" && catalog.status === "名前・能力値一致") return { ...model, stoneLoss: true };
	return model;
}

// 状態耐性は付与の可否にだけ使用。毒属性耐性とは別。装備変更前に成立した場合は対象外。
export function effectDamage(effect, hp, defense = {}) {
	if (effect.bleeding && defense.bleedingResistance >= 100) return [0, 0];
	if (effect.damage) return effect.damage;
	const value = Math.floor(hp * effect.percent / 100);
	return [value, value];
}

// ★4の戦闘中の被弾。発生元・他の軽減は不明。念鎧での水相性は等倍。
// 共通の威力には換算できないため、装備を比較する入力例として別々に残す。
export const frostExamples = [
	{ role: "火力兼壁", element: 10, observed: 310000 },
	{ role: "支援", element: 55, observed: 80000 },
].map(row => ({ ...row, raw: Math.floor(row.observed * 100 / (100 - row.element)),
	source: "https://kihomiver6.hatenablog.jp/entry/2026/08/30/100412" }));

// 仮Lvの並びは利用者の仮説。グローザの吸血と同じ技かどうかは未確認。
export const bloodTables = Object.freeze({
	A: Object.freeze([10, 30, 50, 70, 90]),
	B: Object.freeze([20, 40, 60, 80, 90]),
});
// 同じ割合は一覧でも実測照合でも1件として扱う。
export const bloodRates = Object.freeze([...new Set(Object.values(bloodTables).flat())].sort((a, b) => a - b));
// インフェルノ（3次）初回の吸血。7回のHP減少からスキルID・発動回数は断定できない。
export const grozaRates = Object.freeze([20, 40, 60, 60, 60, 40, 20]);
export const grozaDetailSource = "https://siarodiary.blog.fc2.com/blog-entry-892.html";
export const grozaSource = "https://nyamen2828.blog.fc2.com/?no=1323";

export function fieldSkill(skill, key) {
	switch (skill) {
	case "ワイドブラッド":
		return {
			kind: "wideBlood", armor: false, element: ELM_ID_VANITY, label: "最大HPの10～90%・仮Lv別に2案を比較",
			source: key === "ILL_BOMI" ? "https://ragnaplace.com/pt/jro/mob/3756/illbomi" : null,
			note: key === "ILL_BOMI" ? "通常のボミの待機時は掲載Lv1、詠唱0.5秒・再使用30秒。Lv1が10%か20%か、実際の間隔も未確認です。" : "通常のボミとは別個体。使用Lvは未確認です。",
		};
	case "イービルランド":
	case "デモニックイービルランド": {
		const demonic = skill === "デモニックイービルランド";
		return {
			kind: "evilLand", demonic, element: demonic ? ELM_ID_DARK : ELM_ID_UNDEAD, chooseElement: true,
			label: "毎秒の固定値・" + (demonic ? "闇" : "不死") + "属性の仮説",
			source: demonic ? "https://gemma.mmobbs.com/test/read.cgi/ragnarok/1611661556/896-905"
				: "https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm",
			note: demonic ? "呪殺のアムダライスには軽減できなかったとの報告もあります。闇属性と毎秒の発生は仮定です。"
				: "旧資料では闇鎧・不死鎧でも防げず、RR後は回復のみとの記載あり。現行のHP被害・不死属性・間隔は未確認です。",
		};
	}
	case "Mポイズンスモーク": {
		const observed = key === "ECO_ANGRA_MANTIS" || key === "ECO_POISON_TOAD";
		return {
			kind: "afterEffect", armor: false, element: ELM_ID_VANITY, label: "新毒成立後の比較",
			source: statusGuide, otherSource: poisonReport,
			effects: [
				{ name: "トキシン（10秒ごと）", damage: [1, 1] },
				{ name: "マジックマッシュルーム（4秒ごと）", percent: 3 },
			],
			note: (observed ? "この個体で新毒3種・20秒の報告があります。" :
				"猛毒のAマンティス、猛毒の大口蛙での報告を比較に使います。この個体での毒の種類・持続時間は未確認です。") +
				"HP減少がある2種を別々に試算。3%は最大HP基準で切り捨てを仮定。パラライズやSP減少は含みません。",
		};
	}
	case "Mホワイトインプリズン":
		return {
			kind: "afterEffect", armor: false, element: ELM_ID_VANITY, label: "解除時・プレイヤー版の比較",
			source: "https://rotool.gungho.jp/skill/WL_WHITEIMPRISON", otherSource: "https://siarodiary.blog.fc2.com/blog-entry-948.html",
			effects: Array.from({ length: 5 }, (_, i) => ({ name: "同名技Lv" + (i + 1), damage: [400 * (i + 1), 400 * (i + 1)] })),
			note: "解除時の1回分。敵版のスキルLv・ダメージは未確認で、範囲の検証結果から威力を推定していません。",
		};
	case "ストーンカース":
		return { ...petrification };
	case "ベナムダスト":
		return {
			kind: "poisonTicks", element: ELM_ID_VANITY, armor: false, label: "通常毒のHP減少を試算",
			source: "https://ragnarokonline.gungho.jp/playmanual/novice/rearing.html",
		};
	case "グラデュアルグラビティ":
		return {
			kind: "gravity", hpSkill: skill, element: ELM_ID_VANITY, armor: false, label: "HP割合で試算",
			source: "https://suzurog.fc2.net/blog-entry-25.html",
			flyReport: ["MD_S_HELL_FLY", "MD_S_G_HELL_FLY"].includes(key) ? fly : null,
		};
	case "エイムドシャワー":
	case "ブレイジングイラプション":
		return {
			kind: "gravity", hpSkill: skill, element: ELM_ID_VANITY, armor: false,
			label: "目印がある場合のHP割合を仮定", source: fly,
			note: "青いハエの目印が条件とされます。攻撃範囲と命中回数は別です。" +
				(key === "MD_S_H_HELL_FLY" ? "インフェルノの赤いハエは即死報告あり。割合は未確定です。" : ""),
		};
	case "Mフライデーナイトフィーバー":
		return {
			kind: "gravity", hpSkill: skill, element: ELM_ID_VANITY, armor: false,
			label: "狂乱成立後・毎秒のHP減少", statusPercent: 1,
			note: "公式の狂乱状態の効果はLvにかかわらず毎秒1%。敵版でも同じ状態になると仮定。付与時の直接攻撃・成功率・持続時間・SP減少は含みません。",
			source: "https://ragnarokonline.gungho.jp/news/information/jf0lnt0000004i34.html",
		};
	case "シードトラップ":
		return {
			kind: "seedTrap", element: ELM_ID_VANITY, label: "軽減前の値で比較", source: rigel,
			seedReport: key === "JP_E_MONSTER_375" ? "https://kihomiver6.hatenablog.jp/entry/2026/08/30/100412" : null,
		};
	case "フロストフィールド":
		return { kind: "frostField", element: ELM_ID_WATER, label: "軽減前の値で比較", source: rigel };
	case "M振動残響":
		return {
			kind: "reverberation", element: ELM_ID_VANITY, label: "分散人数で比較",
			source: "https://ro.dewassyoi.com/tiamat-ye/tiamat-ye-equip/",
		};
	case "クレイモアトラップ":
		return { kind: "claymore", element: ELM_ID_FIRE, label: "同名の罠の式で試算", source: hunter };
	case "ランドマイン":
		return { kind: "landMine", element: ELM_ID_EARTH, label: "同名の罠の式で試算", source: hunter };
	default:
		return null;
	}
}

const trapNote = "同名のプレイヤー技から仮定。敵のLv・Dex・Intと鎧相性を使用。トラップ研究は0、DEFと各種耐性は除外。敵専用の補正は未確認。";

export const fieldRules = {
	wideBlood: { armor: false, note: "1回ごとに最大HPに割合を掛け、端数切り捨てを仮定。装備耐性は適用しません。" },
	evilLand: { note: "固定値そのままと、属性が効く場合を比較。DEF・MDEF・RES・MRES・EC等は除外します。" },
	poisonTicks: { armor: false, note: "通常毒にかかった場合のHP減少のみ。装備の毒状態耐性100%以上で付与を防ぐと仮定。猛毒・新毒、ベナムフォグは別の効果です。" },
	gravity: { armor: false, note: "1回ごとにHP割合を計算し、端数は切り捨てます。防御値・鎧・支援は除外。発動条件と中断は対象外です。" },
	afterEffect: { armor: false, note: "状態成立後または解除時の仮定。防御・耐性で減少量を割り引きません。" },
	petrification: { armor: false, note: "石化が成立した場合のHP減少のみ。成功率、持続時間、攻撃による解除は計算しません。防御値・鎧・支援は除外します。" },
	seedTrap: { magic: true, note: "無属性魔法と仮定。念鎧とECで軽減、黄金蟲カードで無効。MDEF等の影響は未確認です。" },
	frostField: { note: "水属性の鎧相性と水属性耐性で比較。黄金蟲カードを貫通。防御値や後続のライトニングジャッジメント増幅は含みません。" },
	reverberation: { note: "ハイドリヒの攻略報告から、1個分の威力を人数で等分し無属性の鎧相性を適用する仮説。物理・魔法の内訳や他の軽減は未確認です。" },
	claymore: { note: trapNote + " 複数人への分散を仮定します。" },
	landMine: { note: trapNote + " 単体の1発分。スタンは対象外です。" },
};

function loss(maxHp, currentHp, { basis, rate }) {
	return Math.floor((basis === "current" ? currentHp : maxHp) * rate / 100);
}

// 公式の下限25%を切り上げ、減少量は旧資料の最大HP1%を切り捨てると仮定。
// 既に下限を下回っている場合も、現在HPを引き上げない。
export function stoneImmunity(defense) {
	if (defense.armorElement === ELM_ID_UNDEAD) return "不死鎧";
	if (defense.stoneResistance >= 100) return "装備の石化耐性100%以上";
	return null;
}

function petrificationLoss(maxHp, currentHp) {
	const available = Math.max(0, currentHp - Math.ceil(maxHp / 4));
	return Math.min(Math.floor(maxHp / 100), available);
}

// 回復は生存している時だけ、次の被弾の直前に適用。現在HP基準なら毎回再計算する。
function hpSequence({ maxHp, currentHp, ticks, recovery = 0, ...options }, calculateLoss) {
	const sequence = [];
	for (let i = 0; i < ticks; i++) {
		const damage = calculateLoss(maxHp, currentHp, options, i);
		const remaining = Math.max(0, currentHp - damage);
		sequence.push({ currentHp, damage, remaining });
		if (!remaining) break;
		currentHp = Math.min(maxHp, remaining + recovery);
	}
	return sequence;
}

export function gravitySequence(options) {
	return hpSequence(options, loss);
}

export function grozaTrial({ maxHp, currentHp, recovery }) {
	const damage = grozaRates.map(rate => loss(maxHp, currentHp, { basis: "max", rate }));
	const simulate = heal => hpSequence({ maxHp, currentHp, recovery: heal, ticks: damage.length },
		(_max, _current, _options, i) => damage[i]);
	const sequence = simulate(recovery);
	// 各回の間に同量を回復する場合の生存下限。初撃で倒れる場合は回復できない。
	let low = 0, high = maxHp;
	if (currentHp <= damage[0]) return { damage, sequence, minimumHeal: null };
	while (low < high) {
		const mid = Math.floor((low + high) / 2);
		if (simulate(mid).at(-1).remaining > 0) high = mid;
		else low = mid + 1;
	}
	return { damage, sequence, minimumHeal: low };
}

export function petrificationSequence({ maxHp, currentHp, ticks }) {
	return hpSequence({ maxHp, currentHp, ticks }, petrificationLoss);
}

// 旧資料の対PCの通常毒。最大HPの25%を下回っている場合は回復させない。
function poisonLoss(maxHp, currentHp) {
	const available = Math.max(0, currentHp - Math.ceil(maxHp / 4));
	return Math.min(Math.floor(maxHp * 15 / 1000) + 3, available);
}

export function poisonSequence({ maxHp, currentHp, ticks }) {
	return hpSequence({ maxHp, currentHp, ticks }, poisonLoss);
}

export function fieldHit(kind, mob, defense, options) {
	const { raw, divisor = 1, level, currentHp, maxHp } = options;
	const armor = Math.max(0, defense.armorRate ?? 100);
	let damage;
	switch (kind) {
	case "wideBlood":
		damage = loss(maxHp, currentHp, { basis: "max", rate: options.rate });
		break;
	case "evilLand":
		damage = options.landMode === "fixed" ? raw : Math.floor(raw * armor / 100);
		if (options.landMode !== "fixed" && options.landMode !== "armor") damage = subtractPercent(damage, defense.resist.element);
		break;
	case "afterEffect":
		return effectDamage(options.effect, maxHp, defense);
	case "poisonTicks":
		damage = defense.poisonResistance >= 100 ? 0 : poisonLoss(maxHp, currentHp);
		break;
	case "gravity":
		damage = loss(maxHp, currentHp, options);
		break;
	case "petrification":
		// 一覧も個別欄も同じ25%下限を使う。途中で下限に到達した後は減らさない。
		damage = stoneImmunity(defense) ? 0 : Math.min(Math.max(0, currentHp - Math.ceil(maxHp / 4)),
			petrificationLoss(maxHp, currentHp) * (options.ticks ?? 1));
		break;
	case "seedTrap":
		damage = subtractPercent(Math.floor(raw * armor / 100), defense.energyRate);
		break;
	case "frostField":
		damage = subtractPercent(Math.floor(raw * armor / 100), defense.resist.element);
		break;
	case "reverberation":
		damage = Math.floor(raw * armor / (100 * divisor));
		break;
	case "landMine":
	case "claymore": {
		// プレイヤー側 ApplyMineTrapFormula と同じ基本項。分散のあるクレイモアは
		// 参考資料の 1 / 対象数 + 0.08 を使い、各段階の切り捨てを分ける。
		const base = Math.floor(mob.dex * (300 + mob.level) * (35 + mob.int) * level / 3500);
		// 900 × 1.08 など整数に戻る組合せで、浮動小数の誤差を切り上げない。
		const [numerator, denominator] = kind === "claymore" ? [100 + 8 * divisor, 100 * divisor] : [1, 1];
		return [90, 110].map(p => Math.ceil(Math.floor(base * p / 100) * numerator * armor / (denominator * 100)));
	}
	default:
		throw new Error("未対応の設置スキルです");
	}
	return [damage, damage];
}
