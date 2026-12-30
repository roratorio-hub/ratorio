/**
 * 敵の使用名と実装IDは別。個体別の推定は公式キーと使用名の両方で限定する。
 * 2026-12-29 の all-mobs 照合結果のうち hit / range / patch を採用。
 * 上位精霊の測定は別枠の参考試算として扱う。
 */
import {
	ELM_ID_VANITY, ELM_ID_FIRE, ELM_ID_EARTH, ELM_ID_HOLY, ELM_ID_POISON, ELM_ID_WATER, ELM_ID_UNDEAD,
} from "../const/EnumElmId.js";

import { applyDefenseBuffs, mitigateHit, subtractPercent, maxPainDamage } from "./incoming-defense.js";
import { zokusei } from "../data/element-affinity.dat.js";
import { fieldRules, fieldHit } from "./monster-field-skills.js";
import { conditionalModel } from "./monster-skill-conditions.js";
import { combinedPhysicalHit, grandCrossHit } from "./monster-physical-skills.js";
import { specialSkill, reflectedDamage, pressureDamage } from "./monster-special-damage.js";

const eagle = "https://ro-eagle.hatenablog.com/entry/";
const diary = "https://siarodiary.blog.fc2.com/blog-entry-";
const patch = "https://ragnarokonline.gungho.jp/cms/news/286";

const criticalReports = new Map([
	["SALAMANDER", "2025/08/02/211231"], ["HYDRO", "2025/08/02/211231"],
	["JP_MAZEMOB_18", "2025/08/02/211231"], ["MD_N_ARENA_10", "2025/08/08/150734"],
	["JP_MAZEMOB_120", "2026/08/09/172306"], ["JP_MAZEMOB_126", "2026/08/24/225752"],
	["EP19_MD_AQUILA", "2025/08/19/110159"], ["JP_MAZEMOB_67", "2025/11/18/153804"],
]);

const infernoAuraDamage = 400000;
const aura = new Set(["RETRIBUTION", "OBSERVATION", "SOLACE", "SHELTER"]);
const reflect = new Set([...aura, "CROW_BARON", "VOID_MIMIC", "ELDEST", "BOOK_OF_DEATH"]);

// 使用Lvを一意に決められないときは倍率候補と同じ順で併記する。
const observations = [
	{
		key: "G_RANDGRIS", skill: "ホーリーアタック", kind: "element", element: ELM_ID_HOLY,
		rates: [1000], levels: [10], source: eagle + "2023/04/11/235053",
	},
	{
		key: "JP_MAZEMOB_80", skill: "アシッドブレス", kind: "element", element: ELM_ID_POISON,
		rates: [300], levels: [3], source: eagle + "2026/03/17/160245",
	},
	{
		key: "MD_C_RAYDRIC", skill: "ファイアーアタック", kind: "element", element: ELM_ID_FIRE,
		rates: [1000], levels: [10], source: eagle + "2025/04/22/163430",
	},
	{
		key: "MD_C_RAYDRIC", skill: "グラウンドアタック", kind: "element", element: ELM_ID_EARTH,
		rates: [1000, 1100], levels: [10, 11], source: eagle + "2025/04/22/163430",
	},
	{
		key: "MD_ED_YGNIZEM", skill: "スパイラルピアース", kind: "spiral", element: ELM_ID_VANITY,
		rates: [150], levels: [1], source: eagle + "2026/08/07/005451",
	},
	{
		key: "RAYDRIC_H", skill: "スパイラルピアース", kind: "spiral", element: ELM_ID_VANITY,
		rates: [350], levels: [5], source: eagle + "2026/08/07/005451",
	},
	{
		key: "N_ARCLOUSE", skill: "ベナムフォグ", kind: "venom", element: ELM_ID_POISON,
		rates: [200], source: diary + "547.html",
	},
	{
		key: "ILL_SEDORA", skill: "ベナムフォグ", kind: "venom", element: ELM_ID_POISON,
		rates: [500], source: diary + "547.html",
	},
	{
		key: "MD_Airboat_Boss", skill: "デモニックヘルジャッジメント", kind: "judgement", element: ELM_ID_VANITY,
		rates: [1000], source: diary + "802.html",
	},
	...["MD_C_GHOUL", "BIJOU", "MD_ARIES"].map(key => ({
		key, skill: "Mジャックフロスト", kind: "jack", element: ELM_ID_WATER,
		rates: [3000], source: diary + "546.html",
	})),
];

