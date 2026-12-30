/**
 * 試算欄と集計・更新時の検査で、同じ個体・スキル判定を使う。
 * 現在の装備ではなく、観測当時の防御条件で倍率を絞ってから装備欄に渡す。
 */
import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";
import { MonsterObjNew } from "../monster/monster.dat.js";
import { MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_HP, MONSTER_DATA_INDEX_STR, MONSTER_DATA_INDEX_INT, MONSTER_DATA_INDEX_DEX, MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK } from "../const/EnumMonsterDataIndex.js";
import { ELM_ID_POISON, ELM_ID_HOLY, ELM_ID_WATER, ELM_ID_FIRE, ELM_ID_DARK } from "../const/EnumElmId.js";
import { zokusei } from "../data/element-affinity.dat.js";
import { skillPreset, manualSkillModel, defenseRule, equippedSkillHit, tetraDamage } from "./monster-skill-damage.js";
import { damageComparison } from "./monster-damage-cases.js";
import { specialEstimate } from "./monster-special-cases.js";
import { physicalReference } from "./monster-physical-references.js";
import { referenceEstimate } from "./monster-reference-cases.js";
import { levelTableEstimate, darkCrossEstimate, additionalEstimate, cloudComparison, physicalEstimate, spellEstimate } from "./monster-rate-cases.js";
import { elementEstimate, listedElementEstimate } from "./monster-element-cases.js";
import { fireWallEstimate, repeatedSpellModel } from "./monster-spell-ranges.js";
import { matchingRates, matchingLevels, ratesBelow, commonRates, quakeCandidates } from "./monster-skill-observation.js";
import { spiritProposal } from "./monster-skill-conditions.js";
import { playerMeasurements, venomMeasurements } from "./monster-skill-measurements.js";
import { compareSpirit } from "./monster-skill-cross-check.js";
import { applyGravityReport } from "./monster-field-skills.js";
import { applyLevelReport, withReportedLevel, ragnaPlaceUrl, singleLevelAttacks, commonStatusStrikes } from "./monster-skill-level-reports.js";
import { databaseLevels, reviewLevels, explosionTriggers, withheldLevels } from "../monster/monster-skill-levels.dat.js";

const measured = new Map(playerMeasurements.map(sample => [sample.key + "/" + sample.skill, sample]));

export function registeredStats(id) {
	const raw = MonsterObjNew[id];
	return {
		level: raw[MONSTER_DATA_INDEX_LEVEL], str: raw[MONSTER_DATA_INDEX_STR],
		hp: raw[MONSTER_DATA_INDEX_HP], int: raw[MONSTER_DATA_INDEX_INT],
		atk: raw[MONSTER_DATA_INDEX_ATK], matk: raw[MONSTER_DATA_INDEX_MATK],
	};
}

function spiritSample(key, skill) {
	if (skill === "ベナムフォグ") {
		const row = venomMeasurements.get(key);
		if (!row) return null;
		const def = row.tableDef ?? 2183;
		return {
			key, skill, spirit: true, element: ELM_ID_POISON, stats: { atk: row.atk },
			source: "https://siarodiary.blog.fc2.com/blog-entry-930.html",
			otherSource: row.tableDef ? "https://blog-imgs-201.fc2.com/s/i/a/siarodiary/20260614_001.jpg" : undefined,
			note: "上位精霊の測定時はDEF合計" + def.toLocaleString("ja-JP") + "・鎧相性75%と仮定。精霊専用の軽減は適用しません。",
			observations: [{ value: row.observed, defense: { hard: def - 100, soft: 100, armorRate: 75 } }],
		};
	}
	if (!["Mレイオブジェネシス", "Mクラウドキル"].includes(skill)) return null;
	const row = spiritProposal(key, skill);
	if (!row) return null;
	return {
		key, skill, spirit: true, element: skill === "Mクラウドキル" ? ELM_ID_POISON : ELM_ID_HOLY,
		stats: { matk: row.matk }, source: row.source, rate: row.rate,
		note: "上位精霊への平均被ダメージから逆算。平均だけでは本来の倍率は確定できません。",
		observations: [{ value: row.average, defense: { mHard: row.mdef, mSoft: 50, armorRate: row.armor } }],
	};
}

// 実測時に耐性を取っていた属性と、調べたい攻撃属性が違う場合は耐性を外す。
// 属性相性しか判明していない精霊の測定では、攻撃属性は資料の記載を使う。
function hitAt(model, mob, sample, group, observation, element) {
	const d = { armorRate: 100, resist: {}, ...observation.defense };
	if (observation.resistanceElement != null && observation.resistanceElement !== element) {
		// ウィンドカーテン（100%）と属性フード（75%）は対になる弱点も同じ幅で下がる。
		d.resist = { ...d.resist, element: observation.weakness === element ? -d.resist.element : 0 };
	}
	if (d.armorElement != null && model.kind !== "tetra") {
		d.armorRate = 100 + zokusei[d.armorElement * 10 + 1][element];
	}
	const options = {
		rule: defenseRule(model, group.ranged), armorAfterMdef: model.armorAfterMdef,
		fixedDamage: sample.fixedDamage, ...observation.options,
	};
	if (model.kind === "tetra") {
		return rate => tetraDamage(mob, d, { ...options, rate }).hits[observation.part].range;
	}
	// 旧ログの補正だけに使う。2025年6月以降の実戦式に霧を混ぜない。
	// https://siarodiary.blog.fc2.com/blog-entry-273.html
	if (model.kind === "earthquake" && observation.historicalFog) {
		return rate => equippedSkillHit(model.kind, mob, d, { ...options, rate }).map(hit => Math.floor(hit * 0.75));
	}
	return rate => equippedSkillHit(model.kind, mob, d, { ...options, rate });
}

