import { test } from "node:test";
import assert from "node:assert/strict";
import { getMonsterSkillCatalog as lookup } from "../../engine/monster/monster-skill.dat.js";
import { ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_VANITY, ELM_ID_WATER } from "../../engine/const/EnumElmId.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { statusEffectModel, applyGravityReport, gravitySequence, petrificationSequence, poisonSequence } from "../../engine/battle/monster-field-skills.js";
import { equippedSkillHit, manualSkillModel } from "../../engine/battle/monster-skill-damage.js";
import {
    automaticGroup, calculationGroup, canUseDatabase, monsterSkillModel, registeredStats,
} from "../../engine/battle/monster-skill-defaults.js";

const modelFor = (id, skill) => monsterSkillModel(id, lookup(id), skill);
const gravity = "グラデュアルグラビティ";

test("通常毒の初回とHP下限。毒属性耐性と装備の毒状態耐性は独立", () => {
    const name = "ベナムダスト", m = modelFor(57, name);
    assert.ok(automaticGroup(calculationGroup(m)));
    const hp = 10001;
    const plan = summaryPlan(name, m);
    assert.equal(plan.reference, false);
    for (const resistance of [0, 99, 100, 110]) {
        const d = { poisonResistance: resistance, armorRate: 0, resist: { element: 100 }, bleedingResistance: 100 };
        const n = resistance < 100 ? 153 : 0;
        assert.deepEqual(summaryDamage(plan, m, {}, d, hp, false), [n, n]);
        for (const currentHp of [hp, 2550, 2501, 2000]) {
            const hit = equippedSkillHit(m.kind, {}, d, { maxHp: hp, currentHp })[0];
            const sequence = poisonSequence({ maxHp: hp, currentHp, ticks: 1 });
            assert.equal(hit, resistance < 100 ? sequence[0].damage : 0);
            assert.equal(hit, Math.min(n, Math.max(currentHp - 2501, 0)));
        }
    }
    assert.ok(!monsterSkillModel(57, { ...lookup(57), status: "能力値に差あり" }, name).poisonLoss);
});

test("出血耐性は出血の成立にだけ適用。新毒や別の状態異常の被害は変えない", () => {
    for (const [id, skill] of [[101, "ドラゴンフィアー"], [467, "ワイドブリーディング"], [2146, "Mポイズンスモーク"]]) {
        const m = statusEffectModel(lookup(id), skill) ?? modelFor(id, skill);
        const plan = summaryPlan(skill, m);
        assert.ok(plan.reference);
        for (const bleedingResistance of [99, 100]) {
            const result = summaryDamage(plan, m, {}, { bleedingResistance, poisonResistance: 100 }, 10001, false);
            assert.deepEqual(result, id === 2146 ? [1, 300] : bleedingResistance === 100 ? [0, 0] : [200, 800]);
        }
    }
});

test("魔剣のHP割合は個体・公式の使用名・Lv・HPが一致した場合のみ採用する", () => {
    for (const id of [1873, 1874, 1875]) {
        const catalog = lookup(id);
        const model = modelFor(id, gravity);
        assert.equal(calculationGroup(model), "gravity");
        assert.ok(automaticGroup(calculationGroup(model)));
        assert.equal(model.gravityReport.percent, 90);
        assert.equal(model.gravityReport.ticks, 3);
        assert.equal(monsterSkillModel(id, { ...catalog, skills: [] }, gravity), null);
        assert.equal(calculationGroup(monsterSkillModel(id, { ...catalog, status: "能力値に差あり" }, gravity)), "manual");
        const manual = manualSkillModel(catalog, gravity);
        const stats = registeredStats(id);
        assert.equal(applyGravityReport(manual, 1841, catalog, stats), manual);
        assert.equal(applyGravityReport(manual, id, lookup(1841), stats), manual);
        for (const field of ["hp", "level"]) {
            assert.equal(applyGravityReport(manual, id, catalog, { ...stats, [field]: stats[field] + 1 }), manual);
        }
    }
    for (const id of [1841, 1952, 1953, 1979, 1997, 1998]) {
        const model = modelFor(id, gravity);
        assert.equal(calculationGroup(model), "manual");
        assert.equal(!!model.flyReport, id === 1997 || id === 1998);
    }
});

