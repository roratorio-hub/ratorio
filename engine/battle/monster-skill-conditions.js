/**
 * 使用名から試せる条件。値はユーザーが選ぶまで適用しない。
 * 照合帳の採用式、公式の使用スキル一覧、プレイヤー報告をそれぞれ独立させる。
 */
import {
	ELM_ID_VANITY, ELM_ID_FIRE, ELM_ID_WATER, ELM_ID_EARTH, ELM_ID_WIND, ELM_ID_POISON,
	ELM_ID_HOLY, ELM_ID_DARK, ELM_ID_PSYCO, ELM_ID_UNDEAD,
} from "../const/EnumElmId.js";
import { fieldSkill } from "./monster-field-skills.js";
import { sharedSkill } from "./monster-shared-spells.js";
import { monsterPhysicalSkill } from "./monster-physical-skills.js";
import { advancedSkill } from "./monster-advanced-skills.js";

const eagle = "https://ro-eagle.hatenablog.com/entry/";
const diary = "https://siarodiary.blog.fc2.com/blog-entry-";
const summary = eagle + "2025/10/26/172110";
const witch = eagle + "2026/11/17/191205";
const leyak = eagle + "2026/08/24/225752";
const bear = eagle + "2026/08/19/084148";
const kraken = eagle + "2026/09/01/152229";
const pharaoh = eagle + "2026/08/23/185424";
const judgementPatch = "https://ragnarokonline.gungho.jp/news/play/jf0lnt0000004jlx.html";
const rangedJudgement = new Set(["MD_C_HEMEL", "MD_C_CORRUPTION_ROOT", "MD_BROKEN_THANATOS", "JP_MD_C_CORRUPT_ROOT"]);
const tetra = "テトラボルテックス";

// 同名の通常個体、旧フェンリルには追加しない。公式に追加されたら重複表示を止める。
const reports = new Map([
	["MD_EP20_FALLENANGEL", { skills: ["Mジャックフロスト"], source: eagle + "2025/10/04/101719" }],
	["MD_MIGUEL", { skills: ["パルスストライクII"], source: diary + "909.html" }],
	["JP_MAZEMOB_127", { skills: [tetra], source: eagle + "2026/08/26/172047" }],
	["JP_MAZEMOB_124", { skills: ["アシッドデモンストレーション"], source: eagle + "2026/08/22/172046" }],
	["JP_MAZEMOB_123", { skills: [tetra], source: diary + "887.html" }],
	["JP_MAZEMOB_120", { skills: ["Mサイキックウェーブ", "Mレイオブジェネシス"], source: eagle + "2026/08/09/172306" }],
	["JP_MAZEMOB_125", { skills: ["ダークネスブレス", "サンダーブレス"], source: pharaoh }],
	["JP_MAZEMOB_115", { skills: ["Mサイキックウェーブ"], source: eagle + "2026/07/26/194605" }],
	["JP_MAZEMOB_119", { skills: ["ユピテルサンダー"], source: eagle + "2026/08/04/190433" }],
	["JP_MAZEMOB_122", { skills: ["パルスストライク"], source: eagle + "2026/08/13/140831" }],
	["JP_MAZEMOB_151", { skills: ["ダークインパルス"], source: diary + "900.html" }],
]);

function reliableKey(catalog) {
	return ["名前・能力値一致", "別表記候補"].includes(catalog?.status) ? catalog.key : null;
}

export function reportedSkills(catalog) {
	const report = reports.get(reliableKey(catalog)) ?? catalog?.archive;
	return report?.skills.filter(name => !catalog.skills.includes(name)) ?? [];
}

// 同名のデモニック系、HP割合のダークブレス、Mドラゴンブレスは含めない。
const elements = new Map([
	["ファイアーアタック", ELM_ID_FIRE], ["ウォーターアタック", ELM_ID_WATER],
	["グラウンドアタック", ELM_ID_EARTH], ["ウィンドアタック", ELM_ID_WIND],
	["ポイズンアタック", ELM_ID_POISON], ["ホーリーアタック", ELM_ID_HOLY],
	["ダークネスアタック", ELM_ID_DARK], ["テレキネシスアタック", ELM_ID_PSYCO],
	["アンデッドアタック", ELM_ID_UNDEAD],
	["ファイアーブレス", ELM_ID_FIRE], ["アイスブレス", ELM_ID_WATER],
	["サンダーブレス", ELM_ID_WIND], ["アシッドブレス", ELM_ID_POISON],
	["ダークネスブレス", ELM_ID_DARK],
]);

