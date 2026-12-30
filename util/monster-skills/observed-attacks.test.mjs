import assert from "node:assert/strict";
import { test } from "node:test";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { calculationGroup, monsterSkillModel, registeredStats, isRangeEstimate, reportedSkillModel, measurementInterval } from "../../engine/battle/monster-skill-defaults.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { defenseRule, equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { cloudComparison } from "../../engine/battle/monster-rate-cases.js";
import { findBosses } from "../../engine/battle/monster-boss-search.js";

const get = (id, skill) => monsterSkillModel(id, catalog(id), skill);
const psychic = "Mサイキックウェーブ", ray = "Mレイオブジェネシス", breaker = "ソウルブレイカー";
const spell = "Mクラウドキル";

test("4thモードのシーフは念鎧でクリスラ7,338。ソウルブレイカーの倍率は防御条件に依存する", () => {
    const mob = registeredStats(1827);
    assert.deepEqual(equippedSkillHit("critical", mob, { ghost: true }, {}), [7338, 7338]);
    const m = get(1827, breaker);
    assert.equal(calculationGroup(m), "player");
    assert.deepEqual(m.automaticInterval, [109, 141]);
    assert.ok(!m.rateCases && !m.initial.rate);
    const { sample } = m.initial;
    const [o] = sample.observations;
    const observations = [{ ...o, defense: { ...o.defense, hard: 0 } }];
    assert.deepEqual(measurementInterval(m, mob, sample, { observations }), [101, 128]);
    assert.deepEqual(get(1686, breaker).automaticInterval, [493, 744]);
});

test("念魔法は1発、聖魔法は7分割前の総量。命中数・分割数・参照元の防御は移さない", () => {
    assert.equal(get(1860, psychic).armorAfterMdef, true);
    assert.equal(get(1860, psychic).maxHits, 7);
    assert.equal(get(2291, ray).divisions, 7);
    assert.equal(get(1715, psychic).initial.rate, 295);
    assert.equal(get(1713, psychic).initial.rate, 5100);
    assert.equal(calculationGroup(get(1740, ray)), "spirit");
    assert.equal(get(1673, ray).rateCases, undefined);
    const expected = new Map([
        [psychic, [295, 551, 622, 757, 784, 923, 1288, 1320, 5000, 5591]],
        [ray, [2223, 3095, 10752]], [breaker, [109, 141, 493, 744]], ["ブランディッシュスピア", [180, 300]],
    ]);
    const tracking = new Set(findBosses("", "mvpRange").map(m => m.id));
    const users = new Set();
    let count = 0, priority = 0;
    for (const [id] of MonsterObjNew) {
        const { skills, key } = catalog(id);
        for (const name of skills) {
            if (!expected.has(name)) continue;
            const m = get(id, name);
            if (!m?.rateCases) continue;
            assert.ok(isRangeEstimate(m) && !m.hold && !m.report && !m.initial && !m.levelReport);
            assert.ok(!reviewLevels[key]?.skills[name] && !withheldLevels[key]?.skills.includes(name));
            const plan = summaryPlan(name, m);
            assert.equal(plan.hits, 1);
            assert.deepEqual(plan.cases.map(c => c.rate), expected.get(name));
            for (const { rate, reports } of m.rateCases) {
                for (const ref of reports) {
                    const origin = get(ref.id, name);
                    assert.ok(ref.id !== id && !origin.rateCases && !origin.initial?.sample.spirit && !origin.initial?.sample.historical);
                    assert.equal(origin.element, m.element);
                    assert.equal(origin.divisions, m.divisions);
                    assert.equal(origin.armorAfterMdef, m.armorAfterMdef);
                    if (origin.initial) {
                        const [a, b] = origin.initial.interval;
                        assert.ok(a <= rate && rate <= b);
                    } else assert.equal(origin.levelReport.rate, rate);
                }
            }
            const mob = registeredStats(id);
            const d = { armorRate: 75, mHard: 80, mSoft: 240, mres: 300, hard: 1000, soft: 140, res: 100,
                resist: { category: 65, element: 50 }, magicResist: { category: 65, element: 35 } };
            const values = expected.get(name).flatMap(rate => equippedSkillHit(m.kind, mob, d, {
                rate, rule: defenseRule(m), armorAfterMdef: m.armorAfterMdef,
            }));
            assert.deepEqual(summaryDamage(plan, m, mob, d, 100000, false), [Math.min(...values), Math.max(...values)]);
            count++;
            if (tracking.has(id)) { priority++; users.add(id); }
        }
    }
    assert.deepEqual([count, priority, users.size], [401, 18, 16]);
});

test("クラウドキルは表記Matkでプレイヤー被弾を比較。精霊由来の倍率と混ぜない", () => {
    const model = get(2529, spell);
    assert.equal(calculationGroup(model), "common");
    assert.equal(model.kind, "spell");
    assert.equal(model.originalCloud, true);
    assert.equal(model.initial, undefined);
    const trial = cloudComparison(2529, catalog(2529), reportedSkillModel);
    assert.deepEqual(trial.rateCases.map(r => r.rate), [164, 201, 203, 250, 259, 2950, 3687]);
    assert.deepEqual(trial.rateCases.map(r => r.reports[0].id), [1231, 1307, 1323, 1701, 1330, 1914, 1914]);
    assert.ok(trial.rateCases.at(-1).reports[0].source.includes("2025/10/04"));
    assert.equal(cloudComparison(2529, { ...catalog(2529), status: "能力値に差あり" }, reportedSkillModel).rateCases, undefined);
    assert.equal(cloudComparison(2529, catalog(2529), (id, ...args) =>
        id === 1914 ? null : reportedSkillModel(id, ...args)).rateCases, undefined);
    assert.equal(get(1914, spell).initial.rate, 5604);
    assert.deepEqual(get(1914, spell).automaticInterval, [2950, 3687]);
});
