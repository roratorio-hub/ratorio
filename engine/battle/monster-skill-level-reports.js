/**
 * 個体別の使用Lv報告。プレイヤーの実測から逆算した倍率とは区別する。
 * 旧攻略記録は掲載Lv・最大HPと公式キーが一致し、行動別の使用Lvとも一致する技に限定。
 * RagnaPlace の「Any」しかない行や別条件で異なるLvの行からは採用しない。
 */
import { MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_HP } from "../const/EnumMonsterDataIndex.js";
import { waterBallRate } from "./monster-skill-conditions.js";

const guide = slug => "https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpdata-" + slug + ".htm";
const eagle = slug => "https://ro-eagle.hatenablog.com/entry/" + slug;
const ragnaPlaceSkillUrl = id => "https://ragnaplace.com/ja/ro/jp/skill/" + id + "/" + id;
export const ragnaPlaceUrl = id => "https://ragnaplace.com/en/ro/jp/mob/" + id + "/" + id;

function boss(key, level, hp, slug, mobId, skills) {
	return { key, level, hp, source: guide(slug), otherSource: ragnaPlaceUrl(mobId), mobId, skills };
}

const abyssGuide = "https://blog.livedoor.jp/hurantyan495/archives/8604662.html";

export const levelReports = [
	{
		key: "G_CELIA", level: 150, hp: 1687633, mobId: 2230,
		skills: { サンダーストーム: 20, ヘヴンズドライブ: 5 },
		source: "https://siarodiary.blog.fc2.com/blog-entry-209.html", otherSource: ragnaPlaceUrl(2230),
		note: "オーラ個体の命中数の報告（約20発・約5発）と掲載Lvが一致。1発の倍率は同名技からの仮定です。",
	},
	{
		key: "AB_DAEHYON", level: 140, hp: 12500148, mobId: 3588, defenseOnly: true,
		source: abyssGuide, skills: { ソニックブロー: 10 },
		note: "深淵の回廊、HP約1,250万の旧攻略記録。Lvのみ参照し、現在の敵Atkと同名技の8分割を仮定。ウォーターボールはLv10以上とあり固定しません。",
	},
	{
		key: "AB_KADES", level: 148, hp: 11050000, mobId: 3592, defenseOnly: true,
		source: abyssGuide, skills: { アーススパイク: 5, ヘヴンズドライブ: 5 },
		note: "深淵の回廊、HP約1,100万の旧攻略記録。Lvのみ参照し、現在の敵Matkと同名技の倍率・発数を仮定。ピアースのLvは疑問符付きのため未採用。",
	},
	{
		key: "AB_PYURIEL", level: 143, hp: 12205000, mobId: 3596, defenseOnly: true,
		source: abyssGuide, skills: { ファイアーボルト: 10 },
		note: "深淵の回廊、HP約1,200万の旧攻略記録。Lvのみ参照し、現在の敵Matkと同名技の倍率・発数を仮定。メテオストームのLvは未確定。",
	},
	{
		key: "JP_MAZEMOB_48", level: 165, hp: 200000000, skills: { アイスブレス: 1 },
		source: eagle("2025/07/21/142637"),
		note: "試練の通常攻撃時。DEF1,000・人間耐性50%で約3万弱との報告。未記載の軽減0での試算はやや高めです。",
		event: { skill: "アイスブレス", level: 10, maxHits: 10,
			note: "試練のギミック時。クリスタルの破壊数により最大10発。初期表示は全弾命中。DEF1,000・人間耐性50%で1発約30万弱との報告で、未記載の軽減0での試算はやや高めです。" },
	},
	{
		key: "JP_MAZEMOB_124", level: 225, hp: 803123156, mobId: 23033, skills: { ヘヴンズドライブ: 5 },
		source: eagle("2026/08/22/172046"), note: "幻影80階。記事の5発をLv5相当と仮定。公式名の横棒と長音符だけ表記が異なり、能力値は一致。同名技の125%でMDEF200・MRES300・ボス75%の場合、画像の14,423はEC24%なら範囲内、EC30%では上限13,785。実際のSP残量や未記載の軽減は不明です。",
	},
	{
		key: "JP_MAZEMOB_115", level: 225, hp: 202223141, skills: { テレキネシスアタック: 2, ダークブレス: 6 },
		source: eagle("2026/07/26/194605"), notes: {
			テレキネシスアタック: "幻影20階の攻略記事でLv2と推定。実際の倍率は未確定です。",
			ダークブレス: "幻影20階の報告では現在HPの60%。この個体に限りLv6相当として試算します。",
		},
	},
	{
		key: "JP_MAZEMOB_116", level: 225, hp: 250112132, skills: { ウォーターボール: 10 }, hits: { ウォーターボール: 25 },
		source: eagle("2026/08/01/095121"), note: "幻影30階の報告で25発、推定Lv10。水耐性75%で約3千～4千、95%で約500。MDEF不明のため1発の倍率は未確認です。",
	},
	{
		key: "JP_MAZEMOB_119", level: 225, hp: 400123199,
		skills: { コールドボルト: 10, パルスストライク: 1, ユピテルサンダー: 28 }, reportOnly: ["ユピテルサンダー"],
		source: eagle("2026/08/04/190433"), notes: {
			ユピテルサンダー: "幻影55階、敵HP半分未満に30発を3連射するとの報告。初期値は1回30発、全弾なら90発。1発の倍率は同名技の仮定です。",
			コールドボルト: "幻影55階。水耐性0%で1発約3千～5千、10発の報告。1発の倍率は同名技の仮定です。",
			パルスストライク: "幻影55階。ノックバックを伴う低威力の攻撃を物理版Lv1と仮定。念魔法版には使いません。",
		},
	},
	{
		key: "JP_MAZEMOB_122", level: 225, hp: 408123410, skills: { シールドチャージ: 5 },
		source: eagle("2026/08/13/140831"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260813/20260813114647.png",
		note: "幻影70階で推定Lv5、画像は12,093。DEF800、ボス65%、無属性耐性50%と仮定した範囲内。ノックバックは含みません。",
	},
	{
		key: "JP_MAZEMOB_117", level: 225, hp: 253312319, skills: { サンダーストーム: 20 },
		source: eagle("2026/08/02/182121"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260730/20260730211132.png",
		note: "20発との報告を便宜上Lv20相当と表示。風耐性0%で1発約2,000、95%で1の画像あり。1発100%は同名技の仮定で、実際の使用LvとMDEFは未確認です。",
	},
	{
		key: "BAPHOMET", level: 111, hp: 666666, mobId: 1039, skills: { アースクエイク: 5 },
		source: "https://tukitodango.blog87.fc2.com/blog-entry-192.html", otherSource: ragnaPlaceUrl(1039),
		note: "通常個体の旧攻略記録と日本版行動表の攻撃中・追跡中がともにLv5。旧Atkと耐性情報は使いません。現行の被ダメージは未実測です。",
	},
	{
		key: "EP21_MD_CAPTAIN_B", level: 260, hp: 300000000,
		skills: { ウォーターアタック: 4, ウィンドアタック: 4, ダークネスアタック: 4 },
		minLevel: 3, source: eagle("2025/12/02/115216"),
		note: "通常攻撃の約3倍という概算から記事ではLv3～4と推定。強い側のLv4を初期値にし、両方を比較します。闇は耐性あり。使用Lvは未確定です。",
	},
	{
		key: "JP_MAZEMOB_114", level: 225, hp: 200112318, skills: { ダークブレス: 3 },
		source: eagle("2025/10/26/182822"), note: "幻影の迷宮で現在HPの約30%を失うとの報告。Lv3と仮定。最大HPではありません。",
	},
	boss("EDDGA", 65, 752000, "edga", 1115, { デモンストレーション: 5 }),
	boss("PHREEONI", 79, 888000, "frioni", 1159, { ヘヴンズドライブ: 5 }),
	boss("MAYA", 109, 1469000, "maya", 1147, { ヘヴンズドライブ: 5, ブランディッシュスピア: 10 }),
	boss("KTULLANUX", 138, 3417000, "kutol", 1779, { フロストノヴァ: 10, ストームガスト: 10 }),
	boss("GOPINICH", 97, 1499321, "gopi", 1885, { ヘヴンズドライブ: 5 }),
	boss("QUEEN_SCARABA", 140, 5441600, "sukaraba", 2087, { ヘヴンズドライブ: 5, ブランディッシュスピア: 10 }),
	{
		key: "MISTRESS", level: 94, hp: 1212000, mobId: 1059, skills: { ユピテルサンダー: 28 },
		source: eagle("2022/07/18/065100"), otherSource: "https://siarodiary.blog.fc2.com/blog-entry-852.html",
		note: "平地での使用Lvと30発の測定が一致。1発100%は同名のプレイヤー版を仮定。",
	},
	boss("GOLDEN_BUG", 64, 645600, "kingoki", 1086, { リフレクトシールド: 10 }),
	boss("ORK_HERO", 81, 985700, "oh", 1087, { スパイラルピアース: 5, グラウンドアタック: 5 }),
	boss("ORC_LORD", 86, 983000, "ol", 1190, { グラウンドアタック: 5, コールドボルト: 10, ファイアーボルト: 10 }),
	boss("OSIRIS", 78, 1015400, "osiris", 1038, { ポイズンアタック: 5, ダークブレス: 5 }),
	boss("INCANTATION_SAMURAI", 100, 1818652, "onryou", 1492, { ヘルジャッジメント: 10 }),
	boss("DARK_SNAKE_LORD", 108, 1954993, "kurohebi", 1418, { ダークブレス: 5 }),
	boss("KNIGHT_OF_WINDSTORM", 135, 940000, "arashi", 1251, { ウィンドアタック: 5 }),
	boss("DARK_LORD", 82, 1220000, "dl", 1272, { ヘルジャッジメント: 5 }),
	boss("TURTLE_GENERAL", 110, 1320700, "kame", 1312, { グラウンドアタック: 5, ソニックブロー: 10 }),
	boss("DOPPELGANGER", 72, 749000, "dop", 1046, { スパイラルピアース: 5 }),
	boss("DRACULA", 76, 820096, "dra", 1389, { ヘルジャッジメント: 10 }),
	boss("DRAKE", 70, 826666, "dreak", 1112, { ウォーターアタック: 5 }),
	boss("GARM", 73, 797000, "hathi", 1252, { ウォーターアタック: 5 }),
	boss("LORD_OF_DEATH", 104, 1603383, "lod", 1373, { ヘルジャッジメント: 10 }),
	boss("DETALE", 135, 3360000, "deatal", 1719, { メテオストーム: 11, ファイアーブレス: 5, ダークブレス: 5, リフレクトシールド: 5 }),
	boss("ATROCE", 113, 1008420, "atros", 1785, { パルスストライク: 5 }),
	boss("FALLINGBISHOP", 138, 3786000, "hibam", 1871, {
		ヘルジャッジメント: 4, ダークネスブレス: 3, 致命的な傷: 2, ヴァンパイアギフト: 2,
		グランドクロス: 10, グランドダークネス: 10,
	}),
	boss("S_NYDHOG", 147, 7450000, "neez", 2022, { メテオストーム: 11, パルスストライク: 5, ファイアーブレス: 5 }),
	boss("LEAK", 94, 1566000, "reyack", 2156, { パルスストライク: 5 }),
	boss("LOST_DRAGON", 145, 4007433, "shiryu", 2131, { パルスストライク: 1, ファイアーブレス: 1, ヘルジャッジメント: 1 }),
	boss("MD_GIANT_OCTOPUS", 112, 847146, "tako", 2194, { ウォーターアタック: 5 }),
	{
		key: "KASA", level: 115, hp: 70128, skills: { リフレクトシールド: 1 },
		source: "http://akaneyagami.blog120.fc2.com/blog-entry-1146.html", otherSource: ragnaPlaceUrl(1833), mobId: 1833,
	},
	{
		key: "G_XM_CELINE_KIMI", level: 160, hp: 6666666, skills: { プレッシャー: 1 },
		source: guide("kimi"), otherSource: "https://mizuiworld.blog.fc2.com/blog-entry-253.html",
		note: "幻影のSP減少20%とLv1の報告。HP減少量は同名スキルの式を仮定。",
	},
	{
		key: "JP_MAZEMOB_18", level: 165, hp: 20400000, skills: { ダークブレス: 5, ファイアーブレス: 5 },
		source: eagle("2025/08/03/130640"), notes: {
			ダークブレス: "現在HPの50%という攻略報告から推定。",
			ファイアーブレス: "HPが減ると3連打の報告。初期値は1発。爆裂は敵強化で指定してください。",
		},
	},
	{
		key: "JP_MAZEMOB_80", level: 188, hp: 500000000, skills: { ファイアーブレス: 3 },
		source: eagle("2026/03/17/160245"), note: "火ブレスの使用Lvの記録。フレイムクロスには適用しません。",
	},
	{
		key: "JP_MAZEMOB_59", level: 188, hp: 99058627,
		skills: { ナパームバルカン: 5, ウォーターボール: 5 }, hits: { ウォーターボール: 25 },
		source: eagle("2026/11/04/111953"),
		notes: {
			ナパームバルカン: "5連打からLv5と仮定。約3.5万×5、無属性鎧で約1万×5の報告。1発120%は同名技の仮説です。",
			ウォーターボール: "記事で挙げられたLv5・25発で比較。MDEF95・ボス65%・水耐性0%で約1万は計算範囲の下端付近です。実際のLv・発数・倍率は未確定です。",
		},
	},
	{
		key: "JP_MAZEMOB_126", level: 225, hp: 812388972, skills: { ヘルジャッジメント: 5 },
		source: eagle("2026/08/24/225752"), note: "通常時の近接物理1発をLv5と推定。HP半減後の連撃は別の候補で比較できます。",
		event: { skill: "ヘルジャッジメント", level: 10, maxHits: 1,
			note: "敵HPが50%を下回った後の連撃のうちヘルジャッジメント1発。先行するパルスストライク2発は含みません。" },
	},
	{
		key: "JP_MAZEMOB_129", level: 225, hp: 2000000000, skills: { サンダーブレス: 3 },
		source: eagle("2026/11/17/191205"), note: "深海の魔女の攻略記録。DEF1,000、RES250、人耐性30%、ECありで約17万の報告。",
	},
	{
		key: "JP_MAZEMOB_123", level: 225, hp: 411397921, skills: { ダークブレス: 5, ホーリークロス: 10, パルスストライク: 5 },
		source: eagle("2026/08/19/084148"), notes: {
			ダークブレス: "HPが60%を下回った敵が使用。現在HPの50%という攻略報告から推定。",
			ホーリークロス: "画像は14,950が2回。記事の訂正に合わせ、1発450%が2回当たると仮定。報告時のRESや鎧相性は未確認です。",
			パルスストライク: "通常攻撃約3,000に対して約15,000の報告。物理版と仮定。",
		},
	},
];

const byKey = new Map(levelReports.map(row => [row.key, row]));

// 手動試算と同じLv別倍率を使う。対応する個体、技、式のいずれかが違えば自動設定しない。
export function applyLevelReport(model, catalog, skill, row) {
	const entry = byKey.get(catalog.key);
	const level = entry?.skills[skill];
	const onlyReport = !!entry?.reportOnly?.includes(skill);
	const matched = catalog.status === "名前・能力値一致" || catalog.status === "別表記候補" && catalog.dashAlias ||
		entry?.defenseOnly && catalog.status === "能力値に差あり" && catalog.defenseOnly && catalog.physicalStats;
	if (!Number.isInteger(level) || level < 1 || !matched || !!model.report !== onlyReport ||
		onlyReport === catalog.skills.includes(skill) || row?.[MONSTER_DATA_INDEX_LEVEL] !== entry.level ||
		row[MONSTER_DATA_INDEX_HP] !== entry.hp) return model;
	const { source, otherSource, note } = entry;
	const report = { level, source, otherSource, note: entry.notes?.[skill] ?? note };
	if (entry.hits?.[skill] && model.variableHits) report.hits = entry.hits[skill];
	if (entry.minLevel != null) {
		// 通常攻撃との比から絞った幅。連続する2候補を同じ属性攻撃式で比較する。
		if (model.kind !== "element" || entry.minLevel !== level - 1) return model;
		const lower = withReportedLevel(model, skill, { level: entry.minLevel }).levelReport;
		if (!lower?.rate) return model;
		report.lower = { level: lower.level, rate: lower.rate };
	}
	const result = withReportedLevel(model, skill, report);
	if (entry.event?.skill === skill && result.levelReport && ["element", "hell"].includes(model.kind)) {
		const { level, maxHits, note } = entry.event;
		const event = withReportedLevel({ ...model, variableHits: maxHits > 1, hits: maxHits, maxHits }, skill,
			{ level, hits: maxHits, source, note });
		if (!event.levelReport) return model;
		return { ...result, variants: [result, event], label: "通常時とギミック時の報告Lv" };
	}
	return report.lower && result.levelReport ? { ...result, label: "攻略報告のLv候補を比較" } : result;
}

// 同名技の先頭からLv順に並ぶ比較候補だけを採用する。中心・外周のある技は中心を初期値にする。
// 日本語名、スキルID、内部名は取得時の照合にも使う。上限外の敵専用Lvは補間しない。
// 公式の「その他情報」がLv1のみで、取得済みの行動表にも同じID・Lv1しかない単発攻撃。
// 個体別の使用Lvを記録したものではない。共通の倍率を仮定する時だけ使う。
export const singleLevelAttacks = new Map([
	["チャージアロー", { id: 148, ref: "AC_CHARGEARROW", rate: 150, kind: "ranged", note: "ブックオブデスでニューマ有効。矢属性は仮に無属性。" }],
	["トマホーク投げ", { id: 337, ref: "ITM_TOMAHAWK", rate: 100, kind: "ranged", note: "風属性遠距離物理。" }],
	["ホーリーライト", { id: 156, ref: "AL_HOLYLIGHT", rate: 125, kind: "spell", note: "聖属性魔法。" }],
	["砂まき", { id: 149, ref: "TF_SPRINKLESAND", rate: 130, kind: "melee", note: "地属性近接物理。特殊ダメージの軽減制限は未確認。" }],
	["寸勁", { id: 1016, ref: "MO_BALKYOUNG", rate: 300, kind: "melee", note: "近接物理。直接攻撃された対象のみ。" }],
]);

// 状態異常の成功率や継続ダメージは含まない。
export const statusStrikes = new Map([
	["ポイズンブロー", [176, "NPC_POISON"]],
	["ブラインドアタック", [177, "NPC_BLINDATTACK"]],
	["サイレンスアタック", [178, "NPC_SILENCEATTACK"]],
	["ペトリファイアタック", [180, "NPC_PETRIFYATTACK"]],
	["スリープアタック", [182, "NPC_SLEEPATTACK"]],
	["ブリーディングアタック", [660, "NPC_BLEEDING"]],
]);

// 武器攻撃1発の仮定値が掲載表の全Lvで同じ技だけ。ブラインドはLv7の掲載例がある。
export const commonStatusStrikes = new Map([
	["スタンアタック", [179, "NPC_STUNATTACK"]],
	["カースアタック", [181, "NPC_CURSEATTACK"]],
	...["ポイズンブロー", "サイレンスアタック", "ペトリファイアタック", "スリープアタック", "ブリーディングアタック"]
		.map(name => [name, statusStrikes.get(name)]),
]);

export const sharedLevelSkills = new Map([
	...Array.from(singleLevelAttacks, ([name, data]) => [name, { ...data, maxLevel: 1 }]),
	["ホーリークロス", { id: 253, ref: "CR_HOLYCROSS", maxLevel: 10, note: "同名技の総倍率を2分割と仮定。両手槍の倍化は含みません。" }],
	["バッシュ", { id: 5, ref: "SM_BASH", maxLevel: 10 }],
	["マグナムブレイク", { id: 7, ref: "SM_MAGNUM", maxLevel: 10, note: "中心で被弾した場合。外周は比較候補から選べます。" }],
	["ナパームビート", { id: 11, ref: "MG_NAPALMBEAT", maxLevel: 10 }],
	["ファイアーボール", { id: 17, ref: "MG_FIREBALL", maxLevel: 10, note: "中心で被弾した場合。外周は比較候補から選べます。" }],
	["メマーナイト", { id: 42, ref: "MC_MAMMONITE", maxLevel: 10 }],
	["ダブルストレイフィング", { id: 46, ref: "AC_DOUBLE", maxLevel: 10, note: "矢の属性は仮に無属性。1発分の倍率で2回攻撃。" }],
	["ピアース", { id: 56, ref: "KN_PIERCE", maxLevel: 10, note: "命中数は対象サイズに依存。1発から比較。" }],
	["シャープシューティング", { id: 382, ref: "SN_SHARPSHOOTING", maxLevel: 5, note: "非クリティカルの1発分。" }],
	["アシッドテラー", { id: 230, ref: "AM_ACIDTERROR", maxLevel: 5 }],
	["ナパームバルカン", { id: 400, ref: "HW_NAPALMVULCAN", maxLevel: 5, note: "単独被弾でLvと同数の連続攻撃を仮定。" }],
	["アローシャワー", { id: 47, ref: "AC_SHOWER", maxLevel: 10 }],
	["スピアスタブ", { id: 58, ref: "KN_SPEARSTAB", maxLevel: 10 }],
	["スピアブーメラン", { id: 59, ref: "KN_SPEARBOOMERANG", maxLevel: 5 }],
	["ボウリングバッシュ", { id: 62, ref: "KN_BOWLINGBASH", maxLevel: 10, note: "連鎖なしの1発分。" }],
	["ファイアーピラー", { id: 80, ref: "WZ_FIREPILLAR", maxLevel: 10 }],
	["サイトラッシャー", { id: 81, ref: "WZ_SIGHTRASHER", maxLevel: 10 }],
	["ロードオブヴァーミリオン", { id: 85, ref: "WZ_VERMILION", maxLevel: 10,
		note: "同名技の1秒分を10分割し、4回命中と仮定。実際の滞在時間に合わせて攻撃回数を変更できます。" }],
	["ストームガスト", { id: 89, ref: "WZ_STORMGUST", maxLevel: 10, note: "1発分。位置や凍結で命中数が変わります。" }],
	["ブランディッシュスピア", { id: 57, ref: "KN_BRANDISHSPEAR", maxLevel: 10, note: "距離が不明なため下限で試算。近距離は比較候補の同じLvの上限を選択してください。" }],
	["フロストノヴァ", { id: 88, ref: "WZ_FROSTNOVA", maxLevel: 10 }],
	["グリムトゥース", { id: 137, ref: "AS_GRIMTOOTH", maxLevel: 5 }],
	["インティミデイト", { id: 219, ref: "RG_INTIMIDATE", maxLevel: 5 }],
	["デモンストレーション", { id: 229, ref: "AM_DEMONSTRATION", maxLevel: 5, note: "設置中の1発分。" }],
	["シールドチャージ", { id: 250, ref: "CR_SHIELDCHARGE", maxLevel: 5 }],
	["ソウルブレイカー", { id: 379, ref: "ASC_BREAKER", maxLevel: 10 }],
	["メテオアサルト", { id: 406, ref: "ASC_METEORASSAULT", maxLevel: 10 }],
]);

// 使用Lvと連続攻撃回数の対応が分かる技だけに絞る。Lv10を超えるものは
// 個別の資料で回数の裏付けがある20発と30発に限る。
function spellCount(skill, level) {
	switch (skill) {
	case "ファイアーボルト":
	case "コールドボルト":
	case "ライトニングボルト":
		return level <= 10 ? level : null;
	case "アーススパイク":
		return level <= 5 ? level : null;
	case "サンダーストーム":
		return level <= 10 || level === 20 ? level : null;
	case "ユピテルサンダー":
		return level <= 10 || level === 28 ? level + 2 : null;
	default:
		return null;
	}
}

// 掲載Lvが判明した場合と、使用Lvが不明な場合の比較表とで同じ倍率を使う。
// これは個体別の倍率の上限ではない。Mサイキックウェーブは属性が国内報告と異なるので除外。
export const monsterSpellTables = new Map([
	["Mレイオブジェネシス", {
		source: "https://ragnaplace.com/en/jro/skill/737/m",
		rates: [200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000],
		note: "聖属性魔法の7分割前の合計。表の上限を超える倍率の国内報告もあります。",
	}],
	["Mクラウドキル", {
		source: "https://ragnaplace.com/ja/ro/jp/skill/739/m",
		rates: [50, 100, 150, 200, 250],
		note: "毒魔法の1発分。Lv3の掲載倍率と合わない国内実測があり、表の上限を超える個体もあります。",
	}],
	["Mストームガスト", {
		source: "https://ragnaplace.com/en/jro/skill/723/m",
		rates: [300, 500, 700],
		note: "水属性魔法。1発あたりの倍率を使用し、指定した命中数で合計します。",
	}],
]);

export const earthStrainRate = (baseRate, enemyLevel) => baseRate * enemyLevel / 100;

export function withReportedLevel(model, skill, report, monsterLevel) {
	const { level } = report;
	if (!Number.isInteger(level) || level < 1) return model;
	const levelReport = { ...report };
	const table = monsterSpellTables.get(skill);
	const count = model.kind === "spell" && model.playerReference && spellCount(skill, level);
	const shared = model.playerReference && sharedLevelSkills.get(skill);
	if (model.kind === "earthquake" && level <= 10) {
		levelReport.quake = true;
		levelReport.note = "掲載Lvの倍率が3発合計か毎発か未確認です。両方の範囲を表示します。" + (report.note ?? "");
	} else if (skill === "マグナムブレイク" && model.playerReference && model.kind === "melee" &&
		report.database && level === 25 && model.proposals?.length === 20 &&
		model.proposals.every((p, i) => p.rate === (120 + 20 * (i % 10)) / (i < 10 ? 1 : 2))) {
		// 通常表外は日本版に掲載があり、他個体の実測とも両立する点だけを試す。
		levelReport.rate = 100 + 20 * level;
		levelReport.otherSource = "https://ro-eagle.hatenablog.com/entry/2025/04/22/163430";
		levelReport.note = "中心600%の仮説。呪われたレイドリックの2発から求めた591～715%に含まれますが、同個体の使用Lvは不明です。外周を仮定する場合は300%を指定。" + (report.note ?? "");
	} else if (skill === "ヴァンパイアギフト" && model.kind === "melee" && report.database && level === 9 && model.perLevel === 100) {
		levelReport.rate = 500;
		levelReport.otherSource = ragnaPlaceSkillUrl(679);
		levelReport.note = "日本版掲載表のLv9を仮定。得体の知れない生命体にも500%で説明できる被弾例がありますが、使用Lvは未確認です。旧Lv1～5表の延長ではありません。" + (report.note ?? "");
	} else if (model.playerReference && model.kind === "spell" && report.database &&
		((skill === "ファイアーボール" && level === 43 && model.proposals[0]?.rate === 160) ||
		 (skill === "フロストダイバー" && level === 40 && model.proposals[0]?.rate === 110))) {
		// 例外は実測と両立する掲載Lvに限定する。Lv93などに拡張しない。
		const ball = skill === "ファイアーボール";
		levelReport.rate = ball ? 140 + 20 * level : 100 + 10 * level;
		levelReport.hits = 1;
		levelReport.otherSource = "https://siarodiary.blog.fc2.com/blog-entry-208.html";
		levelReport.note = "オーラセリアの測定範囲と一致する掲載Lvの仮説。" +
			(ball ? "中心での1発。外周の軽減は未確認。" : "凍結の確率は含みません。") + (report.note ?? "");
	} else if (skill === "マジカルアタック" && model.kind === "spell" && level === 1) {
		// 使用時の追加ダメージではなく、効果中に通常攻撃を受けた場合の1発。
		levelReport.rate = 100;
		levelReport.otherSource = ragnaPlaceSkillUrl(192);
		levelReport.note = "効果中の通常攻撃1発をMatk100%の魔法と仮定。武器属性は無属性で初期化し、変更できます。発動時に加算しません。" + (report.note ?? "");
	} else if (skill === "Mポイズンバスター" && model.kind === "spell" && report.database && level <= 2 &&
		model.proposals?.[level - 1]?.rate === 1500 * level) {
		const match = model.proposals[level - 1];
		levelReport.rate = match.rate;
		levelReport.otherSource = match.source;
		levelReport.note = "日本版DBで毒魔法1発を仮定。毒状態による変化・敵版の倍率は未実測です。" + (report.note ?? "");
	} else if (skill === "Mクラウドキル" && model.kind === "cloud" && model.manualRate && level <= table.rates.length) {
		// 既存のプレイヤー測定と同じ表記Matk式で1発を計算。通常魔法式も別に残す。
		model = { kind: "spell", element: model.element, conditional: true, originalCloud: true, proposals: [],
			variableHits: true, source: table.source };
		levelReport.rate = table.rates[level - 1];
		levelReport.otherSource = model.source;
		levelReport.note = "掲載表の毒魔法1発分。発数は滞在時間で変わります。国内の報告では個体によって倍率に差があります。" + (report.note ?? "");
	} else if (skill === "Mレイオブジェネシス" && model.kind === "spell" && model.divisions === 7 && level <= table.rates.length) {
		levelReport.rate = table.rates[level - 1];
		levelReport.otherSource = table.source;
		levelReport.note = "掲載表の聖属性魔法を7分割する仮定です。国内の他個体で高い倍率の実測があり、この値を上限にはできません。" + (report.note ?? "");
	} else if (level <= 5 && ((model.kind === "landMine" && skill === "ランドマイン") ||
		(model.kind === "claymore" && skill === "クレイモアトラップ"))) {
		levelReport.special = true;
		levelReport.note = "敵Lv・Dex・Intに同名の罠の式を適用した参考値です。実際の威力と軽減順は未確認です。" + (report.note ?? "");
	} else if (skill === "インベナム" && model.playerReference && model.kind === "melee" && model.bonusPerLevel === 15 &&
		model.proposals[0]?.rate === 100 && report.database && level <= 10) {
		levelReport.rate = 100;
		levelReport.note = "同名技の追加ダメージ＋" + level * model.bonusPerLevel + "を軽減前に加算。敵版の加算順は未確認です。" + (report.note ?? "");
	} else if (skill === "アースストレイン" && model.playerReference && model.kind === "spell" &&
		model.divisions === 2 && report.database && level <= 5 && Number.isSafeInteger(monsterLevel) && monsterLevel > 0) {
		levelReport.rate = earthStrainRate(model.proposals[level - 1].rate, monsterLevel);
		levelReport.otherSource = "https://ro-eagle.hatenablog.com/entry/2025/04/22/163430";
		levelReport.note = "同名技の総倍率×敵BaseLv" + monsterLevel + "÷100を2分割する仮説。呪われたレイドリックの被弾例と両立しますが、敵版の補正や使用Lvは未確認です。" + (report.note ?? "");
	} else if (skill === "カースアタック" && model.kind === "ranged" && level <= 5) {
		levelReport.rate = 100;
		levelReport.otherSource = ragnaPlaceSkillUrl(181);
		levelReport.note = "日本版DBの仮定値（Lv1～5共通、闇属性武器攻撃100%・1発）。射程の掲載値だけでは遠近を確定できません。" + (report.note ?? "");
	} else if (statusStrikes.has(skill) && model.kind === "ranged" && level <= 5 && report.database) {
		levelReport.rate = 100;
		levelReport.otherSource = ragnaPlaceSkillUrl(statusStrikes.get(skill)[0]);
		levelReport.note = "日本版DBの仮定値（Lv1～5共通、武器攻撃100%・1発）。属性と遠近は仮指定です。状態異常は含みません。" + (report.note ?? "");
	} else if (skill === "スタンアタック" && model.kind === "ranged" && level <= 5) {
		levelReport.rate = 100;
		levelReport.otherSource = ragnaPlaceSkillUrl(179);
		levelReport.note = "国内でニューマによる防御の報告がある遠距離物理。日本版DBの仮定値（Lv1～5共通、無属性100%・1発）。スタンの確率は含めません。" + (report.note ?? "");
	} else if (model.kind === "stone" && skill === "石投げ" && level === 1) {
		levelReport.fixedDamage = 50;
		levelReport.otherSource = ragnaPlaceSkillUrl(152);
		levelReport.note = "同じスキルIDの固定値を仮定。敵使用時の実ダメージ、耐性と状態異常は未確認です。" + (report.note ?? "");
	} else if (model.playerReference && skill === "ソウルストライク" && level <= 10 && model.proposals[0]?.rate === 100) {
		levelReport.rate = 100;
		levelReport.hits = Math.ceil(level / 2);
		levelReport.undeadRate = model.proposals[level]?.rate;
		if (levelReport.undeadRate !== 100 + 5 * level) return model;
		levelReport.note = "倍率が空欄なら通常100%、不死鎧は" + levelReport.undeadRate + "%で試算。入力した倍率は鎧によらず優先。" + (report.note ?? "");
	} else if (model.shield && level <= 10) levelReport.shieldRate = shieldRate(level);
	else if (shared && level <= shared.maxLevel && model.proposals[level - 1]?.rate) {
		levelReport.rate = model.proposals[level - 1].rate;
		if (shared.note) levelReport.note = shared.note + (report.note ?? "");
		if (skill === "ナパームバルカン") levelReport.hits = level;
		if (skill === "ロードオブヴァーミリオン") {
			if (model.divisions !== 10 || !model.variableHits) return model;
			levelReport.hits = 4;
		}
		if (skill === "グリムトゥース") model = { ...model, ranged: level >= 3 };
	} else if (skill === "エナジードレイン" && model.kind === "spell" && level === 1 && model.proposals[0]?.rate === 200) {
		levelReport.rate = 200;
		levelReport.otherSource = model.proposals[0].source;
		levelReport.note = "掲載値から闇魔法1発と仮定。吸収量は対象外です。" + (report.note ?? "");
	} else if (model.kind === "spell" && level <= 10 && ["ダークストライク", "ダークサンダー"].includes(skill)) {
		const strike = skill === "ダークストライク";
		levelReport.hits = strike ? Math.ceil(level / 2) : level + 2;
		levelReport.rate = 100;
		levelReport.otherSource = ragnaPlaceSkillUrl(strike ? 340 : 341);
		levelReport.note = "闇魔法の掲載倍率を1発あたりと仮定。合計倍率の可能性もあり未検証です。" + (report.note ?? "");
	} else if (model.playerReference && model.kind === "spell" && skill === "ヘヴンズドライブ" && level <= 5 && model.proposals[0]?.rate === 125) {
		levelReport.rate = 125;
		levelReport.hits = level;
	} else if (model.playerReference && model.kind === "spell" && skill === "メテオストーム" && level === 11 && model.proposals[0]?.rate === 125) {
		// データルザウルスとニーズヘッグの影の記録。通常の ceil(Lv/2) は使わない。
		levelReport.rate = 125;
		levelReport.hits = 15;
		levelReport.otherSource ??= guide("neez");
		levelReport.note = "隕石1個分。データルザウルスとニーズヘッグの影のLv11の記録から15発と仮定。1発125%は同名技での仮定です。" + (report.note ?? "");
		model = { ...model, variableHits: true, maxHits: 100 };
	} else if (model.playerReference && model.kind === "spell" && skill === "メテオストーム" && level <= 10 && model.proposals[0]?.rate === 125) {
		levelReport.rate = 125;
		levelReport.hits = Math.ceil(level / 2);
		levelReport.note = "隕石1個分。複数個当たる場合は合計の命中数を指定してください。" + (report.note ?? "");
		model = { ...model, maxHits: levelReport.hits * (Math.floor(level / 2) + 2) };
	} else if (model.playerReference && skill === "ファイアーウォール" && level <= 10 && model.proposals[0]?.rate === 50) {
		levelReport.rate = 50;
		levelReport.note = "接触1回分。移動による命中回数は未確認です。" + (report.note ?? "");
	} else if (skill === "ピアーシングアタック" && level <= 10 && model.ignoreHard && model.proposals[0]?.rate === 75) {
		levelReport.rate = 75;
		levelReport.note = "旧資料の推定倍率でLvによる変化なしと仮定。" + (report.note ?? "");
	} else if (skill === "スプラッシュアタック" && level === 1 && model.proposals[0]?.rate === 100) {
		levelReport.rate = 100;
		levelReport.note = "旧資料の単独被弾を仮定。" + (report.note ?? "");
	} else if (count && model.proposals[0]?.rate === 100) {
		levelReport.rate = model.proposals[0].rate;
		levelReport.hits = count;
	} else if (skill === "フロストダイバー" && model.playerReference && level <= 10) {
		levelReport.rate = model.proposals[level - 1].rate;
		levelReport.hits = 1;
	} else if (skill === "ソニックブロー" && model.divisions === 8 && model.playerReference && level <= 10) {
		levelReport.rate = model.proposals[level - 1].rate;
	} else if (skill === "コンボアタック" && model.proposals[level - 1]?.divisions === level + 1) {
		levelReport.rate = model.proposals[level - 1].rate;
	} else if (skill === "致命的な傷" && level <= 5 && model.proposals[0]?.rate === 100) {
		levelReport.rate = model.proposals[0].rate;
	} else if (skill === "ウォーターボール" && model.kind === "spell" && level <= 10) {
		// 深海のクラーケンでLv10相当の実測あり。攻撃回数は推定しない。
		levelReport.rate = waterBallRate(level);
	} else if (skill === "ヴァンパイアギフト" && level <= model.maxLevel) {
		levelReport.rate = model.perLevel * level;
	} else if ((model.kind === "darkBreath" && level <= (model.maxLevel ?? 5)) || (model.kind === "pressure" && level <= 5)) {
		levelReport.special = true;
	} else if (["element", "hell", "spiral", "grandCross", "melee"].includes(model.kind) && model.perLevel && level <= model.maxLevel) {
		levelReport.rate = (model.baseRate ?? 0) + model.perLevel * level;
	} else return model;
	const label = report.database ? "RagnaPlace・未実測" : "報告Lvから試算";
	return { ...model, levelReport, label,
		...(levelReport.hits ? { hits: levelReport.hits } : {}),
		...(model.choosePulse ? { variant: "physical" } : {}) };
}

export function shieldRate(level) {
	return 10 + 3 * level;
}