// EC使用時も残りSPを画像から断定できない。各被弾について候補を独立に検査する。
function quakeObservations(obs) {
	return obs.energyRates?.map(energyRate => ({ ...obs, defense: { ...obs.defense, energyRate } })) ?? [obs];
}

export function measurementInterval(model, mob, sample, group, element = sample.element) {
	let interval = [1, 60000];
	for (const observation of group.observations) {
		const hit = hitAt(model, mob, sample, group, observation, element);
		if (observation.display != null) {
			if (!model.divisions || model.divisions !== sample.divisions) return null;
			const displayAt = rate => hit(rate).map(n => Math.floor(n / model.divisions));
			interval = commonRates(interval, matchingRates(displayAt, observation.display));
			if (!interval) return null;
			continue;
		}
		// 「1,000弱」のように上限だけ分かる場合、最低ダメージが上限を下回るかを調べる。
		if (observation.below != null) {
			interval = commonRates(interval, ratesBelow(hit, observation.below));
			if (!interval) return null;
			continue;
		}
		const [low, high = low] = Array.isArray(observation.value) ? observation.value : [observation.value];
		if (sample.fixedDamage != null) {
			const [min, max] = hit();
			if (min > low || max < high) return null;
			continue;
		}
		if (observation.energyRates) {
			if (model.kind !== "earthquake") return null;
			const ranges = quakeObservations(observation).map(obs =>
				matchingRates(hitAt(model, mob, sample, group, obs, element), low, high)
			).filter(Boolean).sort((a, b) => a[0] - b[0]);
			// 表示欄は連続区間だけに対応。飛び地の間の数値を候補に含めない。
			if (!ranges.length) return null;
			const merged = ranges[0];
			for (const [start, end] of ranges.slice(1)) {
				if (start > merged[1] + 1) return null;
				merged[1] = Math.max(merged[1], end);
			}
			interval = commonRates(interval, merged);
		} else interval = commonRates(interval, matchingRates(hit, low, high));
		if (!interval) return null;
	}
	return interval;
}

function resolveGroup(model, mob, sample, group, index) {
	const interval = measurementInterval(model, mob, sample, group);
	if (!interval) return null;
	if (sample.fixedDamage != null) return { fixedDamage: sample.fixedDamage };
	if (model.kind === "earthquake") {
		if (sample.quakeLog && (!sample.conditional || group.observations.length !== 3 ||
			!group.observations.every(obs => Number.isSafeInteger(obs.value) && obs.value > 0))) return null;
		// 3発合計で比較し、毎発適用・3等分が同じ威力なら1候補にまとめる。
		// 1発833⅓%のような値も丸めずに、各報告の両端を再検査する。
		const candidates = quakeCandidates((level, divisor) => group.observations.every(obs => {
			const options = { ...obs.options, quakeLevel: level, divisor };
			const [low, high = low] = Array.isArray(obs.value) ? obs.value : [obs.value];
			return quakeObservations(obs).some(row => {
				const [min, max] = hitAt(model, mob, sample, group, { ...row, options }, sample.element)();
				return min <= low && high <= max;
			});
		}));
		const totals = new Set(candidates.map(c => c.total));
		// 3発の個別ログがあっても、Lv表のどの候補にも合わないことがある。
		// この場合だけ、全発を説明できる実効倍率の上下限を現在の装備で再計算する。
		if (!totals.size && sample.quakeLog && interval[0] > 1 && interval[1] < 60000 &&
			new Set(group.observations.map(obs => obs.value)).size > 1) {
			return { interval, quakeRange: true, quakeTotals: interval.map(n => n * 3) };
		}
		if (!totals.size) return null;
		const quakeTotals = [...totals].sort((a, b) => a - b);
		return { quakeTotals, interval, rate: totals.size === 1 ? quakeTotals[0] / 3 : undefined };
	}
	const [low, high] = interval;
	// 複数の被弾か、同一条件で報告された最小・最大の両端を使う。単発の概算1個では自動化しない。
	const values = group.observations[0]?.value;
	const spread = Array.isArray(values) && values.length === 2 && values[0] > 0 && values[0] < values[1];
	if (sample.rangeOnly && sample.conditional && !model.perLevel && !sample.conditions &&
		(group.observations.length >= 2 || spread) && low > 1 && high < 60000) return { interval, rangeOnly: true };
	// 区間に合う仮のLvが複数ある場合や、資料の推定倍率が区間外の場合は自動設定しない。
	const step = model.perLevel;
	const match = matchingLevels(model, interval);
	if (step && !match) return null;
	const [first, last] = match ?? [];
	// 個体別に指定した仮のLv式で再現できる離散候補だけを使う。全Lvが残る場合は保留。
	if (sample.boundLevels && sample.conditional && !sample.conditions && !sample.reportedLevel &&
		step && first < last && (first > 1 || last < model.maxLevel) && low > 1 && high < 60000) {
		const levels = [first, last];
		return { interval, levels, bounds: levels.map(lv => (model.baseRate ?? 0) + lv * step), rangeOnly: true };
	}
	// 画像だけでは複数のLvが残る場合、同じ個体の推定Lvが全条件の共通区間内なら照合に使う。
	const reported = sample.reportedLevel;
	if (reported != null && (!step || !Number.isInteger(reported) || reported < first || reported > last)) return null;
	const level = reported ?? (step && first === last ? first : undefined);
	const derived = level ? level * step + (model.baseRate ?? 0) : low === high ? low : null;
	const rate = group.rate ?? derived;
	if (!Number.isInteger(rate) || rate < low || rate > high || (step && !level)) return null;
	if (sample.conditions) {
		const proposal = model.proposals[index];
		if (proposal?.rate !== rate || proposal.ranged !== group.ranged) return null;
	}
	return { rate, interval, level, ranged: group.ranged };
}