test("最大HP基準は途中で死亡すると停止し、生存中の回復は最大HPで頭打ちになる", () => {
    const options = { maxHp: 10000, currentHp: 10000, basis: "max", ticks: 3, rate: 90, recovery: 0 };
    const first = { currentHp: 10000, damage: 9000, remaining: 1000 };
    assert.deepEqual(gravitySequence(options), [first, { currentHp: 1000, damage: 9000, remaining: 0 }]);
    assert.deepEqual(gravitySequence({ ...options, recovery: 10000 }), [first, first, first]);
    assert.deepEqual(gravitySequence({ ...options, currentHp: 9000, recovery: 10000 }),
        [{ currentHp: 9000, damage: 9000, remaining: 0 }]);
});

test("現在HP基準は被弾の合間に回復を加えてから各回で切り捨てる", () => {
    const options = { maxHp: 10000, currentHp: 5001, basis: "current", ticks: 3, rate: 50, recovery: 100 };
    assert.deepEqual(gravitySequence(options), [
        { currentHp: 5001, damage: 2500, remaining: 2501 },
        { currentHp: 2601, damage: 1300, remaining: 1301 },
        { currentHp: 1401, damage: 700, remaining: 701 },
    ]);
    const defense = { resist: { element: 95 }, armorRate: 25, magicImmune: true, energyRate: 30 };
    assert.deepEqual(equippedSkillHit("gravity", {}, defense, options), [2500, 2500]);
});

test("石化は成立後の減少だけを試算し、魔法無効・防御・支援や成功率を適用しない", () => {
    for (const [id, skill] of [[1921, "ストーンカース"], [1949, "ワイドストーン"], [1988, "ワイドストーン"]]) {
        const model = statusEffectModel(lookup(id), skill) ?? modelFor(id, skill);
        assert.equal(model.kind, "petrification");
        assert.equal(!!model.stoneLoss, id !== 1949);
        if (skill === "ワイドストーン") assert.equal(modelFor(id, skill), null);
        assert.equal(model.armor, false);
        const defense = { resist: { element: 95 }, armorRate: 0, magicImmune: true, mres: 500, energyRate: 30 };
        const options = { maxHp: 10099, currentHp: 6000, rate: 60 };
        assert.deepEqual(equippedSkillHit(model.kind, {}, defense, options), [100, 100]);
    }
});

test("石化中は最大HPの25%で減少が止まり、既に下回っていても回復しない", () => {
    const simulate = currentHp => petrificationSequence({ maxHp: 10001, currentHp, ticks: 3 });
    assert.deepEqual(simulate(2620), [
        { currentHp: 2620, damage: 100, remaining: 2520 },
        { currentHp: 2520, damage: 19, remaining: 2501 },
        { currentHp: 2501, damage: 0, remaining: 2501 },
    ]);
    for (const currentHp of [2501, 2500, 1]) {
        assert.deepEqual(simulate(currentHp), Array(3).fill({ currentHp, damage: 0, remaining: currentHp }));
    }
});

test("シードトラップは念鎧・EC・黄金蟲カードを反映し、軽減前の仮値は自動適用しない", () => {
    const model = modelFor(1929, "シードトラップ");
    assert.equal(model.element, ELM_ID_VANITY);
    assert.equal(calculationGroup(model), "manual");
    assert.ok(model.seedReport);
    assert.ok(!modelFor(1928, "シードトラップ").seedReport);
    const hit = d => equippedSkillHit(model.kind, {}, { resist: { element: 95 }, armorRate: 25, ...d }, { raw: 1000000 });
    assert.deepEqual(hit({}), [250000, 250000]);
    assert.deepEqual(hit({ energyRate: 30 }), [175000, 175000]);
    assert.deepEqual(hit({ magicImmune: true }), [0, 0]);
});