// 同名プレイヤースキル。倍率は1発分の比較用。
// 敵の使用Lvや命中回数はここから決定できない。分割表示や特殊条件のあるものは除外。
export const stormGustRate = lv => 70 + 50 * lv;
export const waterBallRate = lv => 100 + 30 * lv;
const spells = new Map([
	["ファイアーボルト", [ELM_ID_FIRE, 100]],
	["コールドボルト", [ELM_ID_WATER, 100]],
	["ライトニングボルト", [ELM_ID_WIND, 100]],
	["アーススパイク", [ELM_ID_EARTH, 100]],
	["ユピテルサンダー", [ELM_ID_WIND, 100]],
	["サンダーストーム", [ELM_ID_WIND, 100]],
	["ヘヴンズドライブ", [ELM_ID_EARTH, 125]],
	["メテオストーム", [ELM_ID_FIRE, 125]],
	["ホーリーライト", [ELM_ID_HOLY, 125]],
	["フロストダイバー", [ELM_ID_WATER, lv => 100 + 10 * lv]],
	["フロストノヴァ", [ELM_ID_WATER, lv => 100 + 10 * lv]],
	["サイトラッシャー", [ELM_ID_FIRE, lv => 100 + 20 * lv]],
	["ウォーターボール", [ELM_ID_WATER, waterBallRate, 5]],
	["ストームガスト", [ELM_ID_WATER, stormGustRate]],
]);

// hits は独立した攻撃回数。divisions は計算済みの総量を分割表示する数。
const monsterMagic = new Map([
	["Mサイキックウェーブ", { element: ELM_ID_PSYCO, hits: 7, variableHits: true, armorAfterMdef: true, source: diary + "519.html" }],
	["Mレイオブジェネシス", { element: ELM_ID_HOLY, divisions: 7, source: diary + "534.html" }],
	["Mコメット", { element: ELM_ID_VANITY, divisions: 20, source: eagle + "2025/08/08/150734" }],
	["Mジャックフロスト", { element: ELM_ID_WATER, source: diary + "546.html" }],
	["Mストームガスト", { element: ELM_ID_WATER, variableHits: true }],
	["ダークストライク", { element: ELM_ID_DARK, variableHits: true }],
]);

// 個体の仮説は根拠と一緒に保持する。旧条件と伝聞は選択時にも明記。
const samples = [
	...["GUIDE_OF_DEAD", "NIGHTMARE_PIAMETTE"].map(key =>
		[key, "コラプトアンデッド", 150, "不死鎧への攻略報告", "https://blog.livedoor.jp/hurantyan495/archives/29971887.html"]),
	["EP18_MD_DEMI_FREYJA_L", tetra, 10000, "実測から推定", diary + "679.html"],
	["JP_MAZEMOB_127", tetra, 2500, "攻略記事の試算", reports.get("JP_MAZEMOB_127").source],
	["JP_MAZEMOB_127", tetra, 10000, "別記事の伝聞", bear],
	["JP_MAZEMOB_123", tetra, 20000, "伝聞・未検証", bear],
	["KASA", "ファイアーブレス", 1000, "2021年の測定", diary + "540.html"],
	["JP_MAZEMOB_126", "ヘルジャッジメント", 500, "通常時の推定", leyak],
	["JP_MAZEMOB_126", "ヘルジャッジメント", 1000, "HP半分未満の連撃", leyak],
	["JP_MAZEMOB_126", "パルスストライク", 500, "物理版の推定", leyak],
	["JP_MAZEMOB_129", "Mサイキックウェーブ", 5000, "攻略記事の推定", witch],
	["JP_MAZEMOB_129", "サンダーブレス", 300, "攻略記事の推定", witch],
	["JP_MAZEMOB_129", "アイスブレス", 1000, "攻略記事の推定", witch],
	["MD_GEFFEN_FENRIR_N", "Mコメット", 4000, "20分割前の推定", eagle + "2025/08/08/150734"],
	["MD_SWEETY", "Mサイキックウェーブ", 551, "超越後の実測平均", diary + "519.html"],
	["MD_REDPEPPER", "Mレイオブジェネシス", 10752, "超越後の実測平均", diary + "534.html"],
	["JP_MAZEMOB_126", "スパイラルピアース", 350, "Lv5の報告", leyak],
	["JP_MAZEMOB_128", "ウォーターアタック", 1000, "Lv10の報告", kraken],
	["JP_MAZEMOB_128", "パルスストライク", 500, "物理版の推定", kraken],
	["JP_MAZEMOB_123", "パルスストライク", 500, "物理版の推定", bear],
	["JP_MAZEMOB_18", "ファイアーブレス", 500, "攻略記事の試算", eagle + "2025/08/03/130640"],
	["JP_MAZEMOB_80", "ファイアーブレス", 300, "攻略記事の推定", eagle + "2026/03/17/160245"],
	["JP_MAZEMOB_125", "ダークネスブレス", 1000, "HP半分未満の連撃", pharaoh],
	["JP_MAZEMOB_125", "サンダーブレス", 1000, "HP半分未満の連撃", pharaoh],
	["MM_EVIL_FANATICS", "パルスストライクII", 100, "Atkと一致した報告", diary + "909.html"],
	["GARLING", "コラプトアンデッド", 150, "不死鎧での実測", diary + "881.html"],
];

