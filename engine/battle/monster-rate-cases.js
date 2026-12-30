import { earthStrainRate, sharedLevelSkills } from "./monster-skill-level-reports.js";
import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";

// 倍率はここに転記しない。実測の再検査と個別の攻略報告だけを参照し、
// CP補正込みのデモンストレーションや念魔法版のパルスは混ぜない。
const references = new Map([
	["ソニックブロー", [1709, 176, 1039]],
	["デモンストレーション", [1603, 1614, 38]],
	["スパイラルピアース", [1600, 1606, 364]],
	["ヘルジャッジメント", [587, 479, 1681, 1686, 1694]],
	["パルスストライク", [1711, 1598, 1681, 1688]],
	["Mドラゴンブレス", [943, 999, 1233]],
	["ブランディッシュスピア", [1674, 281, 569]],
	["ソウルブレイカー", [1686, 1827]],
	["Mサイキックウェーブ", [1331, 1340, 1528, 1533, 1567, 1573, 1702, 1715, 1828]],
	["Mレイオブジェネシス", [1321, 1826]],
	["ウォーターボール", [1370, 1610, 1703, 1709]],
	["ストームガスト", [456, 1610, 1703]],
	["ロードオブヴァーミリオン", [1610, 1703]],
	["メテオストーム", [411, 546, 1703]],
]);

// プレイヤーの倍率表との共通点を選べない技は、逆算した両端のまま比較する。
const intervalSkills = new Set(["ソウルブレイカー", "Mサイキックウェーブ", "Mレイオブジェネシス"]);

function candidates(skill, model, initial, levelReport) {
	if (!initial?.rangeOnly) return [initial?.rate ?? levelReport?.rate];
	if (intervalSkills.has(skill)) return [...new Set(initial.interval)];
	const [low, high] = initial.interval;
	if (model.perLevel && initial.levels) {
		const [min, max] = initial.levels;
		return Array.from({ length: max - min + 1 }, (_, i) => (model.baseRate ?? 0) + (i + min) * model.perLevel);
	}
	// 連続した逆算区間から代表値を作らず、同名技の倍率表に実在する点だけを使う。
	return model.playerReference ? model.proposals.map(p => p.rate).filter(n => low <= n && n <= high) : [];
}

const cache = new Map();
function collect(skill, model, reportedSkillModel) {
	const key = [skill, model.kind, model.element, model.divisions, !!model.armorAfterMdef].join("/");
	if (cache.has(key)) return cache.get(key);
	const entries = [];
	let hasMeasurement = false;
	for (const id of references.get(skill)) {
		const catalog = getMonsterSkillCatalog(id);
		if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) continue;
		const row = reportedSkillModel(id, catalog, skill);
		if (row?.kind !== model.kind || row.element !== model.element || row.divisions !== model.divisions ||
			!!row.armorAfterMdef !== !!model.armorAfterMdef || row.hold || row.report || row.variant === "ghost") continue;
		const { initial, levelReport } = row;
		if (intervalSkills.has(skill) && (!initial || initial.sample.historical)) continue;
		if (initial?.sample.spirit || initial?.sample.conditions || levelReport?.database || levelReport?.preview) continue;
		const source = initial?.sample.source ?? levelReport?.source;
		if (!source) continue;
		const basis = initial?.rangeOnly ? "逆算範囲内の仮倍率" : initial?.sample.historical ? "旧実測"
			: initial ? "被弾から推定" : "攻略報告";
		for (const rate of candidates(skill, model, initial, levelReport)) {
			if (Number.isInteger(rate) && rate > 0 && rate <= 60000) {
				if (initial) hasMeasurement = true;
				const bound = initial?.rangeOnly && intervalSkills.has(skill)
					? (rate === initial.interval[0] ? "逆算下端" : "逆算上端") : basis;
				entries.push({ id, name: catalog.name, rate, source, basis: bound });
			}
		}
	}
	const rates = [...new Set(entries.map(r => r.rate))].sort((a, b) => a - b);
	const cases = rates.length >= 2 && new Set(entries.map(r => r.id)).size >= 2 && hasMeasurement
		? rates.map(rate => ({ rate, reports: entries.filter(r => r.rate === rate) })) : null;
	cache.set(key, cases);
	return cases;
}

