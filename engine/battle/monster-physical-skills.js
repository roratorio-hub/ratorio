import {
	ELM_ID_DARK, ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_POISON, ELM_ID_VANITY, ELM_ID_WATER,
} from "../const/EnumElmId.js";
import { applyRes, mitigateHit, subtractPercent } from "./incoming-defense.js";

// 2025年6月の判定変更後に、セイフティウォールとニューマで確認された例。
// https://ragnarokonline.gungho.jp/news/play/jf0lnt0000004imv.html
const diary = "https://siarodiary.blog.fc2.com/blog-entry-";
const distanceTest = diary + "844.html";
const splitPatch = "https://ragnarokonline.gungho.jp/cms/news/399";
const oldAttacks = "https://wikiwiki.jp/mobbreeder/敵専用スキル";
const oldStatus = "https://w.atwiki.jp/cardinalred/pages/144.html";
const oldBoss = "https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm";
const bloodTest = "https://ro-eagle.hatenablog.com/entry/2025/08/11/154325";
const vampireTest = "https://ro-eagle.hatenablog.com/entry/2025/08/11/183028";
const comboTable = "https://ragnaplace.com/en/ro/jp/skill/171/171";
const official = id => "https://rotool.gungho.jp/skill/" + id;
const database = id => "https://ragnaplace.com/ja/ro/jp/skill/" + id + "/m";

// 盾、消費HP、消費SP等の補正を総当たりで通常Atk倍率に置換しない。
// 同名技の挙動を参考に、軽減前の1発分を入力して防御条件を比較する。
function rawPhysical(id, ranged, note, hits = 1) {
	return {
		kind: ranged ? "ranged" : "melee", element: ELM_ID_VANITY, source: official(id),
		flatHard: true, ignoreRes: true, rawInput: true, hits, proposals: [],
		label: "軽減前の威力で比較", note: note + " 同名技と同じくRES無視、装備DEFも直接減算と仮定。",
	};
}

// 同名のプレイヤー技の公式倍率は選んだときだけ使う。
function combined(id, element, rates, note) {
	return {
		kind: "combined", element, source: official(id), playerReference: rates.length > 0,
		flatHard: true, ignoreRes: true,
		proposals: rates.map((rate, i) => ({ rate, title: "プレイヤーLv" + (i + 1) })),
		note: note + " 遠距離物理。RES無視、Matk部分にMRES、DEF・MDEFを直接減算と仮定。",
	};
}

function scaled(value, resist) {
	for (const type of ["environment", "size", "category", "element", "monsterElement"]) {
		value = subtractPercent(value, resist[type], true);
	}
	return value;
}

// ランデルとパワフルアムダライスの実測ではAtk部分に無、Matk部分に聖または闇。
// 合算方法は同名プレイヤー技を参考に、鎧相性は敵の闇GXの報告に従い1回と仮定。
// https://rrenewal-ro.daa.jp/skill_rb_crusader.html
// https://ro-eagle.hatenablog.com/entry/2026/08/19/084148
export function grandCrossHit(mob, defense, rule, { rate, rush }) {
	const { resist, magicResist = resist, hard = 0, soft = 0, mHard = 0, mSoft = 0, mres } = defense;
	if (defense.armorRate <= 0) return [0, 0];
	const finalDefense = { ...defense, resist: { race: resist.race } };
	// MRESは魔法部分だけに適用済み。防御値の合計もここで一度だけ引く。
	const finalRule = { ...rule, deferRounding: true, ignoreRes: true, ignoreHard: true, ignoreSoft: true };
	return [-1, 1].map(direction => {
		const weapon = mob.atk * (100 + 20 * direction) / 100 * (rush ? 3 : 1);
		// 物理は他の敵物理と同様にLv＋STRを残す。魔法はINT込みで耐性を適用。
		// パワフルアムダライスの6条件とランデルの4条件を同時に満たす仮説。
		const physical = (mob.level ?? 0) + (mob.str ?? 0) + scaled(weapon, resist);
		const spell = (mob.int ?? 0) + mob.matk * (100 + 30 * direction) / 100;
		const magical = applyRes(scaled(spell, magicResist), mres, true);
		const damage = (physical + magical) * rate / 200 - hard - soft - mHard - mSoft;
		return mitigateHit(Math.max(0, damage), 0, finalDefense, finalRule);
	});
}