test("フロストフィールドは水耐性と鎧相性を適用し、黄金蟲カードを貫通する", () => {
    const model = modelFor(1944, "フロストフィールド");
    assert.equal(model.element, ELM_ID_WATER);
    const d = { resist: { element: 80, category: 60 }, armorRate: 25, magicImmune: true, energyRate: 30 };
    assert.deepEqual(equippedSkillHit(model.kind, {}, d, { raw: 10000 }), [500, 500]);
});

test("M振動残響は1個分を人数で分け、無属性の鎧相性を掛ける", () => {
    const model = modelFor(1188, "M振動残響");
    assert.equal(model.element, ELM_ID_VANITY);
    const d = { resist: { element: 95 }, armorRate: 25, energyRate: 30 };
    assert.deepEqual(equippedSkillHit(model.kind, {}, d, { raw: 12011, divisor: 3 }), [1000, 1000]);
});

test("同名の罠の比較は敵Lv・Dex・Int・仮Lvで計算し、分散補正はクレイモアのみ", () => {
    const land = modelFor(465, "ランドマイン");
    const clay = modelFor(73, "クレイモアトラップ");
    assert.equal(land.element, ELM_ID_EARTH);
    assert.equal(clay.element, ELM_ID_FIRE);
    const mob = { level: 100, dex: 100, int: 35 };
    const d = { resist: { element: 95 }, hard: 1000, res: 200, armorRate: 50 };
    const options = { level: 2, divisor: 2 };
    assert.deepEqual(equippedSkillHit(land.kind, mob, d, options), [720, 880]);
    assert.deepEqual(equippedSkillHit(clay.kind, mob, d, options), [418, 511]);
    // 900 × 1.08 は整数。浮動小数点の丸めで973に切り上げない。
    assert.deepEqual(equippedSkillHit(clay.kind, { ...mob, dex: 25 }, { resist: {}, armorRate: 100 },
        { level: 5, divisor: 1 }), [972, 1188]);
});

test("試練のイフリートの物理パルスは報告の約5,000を含むLv3相当を使う", () => {
    const model = modelFor(1598, "パルスストライク");
    assert.equal(calculationGroup(model), "player");
    assert.equal(model.variant, "physical");
    assert.deepEqual(model.initial.interval, [247, 353]);
    assert.equal(model.initial.level, 3);
    assert.equal(model.initial.rate, 300);
    const defense = { hard: 1000, armorRate: 100, resist: { category: 60 } };
    assert.deepEqual(equippedSkillHit(model.kind, registeredStats(1598), defense, { rate: model.initial.rate }), [4248, 6091]);
});

test("試練のマヤーの5連打は耐性2条件の共通範囲で試算し、爆裂は敵強化で一度だけ掛ける", () => {
    const skill = "ブランディッシュスピア";
    const model = modelFor(1674, skill);
    assert.equal(calculationGroup(model), "player");
    assert.ok(model.variableHits);
    assert.equal(model.maxHits, 5);
    assert.equal(model.initial.sample.hits, 5);
    assert.deepEqual(model.initial.interval, [164, 193]);
    assert.equal(model.initial.rate, 180);
    assert.equal(canUseDatabase(manualSkillModel(lookup(1674), skill), lookup(1674), skill), false);
    const hit = (rush, element) => equippedSkillHit(model.kind, registeredStats(1674),
        { hard: 1000, armorRate: 100, resist: { category: 60, element } }, { rate: model.initial.rate, rush });
    assert.deepEqual(hit(false, 0), [6284, 9317]);
    assert.deepEqual(hit(true, 0), [18415, 27512]);
    assert.deepEqual(hit(true, 50), [9317, 13866]);
});