// 比較元のログから求めた倍率だけを使い、分割表示や総命中数は引き継がない。
const repeatedReports = new Map([
	["Mダイヤモンドダスト", { origin: 2012, divisions: 5 }],
	["グラウンドドライブ", { origin: 2004, divisions: 3 }],
	["レインオブメテオ", { origin: 2027, hits: 3, note: "隕石1個分です。実際に受ける回数を指定できます。" }],
	["Mダーククロー", { origin: 2031, divisions: 3, note: "状態付与直後の増幅を含みます。さらに5倍にはしません。後続の攻撃は対象外です。" }],
	// リゲル★4戦では3回表示の報告。発動元・状態異常の影響が未確認。
	// https://kihomiver6.hatenablog.jp/entry/2026/08/30/100412
	["ライトニングジャッジメント", { origin: 2047, exclude: 1929 }],
]);

function repeatedComparison(model, skill, ref, reportedSkillModel) {
	const { origin, divisions, hits } = ref;
	const catalog = getMonsterSkillCatalog(origin);
	if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) return null;
	const row = reportedSkillModel(origin, catalog, skill);
	const result = row?.initial;
	if (!result?.interval || row.kind !== model.kind || row.element !== model.element || row.divisions !== divisions ||
		row.hits !== hits || !row.source || row.source !== model.source || result.sample.source !== row.source ||
		row.hold || row.report || result.sample.spirit || result.sample.conditions || result.sample.historical) return null;
	const { rate, interval: [low, high], sample: { observationCount: count, otherSource } } = result;
	if (!Number.isInteger(count) || count < 2 || !(1 < low && low < rate && rate < high && high < 60000)) return null;
	const rateCases = [[low, "ログを含む最小倍率"], [rate, count + "回の平均から推定"], [high, "ログを含む最大倍率"]]
		.map(([rate, basis]) => ({ rate, reports: [{ id: origin, name: catalog.name, basis, rate, source: row.source }] }));
	const note = "比較元の" + count + "回の平均に基づく推定と、画像で確認できた被弾値を再現できる倍率の両端を比較します。"
		+ (ref.note ?? "") + (divisions ? "表示の分割数を変えても総量は同じです。" : "")
		+ "この敵の実際の倍率は範囲を外れる場合があります。";
	return { rateCases, label: catalog.name + "の条件で比較・この敵は未実測",
		commonHit: { source: row.source, otherSource, note } };
}

// 既に個体ごとに検査した掲載Lvを使う。各組で同じLv・倍率が2個体にあることと、
// 少なくとも1組が別の被弾資料に整合することが必要。対象に使用Lvは設定しない。
const levelComparisons = new Map([
	// 掲載表からはLvだけを採用し、450%×2の訂正を独立した被弾として反映する。
	["ホーリークロス", { origin: 1688, pairs: [[439, 457], [440, 479]], doubleStrike: true,
		note: "輝くベアドール（幻影）の訂正報告から1発ごとに軽減して2回命中と仮定。総量を2分割する場合にも切り替えられます。" }],
	["マグナムブレイク", { origin: 1340, pairs: [[30, 36], [553, 555], [114, 195], [38, 45]],
		note: "中心を仮定。比較元の被弾位置は不明です。外周では威力が異なる可能性があります。" }],
	["ファイアーボール", { origin: 617, pairs: [[141, 473], [424, 707], [194, 234], [610, 624]],
		note: "中心での被弾を仮定。比較元は2017年の測定です。" }],
	["フロストダイバー", { origin: 617, pairs: [[278, 455], [39, 141], [101, 339]],
		note: "比較元は2017年の測定です。初期は1発を仮定します。" }],
	["シールドチャージ", { origin: 1642, pairs: [[13, 115], [56, 156]],
		note: "無属性を仮定。比較元のLvも被弾からの推定です。" }],
]);