// 登録データの更新で攻撃力・使用名などが変わった場合は手入力に戻す。
export function resolveMeasurement(model, mob, sample) {
	if (sample.element !== model.element) return null;
	if (Object.entries(sample.stats ?? {}).some(([name, value]) => mob[name] !== value)) return null;
	// 耐性あり・なし両方の数値がある組は、10属性で共通解を求めて一意性を確認。
	if (sample.inferElement) {
		for (let id = 0; id < 10; id++) {
			if (id !== sample.element && measurementInterval(model, mob, sample, sample, id)) return null;
		}
	}
	const groups = sample.conditions ?? [sample];
	const results = groups.map((group, i) => resolveGroup(model, mob, sample, group, i));
	if (!results.length || results.some(r => !r)) return null;
	return { ...results[0], results, sample };
}

// 取得データとの比較は、新しいLv候補を適用する前の状態を基準にする。
export function reportedSkillModel(id, catalog, skill) {
	const preset = skillPreset(catalog, skill);
	if (preset && preset.kind !== "earthquake") return preset;
	const model = preset ?? manualSkillModel(catalog, skill);
	if (!model) return model;
	if ((catalog.status === "別表記候補" && catalog.dashAlias ||
		catalog.status === "能力値に差あり" && catalog.defenseOnly && catalog.physicalStats) &&
		!measured.has(catalog.key + "/" + skill)) {
		return applyLevelReport(model, catalog, skill, MonsterObjNew[id]);
	}
	if (catalog.status !== "名前・能力値一致") return model;
	const sample = measured.get(catalog.key + "/" + skill) ?? spiritSample(catalog.key, skill);
	if (!sample && model.kind === "corrupt" && model.proposals.length === 1 &&
		({ GUIDE_OF_DEAD: 140952546, NIGHTMARE_PIAMETTE: 140616784 })[catalog.key] === registeredStats(id).hp &&
		catalog.skills.includes(skill) && registeredStats(id).level === 280 && model.proposals[0].rate === 150) {
		return { ...model, armorReport: model.proposals[0], label: "不死鎧・攻略報告のHP割合" };
	}
	if (!sample && model.kind === "corrupt" && !model.proposals.length && !model.report && catalog.skills.includes(skill)) {
		// ガーリンのECなし／ありの観測を共に満たす倍率を不死鎧に限って比較する。
		const reference = measured.get("GARLING/" + skill);
		if (reference?.observations.length >= 2 && resolveMeasurement(model, {}, reference)?.rate === 150) {
			return { ...model, armorReference: { rate: 150, source: reference.source } };
		}
	}
	if (!sample && skill === "Mジャックフロスト" && catalog.key === "MD_EP20_FALLENANGEL" &&
		model.report && model.kind === "spell" && model.element === ELM_ID_WATER && registeredStats(id).matk === 44232) {
		// 同じ記事のMクラウドキル時の防御を借りる。約1万×5という概数なので初期倍率にはしない。
		const mob = registeredStats(id);
		const defense = { mSoft: 300, mHard: 100, mres: 34, armorRate: 100, resist: { category: 65, element: 0 } };
		const total = 10000 * 5;
		const bounds = matchingRates(rate => equippedSkillHit("spell", mob, defense, { rate }), total, total);
		if (bounds) return { ...model, divisions: 5, source: model.report, observedBounds: bounds,
			proposals: bounds.map((rate, i) => ({ rate, title: "仮定した条件での" + (i ? "上限" : "下限"), source: model.report })),
			note: "水耐性0%・ボス65%で約1万×5の報告。5分割とし、同記事の別の技のMDEF300＋100、MRES34、鎧相性100%を仮定して合計5万で逆算。技の同定・防御条件・倍率は未確定です。" };
	}
	if (!sample && skill === "Mジャックフロスト" && catalog.key === "JP_MAZEMOB_129" &&
		model.kind === "spell" && model.element === ELM_ID_WATER && catalog.skills.includes(skill) &&
		registeredStats(id).matk === 98301 && registeredStats(id).hp === 2000000000) {
		return { ...model, label: "攻略報告・5分割と仮定", divisions: 5, commonHit: {
			rate: 3000, source: "https://ro-eagle.hatenablog.com/entry/2026/11/17/191205", otherSource: model.source,
			note: "水耐性0%で約3万×5の報告。記載の3000%を1回の総倍率とし、軽減後に5分割する仮定です。5回分の倍率は掛けません。測定時の防御条件・端数は未確認です。",
		} };
	}
	if (!sample && skill === "Mイグニッションブレイク" && model.element === ELM_ID_FIRE &&
		model.kind === "melee" && catalog.skills.includes(skill) && !model.report) {
		const stats = registeredStats(id);
		const matches = (catalog.key === "EP17_1_PLAGA2" && stats.level === 188 && stats.hp === 6760548) ||
			(catalog.key === "MD_MIGUEL_G" && stats.level === 175 && stats.hp === 650000);
		// 変種プラガとストーリー版ミグエルは検証者が個別に確認した2体。通常版は対象外。
		if (matches && model.proposals.length === 3 &&
			model.proposals.every((p, i) => p.rate === [1000, 750, 500][i] && p.ranged === (i === 2))) {
			return { ...model, label: "距離別の報告・初期は1セル以内", commonHit: {
				rate: 1000, source: model.source, cases: model.proposals.map(({ rate, ranged }) => ({ rate, ranged })),
				note: "プラガと同じ傾向との検証報告。1セル以内1000%、2～3セル750%、4～5セル500%の仮定です。下の距離を選ぶと倍率と射程が切り替わります。",
			} };
		}
	}
	if (!sample && model.kind === "gravity") return applyGravityReport(model, id, catalog, registeredStats(id));
	if (!sample && model.kind === "spell" && model.variableHits) {
		// 命中数しか絞れなかった報告。個別の被弾を説明できない掲載倍率で補わない。
		if (catalog.key === "EP21_MD_CAPTAIN_B" && ["ダークストライク", "ダークサンダー"].includes(skill) && registeredStats(id).matk === 280000) {
			return { ...model, hits: skill === "ダークストライク" ? 5 : 12, maxHits: 100,
				label: "命中数のみ報告", hitCondition: "闇耐性90%",
				hitReport: "https://ro-eagle.hatenablog.com/entry/2025/12/02/115216" };
		}
		if (catalog.key === "JP_MAZEMOB_115" && skill === "Mサイキックウェーブ" && model.report && registeredStats(id).matk === 6822) {
			return { ...model, hits: 84, maxHits: 100, label: "連続命中数の報告",
				hitCondition: "敵HP半分未満、念耐性95%で約400～600、合計", hitReport: model.report };
		}
		if (catalog.key === "MD_N_ARENA_11" && skill === "ファイアーボルト" && registeredStats(id).matk === 34000) {
			return { ...model, hits: 10, label: "命中数のみ報告", hitCondition: "ボス耐性60%で約3,000～8,000",
				hitReport: "https://ro-eagle.hatenablog.com/entry/2025/08/11/135322" };
		}
	}
	if (!sample) return applyLevelReport(model, catalog, skill, MonsterObjNew[id]);
	if (!!sample.reportOnly !== !!model.report) return model;
	// 実測表では表記Matk±30%・除算MDEF基準1000。従来の通常魔法式も手入力用に残す。
	const candidate = model.kind === "cloud" && skill === "Mクラウドキル"
		? { kind: "spell", element: model.element, conditional: true, originalCloud: true, proposals: [] }
		: model;
	const initial = resolveMeasurement(candidate, registeredStats(id), sample);
	if (!initial) return model;
	if (initial.rangeOnly) return { ...candidate, initial, automaticInterval: initial.bounds ?? initial.interval,
		variableHits: sample.maxHits > 1, hits: sample.hits ?? 1,
		maxHits: sample.maxHits, chooseRange: sample.chooseRange ?? candidate.chooseRange, label: "被弾報告から倍率の範囲を推定" };
	const comparison = compareSpirit(initial);
	if (comparison?.kind === "cloudRange" && comparison.compatible) {
		return { ...candidate, initial, comparison, automaticInterval: comparison.compatible,
			label: "プレイヤーの被弾範囲から試算", source: comparison.source };
	}
	const label = sample.conditional ? "被弾報告から条件付き推定" : comparison?.conditional ? "被弾報告と照合・条件付き" : sample.spirit ? "精霊から参考試算" : "実測から推定";
	// 実測した命中数は初期値。途中離脱や重複があるため、入力できる発数の上限には使わない。
	return { ...candidate, initial, comparison, label, source: sample.source };
}

