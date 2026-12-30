import { getMonsterSkillCatalog } from "../monster/monster-skill.dat.js";
import { equippedSkillHit } from "./monster-skill-damage.js";

// 個体の実測・使用Lv・保留候補がないときだけ呼ぶ。参照元からは他個体の仮定を含まない
// reportedSkillModel を取得する。精霊の測定や掲載Lvをプレイヤーの実測に混ぜない。
export function specialEstimate(id, model, skill, reportedSkillModel, stats) {
	if (!["darkBreath", "venom", "grandCross"].includes(model.kind)) return null;
	function reference(other) {
		const catalog = getMonsterSkillCatalog(other);
		if (other === id || catalog.status !== "名前・能力値一致" || !catalog.skills.includes(skill)) return null;
		const row = reportedSkillModel(other, catalog, skill);
		if (row?.kind !== model.kind || row.element !== model.element || row.hold || row.report ||
			row.levelReport?.database || row.levelReport?.preview || row.initial?.sample.spirit) return null;
		return row;
	}

	if (model.kind === "darkBreath") {
		const cases = [];
		for (const other of [1694, 1652, 1688, 1693]) {
			const report = reference(other)?.levelReport;
			if (!report?.special || !report.source || !Number.isInteger(report.level) || report.level < 1 || report.level > 6) continue;
			const rate = report.level * 10;
			const row = cases.find(c => c.rate === rate) ?? { rate, level: report.level, reports: [] };
			if (!row.reports.length) cases.push(row);
			row.reports.push({ id: other, name: getMonsterSkillCatalog(other).name, source: report.source, basis: "現在HPの割合" });
		}
		if (cases.length < 2) return null;
		return { ...model, rateCases: cases, maxLevel: Math.max(model.maxLevel, ...cases.map(c => c.level)),
			label: "他個体の現在HP割合・この敵は未実測", commonHit: {
				note: "初期はHP満タン。被弾直前のHPを指定できます。表示上の9999は被害量ではありません。闇鎧・不死鎧で無効と仮定します。",
			} };
	}

	if (model.kind === "venom") {
		// パトロールⅡ型では旧測定条件でも54の差が残る。別の倍率で埋めない。
		if (id === 1747 || !model.manualRate || !(stats(id).atk > 0)) return null;
		const cases = [];
		// 2022年のプレイヤー測定。除算DEF、減算DEF、1回の実測値。
		for (const [other, measurements] of [
			[880, [[0, 156, 6406], [0, 159, 6403], [300, 158, 6104]]],
			[1366, [[0, 156, 157869]]],
		]) {
			const row = reference(other);
			if (!row?.source || row.rates?.length !== 1) return null;
			const rate = row.rates[0];
			const mob = stats(other);
			if (!measurements.every(([hard, soft, value]) => equippedSkillHit("venom", mob,
				{ hard, soft, armorRate: 100, resist: {} }, { rate }).every(n => n === value))) return null;
			cases.push({ rate, reports: [{ id: other, name: getMonsterSkillCatalog(other).name, source: row.source, basis: "旧実測" }] });
		}
		return { ...model, conditional: true, proposals: [], rateCases: cases,
			label: "他個体の毒沼1回分・この敵は未実測", commonHit: {
				source: cases[0].reports[0].source,
				note: "2体の被弾値を再現する倍率で比較します。設置中の総量ではありません。別の敵では上位精霊への測定で1000%相当の例もあり、表示の最大値は上限ではありません。",
				otherSource: "https://siarodiary.blog.fc2.com/blog-entry-930.html",
			} };
	}

	// レッドペッパーカッパには8万～9万の概数があるが、1発か合計かが不明。
	// https://ro-eagle.hatenablog.com/entry/2023/03/17/150752
	if (id === 1321 || model.hits !== 3 || !model.variableHits || !(stats(id).matk > 0)) return null;
	const measuredId = skill === "グランドダークネス" ? 1013 : 612;
	const measured = reference(measuredId)?.initial;
	const guide = reference(479)?.levelReport;
	if (!measured?.sample.source || !guide?.source || measured.level !== guide.level ||
		measured.rate !== guide.rate || measured.rate !== model.baseRate + model.perLevel * guide.level) return null;
	return { ...model, hitRange: [1, 3], label: "他個体の" + measured.rate + "%・1～3発を仮定", commonHit: {
		rate: measured.rate, source: measured.sample.source, otherSource: guide.source,
		note: getMonsterSkillCatalog(measuredId).name + "の被弾報告と堕ちた大神官ヒバムの攻略資料が一致する1発分を仮定。この敵の倍率と命中数は未確認です。",
	} };
}
