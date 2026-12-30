import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";

// 比較元は個体別の実測を再検査したもの。二次的な推定や旧霧込みの記録は参照しない。
// EQは軽減前の3発合計倍率、オーラは1回の固定値。両者を1発の倍率として扱わない。
const tower = [1856, 1866];
const quake = [...tower, 1579, 1598, 1607, 1688, 1694, 1701, 1880];
const aura = [1575, 1914, 1915, 1736, 1825, 1929, 2410];
const cache = new Map();

function collect(ids, skill, model, reportedSkillModel) {
	if (cache.has(ids)) return cache.get(ids);
	const rows = new Map();
	for (const id of ids) {
		const catalog = getMonsterSkillCatalog(id);
		if (catalog?.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) continue;
		const ref = reportedSkillModel(id, catalog, skill);
		if (ref?.kind !== model.kind || ref.element !== model.element || ref.report || ref.hold) continue;
		const initial = ref.initial;
		const sample = initial?.sample;
		const official = id === 2410 && ref.label === "公式告知" && ref.fixedDamage;
		if (!official && (!sample?.source || sample.spirit || sample.historical || sample.reportOnly ||
			sample.observations?.some(row => row.historicalFog))) continue;
		const source = official ? ref.source : sample.source;
		const values = ids === aura ? [official || initial.fixedDamage] : initial.quakeTotals;
		if (!source || !values?.length || initial?.quakeRange) continue;
		for (const value of new Set(values)) {
			if (!Number.isSafeInteger(value) || value <= 0) continue;
			if (!rows.has(value)) rows.set(value, []);
			rows.get(value).push({ id, name: catalog.name, source, official: !!official });
		}
	}
	const sorted = [...rows].sort(([a], [b]) => a - b);
	const cases = sorted.map(([value, reports]) => ({
		options: ids === aura ? { fixedDamage: value } : { quakeTotals: [value] }, reports,
	}));
	// 参照先の改訂で上側の候補だけ消えても、狭い範囲をそのまま出さない。
	const complete = cases.length >= 2 && ids.every(id => cases.some(c => c.reports.some(r => r.id === id)));
	cache.set(ids, complete ? cases : null);
	return cache.get(ids);
}

export function damageComparison(id, catalog, skill, model, reportedSkillModel) {
	const isAura = skill === "キリングオーラ" && model.kind === "fixed" && model.manualFixed;
	const isQuake = skill === "アースクエイク" && model.kind === "earthquake";
	if ((!isAura && !isQuake) || model.initial || model.levelReport || model.report || model.hold) return null;
	// チャレンジは緩和前のインフェルノがベース。固定値増加の4体と、
	// 緩和前100万だった天使4体には現在のインフェルノ40万を比較の上端として出さない。
	if (isAura && /^MD_S_H_CP_(?:BOOK_OF_DEATH|CROW_BARON|ELDEST|VOID_MIMIC|RETRIBUTION|OBSERVATION|SOLACE|SHELTER)$/.test(catalog.key)) return null;
	const ids = isAura ? aura : catalog.key?.startsWith("MD_T_") ? tower : quake;
	if (ids.includes(id)) return null;
	const damageCases = collect(ids, skill, model, reportedSkillModel);
	if (!damageCases) return null;
	const note = isAura
		? "他個体の軽減前の固定値を1回ずつ比較します。念鎧とECを反映します。固定値を入力すると指定値だけで計算します。"
		: "他個体の被弾から逆算した3発合計の倍率を、この敵の攻撃力で試算します。分散人数と念鎧・ECを反映します。仮のLvを選ぶと手動で比較できます。";
	return { ...model, damageCases, label: (isAura ? "他個体の固定値" : ids === tower ? "星座の塔のEQ" : "他個体のEQ") + "で比較・この敵は未実測",
		commonHit: { source: damageCases[0].reports[0].source,
			note: note + " この敵の実際の威力は比較範囲を外れる場合があります。" } };
}