function levelComparison(model, skill, ref, reportedSkillModel, listedModel) {
	const { origin, pairs } = ref;
	const catalog = getMonsterSkillCatalog(origin);
	if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) return null;
	const sample = reportedSkillModel(origin, catalog, skill);
	const compatible = row => row?.kind === model.kind && row.element === model.element &&
		!row.hold && !row.report && !row.hitReport && !row.variants &&
		(ref.doubleStrike && row === sample ? row.hits === 2 && !row.divisions :
			row.divisions === model.divisions && (!row.hits || row.hits === 1));
	if (!compatible(sample) || sample.levelReport?.database || sample.levelReport?.preview ||
		sample.initial?.sample.spirit || sample.initial?.sample.conditions) return null;
	const evidence = sample.initial?.sample ?? sample.levelReport;
	if (!evidence?.source) return null;
	const interval = sample.initial?.interval;
	const rateCases = [];
	for (const pair of pairs) {
		const [a, b] = pair.map(id => listedModel(id, skill));
		if (!compatible(a) || !compatible(b)) continue;
		const { rate, level, source } = a.levelReport;
		if (rate !== b.levelReport.rate || level !== b.levelReport.level || source === b.levelReport.source) continue;
		const reports = [a, b].map((row, i) => ({ id: pair[i], name: getMonsterSkillCatalog(pair[i]).name,
			rate, source: row.levelReport.source, basis: "掲載Lv" + level }));
		if (interval ? interval[0] <= rate && rate <= interval[1] : rate === evidence.rate && level === evidence.level) {
			reports.push({ id: origin, name: catalog.name, rate, source: evidence.source,
				basis: interval ? "逆算範囲内" : "報告Lvと整合" });
		}
		rateCases.push({ rate, reports });
	}
	if (!rateCases.some(c => c.reports.length === 3) || new Set(rateCases.map(c => c.rate)).size < 2) return null;
	const note = ref.note + " 他個体の掲載Lvが2件ずつ一致する倍率を比較します。被弾資料と整合する候補には比較元を併記します。この敵の使用Lvは不明で、実際の威力は範囲外の場合があります。";
	return { rateCases, label: "他個体の掲載Lvで比較・この敵は未実測",
		commonHit: { source: evidence.source, otherSource: evidence.otherSource, note } };
}

// 掲載倍率が逆算区間の外にある2技。両者を独立した仮定として残す。
// Mコメットはフェンリルの20分割を合算して逆算した値だけを使う。
const magicReports = new Map([
	["ダークサンダー", { origin: 1036, listed: [57, 141],
		note: "アーネストウルフの2条件は未記載のMDEF等を0と仮定。掲載倍率は1発分と仮定し、総倍率の可能性も残ります。" }],
	["ライトニングボルト", { origin: 617, listed: [368, 758],
		note: "セリアの2017年の10発の測定から1発分を逆算。現在の仕様は未確認です。" }],
	["Mコメット", { origin: 1584, divisions: 20,
		note: "フェンリルの被弾1例（4,934×20、減算MDEFは0と仮定）を再現できる両端と記事の推定値です。合計に軽減を1回適用します。" }],
]);