function criticalModel(article) {
	return {
		kind: "critical", element: ELM_ID_VANITY, hypothetical: !article, label: article ? "実測例あり" : "未実測・推定",
		source: eagle + (article ?? "2025/08/02/211231"),
	};
}

function quakeModel() {
	return { kind: "earthquake", element: ELM_ID_VANITY, hypothetical: true, label: "仮説を比較", source: eagle + "2025/10/26/172110" };
}

export function skillPreset(catalog, skill) {
	if (!catalog || !catalog.skills.includes(skill)) return null;
	if (catalog.status === "能力値に差あり" && catalog.criticalStats && skill === "クリティカルスラッシュ") {
		return criticalModel();
	}
	// 形態指定時や敵の防御側だけに差がある場合は、その差に依存しない共通の仮説式に限定する。
	if (catalog.status === "形態指定" || (catalog.status === "能力値に差あり" && catalog.defenseOnly)) {
		if (skill === "クリティカルスラッシュ") return criticalModel();
		if (skill === "アースクエイク") return quakeModel();
		return null;
	}
	if (!["名前・能力値一致", "別表記候補"].includes(catalog.status)) return null;

	const key = catalog.key;
	const inferno = key?.match(/^MD_S_N_CP_(.+)$/)?.[1];
	if (skill === "キリングオーラ" && aura.has(inferno)) {
		return { kind: "fixed", element: ELM_ID_VANITY, fixedDamage: infernoAuraDamage, label: "公式告知", source: patch };
	}
	if (skill === "Mリフレクトダメージ" && reflect.has(inferno)) {
		return { kind: "reflect", reflection: 10, label: "公式告知", source: patch };
	}
	if (skill === "クリティカルスラッシュ") return criticalModel(criticalReports.get(key));
	if (skill === "アースクエイク") return quakeModel();
	const record = observations.find(row => row.key === key && row.skill === skill);
	return record ? { ...record, label: "実測から推定" } : null;
}

// 所持名から決まる防御条件。個体別の倍率を持つ skillPreset とは独立。
export function manualSkillModel(catalog, skill) {
	if (skill === "アースクエイク" && catalog?.archive?.skills.includes(skill) && !catalog.skills.includes(skill)) {
		return { ...quakeModel(), report: catalog.archive.source };
	}
	const model = conditionalModel(catalog, skill);
	if (model) return model;
	if (!catalog?.skills.includes(skill)) return null;
	const special = specialSkill(skill);
	if (special) return special;
	if (skill === "ケーンオブイビルアイ") {
		return { kind: "evilEye", element: ELM_ID_VANITY, manualFixed: true, label: "固定値入力" };
	}
	if (skill === "キリングオーラ") {
		const challenge = catalog.key?.match(/^MD_S_H_CP_(.+)$/)?.[1];
		const priorAura = aura.has(challenge) ? { value: 1000000, source: patch } : null;
		return { kind: "fixed", element: ELM_ID_VANITY, manualFixed: true, label: "固定値入力", ...(priorAura ? { priorAura } : {}) };
	}
	const kind = skill === "ベナムフォグ" ? "venom" : skill === "Mクラウドキル" ? "cloud" : null;
	return kind ? { kind, element: ELM_ID_POISON, manualRate: true, label: "倍率入力" } : null;
}

