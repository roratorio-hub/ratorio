// 現行ツールに個体ページがない過去イベント。公式の能力値とプレイヤーの使用報告は区別する。
import {
	MONSTER_DATA_INDEX_ID, MONSTER_DATA_INDEX_NAME, MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_HP,
	MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK, MONSTER_DATA_INDEX_ELEMENT, MONSTER_DATA_INDEX_BOSS_TYPE,
} from "../const/EnumMonsterDataIndex.js";

const event = "https://ragnarokonline.gungho.jp/special/13th-anniversary/dungeon.html";
const battle = id => "https://rolog.blog.jp/archives/" + id + ".html";
const diver = "https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html";
const quest = "https://www.roquest.work/?Event%2FDimensionDiver3rd=";
const history = new Map([
	[645, {
		name: "(×)バコナワの意志", level: 151, hp: 10000, element: 84, atk: 2, matk: 0,
		official: "https://ragnarokonline.gungho.jp/special/episode/port-malaya/data_monster.html",
		source: "https://marurupon.blog.fc2.com/blog-entry-11.html",
		note: "メテオストームの使用報告があります。計算機の登録Matkが0のため、倍率による試算は保留しています。",
	}],
	[713, {
		name: "(仮)ジュラルリン", level: 100, hp: 39608, element: 12, atk: 4175, matk: 244,
		official: diver, source: quest, note: "隣接時にハンマーフォールLv1の報告。直接攻撃の倍率には使いません。",
	}],
	[714, {
		name: "(仮)スピリン", level: 100, hp: 35255, element: 13, atk: 4070, matk: 244,
		official: diver, source: quest, note: "隣接時にハンマーフォールLv1の報告。直接攻撃の倍率には使いません。",
	}],
	[718, {
		name: "(仮)デッドラゴラ", level: 100, hp: 69850, element: 14, atk: 5089, matk: 3052,
		official: diver, note: "旧公式のLv105と登録Lv100に差があります。自決の記述から自爆ダメージは推定しません。",
	}],
	[731, {
		name: "(仮)冥王ハーデス(2013)", level: 130, hp: 643003, element: 71, atk: 3215, matk: 105,
		official: diver, note: "旧公式はHP642,003・Atk2,542。登録HP643,003・Atk3,215と異なります。弱体化後のハムデスとは別に扱います。",
	}],
	[732, {
		name: "(仮)ハムデス(2013)", level: 125, hp: 29882, element: 74, atk: 1845, matk: 23,
		official: diver, note: "冥王ハーデスの弱体化後。旧公式のAtk1,466と登録値に差があります。",
	}],
	[733, {
		name: "(仮)死神ジョーカー(2013)", level: 130, hp: 131387, element: 64, atk: 1850, matk: 12,
		official: diver, note: "旧公式のAtk1,375と登録値に差があります。特定攻撃での自決は被弾試算から除外します。",
	}],
	[734, {
		name: "(仮)アラマキ(2013)", level: 125, hp: 555555, element: 12, atk: 2, matk: 0,
		source: quest, note: "当時の攻略資料でLv・HP・属性は一致。使用技と攻撃能力は未確認です。",
	}],
	[735, {
		name: "(仮)魔龍ヤルフォイ(2013)", level: 130, hp: 690365, element: 34, atk: 936, matk: 1501,
		official: diver, note: "旧公式のAtk614と登録値に差があります。カート系の技は弱体化の条件です。",
	}],
	[736, {
		name: "(仮)バツフォイ(2013)", level: 125, hp: 54356, element: 31, atk: 2494, matk: 210,
		official: diver, note: "魔龍ヤルフォイの弱体化後。旧公式のAtk1,912と登録値に差があります。",
	}],
	[737, {
		name: "(仮)暗黒神ナイ(2013)", level: 130, hp: 626393, element: 94, atk: 1545, matk: 199,
		official: diver, note: "旧公式のAtk1,121と登録値に差があります。火の設置技は弱体化の条件です。",
	}],
	[738, {
		name: "(仮)ネフレン(2013)", level: 125, hp: 45997, element: 93, atk: 1869, matk: 1782,
		official: diver, note: "暗黒神ナイの弱体化後。旧公式のAtk1,391と登録値に差があります。",
	}],
	[739, {
		name: "(仮)魚帝ママン(2013)", level: 130, hp: 636080, element: 11, atk: 2894, matk: 160,
		official: diver, note: "旧公式のAtk2,245と登録値に差があります。ブラストマインは弱体化の条件です。",
	}],
	[740, {
		name: "(仮)メンサ(2013)", level: 125, hp: 59591, element: 14, atk: 1674, matk: 32,
		official: diver, note: "魚帝ママンの弱体化後。旧公式のAtk1,229と登録値に差があります。",
	}],
	[742, {
		name: "(仮)女帝GG(2013)", level: 130, hp: 53000, element: 43, atk: 10779, matk: 925,
		official: diver, note: "遠距離攻撃の記述がありますが技名は未確認。旧公式のAtk8,816と登録値に差があります。",
	}],
	[972, {
		name: "無慈悲なジオイアの影", level: 142, hp: 951552, element: 41, atk: 1050, matk: 1511,
		official: event, source: battle(2292915), note: "庭園での戦闘記録。風耐性の記述だけでは攻撃名は特定できません。",
	}],
	[973, {
		name: "将軍デヒョンの影", level: 140, hp: 1250011, element: 21, atk: 1510, matk: 1032,
		official: event, source: battle(2293270), note: "回廊で取り巻きの召喚を確認。本体のウォーターボールは採用していません。",
	}],
	[974, {
		name: "亡者の守護者カデスの影", level: 148, hp: 998116, element: 71, atk: 1118, matk: 1201,
		official: event, source: battle(2305350), note: "祭祀場の戦闘記録。取り巻きの召喚以外の技名は未確認です。",
	}],
	[975, {
		name: "狂信者ヒュリエルの影", level: 143, hp: 1220875, element: 31, atk: 1554, matk: 957,
		official: event, source: battle(2305982), skills: ["アースクエイク"],
		note: "旧市街地でボスのアースクエイクを確認。同じ戦闘のファイアーボルトは発動元未確認です。",
	}],
]);

export function archivedBoss(row) {
	const entry = history.get(row[MONSTER_DATA_INDEX_ID]);
	if (!entry || row[MONSTER_DATA_INDEX_BOSS_TYPE] !== 1 || row[MONSTER_DATA_INDEX_NAME] !== entry.name ||
		row[MONSTER_DATA_INDEX_LEVEL] !== entry.level || row[MONSTER_DATA_INDEX_HP] !== entry.hp ||
		row[MONSTER_DATA_INDEX_ATK] !== entry.atk || row[MONSTER_DATA_INDEX_MATK] !== entry.matk ||
		row[MONSTER_DATA_INDEX_ELEMENT] !== entry.element) return null;
	return { official: entry.official, source: entry.source, note: entry.note, skills: [...(entry.skills ?? [])] };
}
