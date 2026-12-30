import assert from "node:assert/strict";
import { test } from "node:test";
import { getMonsterSkillCatalog } from "../../engine/monster/monster-skill.dat.js";
import { registeredStats, monsterSkillModel, isRangeEstimate, measurementInterval } from "../../engine/battle/monster-skill-defaults.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";

const model = (id, skill) => monsterSkillModel(id, getMonsterSkillCatalog(id), skill);
const defense = { armorRate: 100, hard: 300, soft: 158, resist: {} };

test("星座30階は通常個体のLv5を転記せず、現在HPから30・50・60%を比較", () => {
    const name = "ダークブレス", m = model(1860, name);
    assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport);
    assert.equal(model(101, name).levelReport.level, 5);
    const plan = summaryPlan(name, m);
    assert.deepEqual(plan.cases, [{ level: 3 }, { level: 5 }, { level: 6 }]);
    assert.deepEqual(summaryDamage(plan, m, {}, defense, 333, false), [99, 199]);
    assert.deepEqual(summaryDamage(plan, m, {}, { ...defense, armorRate: 0 }, 333, true), [0, 0]);
    assert.deepEqual(summaryDamage(plan, m, {}, defense, 1, false), [0, 0]);
});

test("毒沼は実測4条件の再現を確認し、未採用の測定と精霊の報告を保護", () => {
    const name = "ベナムフォグ", m = model(2291, name);
    assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport);
    const plan = summaryPlan(name, m);
    assert.deepEqual(plan.cases, [{ rate: 200 }, { rate: 500 }]);
    const damage = d => summaryDamage(plan, m, registeredStats(2291), { ...defense, ...d }, 120000, false);
    assert.deepEqual(damage({ resist: { category: 90, element: 95 } }), [99542, 249542]);
    assert.deepEqual(damage({ armorRate: 0 }), [0, 0]);
    assert.deepEqual(damage({ energyRate: 30 }), [69679, 174679]);
    assert.equal(model(1747, name).rateCases, undefined);
    assert.equal(model(1740, name).initial.sample.spirit, true);
    assert.equal(model(1567, name).initial.rate, 500);
});

test("他個体の闇GXは1～3発。幻影75階は同じ敵の3発の報告を優先", () => {
    const name = "グランドダークネス", m = model(2063, name);
    assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport);
    const plan = summaryPlan(name, m);
    assert.deepEqual(plan.cases, [{ rate: 500, hits: 1 }, { rate: 500, hits: 3 }]);
    assert.deepEqual(summaryDamage(plan, m, registeredStats(2063), defense, 100000, false), [7199, 29097]);
    assert.equal(model(1321, name).commonHit, undefined);
    const bear = model(1688, name);
    assert.equal(bear.hits, 3);
    assert.deepEqual(bear.initial.interval, [388, 595]);
    assert.deepEqual(bear.initial.levels, [8, 10]);
    assert.deepEqual(bear.automaticInterval, [420, 500]);
    const sample = bear.initial.sample;
    const obs = { ...sample.observations[0], defense: { ...sample.observations[0].defense, energyRate: 30 } };
    assert.deepEqual(measurementInterval(bear, registeredStats(1688), sample, { observations: [obs] }), [548, 841]);
    assert.deepEqual(equippedSkillHit(bear.kind, registeredStats(1688), { ...obs.defense, armorRate: 100 }, { rate: 500 }), [29188, 45535]);
});
