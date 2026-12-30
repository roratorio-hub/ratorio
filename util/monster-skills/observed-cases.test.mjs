import { test } from "node:test";
import assert from "node:assert/strict";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { monsterSkillModel, registeredStats, resolveMeasurement, isRangeEstimate } from "../../engine/battle/monster-skill-defaults.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { equippedSkillHit, defenseRule } from "../../engine/battle/monster-skill-damage.js";

const get = (id, skill) => monsterSkillModel(id, catalog(id), skill);
const comparisons = new Map([
    ["グラウンドドライブ", [2004, 5, [8934, 9500, 14085]]],
    ["レインオブメテオ", [2027, 12, [1848, 2000, 3235]]],
    ["Mダーククロー", [2031, 10, [4345, 4930, 5610]]],
    ["ライトニングジャッジメント", [2047, 10, [2739, 2840, 3118]]],
    ["マグナムブレイク", [1340, 78, [200, 240, 280, 600]]],
    ["ファイアーボール", [617, 60, [240, 280, 320, 1000]]],
    ["フロストダイバー", [617, 58, [150, 190, 500]]],
    ["シールドチャージ", [1642, 21, [160, 200]]],
]);

test("属性フードを装備した被弾を追加すると共通倍率が狭まり、装備なしだけでは属性が決まらない", () => {
    for (const [name, old] of [["グラウンドドライブ", [8934, 16590]], ["レインオブメテオ", [1848, 3431]],
        ["ライトニングジャッジメント", [2652, 3118]]]) {
        const [id, , [low, , high]] = comparisons.get(name);
        const model = get(id, name);
        assert.deepEqual(model.initial.interval, [low, high]);
        const sample = model.initial.sample;
        assert.equal(sample.inferElement, true);
        const plain = { ...sample, observations: sample.observations.slice(0, 1) };
        assert.equal(resolveMeasurement(model, registeredStats(id), plain), null);
        assert.deepEqual(resolveMeasurement(model, registeredStats(id), { ...plain, inferElement: false }).interval, old);
    }
});

test("8技の比較は個体別の報告・記録保留を上書きせず、対象の攻撃力と受け手の軽減で1回分を計算", () => {
    const counts = new Map();
    const d = { armorRate: 75, hard: 800, soft: 120, res: 80, mHard: 100, mSoft: 200, mres: 50,
        resist: { category: 40, element: 35 } };
    for (let id = 0; id < MonsterObjNew.length; id++) {
        const mob = catalog(id);
        for (const name of mob?.skills ?? []) {
            if (!comparisons.has(name)) continue;
            const m = get(id, name);
            if (!m?.rateCases) continue;
            const [origin, , rates] = comparisons.get(name);
            counts.set(name, (counts.get(name) ?? 0) + 1);
            assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport && !m.hits && !m.divisions);
            assert.ok(!reviewLevels[mob.key]?.skills[name] && !withheldLevels[mob.key]?.skills.includes(name));
            const plan = summaryPlan(name, m);
            assert.equal(plan.hits, 1);
            assert.deepEqual(plan.cases.map(c => c.rate), rates);
            const stats = registeredStats(id);
            const values = rates.flatMap(rate => equippedSkillHit(m.kind, stats, d, { rule: defenseRule(m), rate }));
            assert.deepEqual(summaryDamage(plan, m, stats, d, 100000, false), [Math.min(...values), Math.max(...values)]);
            const source = get(origin, name);
            for (const { reports, rate } of m.rateCases) {
                assert.ok(reports.every(row => row.id !== id && row.source.startsWith("https://")));
                const listed = reports.filter(row => row.id !== origin);
                if (!listed.length) {
                    assert.equal(reports[0].id, origin);
                    assert.ok(source.initial.sample.observationCount >= 9);
                    continue;
                }
                assert.equal(new Set(listed.map(row => row.id)).size, 2);
                const levels = listed.map(row => get(row.id, name).levelReport);
                assert.equal(levels[0].level, levels[1].level);
                assert.ok(levels.every(level => level.database && level.rate === rate));
                if (reports.length === 3) {
                    if (source.initial) {
                        const [low, high] = source.initial.interval;
                        assert.ok(low <= rate && rate <= high);
                    } else assert.equal(source.levelReport.level, levels[0].level);
                }
            }
        }
    }
    for (const [name, [, count]] of comparisons) assert.equal(counts.get(name), count, name);
    assert.ok(!get(1929, "ライトニングジャッジメント").rateCases);
    assert.ok(!get(1275, "マグナムブレイク").rateCases);
    assert.ok(!get(592, "フロストダイバー").rateCases);
});