function magicComparison(model, skill, ref, reportedSkillModel, listedModel) {
	const { origin, listed, divisions } = ref;
	const catalog = getMonsterSkillCatalog(origin);
	if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) return null;
	const row = reportedSkillModel(origin, catalog, skill);
	const result = row?.initial;
	if (!result?.interval || result.sample.spirit || result.sample.conditions || row.hold || row.report ||
		row.kind !== "spell" || row.element !== model.element || row.divisions !== divisions ||
		(divisions ? row.source !== model.source : result.sample.hits !== 10)) return null;
	const { interval: [low, high], rate, sample: { source } } = result;
	const entries = [[low, "逆算下端"], [high, "逆算上端"]];
	if (low < rate && rate < high) entries.push([rate, "被弾から推定"]);
	const rateCases = entries.map(([rate, basis]) => ({ rate, reports: [{ id: origin, name: catalog.name, rate, source, basis }] }));
	let note = ref.note;
	if (listed) {
		const reports = [];
		for (const id of listed) {
			const refModel = listedModel(id, skill);
			const level = refModel?.levelReport;
			if (!level || refModel.kind !== "spell" || refModel.element !== model.element || refModel.divisions ||
				level.rate !== 100 || !level.hits || !level.database) return null;
			reports.push({ id, name: getMonsterSkillCatalog(id).name, rate: level.rate, source: level.source, basis: "掲載Lv" + level.level });
		}
		if (low <= 100 && 100 <= high) return null;
		rateCases.push({ rate: 100, reports });
		note += " 掲載100%は実測の逆算範囲外です。別の仮定として1発から比較し、命中数は変更できます。";
	}
	rateCases.sort((a, b) => a.rate - b.rate);
	return { rateCases, label: "他個体の魔法を比較・この敵は未実測",
		commonHit: { source, note: note + " この敵の実際の倍率は候補を外れる場合があります。" } };
}

// 参照元の再検査は同じ条件で1度だけ。対象個体のモデルや装備は保存しない。
const comparisons = new Map();
export function additionalEstimate(id, model, skill, reportedSkillModel, listedModel, registeredStats) {
	const repeated = repeatedReports.get(skill);
	const listed = levelComparisons.get(skill);
	const magic = magicReports.get(skill);
	const ref = repeated ?? listed ?? magic;
	if (!ref || ref.origin === id || !model.conditional || model.initial || model.levelReport || model.hold ||
		model.report || model.hitReport || model.hits || model.armorAfterMdef) return null;
	if (model.divisions !== (listed?.doubleStrike ? 2 : magic?.divisions)) return null;
	if (!(registeredStats(id)[model.kind === "spell" ? "matk" : "atk"] > 0)) return null;
	if (magic) {
		if (model.kind !== "spell" || !!model.variableHits !== !!magic.listed || magic.listed?.includes(id)) return null;
	} else if (repeated) {
		if (id === ref.exclude || model.comparisonDivisions !== ref.divisions || !!model.variableHits !== !!ref.hits) return null;
	} else if (!model.playerReference || listed.pairs.some(pair => pair.includes(id))) return null;
	const key = [skill, model.kind, model.element, model.source].join("/");
	if (!comparisons.has(key)) {
		const result = magic ? magicComparison(model, skill, ref, reportedSkillModel, listedModel)
			: repeated ? repeatedComparison(model, skill, ref, reportedSkillModel)
			: levelComparison(model, skill, listed, reportedSkillModel, listedModel);
		comparisons.set(key, result);
	}
	const comparison = comparisons.get(key);
	if (!comparison) return null;
	if (listed?.doubleStrike) return { ...model, ...comparison, divisions: undefined, hits: 2, doubleStrike: true,
		note: "1発の倍率を2回適用します。両手槍による倍化は含めません。" };
	return { ...model, ...comparison };
}

