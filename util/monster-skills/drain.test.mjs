import { test } from "node:test";
import assert from "node:assert/strict";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { ELM_ID_DARK, ELM_ID_UNDEAD } from "../../engine/const/EnumElmId.js";
import { monsterSkillModel, automaticGroup, calculationGroup } from "../../engine/battle/monster-skill-defaults.js";
import { equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { summaryPlan, summaryDamage, limitPlan, skillLimits } from "../../engine/battle/monster-skill-summary.js";
import { grozaTrial } from "../../engine/battle/monster-field-skills.js";
import { bloodComparison, landBasis } from "../../engine/battle/monster-drain-panel.js";
import { attackRecord } from "../../engine/battle/monster-attack-records.js";

const name = "ワイドブラッド";
const single = { maxHp: 100001, currentHp: 20000, ticks: 1, recovery: 0, observed: 50000 };

test("ボミ2体で最大HPの2案9候補を比較。被弾前HPを超えた表示値は切り詰めない", () => {
    const cases = bloodComparison(single);
    assert.deepEqual(cases.map(c => c.damage), [10000, 20000, 30000, 40000, 50000, 60000, 70000, 80000, 90000]);
    const match = cases.find(c => c.match);
    assert.deepEqual(match.levels, ["A案 仮Lv3"]);
    assert.equal(match.remaining, 0);
    assert.equal(match.total, 50000);
    const matches = (observed, maxHp = single.maxHp) => bloodComparison({ ...single, observed, maxHp, currentHp: maxHp })
        .filter(c => c.match).flatMap(c => c.levels);
    for (const lv of [1, 2, 3, 4]) {
        assert.deepEqual(matches(lv * 20000), ["B案 仮Lv" + lv]);
        assert.deepEqual(matches(lv * 20000 - 10000), ["A案 仮Lv" + lv]);
    }
    assert.deepEqual(matches(90000), ["A案 仮Lv5", "B案 仮Lv5"]);
    assert.equal(matches(1, 5).length, 2);
    assert.ok(!bloodComparison({ ...single, observed: 49999 }).some(c => c.match));
    for (const id of [1174, 2333]) {
        const m = monsterSkillModel(id, catalog(id), name);
        assert.ok(!automaticGroup(calculationGroup(m)) && !m.levelReport && !m.initial);
        assert.ok(attackRecord(catalog(id), name));
        const plan = summaryPlan(name, m);
        assert.ok(plan.reference);
        assert.deepEqual(plan.cases.map(c => c.rate), cases.map(c => c.rate));
        const defense = { armorRate: 0, resist: { element: 95 }, energyRate: 30 };
        assert.deepEqual(summaryDamage(plan, m, {}, defense, single.maxHp, true), [10000, 90000]);
        for (const [i, row] of plan.cases.entries()) {
            assert.equal(equippedSkillHit(m.kind, {}, defense, { ...single, ...row })[0], cases[i].damage);
        }
    }
});

test("1回の使用で吸血は1回。回復は次の使用直前までで、残HPや経過秒数では倍率が変わらない", () => {
    const settings = { ...single, currentHp: 100001, ticks: 7 };
    const half = opts => bloodComparison(opts).find(c => c.rate === 50);
    const noHeal = half(settings);
    assert.deepEqual(noHeal.sequence.map(r => r.remaining), [50001, 1, 0]);
    assert.equal(noHeal.total, 150000);
    const even = { ...settings, maxHp: 100000, currentHp: 100000 };
    assert.equal(half(even).sequence.length, 2);
    for (const ticks of [1, 6, 7]) {
        const c = half({ ...even, ticks, recovery: 50000 });
        assert.equal(c.total, ticks * 50000);
        assert.equal(c.remaining, 50000);
        assert.equal(c.sequence.length, ticks);
    }
});

test("深層グローザ初回は7段の推定。表示値・回復上限・生存下限を区別する", () => {
    const run = (recovery, currentHp = 100000, maxHp = 100000) => grozaTrial({ maxHp, currentHp, recovery });
    const result = run(0);
    assert.deepEqual(result.damage, [20000, 40000, 60000, 60000, 60000, 40000, 20000]);
    assert.deepEqual(run(0, 100001, 100001).damage, result.damage);
    assert.deepEqual(result.sequence.map(s => s.remaining), [80000, 40000, 0]);
    assert.equal(result.sequence[2].damage, 60000);
    assert.equal(result.minimumHeal, 40001);
    assert.equal(run(40000).sequence.at(-1).remaining, 0);
    assert.ok(run(40001).sequence.at(-1).remaining > 0);
    assert.equal(run(60000, 20000).minimumHeal, null);
    assert.equal(run(50000).sequence.at(-1).remaining, 60000);
    assert.equal(run(60000).sequence.reduce((sum, hit) => sum + hit.damage, 0), 300000);
});

test("イービルランドは固定・鎧のみ・鎧と属性耐性を分け、軽減済みの報告は個体間で共有しない", () => {
    const d = { armorRate: 50, resist: { element: 30, category: 90 }, hard: 5000, mHard: 900, energyRate: 30 };
    for (const [id, skill, element] of [[479, "イービルランド", ELM_ID_UNDEAD], [1345, "デモニックイービルランド", ELM_ID_DARK]]) {
        const model = monsterSkillModel(id, catalog(id), skill);
        assert.equal(model.element, element);
        assert.ok(!automaticGroup(calculationGroup(model)));
        const calc = (mode, raw) => equippedSkillHit(model.kind, {}, d, { raw, landMode: mode });
        assert.deepEqual(["fixed", "armor", "element"].map(mode => calc(mode, 1001)[0]), [1001, 500, 350]);
        assert.deepEqual(landBasis(value => calc("element", value), 350), [998, 1001]);
        for (const l of limitPlan(model).alternatives) {
            const bounds = skillLimits(l, model, {}, d, 350, false);
            assert.equal(bounds.possible, l.landMode === "fixed" ? 350 : 998);
            assert.equal(bounds.certain, bounds.possible);
        }
    }
    const immune = raw => equippedSkillHit("evilLand", {}, { ...d, armorRate: -25 }, { raw });
    assert.deepEqual(landBasis(immune, 0), [1, 1000000000]);
    assert.equal(landBasis(immune, 1000), null);
    assert.deepEqual(landBasis(x => [x * 2, x * 2], 200000), [100000, 100000]);
    assert.equal(landBasis(x => [x * 2, x * 2], 101), null);
    assert.equal(attackRecord(catalog(1346), "デモニックイービルランド").options, undefined);
});
