/**
 * 同名のプレイヤー技と敵専用魔法の比較候補。モンスターの使用Lv・倍率は確定しない。
 * プレイヤー技は公式ツールのスキル説明を参照。
 * 敵専用魔法の根拠と条件は util/monster-skills/magic-expansion.md を参照。
 * 連続攻撃は1発分、分割表示は分割前の総量を指定する。
 */
import {
	ELM_ID_VANITY, ELM_ID_FIRE, ELM_ID_WIND, ELM_ID_EARTH, ELM_ID_HOLY, ELM_ID_PSYCO, ELM_ID_DARK,
} from "../const/EnumElmId.js";

function levels(max, rate, condition = "", first = 1) {
	return Array.from({ length: max - first + 1 }, (_, index) => {
		const lv = first + index;
		return { rate: rate(lv), title: "プレイヤーLv" + lv + condition };
	});
}

function single(rate, title = "プレイヤー基本値") {
	return [{ rate, title }];
}

// 武器や矢の属性を敵の防御属性から推測しない。無属性を仮の初期値とする。
const weapon = null;
function comparison(id, kind, element, proposals, note, options = {}) {
	return {
		kind, element: element ?? ELM_ID_VANITY, proposals, note,
		source: "https://rotool.gungho.jp/skill/" + id, playerReference: true,
		...(element === weapon ? { chooseElement: true } : {}),
		...options,
	};
}

// 敵専用技。jRO欄のスキル分類を参照し、倍率が不明な技の一律100%は提案しない。
const energyDrain = "https://ragnaplace.com/en/ro/jp/skill/200/200";
const database = id => "https://ragnaplace.com/ja/ro/jp/skill/" + id + "/" + id;