// デモンストレーションの実測に基づく仮説。物理・魔法で異なる耐性だけを
// 別々に掛け、装備・減算の両防御値を引く。種族耐性・遠距離耐性と支援は合計に1回。
// https://ro-eagle.hatenablog.com/entry/2025/10/26/172110
// https://siarodiary.blog.fc2.com/blog-entry-658.html
// ApplyG6AcidDemonstrationFormula の対人半減前のVit係数。敵側の上限は未確認。
export function acidRate(vit) {
	return 14 * Math.max(0, Math.min(120, vit));
}

export function combinedPhysicalHit(mob, defense, rule, { rate, rush, fromVit }) {
	if (fromVit && rule.halfVsPlayer) {
		rate = acidRate(defense.vit);
		if (rate === 0) return [0, 0];
	}
	const { resist, magicResist = resist, hard = 0, soft = 0, mHard = 0, mSoft = 0, mres } = defense;
	const finalDefense = { ...defense, resist: { race: resist.race, longRange: resist.longRange } };
	const finalRule = { ...rule, deferRounding: true, ignoreHard: true, ignoreSoft: true };
	return [-1, 1].map(direction => {
		const weapon = mob.atk * (100 + 20 * direction) / 100 * (rush ? 3 : 1);
		const physical = (mob.str ?? 0) + scaled(weapon, resist);
		const spell = (mob.int ?? 0) + mob.matk * (100 + 30 * direction) / 100;
		const magical = applyRes(scaled(spell, magicResist), mres, true);
		const combined = (physical + magical) * rate / 100 - hard - soft - mHard - mSoft;
		const hit = mitigateHit(Math.max(0, combined), 0, finalDefense, finalRule);
		return rule.halfVsPlayer && hit > 0 ? Math.max(1, Math.floor(hit / 2)) : hit;
	});
}

// 状態異常の付与率や継続時間は攻撃倍率に流用しない。
const statusAttacks = new Map([
	["ブラインドアタック", ELM_ID_DARK],
	["ペトリファイアタック", ELM_ID_EARTH],
	["サイレンスアタック", ELM_ID_VANITY],
	["スリープアタック", ELM_ID_VANITY],
	["ブリーディングアタック", ELM_ID_VANITY],
]);