export function canUseDatabase(model, catalog, skill) {
	return catalog?.status === "名前・能力値一致" && canCompare(model, catalog, skill);
}

function canCompare(model, catalog, skill) {
	if (!model || !catalog.skills.includes(skill)) return false;
	if (model.choosePulse && model.variant === "ghost") return false;
	// 実測条件の再検査に失敗した時も第三者の値では穴埋めしない。
	if (measured.has(catalog.key + "/" + skill) || model.report || model.hitReport || model.hold) return false;
	// これらの技の候補は個別報告ではなく、全個体共通の旧Lv表。
	if (model.proposals?.length && !model.playerReference && !commonHits.has(skill) && !["コンボアタック", "ブラッドドレイン", "エナジードレイン", "Mポイズンバスター", "Mファイアーウォーク", "Mエレクトリックウォーク", "ファイアストーム"].includes(skill)) return false;
	return calculationGroup(model) === "manual";
}

// 個体別の根拠がない場合に限る。Lvに依存しない旧資料の初撃と、
// 同名のプレイヤー技を1発だけ当てはめる参考値は、集計でも区別する。
const commonHits = new Map([
	["致命的な傷", 100], ["スプラッシュアタック", 100],
	["レンジアタック", 100], ["ピアーシングアタック", 75], ["ガイデッドアタック", 100],
]);
const singlePhysical = new Set(["フリージングトラップ", ...singleLevelAttacks.keys()]);
const singleSpells = new Set([
	"ファイアーボルト", "コールドボルト", "ライトニングボルト", "サンダーストーム",
	"アーススパイク", "ユピテルサンダー", "ヘヴンズドライブ", "メテオストーム", "ファイアーウォール",
]);