export function spellEstimate(id, model, skill, reportedSkillModel) {
	if (model.kind !== "spell" || !model.conditional || model.initial || model.levelReport || model.hold || model.report ||
		model.hitReport || model.chooseElement) return null;
	const psychic = skill === "Mサイキックウェーブ";
	const ray = skill === "Mレイオブジェネシス";
	if (psychic ? !model.armorAfterMdef || !model.variableHits || model.hits !== 7 || model.divisions :
		model.hits || model.armorAfterMdef) return null;
	if (ray && (model.divisions !== 7 || model.variableHits)) return null;
	if (!references.has(skill) || references.get(skill).includes(id) || (!psychic && !ray && (!model.variableHits || !model.playerReference))) return null;
	const rateCases = collect(skill, model, reportedSkillModel);
	if (!rateCases) return null;
	const unit = model.divisions ? model.divisions + "分割前の1回分" : "1発分";
	return {
		...model, rateCases, ...(psychic ? { hits: undefined, maxHits: 7 } : {}),
		label: (psychic ? "念属性・1発を仮定・" : "") + "他個体の魔法倍率で比較・この敵は未実測",
		commonHit: { source: model.source ?? rateCases[0].reports[0].source,
			note: "他個体の被弾報告や攻略情報による" + unit + "です。実際の倍率は候補を外れる場合があります。" + (ray ? "表示7回の合計に対して軽減を1回だけ適用します。" : psychic ? "比較元には3・5・7発の報告があります。初期は1発、実際に受けた回数に変更できます。" : "命中数は引き継ぎません。複数回受ける場合は回数を指定してください。") },
	};
}

// 呼び出し側で対象の個別実測、掲載Lv、保留記録を優先済み。
// 攻撃回数や爆裂補正は別個体から移さない。
export function physicalEstimate(id, model, skill, reportedSkillModel) {
	if (!references.has(skill) || references.get(skill).includes(id) || !model.conditional ||
		model.variant === "ghost" || model.initial || model.levelReport || model.hold || model.report) return null;
	const rateCases = collect(skill, model, reportedSkillModel);
	if (!rateCases) return null;
	const unit = model.divisions ? model.divisions + "分割前の合計" : "1発分";
	const prefix = model.choosePulse ? "物理版を仮定・" : skill === "Mドラゴンブレス" ? "火属性を仮定・" : "";
	const note = model.choosePulse ? "念魔法版は攻撃の種類を切り替えてください。 "
		: skill === "ブランディッシュスピア" ? "無属性を仮定。Lv10の攻略例は距離不明のため下限の300%で比較。近距離ではさらに大きくなる可能性があります。 "
		: skill === "ソウルブレイカー" ? "無名のシーフと幻影50階の逆算区間の両端を別々に比較します。 " : "";
	return {
		...model, rateCases, ...(model.choosePulse ? { variant: "physical" } : {}),
		label: prefix + "他個体の倍率で比較・この敵は未実測",
		commonHit: { source: model.source, note: note + "同名技の被弾報告や攻略情報で絞った" + unit +
			"の候補です。実際の倍率はこの範囲を外れる場合があります。命中数や爆裂補正は比較元から引き継ぎません。" },
	};
}

// 使うのは照合済みの基本倍率だけ。使用Lvや特殊な強化条件を個体に設定しない。
export const comparisonTables = new Map([
	["コンボアタック", { id: 171, kind: "melee", maxLevel: 10, split: true }],
	["メマーナイト", { kind: "melee" }],
	["ピアース", { kind: "melee", variable: true, note: "初期は1発。小型1回・中型2回・大型3回を仮定する場合は命中数を指定してください。" }],
	["フェオリチャギ", { id: 413, ref: "TK_STORMKICK", kind: "melee", maxLevel: 7, divisions: 3, note: "3分割前の合計。素手・タイリギ補正は除外。" }],
	["ティオアプチャギ", { id: 421, ref: "TK_JUMPKICK", kind: "ranged", maxLevel: 7, divisions: 3, note: "3分割前の合計。落法・タイリギ・BaseLv補正は除外。" }],
	["アースストレイン", { id: 2216, ref: "WL_EARTHSTRAIN", kind: "spell", maxLevel: 5, divisions: 2, levelScale: true }],
	["アローシャワー", { kind: "ranged" }],
	["ダブルストレイフィング", { kind: "ranged", hits: 2 }],
	["バッシュ", { kind: "melee" }],
	["スピアブーメラン", { kind: "ranged" }],
	["スピアスタブ", { kind: "ranged" }],
	["シャープシューティング", { kind: "ranged" }],
	["メテオアサルト", { kind: "melee" }],
	["インティミデイト", { kind: "melee" }],
	["ナパームビート", { kind: "spell" }],
	["サイトラッシャー", { kind: "spell", variable: true }],
	["フロストノヴァ", { kind: "spell", variable: true }],
	["アシッドテラー", { kind: "combined", note: "日本語のスキル説明では280～600%。別表の200～1,000%は不一致のため採用していません。" }],
	["ボウリングバッシュ", { kind: "melee", variable: true, note: "初期値は連鎖なしの1発。掲載表の2発は命中数を2に変更して比較できます。" }],
	["グリムトゥース", { kind: "melee", distance: true }],
	["ファイアーピラー", { kind: "spell", split: true, bonus: 2.5 }],
	["Mポイズンバスター", { kind: "spell", maxLevel: 2, db: true }],
	["Mファイアーウォーク", { kind: "spell", maxLevel: 5, variable: true, db: true }],
	["Mエレクトリックウォーク", { kind: "spell", maxLevel: 5, variable: true, db: true }],
]);