// 2026年6月の上位精霊での平均値を逆算。本人の測定結果ではないため任意の比較に限る。
// 減算MDEFは50と仮定。上位精霊による測定時だけの条件で、プレイヤーの防御値とは別。
const spiritMeasurements = new Map([
	["EP18_MD_SANARE_R", { matk: 15587, armor: 75, mdef: 467, average: 440473 }],
	["EP18_MD_SANARE_L", { matk: 15828, armor: 75, mdef: 467, average: 420906 }],
	["EP19_UNFROST_FLOWER", { matk: 18393, armor: 125, mdef: 431, average: 340544 }],
	["EP19_CAVE_FLOWER", { matk: 12005, armor: 125, mdef: 431, average: 278852 }],
	["EP19_HALLUCIGENIA", { matk: 14071, armor: 125, mdef: 431, average: 345251 }],
	["EP19_ONE_EYE_DOLLOCARIS", { matk: 14360, armor: 125, mdef: 431, average: 272549 }],
	["JP_E_MONSTER_342", { matk: 10032, armor: 125, mdef: 431, average: 194344 }],
	["EP19_MD_AQUILA", { matk: 32334, armor: 125, mdef: 431, average: 933083 }],
	["EP20_JORGAN_HEALER", { matk: 13739, armor: 125, mdef: 431, average: 328824 }],
	["JP_E_MONSTER_406", { matk: 16153, armor: 125, mdef: 467, average: 409714 }],
	["MD_S_H_W_C_AB", { matk: 150000, armor: 75, mdef: 467, average: 3750645 }],
]);

const cloudMeasurements = new Map([
	["VENEDI", { matk: 13000, mdef: 431, average: 4227 }],
	["MD_PAPILA_H", { matk: 6089, mdef: 431, average: 1912 }],
	["EP18_MD_HEARTHUNTER_F", { matk: 26034, mdef: 439, average: 7316 }],
	["MD_Airboat_Worm", { matk: 12759, mdef: 431, average: 6193 }],
	["EP19_CAVE_CALMARING", { matk: 12023, mdef: 431, average: 6453 }],
	["EP19_RE_RGAN_E", { matk: 12180, mdef: 431, average: 7678 }],
	["EP20_JORGAN_WARLOCK", { matk: 13537, mdef: 431, average: 26725 }],
	["MD_EP20_FALLENANGEL", { matk: 44232, mdef: 422, average: 506419 }],
	["EP20_ICEWIND2", { matk: 12895, mdef: 439, average: 26853 }],
	["DEADWEEN", { matk: 27336, mdef: 422, average: 59825 }],
	["TIMBERS", { matk: 29546, mdef: 422, average: 58633 }],
	["CP_MEDJED", { matk: 96582, mdef: 422, average: 1129185 }],
	["JACKONETTE", { matk: 53462, mdef: 422, average: 638325 }],
	["EP21_LETTERSTER", { matk: 38901, mdef: 422, average: 243557 }],
	["MD_S_N_VOID_MIMIC", { matk: 300000, mdef: 422, average: 1928500 }],
]);

export function spiritProposal(key, skill = "Mレイオブジェネシス") {
	const cloud = skill === "Mクラウドキル";
	const row = (cloud ? cloudMeasurements : spiritMeasurements).get(key);
	if (!row) return null;
	const { matk, armor = 75, mdef, average } = row;
	const factor = (1000 + mdef) / (1000 + 10 * mdef);
	const rate = Math.round((average + 50) * 10000 / (matk * armor * factor));
	return { rate, title: "上位精霊の平均から逆算", source: diary + (cloud ? "932.html" : "931.html"), average, matk, mdef, armor };
}