function fallbackHit(model, skill) {
	if (skill === "Mジャックフロスト" && model.kind === "spell" && model.element === ELM_ID_WATER &&
		!model.proposals?.length && !model.hits && !model.divisions && !model.initial && !model.levelReport) {
		// 3体の推定幅。個体別Lvや、表示が複数回に分かれるかは特定しない。
		return { ...model, automaticInterval: [2800, 3200], label: "同名技3体の推定幅・未実測",
			commonHit: { source: model.source, otherSource: "https://ro-eagle.hatenablog.com/entry/2026/11/17/191205",
				note: "ワイト・ビジョウ・ブルーアリエスの推定幅を1回の総倍率に仮定。深海の魔女には3000%・5表示の報告もあります。公式欄外の堕落した天使ウミウシにはこの幅に合わない報告があります。個体別の威力や分割数は未確定で、倍率を上書きできます。" } };
	}
	if (commonStatusStrikes.has(skill) && model.kind === "ranged" && !model.proposals?.length && model.source) {
		// Lv1を個体に設定せず、全Lv共通の威力だけを既存の表から取り出す。
		const { rate, otherSource, note } = withReportedLevel(model, skill, { level: 1, database: true }).levelReport;
		return { ...model, label: "共通初撃の仮定・未実測", commonHit: {
			rate, source: otherSource, otherSource: model.source, note: "この個体の使用Lv・倍率は未確認です。" + note,
		} };
	}
	if (skill === "石投げ" && model.kind === "stone") {
		return { ...model, label: "石投げ・共通固定値の仮定", commonHit: {
			fixedDamage: 50, source: "https://ro-blog.livedoor.biz/archives/4675584.html",
			otherSource: "https://ragnaplace.com/ja/ro/jp/skill/152/152",
			note: "公式のアルヒ紹介で防御力無視・固定50。使用名が同じ個体にこの値を仮定します。この個体の実測値・装備での軽減は未確認です。スタン・暗闇は含みません。",
		} };
	}
	if (skill === "ブラッドドレイン" && model.armorOnBase && model.kind === "ranged") {
		return { ...model, label: "闇属性・共通倍率の推定", commonHit: {
			rate: 100, source: model.source, otherSource: "https://ragnaplace.com/ja/ro/jp/skill/199/199",
			note: "通常攻撃との比較と日本版の掲載倍率が一致。同じ技を使う他の個体への適用は仮定です。",
		} };
	}
	if (model.kind === "spell" && model.variableHits && ["ダークストライク", "ダークサンダー"].includes(skill)) {
		const report = withReportedLevel(model, skill, { level: 1 }).levelReport;
		return { ...model, label: "掲載倍率・1発参考", singleHit: {
			rate: report.rate, source: report.otherSource,
			note: "使用Lv・命中数は不明です。掲載倍率を1発分と仮定して比較できます。",
		} };
	}
	if (skill === "ソウルストライク" && model.playerReference && model.proposals[0]?.rate === 100) {
		return { ...model, label: "同名技・1発参考", singleHit: {
			rate: 100, note: "通常対象の1発分。不死鎧への追加倍率と命中数はLvごとに異なります。",
		} };
	}
	const proposal = model.proposals?.length === 1 && model.proposals[0];
	const rate = proposal?.rate;
	if (!rate || model.initial || model.levelReport || !model.conditional) return model;
	if (skill === "エナジードレイン" && rate === 200 && model.kind === "spell" && model.element === ELM_ID_DARK) {
		return { ...model, label: "共通Lv1の仮定・未実測", commonHit: {
			rate, source: proposal.source, otherSource: "https://ro-eagle.hatenablog.com/entry/2026/08/23/185424",
			note: "日本版の掲載表は闇魔法200%・1発のみ。確認できた行動はすべてLv1で、幻影のファラオの被弾範囲にも入る値です。この個体での威力・回復量は未確認です。",
		} };
	}
	const fixed = singleLevelAttacks.get(skill);
	if (fixed && model.playerReference && fixed.kind === model.kind && fixed.rate === rate) {
		return { ...model, label: "共通Lv1の仮定・未実測", commonHit: {
			rate, source: "https://rotool.gungho.jp/skill/" + fixed.ref,
			otherSource: skill === "チャージアロー" ? "https://siarodiary.blog.fc2.com/blog-entry-844.html"
				: "https://ragnaplace.com/en/ro/jp/skill/" + fixed.id + "/" + fixed.id,
			note: fixed.note + "公式の同名技と掲載行動のLv1を参考にした1発です。この個体の使用Lvと威力は未確認です。",
		} };
	}
	if (singlePhysical.has(skill) && model.playerReference) {
		return { ...model, label: "同名技・1発参考", singleHit: {
			rate, source: model.source, note: "同名のプレイヤー技の1発分。敵が使う場合の倍率や追加効果は未確認です。",
		} };
	}
	if (commonHits.get(skill) === rate && proposal.source) {
		if (skill === "ガイデッドアタック") {
			if (model.kind !== "ranged") return model;
			return { ...model, label: "単体攻撃を仮定・未実測", commonHit: {
				rate, source: proposal.source, otherSource: "https://ragnaplace.com/en/ro/jp/skill/172/172",
				note: "旧資料の無属性1発と掲載表Lv1～10の100%を仮定。攻撃を伴う場合のみ。命中強化は別効果です。個体の使用Lv・距離は未確認です。",
			} };
		}
		const otherSource = skill === "致命的な傷" ? undefined : "https://w.atwiki.jp/cardinalred/pages/144.html";
		return { ...model, commonHit: { rate, source: proposal.source, otherSource }, label: "旧資料・初撃の推定" };
	}
	if (singleSpells.has(skill) && model.playerReference && model.variableHits && !model.hits) {
		return { ...model, singleHit: { rate }, label: "同名技・1発参考" };
	}
	return model;
}