/** 実測報告の条件を再現する比較式。報告にない新しい装備補正をここに加えない。 */
export function estimateSkillHit(kind, mob, defense, { rate, rush = false, lex = false, ghost = false, dealt, quakeLevel, divisor, quakeTotals, targets = 1 } = {}) {
	const { atk, matk, level, str } = mob;
	switch (kind) {
	case "fixed":
		return [infernoAuraDamage, infernoAuraDamage];
	case "reflect": {
		const reflected = Math.floor(dealt / 10);
		return [reflected, reflected];
	}
	case "critical": {
		const critical = (atk + matk) * (rush ? 3 : 1) * (lex ? 2 : 1);
		// 念鎧の2報告では .5 の切り上げと切り捨ての双方がある。丸めを固定しない。
		if (ghost) return [Math.floor(critical / 4), Math.ceil(critical / 4)];
		return [critical, critical];
	}
	case "earthquake":
		if (!Number.isSafeInteger(targets) || targets < 1) throw new RangeError("EQの被弾人数は1以上の整数です");
		return [80, 120].map((p, i) => {
			const base = level + str + atk * p * (rush ? 3 : 1) / 100;
			// 倍率を3発にどう配分するかにかかわらず、毎発の被弾総数で必ず割る。
			const hit = quakeTotals ? base * quakeTotals[i ? quakeTotals.length - 1 : 0] / 300
				: quakeLevel == null ? base * rate / 100 : base * 5 * (quakeLevel + 1) / divisor;
			return Math.floor(Math.floor(hit) / targets);
		});
	case "venom": {
		if (defense.affinity <= 0) return [0, 0];
		const hit = Math.max(1, Math.ceil((atk * rate / 100 - defense.hard - defense.soft) * defense.affinity));
		return [hit, hit];
	}
	case "jack": {
		const { mHard, mSoft, size, race, monsterElement, affinity, element } = defense;
		const correction = (1000 + mHard) / (1000 + 10 * mHard) * size * race * monsterElement * affinity * element;
		return [70, 130].map(p => Math.max(1, Math.floor(matk * p * rate / 10000 * correction - mSoft)));
	}
	case "element":
	case "spiral":
	case "judgement":
		return [80, 120].map(p => {
			const { hard, soft, race, category, element, affinity, energy, res } = defense;
			const weapon = atk * p * (rush ? 3 : 1) / 100;
			if (kind === "judgement") {
				const damage = (level + str + weapon) * rate / 100 * (2000 + res) / (2000 + 5 * res);
				return Math.max(1, Math.floor(damage - soft));
			}
			const factor = category * element * (kind === "spiral" ? 1 : affinity);
			const base = (level + str + weapon * factor) * race;
			const damage = base * rate / 100 * (4000 + hard) / (4000 + 10 * hard);
			return Math.max(1, Math.floor((damage - soft) * (kind === "spiral" ? 1 : energy)));
		});
	default:
		throw new Error("未対応の敵スキル計算方式");
	}
}