export function maxPainModel() {
	return { kind: "maxPain", element: ELM_ID_VANITY, label: "与ダメージから反射",
		source: "https://ragnarokonline.gungho.jp/news/play/kue8e6000003cbox.html", conditional: true, proposals: [] };
}

function conditions(skill, key) {
	if (skill === "M不協和音") {
		return { kind: "spell", element: ELM_ID_VANITY, variableHits: true, label: "無属性魔法と仮定",
			source: "https://ragnarokonline.gungho.jp/news/information/jf0lnt0000004i34.html",
			note: "同名のプレイヤー版の攻撃種別を仮定。敵版は固定ダメージの可能性もあり、倍率は未確認です。" };
	}
	if (skill === "フレイムクロス") {
		return { kind: "spell", element: ELM_ID_FIRE, variableHits: true, label: "火属性魔法と仮定",
			source: "https://ragnaplace.com/en/ro/jp/skill/711/711",
			note: "第三者資料の魔法説を比較。攻撃種別・火属性耐性の効果は未確認。ファイアーブレスの倍率は使いません。" };
	}
	if (skill === tetra) {
		if (key === "MD_BETELGEUSE") {
			return { kind: "tetra", element: ELM_ID_VANITY,
				source: "https://note.com/shino2511/n/n9fc986f91c58",
				note: "ベテルギウスでは無耐性95%・ボス60%・HP約65万で途中回復して生存した報告があります。4段合計の上限や使用倍率は不明です。" };
		}
		return { kind: "tetra", element: ELM_ID_VANITY, source: diary + "679.html" };
	}
	if (skill === "ダークブレス") {
		const source = key === "JP_MAZEMOB_18" ? eagle + "2025/08/03/130640" : key === "JP_MAZEMOB_123" ? bear : null;
		return { kind: "darkBreath", element: ELM_ID_DARK, label: "現在HP・仮のLv", maxLevel: key === "JP_MAZEMOB_115" ? 6 : 5,
			...(source ? { source, note: "この個体には現在HPの50%（仮のLv5）という報告があります。" } : {}) };
	}
	if (skill === "マックスペイン") return maxPainModel();
	if (skill === "コラプトアンデッド") {
		return { kind: "corrupt", element: ELM_ID_UNDEAD, label: "最大HP・不死鎧", source: diary + "881.html" };
	}
	if (skill === "ホーリークロス" && key === "JP_MAZEMOB_123") {
		// 2026/8/19の訂正。プレイヤー版の総量2分割を使わず、各発で防御を適用する。
		return { kind: "melee", element: ELM_ID_HOLY, source: bear, hits: 2,
			baseRate: 100, perLevel: 35, maxLevel: 10, note: "この個体は1発ごとに軽減して2回分を合計します。" };
	}
	if (skill === "グランドクロス" || skill === "グランドダークネス") {
		const holy = skill === "グランドクロス";
		return { kind: "grandCross", element: holy ? ELM_ID_HOLY : ELM_ID_DARK,
			source: diary + (holy ? "701.html" : "702.html"), hits: 3, variableHits: true,
			baseRate: 100, perLevel: 40, maxLevel: 10 };
	}
	if (skill === "Mセルフディストラクション") {
		return { kind: "selfDestruct", element: ELM_ID_FIRE, label: "自爆時の敵HPで試算",
			source: "https://ragnarokonline.blog.jp/archives/4489798.html",
			fireHalfReport: key === "JP_E_MONSTER_65" ? "https://cresseblog.com/2016/11/10/banquet/" : null };
	}
	if (skill === "スパイラルピアース") {
		return { kind: "spiral", element: ELM_ID_VANITY, hits: 5, perLevel: 50, baseRate: 100, maxLevel: 5,
			source: eagle + "2026/08/07/005451" };
	}
	if (skill === "デモニックヘルジャッジメント") {
		const ranged = rangedJudgement.has(key);
		return { kind: "judgement", element: ELM_ID_VANITY, source: judgementPatch, ranged, chooseRange: !ranged,
			note: ranged ? "2025年7月1日調整対象の遠距離物理。倍率は未確認。" : "使用Lvにより射程が変わります。射程を指定してください。" };
	}
	if (skill === "Mクラウドキル") {
		const sample = spiritProposal(key, skill) ?? (key === "JP_MAZEMOB_128" ?
			{ rate: 250, title: "攻略記事の推定", source: kraken } : null);
		if (sample) return { kind: "spell", element: ELM_ID_POISON, proposals: [sample], source: sample.source,
			note: "1回分。表記Matkからの逆算値を比較します。", label: "報告の倍率を比較", originalCloud: true };
		return null;
	}
	if (elements.has(skill)) {
		if (key === "JP_MAZEMOB_18" && skill === "ファイアーブレス") {
			return { kind: "element", element: ELM_ID_FIRE, perLevel: 100, maxLevel: 11, variableHits: true, maxHits: 3 };
		}
		if (key === "MD_C_RAYDRIC" && skill === "アシッドブレス") {
			return { kind: "element", element: ELM_ID_POISON, label: "実測不一致・倍率入力",
				source: eagle + "2025/04/22/163430", hold: true,
				note: "従来の1,000%では実測と2の差。毒属性と仮定し、入力した倍率だけで比較します。" };
		}
		if (key === "JP_MAZEMOB_125" && ["ダークネスブレス", "サンダーブレス"].includes(skill)) {
			return { kind: "element", element: elements.get(skill), hits: 2, variableHits: true, source: pharaoh,
				note: "ギミックの可能性があります。闇2発・風2発のうち選んだ属性だけを計算します。" };
		}
		const attack = { kind: "element", element: elements.get(skill), perLevel: 100, maxLevel: 11 };
		// 深海のクラーケンも倍率は1発あたりLv×100%。連続した5発の報告は命中数で扱う。
		if (key === "JP_MAZEMOB_128" && skill === "ウォーターアタック") {
			return { ...attack, hits: 5, variableHits: true, source: kraken };
		}
		return attack;
	}
	if (skill === "ヘルジャッジメント") {
		return { kind: "hell", element: ELM_ID_VANITY, perLevel: 100, maxLevel: 10 };
	}
	if (skill === "パルスストライクII") {
		return { kind: "pulseII", element: ELM_ID_PSYCO, source: diary + "909.html" };
	}
	if (skill === "パルスストライク") {
		const physical = ["JP_MAZEMOB_09", "JP_MAZEMOB_126", "JP_MAZEMOB_128", "JP_MAZEMOB_123", "JP_MAZEMOB_122"].includes(key);
		const magic = key === "MD_Airboat_Boss";
		return { kind: "hell", element: ELM_ID_VANITY, perLevel: 100, maxLevel: 5,
			choosePulse: true, variant: physical ? "physical" : magic ? "ghost" : "",
			source: magic ? eagle + "2025/08/11/183028" : summary };
	}
	const magic = monsterMagic.get(skill);
	if (magic) return { kind: "spell", ...magic };
	const player = spells.get(skill);
	if (!player) return null;
	const [element, ratio, maxLevel = 10] = player;
	const proposals = typeof ratio === "number" ? [{ rate: ratio, title: "同名のプレイヤー技" }]
		: Array.from({ length: maxLevel }, (_, index) => ({ rate: ratio(index + 1), title: "プレイヤーLv" + (index + 1) }));
	return { kind: "spell", element, variableHits: true, proposals, playerReference: true, source: null };
}