/** 敵専用の物理スキル。使用名の照合と個体キーの信頼性判定は呼び出し側で行う。 */
export function monsterPhysicalSkill(skill, key) {
	const neutral = { element: ELM_ID_VANITY, proposals: [] };
	if (statusAttacks.has(skill)) {
		return {
			kind: "ranged", element: statusAttacks.get(skill), chooseElement: true, chooseRange: true, source: oldStatus, proposals: [],
			note: "旧資料の状態異常攻撃。スタンアタックと同じ遠距離と仮定。属性は仮置きで、付与効果は含みません。",
		};
	}
	switch (skill) {
	case "ワイドクリティカルウーンズ":
	case "ダークピアーシング": {
		const id = skill === "ダークピアーシング" ? 715 : 749;
		const source = "https://ragnaplace.com/en/ro/jp/skill/" + id + "/" + id;
		return {
			...neutral, kind: "melee", chooseElement: true, chooseRange: true, source,
			contactComparison: { rate: 100, source },
			note: "第三者DBの武器攻撃100%はサイト既定値です。HP被害を伴う場合の参考として一覧で近・遠を比較します。属性・防御貫通や付与効果は未確認。",
		};
	}
	case "オートカウンター":
		return {
			...neutral, kind: "melee", chooseElement: true, source: distanceTest,
			note: "反撃が成立した近接1発分。クリティカル補正込みの仮倍率を指定。クリティカルスラッシュとは別の技です。",
		};
	case "砂まき":
	case "フリージングトラップ": {
		const sand = skill === "砂まき";
		return {
			kind: "melee", element: sand ? ELM_ID_EARTH : ELM_ID_WATER, playerReference: true,
			source: official(sand ? "TF_SPRINKLESAND" : "HT_FREEZINGTRAP"),
			proposals: [{ rate: sand ? 130 : 100, title: "プレイヤー基本値" }],
			note: "同名技の近接1発分。特殊ダメージのため一部の軽減効果は未確認。状態異常は対象外。",
		};
	}
	case "インベナム":
		return {
			kind: "melee", element: ELM_ID_POISON, playerReference: true, source: official("TF_POISON"),
			proposals: [{ rate: 100, title: "プレイヤー基本値" }],
			bonusPerLevel: 15,
			note: "毒属性の近接1発。Lv指定時は倍率計算後の武器AtkにLv×15を加え、装備や防御で軽減すると仮定。毒の継続ダメージは含みません。",
		};
	case "シールドブーメラン":
		return rawPhysical("CR_SHIELDBOOMERANG", true, "盾補正を含む1発分。遠距離と仮定。");
	case "シールドチェーン":
		return rawPhysical("PA_SHIELDCHAIN", true, "盾補正を含む遠距離の1発分を入力。各発を軽減して5回分を合計。", 5);
	case "一閃":
		return rawPhysical("NJ_ISSEN", true, "消費HPや影分身の補正を含む遠距離の1発分。");
	case "阿修羅覇凰拳":
		return rawPhysical("MO_EXTREMITYFIST", false, "消費SPの補正を含む近接の1発分。");
	case "アシッドテラー":
		return combined("AM_ACIDTERROR", ELM_ID_VANITY, [280, 360, 440, 520, 600], "無属性1発分。鎧破損と出血は対象外。");
	case "アシッドデモンストレーション":
		return {
			...combined("CR_ACIDDEMONSTRATION", ELM_ID_VANITY, [],
				"対象Vitの補正を含めた対人半減前の1発の倍率を指定。軽減後に半減し、同名技のLvを命中数と仮定。装備破損は対象外。"),
			halfVsPlayer: true, variableHits: true, maxHits: 10,
		};
	case "デモンストレーション":
		return {
			...combined("AM_DEMONSTRATION", ELM_ID_FIRE, [120, 140, 160, 180, 200],
				"設置1発分。物理部分は無属性耐性、魔法部分は火属性耐性、合計に火の鎧相性を適用。種族耐性は1回と仮定。"),
			variableHits: true,
		};
	case "ソウルブレイカー":
		return {
			...combined("ASC_BREAKER", ELM_ID_VANITY, [350, 400, 450, 500, 550, 600, 650, 700, 750, 800],
				"無属性1発分。被弾報告に合わせて無属性耐性を適用、念鎧の相性は除外。"),
			armor: false,
		};
	case "カースアタック":
		return {
			kind: "ranged", element: ELM_ID_DARK, chooseElement: true, chooseRange: true, proposals: [],
			source: "https://uisan0heal.fc2.net/blog-entry-42.html", armorOnBase: true,
			note: "闇鎧で無力化できるとの記録からLv＋Str部分にも鎧相性を適用。遠距離物理と仮定し、距離は変更可能。呪いによる能力値変化は含みません。",
		};
	case "スタンアタック":
		return {
			...neutral, kind: "ranged", source: distanceTest, chooseElement: true, chooseRange: true,
			note: "古のメガリスではニューマが有効。無属性と仮定し、スタンの発生は含みません。",
		};
	case "ポイズンブロー":
		return {
			kind: "ranged", element: ELM_ID_POISON, chooseElement: true, chooseRange: true, source: diary + "538.html",
			proposals: key === "POISON_SPORE"
				? [{ rate: 100, title: "ポイズンスポアの旧報告", source: diary + "538.html" }] : [],
			note: "毒属性の状態異常攻撃。遠距離と仮定。旧報告はポイズンアタックとの切り分けが未確認です。",
		};
	case "ピアーシングアタック":
		return {
			...neutral, kind: "ranged", ignoreHard: true, source: distanceTest,
			proposals: [{ rate: 75, title: "旧資料の推定", source: oldAttacks }],
			note: "古のフレイムシューターではニューマが有効。旧資料から除算DEFのみ無視と仮定。減算DEF・RESの効き方は未確認です。",
		};
	case "ガイデッドアタック":
		return {
			...neutral, kind: "ranged", source: oldAttacks,
			proposals: [{ rate: 100, title: "旧資料の単体物理説", source: oldAttacks }],
			note: "命中強化の報告もあります。攻撃を伴う場合だけ、遠距離と仮定して試算。命中補正は含みません。",
		};
	case "コンボアタック":
		return {
			...neutral, kind: "melee", source: oldAttacks,
			// 旧資料と日本版向け非公式DBの一致する仮説。実際の使用Lvは不明。
			proposals: Array.from({ length: 10 }, (_, i) => ({
				rate: 100 + 25 * (i + 1), divisions: i + 2, title: "仮Lv" + (i + 1) + "・" + (i + 2) + "分割", source: comboTable,
			})),
			note: "近接と仮定。旧資料の総倍率100%＋25%×LvをLv＋1回に分割する説で比較します。現行の倍率は未確認です。",
		};
	case "レンジアタック":
		return {
			...neutral, kind: "ranged", source: oldAttacks,
			proposals: [{ rate: 100, title: "旧資料の単体攻撃", source: oldAttacks }],
			note: "旧資料の遠距離物理。現在の倍率と鎧相性は未確認です。",
		};
	case "スプラッシュアタック":
		return {
			...neutral, kind: "melee", source: oldAttacks,
			proposals: [{ rate: 100, title: "旧資料の単独被弾", source: oldAttacks }],
			note: "近接と仮定。対象が1人のときの試算で、複数人への分散は含みません。",
		};
	case "致命的な傷":
		return {
			...neutral, kind: "ranged", source: oldBoss,
			proposals: [{ rate: 100, title: "旧資料のLv1〜5", source: oldBoss }],
			note: "単体版の初撃のみ。遠距離と仮定。回復量の低下はダメージに加算しません。",
		};
	case "ダーククロス":
		return {
			kind: "melee", element: ELM_ID_DARK, divisions: 2, source: database(338), proposals: [],
			baseRate: 100, perLevel: 35, maxLevel: 10,
			note: "掲載表の闇属性単体攻撃。近接・合計倍率を2分割と仮定。暗闇の付与は含みません。",
		};
	case "ブラッドドレイン":
		return {
			kind: "ranged", element: ELM_ID_DARK, source: bloodTest, armorOnBase: true,
			proposals: key === "ILL_DRAINLIAR"
				? [{ rate: 100, title: "通常攻撃との比較", source: bloodTest }] : [],
			note: "マットドレインリアーで通常攻撃と同程度、毒鎧で約半分、闇鎧で1。闇属性の遠距離物理としてLv＋Strにも鎧相性を適用。吸収量は対象外です。",
		};
	case "ヴァンパイアギフト":
		return {
			...neutral, kind: "melee", source: oldBoss, perLevel: 100, maxLevel: 5,
			proposals: key === "MD_Airboat_Boss"
				? [{ rate: 500, title: "得体の知れない生命体の推定", source: vampireTest }] : [],
			note: "無属性の範囲物理。手動のLv比較は旧資料のLv1〜5。日本版の掲載Lv9は別表の仮説。敵の回復量は含みません。",
		};
	case "ダンシングブレイド":
		return {
			...neutral, kind: "ranged", source: distanceTest, variableHits: true, chooseElement: true,
			note: "タフィーではニューマが有効。属性は仮置き。複数回被弾する場合は独立した攻撃と仮定します。",
		};
	case "マレフィックノヴァ":
		return {
			kind: "melee", element: ELM_ID_VANITY, chooseKind: true, chooseElement: true, singleImpact: true,
			label: "攻撃種別を仮定・1発",
			source: "https://enif.mmobbs.com/test/read.cgi/livero/1797229171/201-300",
			note: "無属性耐性が有効との投稿を参考に無属性を仮置き。攻撃種別・倍率・命中数は未確認です。範囲を命中数に換算せず、1発分を比較します。",
		};
	case "ディヴァインパニッシュメント":
		return {
			kind: "melee", element: ELM_ID_VANITY, source: splitPatch, divisions: 3,
			chooseKind: true, chooseElement: true, label: "攻撃種別を仮定・3分割",
			note: "公式調整で3分割。攻撃種別、属性、倍率は未確認です。「属性を比較」で仮の攻撃属性を変更できます。",
		};
	case "ダークインパルス":
		return {
			kind: "melee", element: ELM_ID_DARK, source: splitPatch, divisions: 3,
			resBeforeRate: key === "JP_MAZEMOB_151",
			proposals: key === "JP_MAZEMOB_151" ? [
				{ rate: 9000, title: "RES適用後に倍率を掛ける仮説", source: diary + "900.html" },
				{ rate: 9010, title: "記事の旧推定倍率で比較", source: diary + "900.html" },
			] : [],
			note: "闇属性の近接と推定。公式調整で威力を維持して3分割。連射分は含みません。",
		};
	case "エクリプス":
		return {
			...neutral, kind: "melee", source: splitPatch,
			note: "無属性の近接物理。金剛・うずくまる中の被ダメージ増加と防御効果の解除は未対応です。",
		};
	default:
		return null;
	}
}
