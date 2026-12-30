/**
 * 自動試算に使う個体別の測定条件。数値は試算の入力（既存の装備条件）から分離する。
 * 各行の value は1発分または分割前合計。テトラのみ part で段を指定する。
 * 同一個体・技でも距離で倍率が変わる場合は別の conditions として扱う。
 */
import {
	ELM_ID_VANITY, ELM_ID_FIRE, ELM_ID_WATER, ELM_ID_EARTH, ELM_ID_DARK,
	ELM_ID_PSYCO, ELM_ID_HOLY, ELM_ID_UNDEAD, ELM_ID_WIND, ELM_ID_POISON,
} from "../const/EnumElmId.js";

const diary = id => "https://siarodiary.blog.fc2.com/blog-entry-" + id + ".html";
// 未精錬の属性フードのみ装備。ID 3746、3748、3749 はいずれも DEF25、MDEF0。
function hood(value, resistanceElement, weakness, defense) {
	return { value, resistanceElement, weakness, defense: { ...defense, hard: 25, resist: { element: 75 } } };
}

const eagle = slug => "https://ro-eagle.hatenablog.com/entry/" + slug;
const fourthLab = eagle("2026/07/24/111530");

// 当時の属性耐性100%でAtk部分を消し、Lv＋Str部分だけを観測したもの。
// 現在の装備耐性上限95%は変更しない。element は耐性を取った属性。
function resisted(element, hard, soft, value, other = {}) {
	return { value, resistanceElement: element, defense: { hard, soft, resist: { ...other, element: 100 } } };
}

const dragon = (key, level, str, element, hard, soft, value) => ({
	key, skill: "Mドラゴンブレス", element, stats: { level, str }, source: diary(451),
	observations: [resisted(element, hard, soft, value)], historical: true,
});

// 転生二次職の通常セイレン。プロボック・EC・フォグを併用した行は除外。
// 値は1発分。通常時と爆裂時の各範囲から同じ基礎倍率を探す。
function spiral(rush, rows) {
	return rows.map(([soft, hard, resist, low, high = low]) => ({
		value: [low, high], defense: { soft, hard, resist }, options: { rush, spiralRush: rush },
	}));
}

// 2022/2/26 のMクラウドキル実測表。表の平均から1発の倍率を逆算し、
// 最小と最大が両方とも試算の乱数幅に収まるかは resolveMeasurement で再検査する。
function cloud(key, matk, [min, average, max], { mSoft, mHard, armorRate = 100, resist = {} }) {
	const factor = (1000 + mHard) / (1000 + 10 * mHard);
	const multiplier = Object.values(resist).reduce((v, pct) => v * (100 - pct) / 100, armorRate / 100);
	return {
		key, skill: "Mクラウドキル", element: ELM_ID_POISON, stats: { matk }, source: diary(550),
		rate: Math.round((average + mSoft) * 100 / (matk * factor * multiplier)),
		observations: [{ value: [min, max], average, defense: { mSoft, mHard, armorRate, resist } }],
		note: "2022年2月のプレイヤーの被ダメージ平均から推定した1発分です。現在の倍率は未確認です。",
	};
}

// 実測の範囲しかない場合は両端の中点、総ダメージが分かる場合は実測平均を使う。
// 軽減率と鎧相性は報告当時のみ。下記の測定は鎧相性100%、ECなし。
// 最小・最大を同時に説明できるかは別に実戦式で検査する。
function observedSpell(target, skill, element, value, hits, note, mean = (value[0] + value[1]) / 2) {
	const { key, matk, source, defense } = target;
	const { mSoft = 0, mHard, mres = 0, resist } = defense;
	const factor = (1000 + mHard) / (1000 + 10 * mHard) * (2000 + mres) / (2000 + 5 * mres);
	const received = (100 - resist.category) * (100 - (resist.race ?? 0)) * (100 - (resist.element ?? 0)) / 1e6;
	return {
		key, skill, element, stats: { matk }, source, hits, note,
		rate: Math.round((mean + mSoft) * 100 / (matk * factor * received)),
		observations: [{ value, defense }],
	};
}

const wizard = {
	key: "JP_MAZEMOB_121", matk: 88905, source: eagle("2026/08/03/205433"),
	defense: { mHard: 200, mres: 300, resist: { category: 65 } },
};
const magicEstimate = "被弾した概数の中点から推定。減算MDEFは不明のため0、鎧相性100%を仮定。";
const raydric = {
	key: "MD_C_RAYDRIC", matk: 3342, source: eagle("2025/04/22/163430"),
	defense: { armorElement: ELM_ID_POISON, mHard: 197 * 2, mSoft: 287, resist: { category: 60, race: 5 } },
};

// 幻影85F。闇耐性は同記事のブレス時と同じと仮定。倍率は第三者DBの比較候補。
// 闇魔法2種の被弾報告が同じ防御条件で説明できるかを検査する。
const pharaohMagic = {
	key: "JP_MAZEMOB_125", element: ELM_ID_DARK, stats: { matk: 63465 },
	source: eagle("2026/08/23/185424"), conditional: true,
	note: "毒鎧・MDEF100＋600・MRES300、闇耐性35%・ボス耐性60%を仮定。魔法被弾時の耐性は未確認。掲載倍率を使った条件付きの比較です。",
};
const pharaohDefense = {
	armorElement: ELM_ID_POISON, mHard: 100, mSoft: 600, mres: 300, resist: { element: 35, category: 60 },
};

// 生体4のオーラ個体の測定表。1発の最小・最大で検査する。ボルト3種とESは表記Matkに
// 対する実効倍率を個別に求める。LB・FBは100%だと観測された最大に届かない。
const celiaMeasurements = [
	["ライトニングボルト", ELM_ID_WIND, 10, 2903, 3639],
	["アーススパイク", ELM_ID_EARTH, 5, 2350, 3200],
	["ファイアーボルト", ELM_ID_FIRE, 10, 2423, 3694],
	["コールドボルト", ELM_ID_WATER, 10, 2208, 3431],
	["ファイアーボール", ELM_ID_FIRE, 1, 23774, 37144, 1000],
	["フロストダイバー", ELM_ID_WATER, 1, 11914, 17614, 500],
].map(([skill, element, hits, min, max, rate]) => ({
	key: "G_CELIA", skill, element, hits, conditional: true, stats: { level: 150, int: 255, matk: 4114 },
	source: diary(208), otherSource: "https://blog-imgs-120.fc2.com/s/i/a/siarodiary/20170507_102.jpg",
	note: "生体4のオーラ個体。2017年の測定表で除算MDEF0、減算221、人耐性30%。" +
		(rate ? "記事の概算倍率を被弾範囲と照合。現行仕様は未確認。" :
			"1発の最小・最大から表記Matkに対する実効倍率を逆算。Intの寄与などは分離できません。"),
	...(rate ? { rate } : { rangeOnly: true, maxHits: hits }),
	observations: [{ value: [min, max], defense: { mHard: 0, mSoft: 221, resist: { race: 30 } } }],
}));

// 2021年8月の各70発。記事の補正後平均を掲載Matkで割って1発の倍率とする。
// 当時の能力値に限定し、同名のMVPや超越後の別個体へは自動転用しない。
function oldWave(key, stats, original, [low, average, high], defense) {
	return {
		key, stats, skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO, source: diary(519),
		historical: true, conditional: true, rate: Math.round(original * 100 / stats.matk), hits: 7,
		observations: [{ value: [low, high], average, defense }],
		note: "超越前の70発。補正後平均から1発の倍率を推定。測定時の装備で最小・最大の両方を照合。7発と仮定し、現在の倍率は未確認です。",
	};
}

const raydricWave = observedSpell({
	...raydric, defense: { ...raydric.defense, resist: { ...raydric.defense.resist, element: 95 } },
}, "Mサイキックウェーブ", ELM_ID_PSYCO, [474, 940], 7,
	"2025年の31秒間、念耐性95%・アスムあり。秒間484.25を3回×7発に換算。2021年の別装備の70発とも照合。", 484.25 * 31 / 21);
raydricWave.otherSource = diary(519);
raydricWave.observations.push({ value: [9737, 16792], average: 13298,
	defense: { mSoft: 276, mHard: 53, armorElement: ELM_ID_POISON, resist: { race: 47, element: 80 } } });