export function conditionalModel(catalog, skill) {
	if (!catalog?.skills.includes(skill) && !reportedSkills(catalog).includes(skill)) return null;
	const key = reliableKey(catalog);
	const model = conditions(skill, key) ?? fieldSkill(skill, key) ?? monsterPhysicalSkill(skill, key) ?? advancedSkill(skill, key) ?? sharedSkill(skill);
	if (!model) return null;
	if (skill === "ブランディッシュスピア" && key === "JP_MAZEMOB_23") {
		model.variableHits = true;
		model.maxHits = 5;
	}
	const proposals = samples.filter(row => row[0] === key && row[1] === skill)
		.map(([, , rate, title, source]) => ({ rate, title, source }));
	if (skill === "Mレイオブジェネシス") {
		if (key === "GOBLIN_KING") {
			// 亜空の迷宮版とはHPも異なる。被弾直前のHP・他の防御は不明。
			model.source = "https://afro-afro-afro.hatenablog.com/entry/2024/02/15/163719";
			model.note = "通常のゴブリンキングで聖耐性95%・HP約12万でも倒れたとの報告があります。被弾前の残りHPや他の防御が不明なため、倍率は確定できません。";
		}
		const spirit = spiritProposal(key);
		if (spirit) proposals.push(spirit);
	}
	const report = catalog.skills.includes(skill) ? null : reports.get(key)?.source;
	return { conditional: true, label: "仮の倍率で試算", source: summary, report, proposals, ...model };
}
