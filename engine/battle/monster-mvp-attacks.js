// MVP全体を個体×攻撃で索引化する。プレイヤー報告だけの技は別集計。
export { attackExamples, examplePlan, referenceRates } from "./monster-skill-examples.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../monster/monster-skill.dat.js";
import { findBosses } from "./monster-boss-search.js";
import { attackRecord } from "./monster-attack-records.js";
import { reportedSkills } from "./monster-skill-conditions.js";
import { automaticGroup, calculationGroup, monsterSkillModel, reviewSkillModel, registeredStats } from "./monster-skill-defaults.js";
import { limitPlan, summaryPlan } from "./monster-skill-summary.js";

let index;
export function mvpAttacks() {
	if (index) return index;
	const rows = [];
	for (const { id, name: enemy } of findBosses("", "mvp")) {
		const catalog = getMonsterSkillCatalog(id);
		const level = registeredStats(id).level;
		const seen = new Set();
		for (const form of [catalog, ...getMonsterSkillVariants(id)]) {
			for (const name of [...form.skills, ...reportedSkills(form)]) {
				if (seen.has(name)) continue;
				const model = monsterSkillModel(id, form, name);
				const recorded = !model && attackRecord(form, name);
				if (!model && !recorded) continue;
				seen.add(name);
				const group = model ? calculationGroup(model) : "recorded";
				const plan = summaryPlan(name, model, level);
				const preview = model && reviewSkillModel(id, form, name);
				const trial = preview && summaryPlan(name, preview, level);
				rows.push({ id, enemy, name, model, recorded, group, plan,
					review: trial ? { model: preview, plan: trial } : null,
					form: form !== catalog ? form.name : null, key: form.key,
					reportOnly: !form.skills.includes(name), automatic: automaticGroup(group),
					limit: plan ? null : limitPlan(model) });
			}
		}
	}
	return index = rows;
}