// 専用の基礎式と「何が効くか」は別に管理する。DEF=0での実測はDEF無視の根拠にならない。
// 使用距離と貫通の参考 https://ro-eagle.hatenablog.com/entry/2025/10/26/172110
export const equippedRules = {
	...fieldRules,
	combined: { ranged: true, flatHard: true, ignoreRes: true, note: "Atk・Matkの複合攻撃。遠距離の1発分。" },
	melee: { note: "近距離物理。通常物理の防御を仮定。" },
	ranged: { ranged: true, note: "遠距離物理。通常物理の防御を仮定。" },
	maxPain: { note: "1回の攻撃による反射を試算。念鎧・EC・個体耐性などを反映。反射専用耐性は対象外です。他の人の攻撃は含みません。" },
	corrupt: { note: "不死鎧での最大HP比例ダメージを試算。ECを反映。それ以外の鎧は毒鎧での被弾例を基に、無属性近接・敵Atkの15%＋Lv＋Str・RES無視を初期設定とします。" },
	pulseII: { note: "敵Atkを基準に乱数なしと仮定。念属性の鎧相性とEC・金剛・うずくまるを反映。防御値と各種耐性は除外。" },
	ghostPulse: { magic: true, note: "念魔法版の仮説。鎧相性とECを反映。MDEFと各種耐性を無視。基礎値・MRESの扱いは不明のため軽減前の値を指定。" },
	tetra: { magic: true, mdefBase: 1000, note: "4発とも無属性耐性で軽減。鎧相性は無・地・水・火の順に判定。4発とも同じ倍率と支援状態で試算。" },
	spell: { magic: true, mdefBase: 1000, note: "魔法。除算MDEFの基準値を1,000と仮定。鎧相性・属性耐性・MRES・減算MDEF・支援を反映。" },
	hell: { armor: false, note: "近距離の無属性物理。無属性耐性を反映し、念鎧の相性は無視。倍率は仮のLv × 100%。" },
	grandCross: { magic: true, flatHard: true, note: "複合魔法。Lv＋STRを残してAtkに無属性耐性、INT＋Matkに攻撃属性の耐性。RES無視、MRESは魔法部分のみ。合計の半分に倍率を掛け、DEF・MDEFの合計を引き鎧相性を1回適用する仮説。" },
	selfDestruct: { note: "自爆時の敵の残りHPに火属性の鎧相性だけを掛ける仮説。火属性耐性、DEF・MDEFは無視。ECや特殊装備の効果は未確認です。" },
	darkBreath: { note: "現在HPの10% × 仮のLv。闇鎧・不死鎧で無効。他の耐性や支援は未確認のため除外。闇属性物理のダークネスブレスとは別の攻撃。" },
	element: { ranged: true, note: "遠距離物理。ボス・サイズ・属性相性などはAtk部分のみ、種族・遠距離耐性は全体。RESは通常物理と同じと仮定。" },
	spiral: { ranged: true, armor: false, note: "遠距離物理で5 Hit。無属性耐性はAtk部分に有効。念鎧の相性は無視。RESは通常物理と同じと仮定。" },
	judgement: { armor: false, note: "2024年の実測から推定。RES・減算DEFに加え、除算DEFと耐性も通常物理と同じと仮定。無属性耐性を適用し鎧相性は除外。" },
	jack: { magic: true, mdefBase: 1000, note: "水属性魔法。Matk±30%。実測に合わせて除算MDEFの式の基準値は1,000。MRES・ボス耐性等は通常魔法と同じと仮定。" },
	critical: { note: "Atk＋Matk。DEF・RES・一般の装備耐性を無視。念鎧、クリティカルスラッシュ専用耐性、ECと防御支援を反映。LAは2倍と仮定。" },
	venom: { note: "毒沼1回分。毒鎧・不死鎧で無効。毒属性耐性・ボス耐性は無視。DEF合計、鎧相性とECを反映。RESは未検証のため除外。" },
	cloud: { magic: true, note: "毒属性魔法1回分。毒属性耐性で軽減。鎧相性・MDEF・MRES・支援を通常魔法と同じ条件で試算。敵の使用Lvと倍率は未確認。" },
	earthquake: { magic: true, ghostAndECOnly: true, note: "3 Hit。仮倍率は500% × (Lv＋1)。各発を被弾した全員（本人・他プレイヤー・ホムンクルス・精霊）で割ってから念鎧とECを適用。3発の途中で人数が変わる場合は人数ごとに1発分を確認してください。" },
	evilEye: { magic: true, note: "魔法扱いの固定ダメージ1発分。念鎧とアンチマジックを反映。EC・魔法無効などは未確認のため除外。" },
	fixed: { ghostAndECOnly: true, note: "1回分の固定ダメージ。軽減は念鎧とECのみ。DEF・RES、装備耐性や他の防御支援は適用しません。" },
	reflect: { note: "反射が発動した場合の1回分。反射耐性を適用。発動率や周囲の攻撃による巻き込みは対象外。" },
	coma: { note: "ダークブレッシング（コーマ）が成功してHPが1になる場合の減少量です。成功率は計算しません。" },
	pressure: { note: "同名のプレイヤースキルの固定値を使った比較です。敵の使用Lvや軽減の可否は未確認です。" },
	stone: { note: "同名のプレイヤースキルを参考にした固定値の比較です。敵の威力と装備での軽減は未確認です。" },
};