/** 使用名と完全一致する比較条件を返す。混合ダメージは対象外。 */
export function sharedSkill(skill) {
	switch (skill) {
	case "バッシュ":
		return comparison("SM_BASH", "melee", weapon, levels(10, lv => 100 + 30 * lv),
			"命中時のダメージのみ。敵の使用Lvと攻撃属性は未確認。");
	case "マグナムブレイク":
		return comparison("SM_MAGNUM", "melee", ELM_ID_FIRE, [
			...levels(10, lv => 100 + 20 * lv, " 中心"),
			...levels(10, lv => 50 + 10 * lv, " 外周"),
		], "プレイヤー版の5×5セルの外周は威力半減。発動後の強化は含まない。");
	case "メマーナイト":
		return comparison("MC_MAMMONITE", "melee", weapon, levels(10, lv => 100 + 50 * lv),
			"プレイヤー版の攻撃力のみ。敵の使用Lvと攻撃属性は未確認。");
	case "ピアース":
		return comparison("KN_PIERCE", "melee", weapon, levels(10, lv => 100 + 10 * lv),
			"1発分。プレイヤー版は小型1回、中型2回、大型3回。", { variableHits: true });
	case "ブランディッシュスピア": {
		// Lv10の上限は整数表記の562%。中間距離の倍率は補間しない。
		const upper = [270, 300, 330, 420, 455, 490, 562];
		return comparison("KN_BRANDISHSPEAR", "melee", weapon, [
			...levels(3, lv => 100 + 20 * lv),
			...levels(10, lv => 100 + 20 * lv, " 下限", 4),
			...levels(10, lv => upper[lv - 4], " 上限", 4),
		], "プレイヤー版はLv4から距離で変化。近いほど高い。");
	}
	case "スピアスタブ":
		return comparison("KN_SPEARSTAB", "ranged", weapon, levels(10, lv => 100 + 20 * lv),
			"プレイヤー版の遠距離攻撃として試算。ノックバックは対象外。");
	case "スピアブーメラン":
		return comparison("KN_SPEARBOOMERANG", "ranged", weapon, levels(5, lv => 100 + 50 * lv),
			"プレイヤー版の遠距離攻撃として試算。敵の射程は未確認。");
	case "ボウリングバッシュ":
		return comparison("KN_BOWLINGBASH", "melee", weapon, levels(10, lv => 100 + 40 * lv),
			"1発分。ノックバックによる連鎖の有無は命中回数で指定。", { variableHits: true });
	case "シールドチャージ":
		return comparison("CR_SHIELDCHARGE", "melee", weapon, levels(5, lv => 100 + 20 * lv),
			"プレイヤー版の近接攻撃として試算。スタンと移動は対象外。");
	case "ホーリークロス":
		return comparison("CR_HOLYCROSS", "melee", ELM_ID_HOLY, levels(10, lv => 100 + 35 * lv),
			"2分割前の総倍率。プレイヤーの両手槍装備時の倍化は含まない。", { divisions: 2 });
	case "ソニックブロー":
		return comparison("AS_SONICBLOW", "melee", weapon, levels(10, lv => 400 + 40 * lv),
			"8分割前の総倍率。エンチャントデッドリーポイズンの補正は含まない。", { divisions: 8 });
	case "グリムトゥース":
		// engine/skill/thief/2a-assassin.js の距離判定。参考Lvを選び直した時も距離を合わせる。
		return comparison("AS_GRIMTOOTH", "melee", weapon, levels(5, lv => 100 + 20 * lv).map((entry, i) => ({ ...entry, ranged: i >= 2 })),
			"計算機のプレイヤー式ではLv1・2は近接、Lv3以上は遠距離。", { chooseRange: true });
	case "メテオアサルト":
		return comparison("ASC_METEORASSAULT", "melee", weapon, levels(10, lv => 40 + 40 * lv),
			"プレイヤー版の範囲攻撃1回分。状態異常は対象外。");
	case "インティミデイト":
		return comparison("RG_INTIMIDATE", "melee", weapon, levels(5, lv => 100 + 30 * lv),
			"プレイヤー版の攻撃力のみ。対象を移動させる効果は対象外。");
	case "ダブルストレイフィング":
		return comparison("AC_DOUBLE", "ranged", weapon, levels(10, lv => 90 + 10 * lv),
			"1発分の倍率で2回攻撃。敵の矢属性は未確認。", { hits: 2 });
	case "アローシャワー":
		return comparison("AC_SHOWER", "ranged", weapon, levels(10, lv => 150 + 10 * lv),
			"プレイヤー版の範囲攻撃1回分。敵の矢属性は未確認。");
	case "チャージアロー":
		return comparison("AC_CHARGEARROW", "ranged", weapon, single(150),
			"プレイヤー版の遠距離攻撃として試算。敵の矢属性は未確認。");
	case "シャープシューティング":
		return comparison("SN_SHARPSHOOTING", "ranged", weapon, levels(5, lv => 200 + 50 * lv),
			"クリティカルが発生しない場合の基本倍率。敵の矢属性は未確認。");
	case "トマホーク投げ":
		return comparison("ITM_TOMAHAWK", "ranged", ELM_ID_WIND, single(100),
			"プレイヤー版と同じ風属性の遠距離攻撃と仮定。");
	case "指弾":
		return comparison("MO_FINGEROFFENSIVE", "ranged", weapon, levels(5, lv => 125 + 25 * lv),
			"1発分。プレイヤー版は消費気弾数だけ攻撃し、回数の上限はスキルLv。", { variableHits: true });
	case "寸勁":
		return comparison("MO_BALKYOUNG", "melee", weapon, single(300),
			"直接攻撃された対象のみ。周囲へのノックバックとスタンは対象外。");
	case "フェオリチャギ":
		return comparison("TK_STORMKICK", "melee", weapon, levels(7, lv => 160 + 20 * lv),
			"3分割前の総倍率。素手とタイリギの補正は含まない。", { divisions: 3 });
	case "ティオアプチャギ":
		return comparison("TK_JUMPKICK", "ranged", weapon, levels(7, lv => 30 + 10 * lv),
			"3分割前の基本倍率。BaseLv・落法・タイリギなどの補正は含まない。", { divisions: 3 });
	case "ファイアーボール":
		return comparison("MG_FIREBALL", "spell", ELM_ID_FIRE, [
			...levels(10, lv => 140 + 20 * lv, " 中心"),
			...levels(10, lv => 105 + 15 * lv, " 外周"),
		], "プレイヤー版の中心3×3セルと外周5×5セルの倍率を比較。");
	case "ファイアーウォール":
		// 公式スキル本文と engine/skill/magician/1-magician.js の基本倍率。
		return comparison("MG_FIREWALL", "spell", ELM_ID_FIRE, single(50),
			"1発分。設置位置と移動によって命中回数が変わる。", { variableHits: true });
	case "ソウルストライク":
		return comparison("MG_SOULSTRIKE", "spell", ELM_ID_PSYCO, [
			...single(100, "通常の対象"),
			...levels(10, lv => 100 + 5 * lv, " 対不死属性"),
		], "1発分。不死属性の鎧用の候補あり。プレイヤー版はLvの半分を切り上げた回数。", { variableHits: true });
	case "ロードオブヴァーミリオン": {
		const rates = [100, 105, 115, 130, 150, 175, 205, 240, 280, 330];
		return comparison("WZ_VERMILION", "spell", ELM_ID_WIND, levels(10, lv => rates[lv - 1]),
			"1秒分の総倍率を10分割。プレイヤー版は4秒間、毎秒攻撃。", { divisions: 10, variableHits: true });
	}
	case "アースストレイン":
		return comparison("WL_EARTHSTRAIN", "spell", ELM_ID_EARTH, levels(5, lv => 2000 + 100 * lv, " Base100"),
			"プレイヤー版のBaseLv100相当の総倍率を2分割。敵のBaseLv補正は未確認。", { divisions: 2 });
	case "ナパームビート":
		return comparison("MG_NAPALMBEAT", "spell", ELM_ID_PSYCO, levels(10, lv => 70 + 10 * lv),
			"単独被弾の念魔法。MRES適用後、装備MDEFと減算MDEFを合計して引くと仮定。複数対象への分散は対象外。",
			{ flatHard: true });
	case "ナパームバルカン":
		return comparison("HW_NAPALMVULCAN", "spell", ELM_ID_PSYCO, levels(5, lv => 70 + 10 * lv),
			"単独被弾の念魔法。公式説明の連続攻撃として1発分を試算。命中数はプレイヤー版でLvと同数。"
			+ "転生二次職カトリーヌの測定から念属性耐性・種族耐性・一般耐性を無視と仮定。ボス版にも同様の仮定を適用。"
			+ "鎧相性とECを反映。MRESで軽減後、各発から装備・減算MDEFの合計を引く仮説。分散・呪いは対象外。",
			{ flatHard: true, variableHits: true, ignoredResists: ["element", "race", "category"],
				defenseSource: "https://siarodiary.blog.fc2.com/blog-entry-653.html" });
	case "ファイアーピラー": {
		// 公式表の加算は100＋50×Lv、倍率は40＋20×Lv（%）。加算と分割を区別する。
		const magicBonusPerRate = 2.5;
		const proposals = levels(10, lv => 40 + 20 * lv).map(({ title, rate }) => ({
			title: title + "（+" + rate * magicBonusPerRate + "・" + rate / 20 + "分割）", rate, divisions: rate / 20,
		}));
		return comparison("WZ_FIREPILLAR", "spell", ELM_ID_FIRE, proposals,
			"火魔法。分割前の総倍率を指定。加算値は倍率の数値×2.5（手入力時も同じ）。"
			+ "鎧相性・耐性・MRES適用後にMDEF合計を引くと仮定。",
			{ flatHard: true, magicBonusPerRate });
	}
	case "ダークサンダー":
		return {
			kind: "spell", element: ELM_ID_DARK, variableHits: true, proposals: [], source: database(341),
			note: "闇属性の連続魔法と仮定。1発分の倍率と命中数を指定。第三者DBではLv1～10で3～12発。ノックバックは対象外。",
		};
	case "エナジードレイン":
		return {
			kind: "spell", element: ELM_ID_DARK, source: energyDrain,
			proposals: [{ rate: 200, title: "第三者DBの参考値", source: energyDrain }],
			note: "闇属性魔法1発分と仮定。敵のHP回復量は対象外。使用倍率は未確認。",
		};
	case "マジカルアタック":
		return {
			kind: "spell", element: ELM_ID_VANITY, chooseElement: true, proposals: [], source: database(192),
			note: "効果中の通常攻撃1発を魔法として試算。攻撃属性は仮指定。効果時間中の合計は計算しません。",
		};
	case "ファイアストーム":
		return {
			kind: "spell", element: ELM_ID_FIRE, variableHits: true, source: "https://uisan0heal.fc2.net/blog-entry-42.html",
			proposals: [{ rate: 300, title: "第三者DBの参考値", source: database(724) }],
			note: "火属性魔法の直撃1発分と仮定。第三者DBの1・3・5発は参考情報。獄炎呪の継続ダメージは対象外。",
		};
	default:
		return null;
	}
}