function matchesTrapDex(id, skill, row) {
	if (skill !== "ランドマイン" && skill !== "クレイモアトラップ") return true;
	return Number.isInteger(row.dex) && row.dex === MonsterObjNew[id][MONSTER_DATA_INDEX_DEX];
}

// 他個体の距離別試算は、元の3距離と独立した近接例2件を全て再現できる場合だけ。
// 個体の使用Lvは推定しない。ストーリー版とは条件が異なる通常ミグエルも除く。
function distanceEstimate(model, catalog, skill) {
	if (catalog.key === "MD_MIGUEL" || model.kind !== "melee" || model.element !== ELM_ID_FIRE ||
		!model.chooseRange || model.proposals.length || model.hits || model.divisions) return null;
	const samples = [1229, 1571, 1663].map(id => reportedSkillModel(id, getMonsterSkillCatalog(id), skill));
	const [plaga, arena, queen] = samples;
	if (arena?.initial?.rate !== 1000 || queen?.initial?.rate !== 1000 || plaga?.initial?.results.length !== 3 ||
		!plaga.initial.results.every((c, i) => c.rate === [1000, 750, 500][i] && c.ranged === (i === 2))) return null;
	return {
		...model, label: "距離別の仮定・この敵では未実測", proposals: plaga.proposals, distanceEstimate: true,
		commonHit: {
			source: plaga.initial.sample.source, otherSource: arena.initial.sample.source,
			cases: plaga.initial.results.map(({ rate, ranged }) => ({ rate, ranged })),
			note: "プラガの距離別3条件を仮定。1セル以内1000%は真夜中のイフォドスとパースタクイーンの報告にも整合。この敵の使用Lv・距離別の威力は不明です。倍率を空欄にすると射程に合う候補を比較します。",
		},
	};
}

