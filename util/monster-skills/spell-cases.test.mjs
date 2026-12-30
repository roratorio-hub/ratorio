import { test } from "node:test";
import assert from "node:assert/strict";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { calculationGroup, monsterSkillModel, registeredStats, isRangeEstimate } from "../../engine/battle/monster-skill-defaults.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { equippedSkillHit, defenseRule } from "../../engine/battle/monster-skill-damage.js";

const get = (id, skill) => monsterSkillModel(id, catalog(id), skill);
const dust = "Mダイヤモンドダスト";
const spells = new Map([
    [dust, [2847, 3000, 4341]],
    ["ウォーターボール", [208, 250, 400]],
    ["ストームガスト", [308, 489, 570]],
    ["ロードオブヴァーミリオン", [205, 240, 280, 489]],
    ["メテオストーム", [110, 125]],
]);
const defense = { armorRate: 100, mHard: 200, mres: 300, mSoft: 200, resist: { category: 65, element: 95 } };
const cast = (id, m, rate, d = defense) => equippedSkillHit("spell", registeredStats(id), d, { rule: defenseRule(m), rate });

test("ペスカは他個体のログから総倍率だけを比較。Matkと軽減は試算対象のものを使用", () => {
    const m = get(2529, dust), original = get(2012, dust);
    assert.equal(original.initial.sample.observationCount, 54);
    assert.equal(original.divisions, 5);
    assert.equal(m.comparisonDivisions, 5);
    assert.equal(m.divisions, undefined);
    assert.ok(!m.initial && !m.levelReport && !m.hits);
    const [low, high] = original.initial.interval;
    assert.deepEqual(m.rateCases.map(c => c.rate), [low, original.initial.rate, high]);
    assert.deepEqual(cast(2529, m, 3000), [21535, 40165]);
    assert.deepEqual(summaryDamage(summaryPlan(dust, m), m, registeredStats(2529), defense, 100000, false), [20426, 58208]);
    assert.equal(monsterSkillModel(2529, { ...catalog(2529), status: "能力値に差あり" }, dust).rateCases, undefined);
});

test("被弾がある敵、攻略記録と食い違う掲載Lv、対応範囲外の掲載Lvを上書きしない", () => {
    for (const [id, skill] of [[604, "ウォーターボール"], [228, "ロードオブヴァーミリオン"], [501, "メテオストーム"]]) {
        assert.ok(withheldLevels[catalog(id).key].skills.includes(skill));
        assert.ok(!get(id, skill).rateCases);
    }
    assert.equal(get(1703, "ウォーターボール").initial.rate, 208);
    assert.equal(get(1703, "ロードオブヴァーミリオン").initial.sample.hits, 4);
    assert.equal(get(1337, "ロードオブヴァーミリオン").divisions, 10);
    assert.deepEqual(get(617, "ファイアーボルト").initial.interval, [105, 131]);
    assert.deepEqual(get(2155, "ファイアーボルト").hitRange, [1, 10]);
});

test("全比較先で分割数・発数を掛けず、同じ属性の個別記録から候補を構成する", () => {
    let count = 0, bolts = 0;
    for (const [id] of MonsterObjNew) {
        const { key, skills } = catalog(id);
        for (const name of skills) {
            if (name !== "ファイアーボルト" && !spells.has(name)) continue;
            const m = get(id, name);
            if (!isRangeEstimate(m)) continue;
            assert.ok(!m.initial && !m.levelReport && !m.hold && !m.report && !m.hits);
            assert.ok(!reviewLevels[key]?.skills[name] && !withheldLevels[key]?.skills.includes(name));
            if (name === "ファイアーボルト") {
                assert.equal(calculationGroup(m), "multi");
                bolts++;
                continue;
            }
            assert.equal(calculationGroup(m), "common");
            const plan = summaryPlan(name, m);
            assert.equal(plan.hits, 1);
            assert.deepEqual(plan.cases.map(c => c.rate), spells.get(name));
            const sources = new Set();
            for (const candidate of m.rateCases) {
                for (const ref of candidate.reports) {
                    const source = get(ref.id, name);
                    sources.add(ref.id);
                    assert.ok(ref.id !== id && !source.rateCases && !source.levelReport?.database);
                    assert.equal(source.element, m.element);
                    assert.equal(source.divisions, m.divisions ?? m.comparisonDivisions);
                    assert.equal(ref.rate, candidate.rate);
                    if (source.initial) {
                        const [low, high] = source.initial.interval;
                        assert.ok(low <= ref.rate && ref.rate <= high);
                    } else assert.equal(ref.rate, source.levelReport.rate);
                }
            }
            if (name === dust) assert.deepEqual([...sources], [2012]);
            else assert.ok(sources.size >= 2);
            const apply = d => summaryDamage(plan, m, registeredStats(id), d, 100000, false);
            const values = spells.get(name).flatMap(rate => cast(id, m, rate));
            assert.deepEqual(apply(defense), [Math.min(...values), Math.max(...values)]);
            assert.deepEqual(apply({ ...defense, magicImmune: true }), [0, 0]);
            assert.deepEqual(apply({ ...defense, armorRate: 0 }), [0, 0]);
            count++;
        }
    }
    assert.deepEqual([count, bolts], [210, 67]);
});