// スキル単位の除外指定を描画・実測照合・計算のすべてに使う。
export function defenseRule(model, ranged) {
	const rule = { ...equippedRules[model.kind] };
	for (const field of ["ignoreHard", "ignoreSoft", "ignoreRes", "ignoreResists", "ignoredResists", "armor", "armorOnBase", "flatHard",
		"magicBonusPerRate", "rawInput", "halfVsPlayer", "resBeforeRate"]) {
		if (model[field] != null) rule[field] = model[field];
	}
	if (model.bonusPerLevel && model.levelReport) rule.weaponBonus = model.bonusPerLevel * model.levelReport.level;
	if (model.chooseRange && ranged != null) rule.ranged = ranged;
	else if (model.ranged != null) rule.ranged = model.ranged;
	return rule;
}

// 過去の照合帳は「残率」、計算機の装備データは「軽減率％」で持つ。
function fromObservation(d) {
	const percent = factor => Math.round((1 - (factor ?? 1)) * 1e8) / 1e6;
	const resist = {};
	for (const field of ["environment", "size", "category", "element", "monsterElement", "race", "longRange"]) {
		resist[field] = percent(d[field]);
	}
	return { ...d, resist, armorRate: (d.affinity ?? 1) * 100, energyRate: percent(d.energy) };
}

// 無属性の装備耐性は全段共通。鎧相性を変更する際に装備耐性を読み直さない。
const tetraElements = [ELM_ID_VANITY, ELM_ID_EARTH, ELM_ID_WATER, ELM_ID_FIRE];
export function tetraDamage(mob, defense, { rate, spread = 30, fog = false }) {
	const armor = zokusei[defense.armorElement * 10 + 1];
	const total = [0, 0];
	const hits = tetraElements.map(element => {
		const armorRate = 100 + armor[element];
		const range = equippedSkillHit("tetra", mob, { ...defense, armorRate }, { rate, spread, fog });
		total[0] += range[0];
		total[1] += range[1];
		return { element, armorRate, range };
	});
	return { hits, total };
}

// コラプトアンデッドの検証専用。防御無視は防御値・耐性・鎧相性・支援を渡さず、ECだけ別に比較する。
// 不死鎧の実測からの最大HP比や、他個体の初期値には転用しない。
export function corruptAttackTrial(mob, hp, energyRate = 0, rush = false) {
	const atk = mob.atk * (rush ? 3 : 1);
	const direct = Math.floor(atk * 150 / 100);
	const physical = equippedSkillHit("melee", mob, { resist: {} }, { rate: 150, rush });
	const maxHp = equippedSkillHit("corrupt", mob, { resist: {}, armorElement: ELM_ID_UNDEAD }, { rate: 150, maxHp: hp });
	return [
		{ label: "敵Atkのみ × 150%", before: [direct, direct] },
		{ label: "物理150%（Lv・Str・乱数込み）", before: physical },
		{ label: "最大HP × 150%", before: maxHp },
	].map(row => ({ ...row, after: row.before.map(n => subtractPercent(n, energyRate)) }));
}

// 不死鎧以外の仮説。乱数と15%はAtkだけにかける。RES無視でもDEF・装備耐性・ECは有効。
function corruptPhysicalRange(mob, defense, base, { ranged = false, rush = false, ignoreRes = true }) {
	const kind = ranged ? "ranged" : "melee";
	const settings = { ...equippedRules[kind], ignoreRes, deferRounding: true };
	const weapon = mob.atk * 15 * (rush ? 3 : 1);
	return [80, 120].map(p => mitigateHit(weapon * p / 10000, base, defense, settings));
}