export function levelTableEstimate(model, skill, enemyLevel) {
	const table = comparisonTables.get(skill);
	if (!table || model.kind !== table.kind || model.hits !== table.hits || model.divisions !== table.divisions ||
		!!model.variableHits !== !!table.variable || !!model.chooseRange !== !!table.distance ||
		model.initial || model.levelReport || model.magicBonusPerRate !== table.bonus) return null;
	const { id, maxLevel } = sharedLevelSkills.get(skill) ?? table;
	if (model.proposals.length !== maxLevel || (!table.db && !table.split && !model.playerReference)) return null;
	if (table.levelScale) {
		if (!Number.isSafeInteger(enemyLevel) || enemyLevel < 1) return null;
		const proposals = model.proposals.map(({ rate }, i) => ({
			rate: earthStrainRate(rate, enemyLevel), baseRate: rate, title: "仮Lv" + (i + 1) + "・敵Lv" + enemyLevel + "補正",
		}));
		model = { ...model, proposals, note: "総倍率を敵Lv" + enemyLevel + "÷100で補正し、軽減後に2分割する仮定です。" };
	}
	const source = table.db ? model.source : "https://ragnaplace.com/en/ro/jp/skill/" + id + "/" + id;
	const rateCases = [];
	for (const [i, { rate, divisions, ranged }] of model.proposals.entries()) {
		const parts = table.split ? i + (table.bonus ? 3 : 2) : undefined;
		if (!Number.isInteger(rate) || rate <= (rateCases.at(-1)?.rate ?? 0) ||
			divisions !== parts || (table.distance && ranged !== (i >= 2))) return null;
		rateCases.push({ rate, level: i + 1, divisions, ranged });
	}
	const note = (table.levelScale ? model.note : table.note) ?? (table.split ? "軽減した総量を分割する仮説です。表示回数に合う行を選択できます。"
		: table.hits ? "矢1発ごとに軽減して2発を合計します。" : table.distance ? "同名技のLv別に近距離と遠距離の耐性を適用します。" : "1発分の倍率を比較します。");
	const commonHit = { source: skill === "アシッドテラー" ? "https://ragnaplace.com/id/jro/skill/230/230" : source,
		note: note + " 敵の使用Lv・倍率は未確認です。掲載表の範囲を外れる可能性があります。" };
	if (table.levelScale) commonHit.otherSource = "https://ro-eagle.hatenablog.com/entry/2025/04/22/163430";
	const label = (table.levelScale ? "敵Lv補正を仮定・" : table.db ? "DB参考" : "同名技の") + "Lv1～" + maxLevel + "で比較・未実測";
	if (table.distance) return { ...model, label, distanceEstimate: true, levelTable: true, commonHit: { ...commonHit, cases: rateCases } };
	return { ...model, rateCases, levelTable: true, retainLimit: !!table.db, label, commonHit };
}

