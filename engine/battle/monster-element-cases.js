// 同じ属性攻撃・ブレスを受けた個体の候補を並べる。対象の使用Lvとは区別する。
// 計算機IDは出典を選ぶためだけに使い、倍率とURLは再検査済みの報告から取得する。
import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";

const references = new Map([
	["グラウンドアタック", [844, 1340, 1606, 1709]],
	["ポイズンアタック", [267, 57, 1330]],
	["ホーリーアタック", [481, 1330, 1673]],
	["ウォーターアタック", [212, 225, 604, 2127]],
	["ファイアーアタック", [1189, 1340]],
	["ダークネスアタック", [1567, 2127]],
	["ウィンドアタック", [156, 1642, 1711, 2127]],
	["ファイアーブレス", [411, 468, 546, 587, 1598, 1652, 1663]],
	["ダークネスブレス", [479, 849]],
	["アシッドブレス", [1037, 1663, 1715]],
	["アイスブレス", [589, 1702, 1711]],
	["サンダーブレス", [872, 1702]],
]);

const cache = new Map();

// reportedSkillModel は個別報告のみ。自動試算で生まれた仮定を次の根拠に使わない。
function examples(skill, element, reportedSkillModel) {
	const key = skill + "/" + element;
	if (cache.has(key)) return cache.get(key);
	const entries = [];
	for (const id of references.get(skill)) {
		const catalog = getMonsterSkillCatalog(id);
		if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) continue;
		const row = reportedSkillModel(id, catalog, skill);
		if (row?.kind !== "element" || row.element !== element || row.hold || row.report ||
			row.initial?.sample.spirit || row.levelReport?.database || row.levelReport?.preview) continue;
		const { initial, levelReport } = row;
		const source = initial?.sample.source ?? levelReport?.source ?? row.source;
		if (!source) continue;
		let rates;
		if (initial?.levels) {
			const [min, max] = initial.levels;
			rates = Array.from({ length: max - min + 1 }, (_, i) => (min + i) * row.perLevel);
		} else if (initial) rates = [initial.rate];
		else if (levelReport) rates = [levelReport.lower?.rate, levelReport.rate];
		else if (row.key === catalog.key && row.skill === skill) rates = row.rates;
		for (const rate of rates ?? []) {
			if (Number.isInteger(rate) && rate > 0 && rate % 100 === 0) {
				const basis = initial?.sample.conditional ? "条件付き" : initial?.sample.historical ? "旧実測"
					: levelReport ? "攻略報告" : "被弾報告";
				entries.push({ id, name: catalog.name, rate, source, basis });
			}
		}
	}
	cache.set(key, entries);
	return entries;
}

export function elementEstimate(id, model, skill, reportedSkillModel) {
	// 攻略記事と日本版の行動表の使用Lvが衝突している2組は比較を保留。
	if ((id === 546 && skill === "ダークネスブレス") || (id === 479 && skill === "ダークネスアタック")) return null;
	if (!references.has(skill) || references.get(skill).includes(id) || model.kind !== "element" ||
		model.perLevel !== 100 || model.baseRate || model.initial || model.levelReport || model.report ||
		model.variableHits || model.hits || model.hold || model.proposals?.length || !model.conditional) return null;
	const entries = examples(skill, model.element, reportedSkillModel);
	const rates = [...new Set(entries.map(x => x.rate))].sort((a, b) => a - b);
	if (rates.length < 2 || new Set(entries.map(x => x.id)).size < 2 || rates.at(-1) > model.maxLevel * 100) return null;
	const levels = rates.map(rate => rate / 100).join("・");
	return {
		...model, label: "他個体の仮Lv" + levels + "・この敵は未実測",
		rateCases: rates.map(rate => ({ rate, reports: entries.filter(x => x.rate === rate) })),
		commonHit: {
			source: model.source,
			note: "同名技の被弾・攻略報告から選んだ倍率で1発ずつ比較します。間のLvは補間しません。この敵の実際の威力は表示範囲を外れる場合があります。",
		},
	};
}

// 同名の被弾資料が少ない属性攻撃。個体の実測や掲載Lvを流用せず、
// 掲載行動のあるLvだけを他個体の比較条件にする。攻略報告は区別する。
const listedElements = new Map([
	["テレキネシスアタック", { ids: [348, 421, 27, 34, 764, 765, 463], report: 1693 }],
	["アンデッドアタック", { ids: [28, 51, 1, 171, 22, 42, 691, 1004, 1158, 1170, 680] }],
]);
const listedCache = new WeakMap();

export function listedElementEstimate(id, model, skill, reportedSkillModel, listedModel) {
	const refs = listedElements.get(skill);
	if (!refs || refs.ids.includes(id) || refs.report === id || model.kind !== "element" || model.perLevel !== 100 ||
		model.baseRate || model.maxLevel !== 11 || model.hits || model.initial || model.levelReport || model.proposals.length) return null;
	if (!listedCache.has(listedModel)) listedCache.set(listedModel, new Map());
	const entries = listedCache.get(listedModel);
	const key = skill + "/" + model.element;
	if (!entries.has(key)) {
		const groups = new Map();
		for (const ref of refs.ids.concat(refs.report ?? [])) {
			const catalog = getMonsterSkillCatalog(ref);
			if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) continue;
			const report = ref === refs.report;
			const other = report ? reportedSkillModel(ref, catalog, skill) : listedModel(ref, skill);
			const lv = other?.levelReport;
			if (!lv?.source || !!lv.database === report || lv.preview || other.hold || other.variants || other.report ||
				other.element !== model.element || other.kind !== model.kind || !Number.isInteger(lv.level) ||
				lv.level < 1 || lv.level > model.maxLevel || lv.rate !== lv.level * model.perLevel) continue;
			const rows = groups.get(lv.rate) ?? [];
			rows.push({ id: ref, name: catalog.name, source: lv.source, rate: lv.rate,
				basis: (report ? "攻略記事の推定Lv" : "DB掲載Lv") + lv.level });
			groups.set(lv.rate, rows);
		}
		entries.set(key, [...groups].sort(([a], [b]) => a - b).map(([rate, reports]) => ({ rate, reports })));
	}
	const rateCases = entries.get(key);
	if (rateCases.length < 2) return null;
	return { ...model, rateCases, listedElements: true, label: "別個体の掲載Lv等で比較・未実測",
		commonHit: { source: model.source,
			note: "同名の属性攻撃を使う他個体の掲載Lv・推定Lvから、Lv×100%を仮定。連続した範囲ではありません。実際の威力が候補を外れる場合があります。" } };
}