export function corruptPhysicalHit(mob, defense, options = {}) {
	return corruptPhysicalRange(mob, defense, mob.level + mob.str, options);
}

export function corruptPhysicalTrial(mob, defense, options = {}) {
	const kind = options.ranged ? "ranged" : "melee";
	const rule = { ...equippedRules[kind], ignoreRes: options.ignoreRes ?? true };
	return [
		{ label: "Atk × 15%", damage: corruptPhysicalRange(mob, defense, 0, options) },
		{ label: "（Atk ＋ Lv ＋ Str）× 15%", damage: equippedSkillHit(kind, mob, defense, { rate: 15, rush: options.rush, rule }) },
		{ label: "Atk × 15% ＋ Lv ＋ Str", damage: corruptPhysicalHit(mob, defense, options), selected: true },
	];
}

// 不死鎧の条件を満たさないときは、現在の装備と区別した比較用にだけ使う。
export function corruptPreview(model, defense, maxHp, rate) {
	if (model.kind !== "corrupt" || model.hold) return null;
	const basis = model.armorReport ?? model.armorReference ?? model.initial;
	if (!basis?.rate) return null;
	const undead = { ...defense, armorElement: ELM_ID_UNDEAD };
	const damage = equippedSkillHit("corrupt", {}, undead, { maxHp, rate: rate ?? basis.rate });
	return { damage, rate: rate ?? basis.rate, current: defense.armorElement === ELM_ID_UNDEAD };
}