export function darkCrossEstimate(model) {
	if (model.kind !== "melee" || model.divisions !== 2 || model.perLevel !== 35 || model.baseRate !== 100 ||
		model.maxLevel !== 10 || model.initial || model.levelReport || model.proposals.length) return null;
	const rateCases = Array.from({ length: model.maxLevel }, (_, i) => ({
		level: i + 1, rate: model.baseRate + (i + 1) * model.perLevel, divisions: model.divisions,
	}));
	return { ...model, rateCases, levelTable: true, label: "DB参考Lv1～10・2分割・未実測",
		commonHit: { source: "https://ragnaplace.com/en/ro/jp/skill/338/338", note: "闇属性の総倍率に軽減を1回適用します。敵の使用Lvは未確認です。" } };
}

// 表記Matkの実測と通常式の倍率は混ぜない。キャッシュするのは比較元の資料だけ。
const cloudSources = [1231, 1307, 1323, 1330, 1701, 1914];
const cloudCache = new WeakMap();

function cloudRates(skill, element, reportedSkillModel) {
	const cached = cloudCache.get(reportedSkillModel);
	if (cached?.element === element) return cached.rows;
	const rows = [];
	for (const id of cloudSources) {
		const catalog = getMonsterSkillCatalog(id);
		if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) return null;
		const m = reportedSkillModel(id, catalog, skill);
		if (!m?.originalCloud || !m.initial || m.kind !== "spell" || m.element !== element || m.report || m.hold) return null;
		const { sample, rate, interval } = m.initial;
		const add = (rate, basis, source) => rows.push({ rate, reports: [{ id, name: catalog.name, rate, basis, source }] });
		if (id === 1914) {
			// 精霊の平均はプレイヤーの被弾と不一致。プレイヤー側の逆算範囲だけを採用する。
			const check = m.comparison;
			if (check?.kind !== "cloudRange" || !check.compatible || !check.source) return null;
			add(check.compatible[0], "プレイヤー被弾の逆算下端", check.source);
			add(check.compatible[1], "プレイヤー被弾の逆算上端", check.source);
		} else {
			if (sample.spirit || sample.historical || !sample.source || !interval || !(interval[0] <= rate && rate <= interval[1])) return null;
			if (id !== 1701 && !sample.observations[0]?.average) return null;
			add(rate, id === 1701 ? "EC30%を仮定" : "2022年の平均から推定", sample.source);
		}
	}
	rows.sort((a, b) => a.rate - b.rate);
	cloudCache.set(reportedSkillModel, { element, rows });
	return rows;
}

export function cloudComparison(id, catalog, reportedSkillModel) {
	const skill = "Mクラウドキル";
	const base = {
		kind: "spell", element: reportedSkillModel(id, catalog, skill).element, conditional: true, proposals: [], variableHits: true,
		source: "https://siarodiary.blog.fc2.com/blog-entry-932.html",
		note: "表記Matk基準の仮説。装備・支援を被弾時に合わせ、1回分の実測値から逆算します。命中数は合計表示だけに使います。",
	};
	if (catalog.status !== "名前・能力値一致" || !catalog.skills.includes(skill) || cloudSources.includes(id)) return base;
	const rateCases = cloudRates(skill, base.element, reportedSkillModel);
	if (!rateCases) return base;
	return {
		...base, rateCases, label: "表記Matk・他個体の毒魔法を比較・この敵は未実測",
		commonHit: { source: base.source,
			note: "1回の被害を他の6体のプレイヤー被弾から比較します。2022年の4体と幻影の深海のクラーケン、堕落した天使ウミウシでは威力に大きな差があります。精霊の倍率は含めません。この敵の実際の倍率は候補を外れる場合があります。滞在中の命中数は変更できます。" },
	};
}