export function monsterSkillModel(id, catalog, skill) {
	const model = reportedSkillModel(id, catalog, skill);
	// 幻影80階で報告された10発。通常個体・星座の塔とは別。公式掲載に変わったら再確認。
	if (id === 1716 && skill === "アシッドデモンストレーション" && model?.report && !model.hold && !model.initial &&
		catalog.dashAlias && catalog.key === "JP_MAZEMOB_124" && !catalog.skills.includes(skill)) {
		return physicalReference(model, skill, registeredStats(id), id, catalog.key) ?? model;
	}
	if (model?.kind === "selfDestruct" && catalog.status === "名前・能力値一致" && catalog.skills.includes(skill)) {
		const row = explosionTriggers[catalog.key];
		if (row?.id === id && row.hp === registeredStats(id).hp && Number.isInteger(row.below) && row.below > 0 && row.below < 100) {
			// 「未満」なのでちょうど閾値になる整数は除外。実測や初期値として扱わない。
			const limit = Math.ceil(row.hp * row.below / 100) - 1;
			if (limit > 0) {
				const source = ragnaPlaceUrl(row.gameId);
				return { ...model, trigger: { limit, below: row.below, source },
					damageCases: [1, limit].map(enemyHp => ({ options: { enemyHp } })),
					label: "掲載条件内の自爆・残HP1～" + limit.toLocaleString("ja-JP"),
					commonHit: { source, note: "攻撃中に敵HPが" + row.below + "%未満になる条件での比較。実際の発動時HPは未確認です。" } };
			}
		}
	}
	// 敵自身のRes・MResの差はこの初撃の式に影響しない。使用Lvの推定には使わない。
	if (model && catalog.status === "能力値に差あり" && catalog.defenseOnly && catalog.physicalStats &&
		(commonHits.has(skill) || commonStatusStrikes.has(skill)) && catalog.skills.includes(skill) && !measured.has(catalog.key + "/" + skill) &&
		!model.report && !model.hold && !model.hitReport) return fallbackHit(model, skill);
	if (!model) return model;
	if (!canUseDatabase(model, catalog, skill)) {
		// 反射は敵の防御で変わる与ダメージに依存する。掲載Lvや実測をこの経路で採用しない。
		if (catalog.status !== "能力値に差あり" || !catalog.defenseOnly || !catalog.incomingStats ||
			["reflect", "maxPain"].includes(model.kind) || !canCompare(model, catalog, skill) ||
			databaseLevels[catalog.key]?.skills[skill] || reviewLevels[catalog.key]?.skills[skill] ||
			withheldLevels[catalog.key]?.skills.includes(skill)) return model;
		// 将軍デヒョン終盤の約5万は通常のLv表では説明できず、他個体からも移さない。
		if (catalog.key === "AB_DAEHYON" && skill === "グラウンドアタック") return model;
		// 共通初撃はこの上の physicalStats 判定（防御属性Lvも一致）を維持する。
		if (commonHits.has(skill) || commonStatusStrikes.has(skill)) return model;
		const live = getMonsterSkillCatalog(id);
		if (!live?.incomingStats || live.key !== catalog.key || !live.skills.includes(skill)) return model;
		const estimate = unlistedEstimate(id, catalog, skill, model);
		return automaticGroup(calculationGroup(estimate)) && !estimate.levelReport && !estimate.initial
			? { ...estimate, incomingEstimate: true } : model;
	}
	const mob = databaseLevels[catalog.key];
	const entry = mob?.skills?.[skill];
	return entry ? applyDatabase(id, catalog, skill, model, mob, entry) : unlistedEstimate(id, catalog, skill, model);
}

function unlistedEstimate(id, catalog, skill, model) {
	if (skill === "Mイグニッションブレイク") return distanceEstimate(model, catalog, skill) ?? model;
	const review = reviewLevels[catalog.key]?.skills[skill];
	// 自動採用・手動比較の双方から外れた掲載Lvも保護する。頭領タコのLv10とLv11など。
	const withheld = withheldLevels[catalog.key]?.skills.includes(skill);
	if (withheld && (skill === "ソウルブレイカー" || skill === "ブランディッシュスピア")) return model;
	if (model.kind === "spell" && (review || withheld) && skill === "ファイアーボルト") return fallbackHit(model, skill);
	if (!review) {
		if (!withheld) {
			if (model.kind === "cloud" && skill === "Mクラウドキル" && registeredStats(id).matk > 0) {
				const measuredCloud = cloudComparison(id, catalog, reportedSkillModel);
				if (measuredCloud.rateCases) return { ...measuredCloud, originalCloud: true };
			}
			if (skill === "ファイアーウォール" && registeredStats(id).matk > 0) {
				const wall = fireWallEstimate(model);
				if (wall) return wall;
			}
			if (model.kind === "poisonTicks" && skill === "ベナムダスト") {
				return { ...model, poisonLoss: true, label: "装備の毒状態耐性を反映・通常毒成立後の初回（旧資料）" };
			}
			if (model.kind === "petrification") {
				return { ...model, stoneLoss: true, label: "装備耐性を反映・石化成立後1～3回の合計",
					damageCases: [1, 2, 3].map(ticks => ({ options: { ticks } })) };
			}
			const stats = registeredStats(id);
			const comparison = physicalReference(model, skill, stats, id, catalog.key)
				?? referenceEstimate(model, skill, reportedSkillModel, stats)
				?? damageComparison(id, catalog, skill, model, reportedSkillModel)
				?? additionalEstimate(id, model, skill, reportedSkillModel, listedModel, registeredStats);
			if (comparison) return comparison;
			if (model.kind === "element" && registeredStats(id).atk > 0) {
				const listed = listedElementEstimate(id, model, skill, reportedSkillModel, listedModel);
				if (listed) return listed;
			}
			if (skill === "ファイアストーム" && model.kind === "spell" && model.variableHits &&
				model.proposals.length === 1 && model.proposals[0].rate === 300 && registeredStats(id).matk > 0) {
				return { ...model, label: "火魔法の直撃1・3・5発を仮定・未実測", retainLimit: true, hitRange: [1, 5], hitChoices: [1, 3, 5],
					commonHit: { rate: model.proposals[0].rate, source: model.proposals[0].source, otherSource: model.source,
						note: "直撃1発300%の仮定。獄炎呪による継続ダメージと耐性低下は別です。" } };
			}
			const table = skill === "ダーククロス" ? darkCrossEstimate(model) : levelTableEstimate(model, skill, stats.level);
			if (table) {
				if ((model.kind === "spell" || stats.atk > 0) && (!["spell", "combined"].includes(model.kind) || stats.matk > 0)) return table;
			}
		}
		const special = specialEstimate(id, model, skill, reportedSkillModel, registeredStats);
		if (special) return special;
		if (model.kind === "spell" && !withheld && registeredStats(id).matk > 0) {
			const estimated = spellEstimate(id, model, skill, reportedSkillModel);
			if (estimated) return estimated;
		} else if (model.kind !== "spell" && registeredStats(id).atk > 0) {
			if (model.kind === "element") return elementEstimate(id, model, skill, reportedSkillModel) ?? model;
			if (skill === "ソウルブレイカー" && !registeredStats(id).matk) return model;
			const estimated = physicalEstimate(id, model, skill, reportedSkillModel);
			if (estimated) return estimated;
		}
	}
	// 1発の実効倍率を計算できない個体には発数の仮定を適用しない。
	const repeated = registeredStats(id).matk > 0 && repeatedSpellModel(model, skill, catalog.key);
	return repeated || fallbackHit(model, skill);
}