export const playerMeasurements = [
	// 聖・毒それぞれの属性ダメージを0%にして測った同じ被弾値。
	// 装備や属性耐性の内訳は不明。武器Atk部分が消えた条件だけを再現する。
	...[["ホーリーアタック", ELM_ID_HOLY], ["ポイズンアタック", ELM_ID_POISON]].map(([skill, element]) => ({
		key: "MD_SILVA_PAPILIA", skill, element, stats: { level: 190, str: 580, hp: 150000000 },
		source: diary(474), historical: true,
		observations: [{ value: 3613, defense: { hard: 518, soft: 176, armorRate: 0 } }],
		note: "2020年の測定。属性部分0%で聖・毒とも3,613。Lv＋Str部分からの倍率で、現在の使用Lvは未確認。鎧・耐性は現在の設定で再計算します。",
	})),
	oldWave("V_CELIA", { level: 202, hp: 532883, int: 421, matk: 4238 }, 77321, [3760, 5163, 6439],
		{ mSoft: 314, mHard: 141, armorElement: ELM_ID_VANITY, resist: { race: 37, element: 5 } }),
	oldWave("V_G_CELIA", { level: 202, hp: 1332208, int: 421, matk: 706 }, 19980, [5935, 7028, 8043],
		{ mSoft: 336, mHard: 111, armorElement: ELM_ID_UNDEAD, resist: { race: 30 } }),
	oldWave("MD_C_GHOUL", { level: 185, hp: 3211598, int: 188, matk: 2256 }, 134171, [10871, 14606, 18052],
		{ mSoft: 275, mHard: 98, armorElement: ELM_ID_UNDEAD, resist: { element: 80 } }),
	{
		key: "RR_CRAMP", skill: "サンダーストーム", element: ELM_ID_WIND,
		stats: { level: 100, hp: 1996227, matk: 10000 }, conditional: true, rate: 100, hits: 20,
		source: "https://mincoo.livedoor.blog/archives/21200574.html",
		note: "ロックリッジ地下街。風耐性90%、装備MDEF85、減算MDEF253。338×20と368×20の報告。各発からMDEFを引き、未記載の軽減は0と仮定。100%は報告中の仮説で、使用Lvは未確定です。",
		observations: [338, 368].map(value => ({ value, defense: { mHard: 85, mSoft: 253, resist: { element: 90 } } })),
	},
	{
		key: "MD_N_ARENA_8", skill: "Mイグニッションブレイク", element: ELM_ID_FIRE,
		stats: { level: 236, hp: 100000000, str: 250, atk: 29000 }, rate: 1000, conditional: true,
		source: eagle("2025/08/08/150734"), otherSource: diary(445),
		note: "夜間闘技場ノーマル。DEF1000・ボス60%で約5万。鎧等倍、減算DEF・RES・他の軽減0なら、プラガ等の距離別3候補のうち近距離1000%のみ整合。被弾距離は未確認。離れた場合には流用できません。",
		observations: [{ value: 50000, defense: { hard: 1000, resist: { category: 60 } } }],
	},
	{
		key: "MD_GEFFEN_FENRIR_N", skill: "ファイアーボルト", element: ELM_ID_FIRE,
		stats: { level: 240, hp: 130000000, matk: 33000 }, rate: 100, hits: 10, conditional: true,
		source: eagle("2025/08/08/150734"),
		note: "夜間闘技場ノーマル。Lv10で約3000×10。推奨の聖鎧と同記事のMコメット時のMDEF・MRES・ボス・人間耐性を仮定。火耐性と減算MDEFは0。1発100%は同名技の仮説です。",
		observations: [{ value: 3000, defense: { armorElement: ELM_ID_HOLY, mHard: 175, mres: 32, resist: { category: 60, race: 5 } } }],
	},
	...celiaMeasurements,
	{
		key: "JP_MAZEMOB_21", skill: "デモンストレーション", element: ELM_ID_FIRE,
		stats: { level: 165, str: 184, int: 132, atk: 29890, matk: 16660 },
		conditional: true, rangeOnly: true, source: eagle("2025/08/17/162818"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20250817/20250817155725.png",
		note: "試練85階の設置1発。ボス60%で約30,000、火肩の画像を21,688と読み取り。火耐性は95%と仮定し魔法部分だけに適用。未記載のDEF・MDEF・MRES等は0と仮定。約0.5秒ごとの合計ではありません。",
		observations: [[0, 30000], [95, 21688]].map(([element, value]) => ({
			value, defense: { resist: { category: 60 }, magicResist: { category: 60, element } },
		})),
	},
	{
		key: "JP_MAZEMOB_19", skill: "デモンストレーション", element: ELM_ID_FIRE,
		stats: { level: 165, str: 382, int: 310, atk: 28798, matk: 19495 },
		conditional: true, rangeOnly: true, source: eagle("2025/05/26/190320"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20250526/20250526182527.png",
		note: "試練95階。ボス60%のみの画像に記載された概算30,000～40,000を含む倍率。記事の仮定に合わせてDEF・MDEFの合計を1,000、MRESを0とした設置1発。装備別の計算例は実測に含めません。",
		observations: [{ value: [30000, 40000], defense: { hard: 1000, resist: { category: 60 } } }],
	},
	{
		key: "JP_MAZEMOB_120", skill: "ホーリーアタック", element: ELM_ID_HOLY,
		stats: { level: 225, str: 516, atk: 45513 }, conditional: true, boundLevels: true,
		source: eagle("2026/08/09/172306"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260807/20260807181503.png",
		note: "幻影のマーガレッタ。画像の29,932をDEF1,600・ボス65%・聖0%で照合。鎧相性100%、減算DEF・RES等の未記載分は0と仮定。",
		observations: [{ value: 29932, defense: { hard: 1600, resist: { category: 65 } } }],
	},
	{
		key: "JP_MAZEMOB_118", skill: "ヘルジャッジメント", element: ELM_ID_VANITY,
		stats: { level: 225, str: 435, atk: 66381 }, conditional: true, boundLevels: true,
		source: eagle("2026/08/03/232246"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260803/20260803121949.png",
		note: "幻影50階。画像の53,630をDEF2,000・ボス65%で照合。無属性、鎧相性100%、減算DEF・RES等の未記載分は0と仮定。",
		observations: [{ value: 53630, defense: { hard: 2000, resist: { category: 65 } } }],
	},
	{
		key: "JP_MAZEMOB_118", skill: "ソウルブレイカー", element: ELM_ID_VANITY,
		stats: { level: 225, str: 435, int: 198, atk: 66381, matk: 62877 },
		conditional: true, rangeOnly: true, hits: 1, maxHits: 3, source: eagle("2026/08/03/232246"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260803/20260803121821.png",
		note: "幻影50階。DEF2,000・ボス65%。無属性耐性0%と50%を物理・魔法両方に適用。未報告の減算DEF・MDEF・MRES等は0と仮定。敵HP50%以下の3連打は命中数を3に変更してください。",
		observations: [[0, 254868], [50, 139453], [50, 131944], [50, 131686]].map(([element, value]) => ({
			value, defense: { hard: 2000, resist: { category: 65, element }, magicResist: { category: 65, element } },
		})),
	},
	{
		key: "JP_MAZEMOB_59", skill: "ロードオブヴァーミリオン", element: ELM_ID_WIND,
		stats: { level: 188, int: 477, matk: 28951 }, conditional: true, rangeOnly: true,
		divisions: 10, hits: 4, maxHits: 4, source: eagle("2026/11/04/111953"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20261102/20261102183737.png",
		note: "異形のカトリーヌ。MDEF95・ボス65%・風0%、未記載の軽減は0と仮定。1秒ごとの攻撃を10分割した表示値1,153・1,476で照合。4回で計40表示。",
		observations: [1153, 1476].map(display => ({ display, defense: { mHard: 95, resist: { category: 65 } } })),
	},
	{
		key: "JP_MAZEMOB_116", skill: "ソニックブロー", element: ELM_ID_VANITY,
		stats: { level: 225, str: 768, atk: 71946 }, conditional: true, rangeOnly: true,
		divisions: 8, hits: 3, maxHits: 5, chooseRange: true, source: eagle("2026/08/01/095121"),
		otherSource: "https://blog.livedoor.jp/alstroemeria72ck/archives/30300454.html",
		note: "幻影30階。8分割の表示値6,653・7,466を使用。DEF1,000・ボス60%、無属性・未記載の軽減0と仮定。2026年の報告から近距離3連打で計算。2022年には遠距離5連打の報告もあり、距離・攻撃回数を変更できます。",
		observations: [6653, 7466].map(display => ({ display, defense: { hard: 1000, resist: { category: 60 } } })),
	},
	{
		key: "JP_MAZEMOB_17", skill: "スパイラルピアース", element: ELM_ID_VANITY, conditional: true,
		stats: { level: 165, str: 200, atk: 29312 }, source: eagle("2025/07/11/180607"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260205/20260205193439.png",
		note: "試練65階の序盤限定。DEF1,000・ボス60%、未記載の軽減0で画像の5,753から推定。敵HP約30%未満は13,954・14,184の報告があり、同じ仮定ならLv4と5の両方が候補。後半の無属性耐性50%時の報告（1万～1.2万）はどちらのLvでも再現できないため、5発×2連打には序盤の値を使わないでください。",
		observations: [{ value: 5753, defense: { hard: 1000, resist: { category: 60 } } }],
	},
	{
		key: "ECO_HILL_WIND", skill: "ライトニングジャッジメント", element: ELM_ID_WIND,
		conditional: true, stats: { level: 260, str: 152, atk: 13856 }, rate: 2840,
		observationCount: 9, inferElement: true, source: diary(941), otherSource: "https://blog-imgs-201.fc2.com/s/i/a/siarodiary/20260801_006.jpg",
		note: "草原のヒルウィンドの戦闘ログ。装備なしの平均約28.4倍。先頭の草原のロッカーを除く9件と、火・風耐性フード各1件を照合。",
		observations: [
			{ value: [351435, 442815], defense: { soft: 135, res: 10 } },
			hood(433141, ELM_ID_FIRE, ELM_ID_WATER, { soft: 135, res: 10 }),
			hood(95981, ELM_ID_WIND, ELM_ID_EARTH, { soft: 135, res: 10 }),
		],
	},
	{
		key: "ECO_CRAMP", skill: "Mダーククロー", element: ELM_ID_VANITY,
		conditional: true, inferElement: true, stats: { level: 264, str: 153, atk: 18801 }, rate: 4930,
		observationCount: 18, source: diary(946), otherSource: "https://blog-imgs-201.fc2.com/s/i/a/siarodiary/20260906_004.jpg",
		note: "装備なしと無属性耐性50%の3分割ログを合算。18回の平均約49.3倍は状態付与による増幅込み。後続の攻撃には加算しません。",
		observations: [
			{ value: [295891 * 3, 326208 * 3], defense: { soft: 135, res: 10 } },
			// 本文の140,765より画像のログ140,766を優先。
			{ value: 140766 * 3, resistanceElement: ELM_ID_VANITY, defense: { soft: 135, hard: 15, res: 10, resist: { element: 50 } } },
		],
	},
	{
		key: "JP_MAZEMOB_122", skill: "パルスストライク", element: ELM_ID_VANITY,
		reportOnly: true, conditional: true, stats: { level: 225, str: 378, atk: 80181 },
		source: eagle("2026/08/13/140831"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260813/20260813133240.png",
		note: "幻影70階、敵HP半分未満の3連撃の1発分。DEF1,600、ボス65%、爆裂前の物理版、無耐性・未報告の軽減0を仮定。念魔法版には使いません。",
		observations: [{ value: 44363, defense: { hard: 1600, resist: { category: 65 } } }],
	},
	{
		key: "JP_MAZEMOB_119", skill: "アイスブレス", element: ELM_ID_WATER,
		conditional: true, inferElement: true, reportedLevel: 10,
		stats: { level: 225, str: 780, atk: 89256 }, source: eagle("2026/08/04/190433"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260804/20260804111747.png",
		note: "幻影55階。水耐性0%と75%の画像。DEF1,600、ボス65%、未報告の軽減0、鎧相性100%を仮定。両方に合う範囲から記事の推定Lv10を採用。",
		observations: [[0, 84851], [75, 24320]].map(([element, value]) => ({
			value, resistanceElement: ELM_ID_WATER, defense: { hard: 1600, resist: { category: 65, element } },
		})),
	},
	{
		key: "JP_MAZEMOB_119", skill: "ウィンドアタック", element: ELM_ID_WIND,
		conditional: true, reportedLevel: 8, stats: { level: 225, str: 780, atk: 89256 },
		source: eagle("2026/08/04/190433"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260804/20260804111923.png",
		note: "幻影55階。通常攻撃8千～1万との比較から記事でLv8と推定。DEF1,600、ボス65%、風耐性と未報告の軽減0、鎧相性100%を仮定。風耐性95%の約5千は概算。",
		observations: [{ value: [60000, 80000], defense: { hard: 1600, resist: { category: 65 } } }],
	},
	{
		key: "JP_MAZEMOB_122", skill: "ウィンドアタック", element: ELM_ID_WIND,
		conditional: true, inferElement: true, stats: { level: 225, str: 378, atk: 80181 },
		source: eagle("2026/08/13/140831"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260813/20260813115443.png",
		note: "幻影70階。通常時と凍結時で比較。両方ともDEF800、ボス65%、風耐性と未報告の軽減0と仮定。凍結中のDEFに変化があれば候補が変わります。",
		observations: [
			{ value: 40420, defense: { hard: 800, resist: { category: 65 } } },
			{ value: 92609, defense: { hard: 800, resist: { category: 65 }, armorElement: ELM_ID_WATER } },
		],
	},
	{
		key: "JP_MAZEMOB_116", skill: "グラウンドアタック", element: ELM_ID_EARTH,
		conditional: true, stats: { level: 225, str: 768, atk: 71946 },
		source: eagle("2026/08/01/095121"), otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260801/20260801091443.png",
		note: "幻影30階の画像で34,061。DEF1,000、ボス60%、地耐性・未報告の軽減0、鎧相性100%を仮定。通常の不吉なタートルGは対象外。",
		observations: [{ value: 34061, defense: { hard: 1000, resist: { category: 60 } } }],
	},
	{
		key: "JP_MAZEMOB_117", skill: "グラウンドアタック", element: ELM_ID_EARTH,
		conditional: true, stats: { level: 225, str: 291, atk: 85422 }, source: eagle("2026/08/02/182121"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260802/20260802175037.png",
		note: "画像の22,611。地耐性0%、DEF2,000、ボス65%。未報告のRES・減算DEFを0、鎧相性100%とする条件付き。RES150・減算DEF200ならLv4も候補です。",
		observations: [{ value: 22611, defense: { hard: 2000, resist: { category: 65 } } }],
	},
	{
		key: "JP_MAZEMOB_117", skill: "スパイラルピアース", element: ELM_ID_VANITY,
		conditional: true, stats: { level: 225, str: 291, atk: 85422 }, source: eagle("2026/08/02/182121"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260730/20260730212217.png",
		note: "通常時の画像とログの1発分。DEF2,000、ボス65%、無耐性・RES・減算DEFを0と仮定。RES150・減算DEF200ならLv4～5も候補。1回5発で、敵HP半分以下の3連射は含みません。",
		observations: [19747, 16937, 18426, 19522].map(value => ({ value, defense: { hard: 2000, resist: { category: 65 } } })),
	},
	{
		key: "JP_MAZEMOB_151", skill: "ダークインパルス", element: ELM_ID_DARK,
		reportOnly: true, conditional: true, stats: { level: 280, str: 418, atk: 100000 }, rate: 9000,
		source: diary(900), otherSource: "https://blog-imgs-200.fc2.com/s/i/a/siarodiary/20260207_005.jpg",
		note: "調整前の闇鎧6条件で、RES軽減後に切り上げて90倍する仮説。除算DEFの丸めで1前後ずれる可能性があります。闇鎧以外のAtk部分と調整後の倍率は未検証です。",
		observations: [
			// 闇鎧で武器Atkを除く。除算DEF、減算DEF、RES、EC%、分割前合計。
			[263, 255, 265, 30, 19103], [258, 255, 265, 0, 27467], [230, 248, 265, 0, 28515],
			[588, 274, 265, 0, 19619], [560, 248, 265, 0, 20101], [263, 255, 18, 0, 38748],
		].map(([hard, soft, res, energyRate, value]) => ({
			value, defense: { hard, soft, res, energyRate, armorElement: ELM_ID_DARK },
		})),
	},
	// 同じ対象の分割表示は合算してから照合。隕石は独立した1回分と比較する。
	{
		key: "ECO_AQUA_ELEMENTAL", skill: "Mダイヤモンドダスト", element: ELM_ID_WATER,
		conditional: true, stats: { level: 257, matk: 35328 }, rate: 3000,
		observationCount: 54, source: diary(942), otherSource: "https://blog-imgs-201.fc2.com/s/i/a/siarodiary/20260809_004.jpg",
		note: "聖鎧のログで各5分割。54回の平均から約30.3倍との報告。",
		observations: [{ value: [157852 * 5, 192241 * 5], defense: { mSoft: 200, mres: 10, armorElement: ELM_ID_HOLY } }],
	},
	{
		key: "ECO_ANCIENT_MUMMY", skill: "グラウンドドライブ", element: ELM_ID_EARTH,
		conditional: true, stats: { level: 260, matk: 17739 }, rate: 9500,
		observationCount: 23, inferElement: true, source: diary(944), otherSource: "https://blog-imgs-201.fc2.com/s/i/a/siarodiary/20260823_004.jpg",
		note: "装備なしと地耐性75%の表示値を各3分割合算。23回の平均から約94.6倍との報告。",
		observations: [
			{ value: 673240 * 3, defense: { mSoft: 200, mres: 10 } },
			hood(142840 * 3, ELM_ID_EARTH, ELM_ID_FIRE, { mSoft: 200, mres: 10 }),
		],
	},
	{
		key: "ECO_LAVA_GOLEM", skill: "レインオブメテオ", element: ELM_ID_FIRE,
		conditional: true, stats: { level: 264, matk: 17457 }, rate: 2000,
		observationCount: 50, inferElement: true, source: diary(943), otherSource: "https://blog-imgs-201.fc2.com/s/i/a/siarodiary/20260816_005.jpg",
		note: "装備なしと火耐性75%の隕石各1個分。50回の平均から約20.7倍との報告。",
		observations: [
			{ value: 410964, defense: { mSoft: 200, mres: 10 } },
			hood(96720, ELM_ID_FIRE, ELM_ID_WATER, { mSoft: 200, mres: 10 }),
		],
	},
	{
		...pharaohMagic, skill: "ダークストライク", rate: 100, hits: 5,
		otherSource: "https://ragnaplace.com/ja/ro/jp/skill/340/340",
		observations: [{ below: 2000, defense: pharaohDefense }],
	},
	{
		...pharaohMagic, skill: "エナジードレイン", rate: 200,
		otherSource: "https://ragnaplace.com/en/ro/jp/skill/200/200",
		observations: [{ value: [4000, 5000], defense: pharaohDefense }],
	},
	{
		key: "JP_MAZEMOB_79", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO,
		stats: { matk: 32767 }, conditional: true, rate: 295, source: eagle("2025/12/16/135339"),
		note: "異形の迷宮。掲載装備（毒鎧、念69%、ボス70%、MDEF55＋609、MRES0）で約5,000～6,000の中心から逆算。試練の個体とは別です。",
		observations: [{ value: [5000, 6000], defense: {
			armorElement: ELM_ID_POISON, mHard: 55, mSoft: 609, mres: 0, resist: { category: 70, element: 69 },
		} }],
	},
	{
		key: "MD_GRAN_PAPILIA", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO,
		stats: { matk: 34882 }, conditional: true, rate: 1320, hits: 7, source: eagle("2025/08/06/200444"),
		note: "聖鎧・念95%で約4,000と約2,000。各条件の中心からの逆算値を平均。アスムで除算MDEF倍、減算MDEF・MRESは0と仮定。",
		observations: [
			{ value: 4000, defense: { armorElement: ELM_ID_HOLY, mHard: 200, resist: { category: 40, element: 95 } } },
			{ value: 2000, defense: { armorElement: ELM_ID_HOLY, mHard: 400, resist: { category: 60, element: 95 } } },
		],
	},
	{
		key: "EP16_2_MM_CUTIE", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 175, str: 910, atk: 11341 }, conditional: true, quakeLog: true,
		source: diary(301), otherSource: "https://blog-imgs-117.fc2.com/s/i/a/siarodiary/20180604_005.jpg",
		note: "2018年のログ。念鎧・EC30%・精霊と2分散で5,967、6,756、5,733。爆裂なしと仮定。全発に合うLvがないため、1発の実効倍率を範囲で試算。初期表示は単独です。",
		observations: [5967, 6756, 5733].map(value => ({ value, defense: { ghost: true, energyRate: 30 }, options: { targets: 2 } })),
	},
	{
		key: "EP16_2_SEYREN", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 182, str: 270, atk: 8489 }, conditional: true,
		source: diary(301), otherSource: "https://blog-imgs-117.fc2.com/s/i/a/siarodiary/20180604_007.jpg",
		note: "2018年の本体のログ7,630、7,721、7,274。念鎧・精霊と2分散・ECありと仮定。残りSP不明のため6～30%の候補を使用。初期表示は単独です。",
		observations: [{ value: [7274, 7721], defense: { ghost: true }, options: { targets: 2 }, energyRates: [6, 12, 18, 24, 30] }],
	},
	{
		key: "AS_RAGGED_GOLEM", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 160, str: 100000, atk: 15000 }, conditional: true, quakeLog: true,
		source: diary(325), otherSource: "https://blog-imgs-119.fc2.com/s/i/a/siarodiary/20180826_001.jpg",
		note: "2018年の約5.9万×3。念鎧・EC30%・精霊と2分散・旧ウォールオブフォグ25%軽減と仮定。霧は当時のログの逆算時だけ適用。初期表示は単独です。",
		observations: [59902, 59127, 59870].map(value => ({ value, defense: { ghost: true, energyRate: 30 }, options: { targets: 2 }, historicalFog: true })),
	},
	{
		key: "JP_MAZEMOB_123", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 225, str: 3534, atk: 44205 }, conditional: true,
		source: "https://blog.livedoor.jp/alstroemeria72ck/archives/30499581.html",
		note: "幻影75階。7人分散・念鎧で1発約10万を100,000として照合。EC・爆裂なしと仮定。概数のため使用Lvは未確定。試算は単独から開始します。",
		observations: [{ value: 100000, defense: { ghost: true }, options: { targets: 7 } }],
	},
	{
		key: "JP_MAZEMOB_128", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 225, str: 6363, atk: 111920 }, conditional: true, source: eagle("2026/09/01/152229"),
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/y/y083928/20260901/20260901135242.png",
		note: "幻影100階。画像の毒鎧約86万と念鎧＋EC約19.9万で照合。単独・爆裂なし、SP残量不明のため毒鎧はECなし～30%、念鎧は6～30%を6%刻みで比較。試算には現在の鎧とECを適用。",
		observations: [
			{ value: 860000, defense: { ghost: false }, energyRates: [0, 6, 12, 18, 24, 30] },
			{ value: 199000, defense: { ghost: true }, energyRates: [6, 12, 18, 24, 30] },
		],
	},
	{
		key: "JP_MAZEMOB_56", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 188, str: 194, atk: 28474 }, conditional: true,
		source: "https://ro.dewassyoi.com/labyrinth/variant-boss-skill/?amp=1",
		note: "異形40F。念鎧2人で分散して1発約10万。EC・爆裂なしと仮定。表示は単独から開始します。",
		observations: [{ value: 100000, defense: { ghost: true }, options: { targets: 2 } }],
	},
	{
		key: "JP_MAZEMOB_120", skill: "Mレイオブジェネシス", element: ELM_ID_HOLY,
		stats: { matk: 86853 }, conditional: true, reportOnly: true, rate: 2072, source: eagle("2026/08/09/172306"),
		note: "幻影・HP50%未満で聖耐性0%時に約9万×7、聖鎧で無効。7分割前の約63万から逆算。ボス耐性65%、等倍鎧、MDEF・MRESは0と仮定。",
		observations: [
			{ value: 630000, defense: { resist: { category: 65 } } },
			{ value: 0, defense: { armorElement: ELM_ID_HOLY } },
		],
	},
	{
		key: "JP_MAZEMOB_120", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO,
		stats: { matk: 86853 }, conditional: true, reportOnly: true, rate: 494, source: eagle("2026/08/09/172306"),
		note: "幻影・HP50%未満。念耐性0%で約15万、95%で約5,000。前者の中心から逆算。等倍鎧から聖鎧に変更し、ボス耐性65%、MDEF・MRESは0と仮定。",
		observations: [
			{ value: 150000, defense: { resist: { category: 65 } } },
			{ value: 5000, defense: { armorElement: ELM_ID_HOLY, resist: { category: 65, element: 95 } } },
		],
	},
	...["ポイズンアタック", "ポイズンブロー"].map(skill => ({
		key: "POISON_SPORE", skill, element: ELM_ID_POISON, conditional: true,
		stats: { level: 19, str: 9, atk: 70 }, source: diary(538), rate: 100,
		note: "完全回避100・毒鎧で1または28。2技を区別しない報告のため両方100%と仮定。囲まれ補正でDEFが消えた場合の28と照合。",
		observations: [{ value: 28, defense: { armorElement: ELM_ID_POISON } }],
	})),
	{
		key: "JP_MAZEMOB_114", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 225, str: 828, atk: 89028 }, conditional: true, source: diary(620),
		otherSource: eagle("2025/10/26/182822"),
		note: "幻影。精霊と2分散・念鎧・EC24%で91,945。単独念鎧の約18～22万は万単位の丸めを許容、EC時の約14～17万は24%軽減と仮定。試算は単独から開始します。",
		observations: [
			{ value: 91945, defense: { ghost: true, energyRate: 24 }, options: { targets: 2 } },
			// 万単位で丸めた両端の内側まで計算範囲に入るかを検査。
			{ value: [185000, 215000], defense: { ghost: true } },
			{ value: [140000, 170000], defense: { ghost: true, energyRate: 24 } },
		],
	},
	{
		key: "JP_MAZEMOB_114", skill: "ヘルジャッジメント", element: ELM_ID_VANITY,
		stats: { level: 225, str: 828, atk: 89028 }, conditional: true, source: diary(620),
		otherSource: eagle("2025/10/26/182822"),
		note: "本体約9万・精霊約40万は本体EC24%、減算DEF・RESなしと仮定。別報告の約5万は掲載装備のボス耐性70%で照合。本文の65%では下限が約5.3万。爆裂前と仮定。",
		observations: [
			{ value: 90000, defense: { hard: 1332, resist: { category: 40, element: 35 }, energyRate: 24 } },
			{ value: 400000, defense: { hard: 560 } },
			{ value: 50000, defense: { hard: 953, soft: 230, res: 297, armorElement: ELM_ID_PSYCO, resist: { category: 70, race: 15 } } },
		],
	},
	{
		key: "MD_N_ARENA_12", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 240, str: 300, atk: 40000 }, conditional: true, source: eagle("2025/08/11/135322"),
		note: "念鎧で約12万×3。単独、ECなしと仮定。",
		observations: [{ value: 120000, defense: { ghost: true } }],
	},
	{
		key: "JP_MAZEMOB_09", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 165, str: 360, atk: 10750 }, conditional: true, source: eagle("2025/09/03/182745"),
		note: "試練の迷宮。単独で約12万×3、念鎧で約3万×3。ECなしと仮定。",
		observations: [{ value: 120000 }, { value: 30000, defense: { ghost: true } }],
	},
	{
		key: "JP_MAZEMOB_79", skill: "アシッドブレス", element: ELM_ID_POISON,
		stats: { level: 188, str: 106666, atk: 32767 }, conditional: true, source: eagle("2025/12/16/135339"),
		note: "異形の迷宮。報告のLv1を毒鎧で残る防御前のLv＋Str部分106,854と照合。最終被ダメージの実測ではありません。",
		observations: [{ value: 106854, defense: { armorElement: ELM_ID_POISON } }],
	},
	{
		key: "MD_Airboat_Boss", skill: "ダークネスアタック", element: ELM_ID_DARK,
		stats: { level: 240, str: 1021, atk: 37687, hp: 190000000 }, conditional: true,
		source: eagle("2025/08/11/183028"),
		note: "毒鎧で約3万～4万。闇耐性80%で約1万は記事中の対策目安。別技のDEF1000・ボス60%を仮定し、減算DEF・RESは0。ボス55%なら1000%でも整合するため、使用Lvは未確定です。",
		observations: [
			{ value: [30000, 40000], defense: { armorElement: ELM_ID_POISON, hard: 1000, resist: { category: 60 } } },
		],
	},
	{
		key: "MD_Airboat_Boss", skill: "ヴァンパイアギフト", element: ELM_ID_VANITY,
		stats: { level: 240, str: 1021, atk: 37687 }, conditional: true, rate: 500, source: eagle("2025/08/11/183028"),
		note: "報告の500%をDEF1000で3万弱、無耐性50%で約1.5万と照合。ボス耐性60%、減算DEF・RESは0と仮定。",
		observations: [
			{ below: 30000, defense: { hard: 1000, resist: { category: 60 } } },
			{ value: 15000, defense: { hard: 1000, resist: { category: 60, element: 50 } } },
		],
	},
	{
		key: "MD_Airboat_Boss", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO,
		stats: { matk: 31877 }, conditional: true, rate: 784, hits: 7, source: eagle("2025/08/11/183028"),
		note: "毒鎧・念耐性95%・ボス耐性60%と仮定し約5,000×7の中心値から逆算。MDEF・MRESを0とした参考倍率です。",
		observations: [{ value: 5000, defense: { armorElement: ELM_ID_POISON, resist: { category: 60, element: 95 } } }],
	},
	{
		key: "MD_KANABIAN_N", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO,
		stats: { matk: 37000 }, conditional: true, rate: 757, hits: 5, source: eagle("2025/08/11/135322"),
		note: "念鎧・念耐性95%で約7,000×5。ジュー戦と同じボス耐性60%、MDEF・MRESを0とした中心値からの参考倍率です。",
		observations: [{ value: 7000, defense: { armorElement: ELM_ID_PSYCO, resist: { category: 60, element: 95 } } }],
	},
	// 記事にない防御を0と置いた実効倍率。個体本来のスキルLvを意味しない。
	{
		key: "AS_RAGGED_GOLEM", skill: "ダークサンダー", element: ELM_ID_DARK, stats: { matk: 15000 },
		source: "https://clotho1006.blog.fc2.com/blog-entry-250.html", conditional: true, hits: 10, rate: 66,
		note: "前半戦の無属性鎧で約10,000×10、ボス耐性40%で約5,900×10。MDEFなど未記載分を0とし、2条件の平均から逆算。実際の倍率は未確定。",
		observations: [
			{ value: 10000, defense: {} },
			{ value: 5900, defense: { resist: { category: 40 } } },
		],
	},
	{
		key: "MD_MIGUEL", skill: "デモンストレーション", element: ELM_ID_FIRE,
		stats: { str: 634, atk: 6800, int: 66, matk: 500 }, conditional: true, hits: 1, rate: 312,
		source: eagle("2022/07/18/101234"),
		note: "CP24限定。火75%・無20%で約20,000、火50%・無50%で約13,000。CP補正や不明な防御を含む実効倍率で、個別の耐性の効き方は未確定。",
		observations: [
			{ value: 20000, defense: { resist: { element: 20 }, magicResist: { element: 75 } } },
			{ value: 13000, defense: { resist: { element: 50 }, magicResist: { element: 50 } } },
		],
	},
	{
		key: "MD_REDPEPPER_H", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO,
		stats: { matk: 15000 }, conditional: true, rate: 1288, source: eagle("2025/08/06/084049"),
		note: "闇鎧・念耐性95%。ボス耐性40%で約2,000、60%・MDEF150＋アスムで1,000弱。前者もMDEF150、後者は倍、MRES・減算MDEFは0と仮定。重複設置は含みません。",
		observations: [
			{ value: 2000, defense: { armorElement: ELM_ID_DARK, mHard: 150, resist: { element: 95, category: 40 } } },
			{ below: 1000, defense: { armorElement: ELM_ID_DARK, mHard: 300, resist: { element: 95, category: 60 } } },
		],
	},
	{
		key: "MD_T_ATROCE", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 250, str: 363, atk: 87471 }, conditional: true,
		source: "https://magicrag.blog.fc2.com/blog-entry-1307.html",
		otherSource: "https://note.com/mirage2728/n/na23a90175473",
		note: "星座の塔25階。念鎧・ECで約15万～20万×3。残SP41～50%（EC18%）・爆裂なしと仮定。Lv1を毎発とLv5を3等分は同じため、Lvや分割方法は未確定。別報告の念鎧で20万超もECなしの試算範囲内。",
		observations: [{ value: [150000, 200000], defense: { ghost: true, energyRate: 18 } }],
	},
	{
		key: "HARDROCK_TITAN", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 263, str: 363, atk: 16625, hp: 247023642 }, conditional: true, quakeLog: true,
		source: "https://shawanozzle.hatenablog.com/entry/2024/08/27/203842",
		otherSource: "https://cdn-ak.f.st-hatena.com/images/fotolife/s/shawanozzle/20240827/20240827202426.png",
		note: "魔力が歪んだ平原の戦闘ログで60,327、47,169、51,789。念鎧のみ、単独・ECなし・爆裂なしと仮定。既存の表ではLv7の3等分だけが3発とも一致します。別報告の約44,000はこの条件の下限46,420を下回り、使用Lvは未確定です。",
		comparisonSource: "https://mabaneko.blog.fc2.com/blog-entry-184.html",
		observations: [60327, 47169, 51789].map(value => ({ value, defense: { ghost: true } })),
	},
	{
		key: "MD_T_ORC_LORD", skill: "アースクエイク", element: ELM_ID_VANITY,
		stats: { level: 250, str: 285, atk: 70507 }, conditional: true,
		source: "https://note.com/mirage2728/n/na23a90175473",
		note: "星座の塔15階で約15万～17万。単独・念鎧・ECなし・爆裂なしと仮定。該当する全候補の最小～最大で試算。",
		observations: [{ value: [150000, 170000], defense: { ghost: true } }],
	},
	{
		key: "JP_MAZEMOB_126", skill: "パルスストライク", element: ELM_ID_VANITY,
		stats: { level: 225, str: 366, atk: 83451 }, source: eagle("2026/08/24/225752"),
		note: "物理版で約3万。減算DEFと無属性耐性は0を仮定。HP半減後の連撃でも1回分の倍率は同じとの報告。",
		observations: [{ value: 30000, defense: { hard: 1600, res: 200, resist: { category: 65 } } }],
	},
	observedSpell(wizard, "ウォーターボール", ELM_ID_WATER, [12000, 22000], 25, magicEstimate + " 25発命中時。"),
	observedSpell(wizard, "ストームガスト", ELM_ID_WATER, [30000, 50000], 10, magicEstimate + " 10発命中時。"),
	observedSpell(wizard, "ロードオブヴァーミリオン", ELM_ID_WIND, [3000 * 10, 5000 * 10], 4,
		magicEstimate + " 10分割を4回。"),
	observedSpell(wizard, "メテオストーム", ELM_ID_FIRE, [8000, 10000], 35,
		magicEstimate + " 隕石6～7個が各5発。初期値は7個全て命中した場合。"),
	observedSpell({
		key: "JP_MAZEMOB_59", matk: 28951, source: eagle("2026/11/04/111953"),
		defense: { mHard: 95, resist: { category: 65 } },
	}, "ストームガスト", ELM_ID_WATER, [15000, 20000], 1,
		magicEstimate + " MRESは0と仮定。命中数は不明のため1発分。"),
	raydricWave,
	observedSpell(raydric, "アースストレイン", ELM_ID_EARTH, [8209 * 2, 8555 * 2], undefined,
		"31秒に2回のみ。毒鎧・アスムあり。1回を2分割した場合の暫定値。"),
	{
		key: raydric.key, skill: "マグナムブレイク", element: ELM_ID_FIRE, source: raydric.source,
		stats: { level: 185, str: 288, atk: 32221 }, rate: 641,
		note: "31秒に2回、平均19,301から推定。被弾位置による威力差は未確認。",
		observations: [{ value: [17399, 21203], defense: { armorElement: ELM_ID_POISON, hard: 890 * 2, soft: 187,
			resist: { category: 60, race: 5, element: 10 } } }],
	},
	{
		key: "ILL_KRAKEN", skill: "ウォーターボール", element: ELM_ID_WATER,
		stats: { matk: 224420 }, rate: 400, source: diary(600),
		note: "深海洞窟下層。報告者が軽減前に戻した平均から推定。減算MDEFを0とし、ECの変動を考慮。初期値は1発分。",
		observations: [
			{ value: 906754 },
			...[[3500, 30], [7000, 6]].map(([value, energyRate]) => ({
				value, defense: { mHard: 96, energyRate, resist: { element: 95, environment: 60, race: 30 } },
			})),
		],
	},
	{
		key: "JP_MAZEMOB_129", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO,
		stats: { matk: 98301 }, rate: 5000, source: eagle("2026/11/17/191205"),
		note: "念耐性90%で1発約3万～4.5万。鎧相性100%、減算MDEF0、EC30%を仮定。",
		observations: [{ value: [30000, 45000], defense: { mHard: 280, mres: 280, energyRate: 30,
			resist: { element: 90, race: 30, category: 30 } } }],
	},
	{
		key: "JP_MAZEMOB_129", skill: "アイスブレス", element: ELM_ID_WATER,
		stats: { level: 225, str: 390000, atk: 98301 }, source: eagle("2026/11/17/191205"),
		note: "水耐性0%で約40万～43万。減算DEFと未記載の耐性は0、鎧相性100%、EC30%を仮定。",
		observations: [{ value: [400000, 430000], defense: { hard: 2000, res: 250, energyRate: 30, resist: { race: 30 } } }],
	},
	{
		key: "JP_MAZEMOB_128", skill: "Mクラウドキル", element: ELM_ID_POISON,
		stats: { matk: 224420 }, rate: 250, source: eagle("2026/09/01/152229"),
		note: "念鎧で1回約3万～4万。減算MDEFと毒耐性は0、EC30%を仮定。ECなしでは同じ倍率で範囲を再現できません。",
		observations: [{ value: [30000, 40000], defense: { armorElement: ELM_ID_PSYCO,
			mHard: 200, mres: 300, resist: { category: 65 }, energyRate: 30 } }],
	},
	{
		key: "JP_MAZEMOB_80", skill: "Mイグニッションブレイク", element: ELM_ID_FIRE, rate: 1000,
		stats: { level: 188, str: 150000, atk: 32767 }, source: eagle("2026/03/17/160245"),
		note: "被弾218,207。記事の装備・支援を仮定。実際の距離と他の距離での倍率は未確認。",
		observations: [{ value: 218207, defense: { armorElement: ELM_ID_POISON, hard: 839 * 2, soft: 219,
			energyRate: 30, resist: { category: 30, race: 30, element: 30 } } }],
	},
	cloud("MD_PAPILA", 973, [362, 569, 774], { mSoft: 363, mHard: 142 }),
	cloud("EP17_1_VENENUM2", 3396, [919, 1412, 1890], { mSoft: 363, mHard: 122, resist: { race: 37 } }),
	cloud("EP17_2_VENENUM3", 719, [201, 366, 527], { mSoft: 363, mHard: 122 }),
	cloud("MD_SILVA_PAPILIA", 31225, [3219, 4632, 6031], {
		mSoft: 236, mHard: 28, armorRate: 75, resist: { category: 50, element: 80 },
	}),
	dragon("FROZENWOLF", 187, 360, ELM_ID_WATER, 921, 171, 1866),
	dragon("TAFFY", 191, 412, ELM_ID_FIRE, 938, 174, 2051),
	dragon("V_G_SEYREN", 206, 542, ELM_ID_FIRE, 764, 162, 5960),
	dragon("EP17_1_PLAGA2", 188, 197, ELM_ID_FIRE, 874, 165, 1307),
	{
		key: "EP17_1_PLAGA1", skill: "Mイグニッションブレイク", element: ELM_ID_FIRE,
		stats: { level: 174, str: 144 }, source: diary(445), historical: true,
		conditions: [1999, 1460, 921].map((value, i) => ({
			observations: [resisted(ELM_ID_FIRE, 223, 156, value)], ranged: i === 2,
		})),
		note: "距離で威力が変わります。初期値は1セル以内です。",
	},
	{
		key: "KASA", skill: "ファイアーブレス", element: ELM_ID_FIRE,
		source: diary(305), inferElement: true, otherSource: diary(540), historical: true, stats: { level: 115, str: 91, atk: 692 },
		observations: [
			{ value: 9878, defense: { soft: 152 } }, resisted(ELM_ID_FIRE, 0, 152, 1908),
			...[[132, 1508], [264, 1231], [528, 914]].map(([hard, value]) => resisted(ELM_ID_FIRE, hard, 91, value)),
		],
	},
	{
		key: "T_W_O", skill: "サンダーブレス", element: ELM_ID_WIND, stats: { level: 170, str: 200, atk: 4433 },
		source: diary(305), inferElement: true, historical: true,
		observations: [{ value: 53781, defense: { soft: 149 } }, { ...resisted(ELM_ID_WIND, 0, 149, 3551), weakness: ELM_ID_EARTH }],
	},
	{
		key: "SEDORA", skill: "アイスブレス", element: ELM_ID_WATER, stats: { level: 120, str: 96, atk: 600 },
		source: diary(305), inferElement: true, historical: true,
		observations: [{ value: 3216, defense: { soft: 152 } }, resisted(ELM_ID_WATER, 0, 152, 712)],
	},
	{
		key: "BIJOU", skill: "アシッドブレス", element: ELM_ID_POISON, stats: { level: 177, str: 190 },
		source: diary(333), note: "毒鎧での測定を使用。当時と属性相性が違う不死鎧の例は対象外。",
		observations: [[155, 1382], [145, 1392]].map(([soft, value]) => ({
			value, defense: { armorElement: ELM_ID_POISON, hard: 729, soft },
		})),
	},
	{
		key: "PERE1", skill: "グラウンドアタック", element: ELM_ID_EARTH, stats: { level: 125, str: 109 },
		source: diary(495), historical: true,
		observations: [{}, { monsterElement: 20 }, { size: 15 }].map(other => resisted(ELM_ID_EARTH, 403, 151, 490, other)),
	},
	{
		key: "JITTERBUG1", skill: "ダークネスブレス", element: ELM_ID_DARK, stats: { level: 130, str: 189 },
		source: diary(495), note: "闇鎧の1例から推定。別の盾の測定は防御値が不明です。",
		observations: [{ value: 758, defense: { hard: 366, soft: 151, armorElement: ELM_ID_DARK } }],
	},
	{
		key: "ILL_TEDDY_BEAR_R", skill: "ファイアーアタック", element: ELM_ID_FIRE,
		stats: { level: 175, str: 132, atk: 6022 }, source: eagle("2026/08/21/143349"),
		note: "通常21発、爆裂2発。爆裂時はAtk部分の倍率に200ポイント加算する仮説を初期値にしています。",
		additiveRush: true,
		observations: [
			{ value: [5348, 7672], defense: { hard: 375, soft: 174, resist: { category: 40 } } },
			{ value: [9405, 11308], defense: { hard: 375, soft: 174, resist: { category: 40 } }, options: { rush: true, additiveRush: true } },
		],
	},
	{
		key: "SEYREN", skill: "スパイラルピアース", element: ELM_ID_VANITY,
		stats: { level: 136, str: 142, atk: 2719 }, source: "https://marurupon.blog.fc2.com/blog-entry-42.html",
		spiralRush: true, note: "2016年の通常6条件・爆裂9条件から、この個体のみ爆裂中は1発550%と推定。",
		observations: [
			...spiral(false, [
				[152, 0, {}, 10421, 11937], [156, 701, { category: -40 }, 5442],
				[156, 701, { size: 25 }, 2753], [156, 682, { size: 25, element: 5 }, 3259],
				[156, 156, { size: 25 }, 5233, 6391], [156, 177, { size: 25, element: 25 }, 4705],
			]),
			...spiral(true, [
				[152, 0, {}, 14038, 18036], [156, 701, { category: -40 }, 7732, 9550],
				[156, 616, {}, 6068, 8649], [156, 701, { race: 30 }, 4268, 5544],
				[156, 701, { size: 25 }, 4714, 5796], [156, 682, { size: 25, element: 5 }, 5037],
				[156, 156, { size: 25 }, 7774, 10684], [156, 177, { size: 25, element: 25 }, 7531],
				[156, 206, { size: 25, element: 15 }, 6425, 8306],
			]),
		],
	},
	{
		key: "MD_SWEETY", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO, stats: { matk: 13112 },
		source: diary(519), rate: 551, note: "超越後の実測平均から推定。1発の倍率です。",
		observations: [{ value: [13217, 21603], defense: { armorElement: ELM_ID_VANITY, mSoft: 220 } }],
	},
	{
		key: "V_RANDEL", skill: "Mレイオブジェネシス", element: ELM_ID_HOLY,
		stats: { level: 206, hp: 1177596, matk: 4498 }, conditional: true, historical: true,
		source: diary(534), otherSource: "https://blog-imgs-147.fc2.com/s/i/a/siarodiary/20221030093748f92.jpg",
		rate: Math.round(206411 * 100 / 4498),
		note: "超越前の実測。三次職の通常個体、7分割前の合計平均206,411（減算MDEF加算後）から推定。現行倍率は未確認。オーラ・MVPには適用しません。",
		observations: [{ value: [154707 - 219, 266301 - 219], defense: { mSoft: 219 } }],
	},
	{
		key: "ILL_SROPHO", skill: "Mレイオブジェネシス", element: ELM_ID_HOLY,
		stats: { level: 185, hp: 19816994, matk: 1215 }, conditional: true, historical: true,
		source: diary(534), otherSource: "https://rodays707.blog.fc2.com/blog-entry-2167.html",
		rate: Math.round(201490 * 100 / 1215),
		note: "超越前の実測。7分割前の合計平均201,490（減算MDEF加算後）から推定。聖耐性23%で約14万という別の報告とも整合。現行倍率は未確認です。",
		observations: [{ value: [157423 - 231, 256683 - 231], defense: { mSoft: 231 } },
			{ value: 140000, defense: { resist: { element: 23 } } }],
	},
	{
		key: "MD_REDPEPPER", skill: "Mレイオブジェネシス", element: ELM_ID_HOLY, stats: { matk: 3225 },
		source: diary(534), rate: 10752, note: "超越後の実測平均から推定。7分割前の合計倍率です。",
		// 報告表の減算MDEFを加え戻した数値を、実際の被弾値に戻す。
		observations: [{ value: [254068 - 220, 441738 - 220], defense: { armorElement: ELM_ID_VANITY, mSoft: 220 } }],
	},
	{
		key: "EP18_MD_DEMI_FREYJA_L", skill: "テトラボルテックス", element: ELM_ID_VANITY, stats: { matk: 130000 },
		source: diary(679), rate: 10000, note: "念鎧の4条件に合う1発の推定倍率。報告値は概数です。",
		observations: [
			{ value: 2390000, part: 0, defense: { armorElement: ELM_ID_PSYCO, mSoft: 280, mres: 9 } },
			{ value: [13000000, 15000000], part: 1, defense: { armorElement: ELM_ID_PSYCO, mSoft: 280, mres: 9 } },
			{ value: [7200000, 11300000], part: 1, defense: { armorElement: ELM_ID_PSYCO, mSoft: 280, mres: 274 } },
			{ value: [1000000, 1200000], part: 1, defense: { armorElement: ELM_ID_PSYCO, mSoft: 280, mHard: 206,
				mres: 274, resist: { category: 5, element: 60 } } },
		],
	},
	{
		key: "MD_GEFFEN_FENRIR_N", skill: "Mコメット", element: ELM_ID_VANITY, stats: { matk: 33000 },
		source: eagle("2025/08/08/150734"), rate: 4000, note: "20分割の実測1例に合う記事の推定値。減算MDEFは不明のため0を仮定。",
		observations: [{ value: 4934 * 20, defense: { mHard: 175, mres: 32, resist: { category: 60, race: 5, element: 50 } } }],
	},
	{
		key: "MM_EVIL_FANATICS", skill: "パルスストライクII", element: ELM_ID_PSYCO, stats: { atk: 1224 },
		source: diary(909), observations: [{ value: 1224, defense: { armorRate: 100 } }],
	},
	{
		key: "GARLING", skill: "コラプトアンデッド", element: ELM_ID_UNDEAD, source: diary(881),
		note: "ガーリンでは不死鎧で最大HPの150%。毒鎧でも微小な被害あり。ウォールオブフォグ・SW・ニューマで防げず、ウォータースクリーンで肩代わりできたとの報告。ここでは不死鎧とECのみ試算します。他個体への適用は未確認です。",
		observations: [[0, 282033], [30, 197424]].map(([energyRate, value]) => ({
			value, defense: { armorElement: ELM_ID_UNDEAD, energyRate }, options: { maxHp: 188022 },
		})),
	},
	{
		key: "JP_E_MONSTER_415", skill: "キリングオーラ", element: ELM_ID_VANITY, source: fourthLab,
		stats: { level: 270, atk: 162062, matk: 140323 }, fixedDamage: 200000, conditional: true,
		note: "4thモードのMVP。アコライト出現頃から毎秒20万という攻略報告。念鎧・EC30%での軽減値も照合。1秒分を表示します。",
		observations: [
			{ value: 200000 }, { value: 50000, defense: { ghost: true } },
			{ value: 35000, defense: { ghost: true, energyRate: 30 } },
		],
	},
	{
		key: "JP_E_MONSTER_416", skill: "ソウルブレイカー", element: ELM_ID_VANITY, source: fourthLab,
		stats: { level: 270, str: 898, int: 522, atk: 18121, matk: 11231 },
		conditional: true, rangeOnly: true,
		note: "4thモードの無名のシーフ（2）。約1万～1.2万を1発分と仮定。同じ戦闘のDEF1,000・ボス耐性70%を使用し、未記載の減算DEF・MDEF・MRES・無属性耐性等は0。この技では念鎧の相性を除外。同記事のクリティカルスラッシュ約7,338は念鎧で再現できますが、実際の防御条件は未確認です。",
		observations: [{ value: [10000, 12000], defense: {
			armorElement: ELM_ID_PSYCO, hard: 1000, resist: { category: 70 }, magicResist: { category: 70 },
		} }],
	},
	{
		key: "JP_E_MONSTER_418", skill: "Mレイオブジェネシス", element: ELM_ID_HOLY, source: fourthLab,
		stats: { level: 270, matk: 16153 }, rangeOnly: true, conditional: true,
		note: "4thモードの取り巻き（2）。念鎧・ボス70%で約15,000～20,000×7の報告。未記載のMDEF・MRES・他の耐性を0とした総倍率です。聖耐性90%時の約1,000×7は概数のため倍率の絞り込みには使いません。",
		observations: [{ value: [15000 * 7, 20000 * 7], defense: { armorElement: ELM_ID_PSYCO, resist: { category: 70 } } }],
	},
	{
		key: "JP_E_MONSTER_420", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO, source: fourthLab,
		stats: { level: 270, matk: 16501 }, rangeOnly: true, conditional: true, hits: 3, maxHits: 7,
		note: "4thモードの取り巻き（2）。念耐性90%で約4,000～5,000×3。報告者も威力と発数は不確かとしています。同戦闘の念鎧・ボス70%を仮定し、未記載のMDEF・MRES・他の耐性は0。発数は変更できます。",
		observations: [{ value: [4000, 5000], defense: { armorElement: ELM_ID_PSYCO, resist: { category: 70, element: 90 } } }],
	},
	{
		key: "MD_N_ARENA_7", skill: "キリングオーラ", element: ELM_ID_VANITY, source: diary(660),
		fixedDamage: 100000, observations: [
			{ value: 100000 }, { value: 25000, defense: { ghost: true } },
			{ value: 17500, defense: { ghost: true, energyRate: 30 } },
		],
	},
	{
		key: "JP_MAZEMOB_09", skill: "ファイアーブレス", element: ELM_ID_FIRE,
		stats: { level: 165, str: 360, atk: 10750 }, source: eagle("2025/09/03/182745"),
		conditional: true, boundLevels: true,
		note: "試練の迷宮。DEF1,000・ボス60%で約1万の報告を10,000として照合。鎧相性100%、未記載の減算DEF・RES・耐性を0と仮定。丸めた概数なので候補外のLvも否定できません。",
		observations: [{ value: 10000, defense: { hard: 1000, resist: { category: 60 } } }],
	},
	{
		key: "JP_MAZEMOB_09", skill: "パルスストライク", element: ELM_ID_VANITY,
		stats: { level: 165, str: 360, atk: 10750 }, source: eagle("2025/09/03/182745"),
		note: "試練の迷宮。物理版で約5,000の報告から推定。未記載の減算DEF・RES・他の耐性は0と仮定。",
		observations: [{ value: 5000, defense: { hard: 1000, resist: { category: 60 } } }],
	},
	{
		key: "JP_MAZEMOB_23", skill: "ブランディッシュスピア", element: ELM_ID_VANITY,
		stats: { level: 165, str: 176, atk: 29484 }, source: eagle("2025/07/29/104941"),
		rate: 180, hits: 5,
		note: "試練の迷宮。爆裂中の5連打の1発を耐性2条件で逆算。爆裂は敵強化で指定。距離と使用Lvは未確定です。",
		observations: [
			{ value: [20000, 25000], defense: { hard: 1000, resist: { category: 60 } }, options: { rush: true } },
			{ value: [10000, 12000], defense: { hard: 1000, resist: { category: 60, element: 50 } }, options: { rush: true } },
		],
	},
	{
		key: "JP_MAZEMOB_123", skill: "グランドダークネス", element: ELM_ID_DARK,
		stats: { level: 225, hp: 411397921, str: 3534, int: 714, atk: 44205, matk: 45264 },
		conditional: true, boundLevels: true, hits: 3, maxHits: 3, source: eagle("2026/08/19/084148"),
		note: "幻影75階で約5万×3発。別技の記載からDEF1600、MDEF200、MRES300、ボス65%、無50%を借用。鎧相性100%、闇耐性・減算防御・ECなしと仮定。EC30%なら500%でも約5万に届きません。",
		observations: [{ value: 50000, defense: { hard: 1600, mHard: 200, mres: 300,
			resist: { category: 65, element: 50 }, magicResist: { category: 65 } } }],
	},
	{
		key: "P_AMDARAIS", skill: "グランドダークネス", element: ELM_ID_DARK, source: diary(702),
		stats: { level: 165, hp: 5150000, atk: 5490, matk: 4000, str: 255, int: 169 },
		historical: true, conditional: true,
		note: "2023年9月の6条件326発の最小・最大を1発ずつ照合。鎧相性100%、RES無視、魔法側だけMRESを適用する仮説。現在の仕様と最大3発の命中は未確認です。",
		// 除算・減算DEF、除算・減算MDEF、RES、MRES、無・闇耐性、最小・最大。
		// この敵は不死種族。5、6列目の人間形耐性5%は適用されない。
		observations: [
			[48, 212, 16, 245, 9, 9, 0, 0, 19593, 29834],
			[48, 212, 16, 245, 274, 9, 0, 0, 20719, 29984],
			[48, 197, 16, 259, 9, 274, 0, 0, 17600, 25340],
			[63, 212, 16, 245, 9, 9, 50, 0, 14394, 21869],
			[267, 219, 21, 259, 9, 9, 0, 95, 11744, 17259],
			[272, 216, 18, 255, 9, 9, 70, 80, 5159, 7229],
		].map(([hard, soft, mHard, mSoft, res, mres, neutral, dark, min, max]) => ({
			value: [min, max], defense: { hard, soft, mHard, mSoft, res, mres,
				resist: { element: neutral }, magicResist: { element: dark } },
		})),
	},
	{
		key: "G_RANDEL", skill: "グランドクロス", element: ELM_ID_HOLY, source: diary(701),
		stats: { level: 150, atk: 6837, matk: 3017, str: 341, int: 151 },
		note: "2023年の1発分の概数4条件を比較。未記載の防御値や耐性は0、最大3発と仮定。正確な使用Lvは未確認です。",
		observations: [
			{ value: [23000, 29000] },
			{ value: [14000, 20000], defense: { resist: { element: 50 }, magicResist: {} } },
			{ value: [16000, 20000], defense: { resist: { race: 5 }, magicResist: { element: 95 } } },
			{ value: [6000, 7000], defense: { resist: { element: 70 }, magicResist: { element: 90 } } },
		],
	},
	{
		key: "JP_MAZEMOB_47", skill: "Mサイキックウェーブ", element: ELM_ID_PSYCO, source: diary(518),
		stats: { matk: 32767, hp: 200000000 }, rate: 5100, hits: 7,
		note: "試練の迷宮。2021年の88発から報告者が軽減前に戻した概数が1発120万～215万。7発を仮定。LP上の不発は対象外。",
		observations: [{ value: [1200000, 2150000] }],
	},
	{
		key: "JP_E_MONSTER_375", skill: "キリングオーラ", element: ELM_ID_VANITY,
		source: "https://kihomiver6.hatenablog.jp/entry/2026/08/30/100412",
		stats: { level: 300, hp: 2000000000 }, fixedDamage: 200000,
		note: "難易度★★★★の火力兼壁の報告。念鎧で約35,000。記事の装備例のEC30%を仮定して逆算した概算です。",
		observations: [{ value: 35000, defense: { ghost: true, energyRate: 30 } }],
	},
	{
		key: "EP19_MD_JUNCEA_S", skill: "キリングオーラ", element: ELM_ID_VANITY,
		source: "https://naonaoo.hatenablog.com/entry/2023/09/16/005946", fixedDamage: 200000,
		note: "本体の1回分。全域攻撃の10万とは別です。",
		observations: [{ value: 200000 }, { value: 50000, defense: { ghost: true } }],
	},
	{
		key: "EP18_MD_DEMI_FREYJA_L", skill: "ケーンオブイビルアイ", element: ELM_ID_VANITY,
		source: diary(694), fixedDamage: 150000,
		observations: [{ value: 150000 }, { value: 37500, defense: { ghost: true } },
			{ value: 30000, defense: { ghost: true, antiMagic: 20 } }],
	},
	{
		key: "MD_MIGUEL", skill: "パルスストライクII", element: ELM_ID_PSYCO, reportOnly: true,
		stats: { level: 185, atk: 6800, str: 634 }, source: diary(909),
		note: "CP24のギミック限定。ボルケーノによる追加Atkは含みません。",
		observations: [{ value: 23120, defense: { armorElement: ELM_ID_FIRE } }],
	},
	{
		key: "MD_EP20_BOSS_LASGAND", skill: "キリングオーラ", element: ELM_ID_VANITY,
		source: diary(776), fixedDamage: 100000, note: "地獄の炎のギミック発動中に受ける1回分です。",
		observations: [{ value: 100000 }],
	},
	{
		key: "MD_EP20_FALLENANGEL", skill: "キリングオーラ", element: ELM_ID_VANITY,
		source: eagle("2025/10/04/101719"), fixedDamage: 100000,
		observations: [{ value: 100000 }, { value: 25000, defense: { ghost: true } }],
	},
];

// 2026年6月の上位精霊への毒沼。報告されたDEF合計の下限2183と鎧相性75%を仮定。
// 保存するのは実測ダメージ。倍率は毎回プレイヤー試算と同じ式から逆算する。
export const venomMeasurements = new Map([
	["VENEDI", { atk: 15176, observed: 32509 }],
	["EP18_TUMBLE_RING", { atk: 15163, observed: 9735 }],
	["EP18_MD_HEARTHUNTER_F", { atk: 27484, observed: 18976 }],
	["MD_AIRBOAT_LEECH", { atk: 17849, observed: 65297 }],
	["MD_Airboat_Boss", { atk: 37687, observed: 139689 }],
	["EP19_UNFROST_FLOWER", { atk: 11594, observed: 85318 }],
	["EP19_CALMARING", { atk: 11030, observed: 81088 }],
	["EP19_RGAN_A", { atk: 12787, observed: 94266 }],
	["EP19_RGAN_B", { atk: 13694, observed: 101068 }],
	["EP19_RGAN_C", { atk: 12680, observed: 93463 }],
	["EP19_RGAN_D", { atk: 13655, observed: 100776 }],
	["EP19_CAVE_CALMARING", { atk: 12974, observed: 95668 }],
	["EP19_CAVE_FLOWER", { atk: 12080, observed: 88963 }],
	["EP19_WASTED_RGAN_A", { atk: 14880, observed: 109963 }],
	["EP19_WASTED_RGAN_C", { atk: 14510, observed: 107188 }],
	["EP19_HALLUCIGENIA", { atk: 13837, observed: 102141 }],
	["EP19_ONE_EYE_DOLLOCARIS", { atk: 16868, observed: 124873 }],
	["JP_E_MONSTER_342", { atk: 17322, observed: 128278 }],
	["JP_E_MONSTER_343", { atk: 18032, observed: 133603 }],
	["JP_E_MONSTER_345", { atk: 18663, observed: 138336 }],
	["JP_E_MONSTER_346", { atk: 13073, observed: 96411 }],
	["EP19_MD_AQUILA", { atk: 37312, observed: 278203 }],
	// 同じ記事の2枚目（照合帳の外）。測定者のDEF合計2,183～2,200の範囲で
	// 表の推定1,000%を再現できる条件。複数候補の呪われた次元3種は含めない。
	["MD_UNDEAD_SOLDIER", { atk: 36156, observed: 269533, tableDef: 2183 }],
	["CP_SPIDING", { atk: 39464, observed: 294330, tableDef: 2200 }],
	["SPIDING", { atk: 19732, observed: 146340, tableDef: 2200 }],
	["CP_OPHOIS", { atk: 44188, observed: 329760, tableDef: 2200 }],
	["OPHOIS", { atk: 22094, observed: 164055, tableDef: 2200 }],
	["EP21_MD_SAILOR", { atk: 35000, observed: 260850, tableDef: 2200 }],
	["EP21_MD_CAPTAIN_B", { atk: 60000, observed: 448350, tableDef: 2200 }],
]);