/** 現在の装備・ステータスを適用した1 Hit。分割表示の魔法は分割前の総量。 */
export function equippedSkillHit(kind, mob, defense, options = {}) {
	const rule = options.rule ?? equippedRules[kind];
	if (!rule) throw new Error("未対応の敵スキル計算方式");
	const d = defense?.resist ? defense : fromObservation(defense ?? {});
	const { rate, rush, lex } = options;
	const { atk, matk, level, str } = mob;
	const neutral = d.ghost ? 0.25 : 1;
	if (rule.magic && d.magicImmune) return [0, 0];
	if (fieldRules[kind]) return fieldHit(kind, mob, d, options);
	if (rule.rawInput) {
		const hit = mitigateHit(options.raw, 0, d, { ...rule, deferRounding: true });
		return [hit, hit];
	}
	switch (kind) {
	case "selfDestruct": {
		const hit = Math.max(0, Math.floor(options.enemyHp * d.armorRate / 100));
		return [hit, hit];
	}
	case "grandCross":
		return grandCrossHit(mob, d, rule, options);
	case "combined":
		return combinedPhysicalHit(mob, d, rule, options);
	case "evilEye": {
		const hit = subtractPercent(Math.floor(options.fixedDamage * neutral), d.antiMagic);
		return [hit, hit];
	}
	case "maxPain":
		return options.dealt.map(value => maxPainDamage(value, d, options.alreadyReduced));
	case "corrupt": {
		if (d.armorElement !== ELM_ID_UNDEAD) throw new RangeError("最大HP比の計算は不死鎧限定です。");
		const damage = Math.floor(options.maxHp * rate / 100);
		const hit = subtractPercent(damage, d.energyRate);
		return [hit, hit];
	}
	case "ghostPulse":
	case "pulseII": {
		const base = kind === "pulseII" ? atk * rate / 100 : options.raw;
		const damage = Math.floor(base * d.armorRate / 100);
		const hit = subtractPercent(subtractPercent(damage, d.energyRate), kind === "pulseII" ? d.pulseBuff : 0);
		return [hit, hit];
	}
	case "darkBreath": {
		const value = d.armorRate <= 0 ? 0 : Math.floor(options.currentHp * options.level / 10);
		return [value, value];
	}
	case "reflect":
		return reflectedDamage(mob, options);
	case "coma":
	case "pressure":
	case "stone": {
		const value = kind === "coma" ? Math.max(0, options.currentHp - 1)
			: kind === "pressure" ? pressureDamage(options.level) : options.fixedDamage;
		return [value, value];
	}
	case "critical": {
		let hit = (atk + matk) * (rush ? 3 : 1) * (lex ? 2 : 1);
		hit = subtractPercent(hit, d.criticalResistance, true);
		hit = applyDefenseBuffs(hit * neutral, d, true);
		// 念鎧の報告は .5 が上下両方に丸められている。
		return [Math.floor(hit), Math.ceil(hit)];
	}
	case "fixed":
	case "earthquake": {
		// DEF系・装備耐性の検証 https://siarodiary.blog.fc2.com/blog-entry-560.html
		// RES/MRESの検証 https://siarodiary.blog.fc2.com/blog-entry-666.html
		const base = kind === "fixed" && options.fixedDamage != null
			? [options.fixedDamage, options.fixedDamage] : estimateSkillHit(kind, mob, null, options);
		return base.map(value => Math.floor(Math.floor(value) * neutral * (100 - (d.energyRate ?? 0)) / 100));
	}
	case "cloud":
		if (d.armorRate <= 0) return [0, 0];
		return [mob.matkMin, mob.matkMax].map(value => mitigateHit(Math.floor(value * rate / 100), 0, d, rule));
	case "venom": {
		const armor = d.armorRate; // 毒鎧・不死鎧は共通の属性相性表で0%。
		if (armor <= 0) return [0, 0];
		const raw = atk * rate / 100 - d.hard - d.soft;
		const amount = Math.ceil(raw * armor / 100);
		const hit = Math.max(1, Math.floor(subtractPercent(amount, d.energyRate, true)));
		return [hit, hit];
	}
	default: {
		const settings = { ...rule, deferRounding: true };
		if (kind === "judgement") settings.ranged = options.ranged ?? !!rule.ranged;
		if (rule.magic) {
			if (rule.armor !== false && d.armorRate <= 0) return [0, 0];
			// スウィーティの実測表の逆算順のみ。通常魔法の順序は維持する。
			settings.armorAfterMdef = !!options.armorAfterMdef;
			const spread = options.spread ?? 30;
			return [100 - spread, 100 + spread].map(p => {
				const base = matk * p * rate / 10000;
				// ファイアーピラーの比較式。加算分はMatk乱数の外、装備軽減の前。
				const raw = rule.magicBonusPerRate
					? Math.floor(base) + Math.floor(rate * rule.magicBonusPerRate) : base;
				const hit = kind === "tetra" && options.fog ? raw * 0.75 : raw;
				return mitigateHit(hit, 0, d, settings);
			});
		}
		if (rule.resBeforeRate) {
			return [80, 120].map(p => mitigateHit(atk * p / 100 * (rush ? 3 : 1), level + str, d, {
				...settings, rateAfterRes: rate,
			}));
		}
		const spiralRush = kind === "spiral" && rush && options.spiralRush;
		const additive = spiralRush || (kind === "element" && rush && options.additiveRush);
		const multiplier = additive ? rate + 200 : rate;
		// 属性攻撃は武器Atkに加算、通常セイレンのスパイラルだけはLv＋Strにも加算する仮説。
		const affinity = rule.armorOnBase && rule.armor !== false ? Math.max(0, d.armorRate ?? 100) / 100 : 1;
		const base = (level + str) * (spiralRush ? multiplier : rate) / 100 * affinity;
		const weapon = atk * multiplier * (rush && !additive ? 3 : 1);
		return [80, 120].map(p => mitigateHit(weapon * p / 10000 + (rule.weaponBonus ?? 0), base, d, settings));
	}
	}
}