// 参照先も個体別の実測・保留と登録値の検査を通す。他個体からの再推定はしない。
function listedModel(id, skill) {
	const catalog = getMonsterSkillCatalog(id);
	const mob = databaseLevels[catalog?.key];
	const entry = mob?.skills?.[skill];
	if (!entry) return null;
	const model = reportedSkillModel(id, catalog, skill);
	if (!canUseDatabase(model, catalog, skill)) return null;
	const result = applyDatabase(id, catalog, skill, model, mob, entry);
	return result.levelReport?.database ? result : null;
}

function applyDatabase(id, catalog, skill, model, mob, entry) {
	if (mob.id !== id || !matchesTrapDex(id, skill, entry)) return model;
	const stats = registeredStats(id);
	if (Object.keys(stats).some(name => mob.stats[name] !== stats[name])) return model;
	const apply = row => withReportedLevel(model, skill, {
		level: row.level, source: ragnaPlaceUrl(mob.gameId), database: true,
		...(skill === "パルスストライク" && /^(?:G_|B_)?(?:ALPHOCCIO|TRENTINI)$/.test(catalog.key)
			? { otherSource: "https://ro338.blog.jp/archives/17847885.html" } : {}),
		...(skill === "グランドクロス" && ["RANDEL", "B_RANDEL"].includes(catalog.key)
			? { otherSource: "https://siarodiary.blog.fc2.com/blog-entry-701.html" } : {}),
		note: row.condition + " この個体の被ダメージは未実測です。",
	}, stats.level);
	const attack = apply(entry);
	if (entry.others) {
		const variants = [attack, ...entry.others.map(apply)];
		return variants.every(v => v.levelReport) ? { ...attack, variants, label: "掲載Lvの候補を比較・未実測" } : model;
	}
	if (!entry.chasing) return attack;
	const chasing = apply(entry.chasing);
	return attack.levelReport && chasing.levelReport ? { ...attack, chasing } : model;
}

// 公式にない行動のある個体。通常の一覧や自動試算の分類には渡さず、選択した技だけ検査する。
export function reviewSkillModel(id, catalog, skill) {
	const record = reviewLevels[catalog?.key];
	const row = record?.skills[skill];
	if (!row || record.id !== id || !record.extraCount || databaseLevels[catalog.key]?.skills[skill]) return null;
	if (!matchesTrapDex(id, skill, row)) return null;
	const stats = registeredStats(id);
	if (Object.keys(stats).some(name => record.stats[name] !== stats[name])) return null;
	const model = reportedSkillModel(id, catalog, skill);
	if (!canUseDatabase(model, catalog, skill)) return null;
	const result = withReportedLevel(model, skill, {
		level: row.level, database: true, preview: true, source: ragnaPlaceUrl(record.gameId),
		note: "公式使用欄にない行動が掲載表に" + record.extraCount + "種類あります。この個体の使用Lvは未確認です。" + row.condition,
	}, stats.level);
	return result.levelReport?.preview ? result : null;
}

export function calculationGroup(model) {
	if (model?.levelReport?.preview) return "manual";
	if (!model) return "unknown";
	if (model.statusPercent || model.kind === "afterEffect") return "status";
	if (model.armorReport) return "armor";
	if (model.gravityReport) return "gravity";
	if (model.stoneLoss || model.poisonLoss || model.vitEstimate) return "common";
	if (model.hitRange) return "multi";
	if (model.commonHit) return "common";
	if (model.singleHit) return "single";
	if (model.levelReport?.database) return "database";
	if (model.levelReport) return "levels";
	if (model.comparison?.conditional || model.comparison && model.automaticInterval) return "compared";
	if (model.initial?.sample.spirit) return "spirit";
	if (model.initial) return model.kind === "corrupt" ? "armor" : "player";
	if (model.kind === "maxPain" || model.kind === "coma" || model.reflection != null) return "preset";
	if (model.conditional || model.manualRate || model.manualFixed || ["earthquake", "reflect", "pressure", "stone"].includes(model.kind)) return "manual";
	return "preset";
}

// 使用Lv不明で命中数・距離・他個体の倍率を幅で示す場合は、調査対象にも残す。
export function isRangeEstimate(model) {
	return !!(model?.hitRange || model?.distanceEstimate || model?.rateCases || model?.damageCases);
}

export function automaticGroup(group) {
	return ["preset", "player", "compared", "levels", "database", "gravity", "common", "multi"].includes(group);
}
