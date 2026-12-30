import { test } from "node:test";
import assert from "node:assert/strict";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { monsterSkillModel, registeredStats, isRangeEstimate, calculationGroup } from "../../engine/battle/monster-skill-defaults.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { estimateSkillHit, equippedSkillHit, defenseRule } from "../../engine/battle/monster-skill-damage.js";
import { krakenQuakeTotals } from "../../engine/battle/monster-skill-scenarios.js";
import { listedExamples } from "../../engine/battle/monster-skill-examples.js";

const get = (id, skill) => monsterSkillModel(id, catalog(id), skill);
const quake = "アースクエイク", aura = "キリングオーラ", holy = "ホーリークロス";
const rates = new Map([
    [holy, [205, 450]], ["ライトニングボルト", [100, 104, 155]],
    ["ダークサンダー", [52, 66, 93, 100]], ["Mコメット", [3012, 4000, 5593]],
]);
const d = { armorRate: 100, hard: 1600, res: 200, soft: 0, mHard: 160, mSoft: 150, mres: 100,
    resist: { category: 65, element: 20 } };

test("EQは3発合計の候補を3で割り、人数分散・念鎧・ECを適用して3回分。塔では塔の2体を参照", () => {
    for (const id of [1863, 1869, 1257]) {
        const m = get(id, quake), mob = registeredStats(id), plan = summaryPlan(quake, m);
        assert.equal(plan.hits, 3);
        assert.deepEqual(plan.cases.flatMap(c => c.quakeTotals), id === 1257
            ? [2000, 2500, 3000, 3500, 4000, 7500, 9000, 15000, 16500] : [2500, 3000]);
        if (id !== 1257) assert.ok(m.damageCases.every(c => c.reports.every(r => [1856, 1866].includes(r.id))));
        for (const targets of [1, 3]) {
            const def = { ...d, ghost: true, energyRate: 30 };
            const expected = [80, 120].map((p, i) => {
                const total = plan.cases.at(i ? -1 : 0).quakeTotals[0];
                const raw = Math.floor((mob.level + mob.str + mob.atk * p / 100) * total / 300);
                return 3 * Math.floor(Math.floor(raw / targets) * 0.25 * 70 / 100);
            });
            assert.deepEqual(summaryDamage(plan, m, mob, def, 100000, false, { targets }), expected);
        }
    }
    for (const id of [592, 228, 1856, 1866, 1880, 975]) assert.equal(get(id, quake).damageCases, undefined);
});

test("クラーケンの約5万に合うLv2の条件を全EC段階で再計算し、本人のLvは保留する", () => {
    const mob = registeredStats(592);
    assert.deepEqual(estimateSkillHit("earthquake", mob, null, { targets: 2, quakeLevel: 2, divisor: 1 }), [28383, 41352]);
    for (const ghost of [false, true]) for (const ec of [0, 6, 12, 18, 24, 30]) {
        const totals = krakenQuakeTotals(mob, ghost, ec);
        assert.equal(totals.includes(1500), false);
        assert.equal(totals.includes(4500), !ghost && ec > 0);
        for (const targets of [2, 3, 4, 5, 6, 7, 100]) {
            const shared = krakenQuakeTotals(mob, ghost, ec, targets);
            assert.ok(!shared.includes(1500) && !shared.includes(4500));
            if (targets >= 7) assert.deepEqual(shared, []);
        }
    }
    assert.equal(calculationGroup(get(592, quake)), "manual");
});

test("オーラは1回の固定値。別個体の上限を保証せず、告知対象と変更後の値が不明な4体は除外", () => {
    for (const id of [2116, 2122]) {
        const m = get(id, aura), plan = summaryPlan(aura, m);
        assert.deepEqual(plan.cases.map(row => row.fixedDamage), [100000, 200000, 400000]);
        assert.deepEqual(summaryDamage(plan, m, {}, { ...d, ghost: true, energyRate: 30 }, 20000, true), [17500, 70000]);
        assert.equal(m.fixedDamage, undefined);
    }
    for (const id of [2410, 2412, 2413, 2415, 2472, 2473, 2474, 2477, 2479, 2480, 2482, 2483, 1825]) assert.ok(!get(id, aura).damageCases);
});

test("HXの14,950は報告の防御と鎧相性100%なら、450%の2分割では届かず、各450%ならRES次第で整合", () => {
    const ref = get(1688, holy), mob = registeredStats(1688);
    const hit = res => equippedSkillHit("melee", mob, { ...d, res }, { rate: ref.levelReport.rate, rule: defenseRule(ref) });
    assert.ok(hit(0)[1] / 2 < 14950);
    assert.ok(hit(200)[0] <= 14950 && 14950 <= hit(200)[1]);
    assert.equal(ref.hits, 2);
    const other = get(1470, holy);
    assert.ok(other.doubleStrike && other.hits === 2 && !other.divisions);
    const split = listedExamples(1470, holy, other);
    assert.ok(split.length >= 2 && split.every(x => x.plan.hits === 1 && x.plan.model.divisions === 2));
});

test("6技の自動比較は保留や個体別設定を上書きせず、全候補を対象側で再計算する", () => {
    const counts = new Map();
    for (let id = 0; id < MonsterObjNew.length; id++) {
        const c = catalog(id);
        for (const name of c?.skills ?? []) {
            if (![quake, aura].includes(name) && !rates.has(name)) continue;
            const m = get(id, name);
            if (!m?.damageCases && !m?.rateCases) continue;
            assert.equal(c.status, m.incomingEstimate ? "能力値に差あり" : "名前・能力値一致");
            assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport && !m.report && !m.hold && !m.hitReport);
            assert.ok(!reviewLevels[c.key]?.skills[name] && !withheldLevels[c.key]?.skills.includes(name));
            counts.set(name, (counts.get(name) ?? 0) + 1);
            const plan = summaryPlan(name, m), stats = registeredStats(id);
            const rows = m.damageCases ?? m.rateCases;
            assert.ok(rows.every(row => row.reports.every(r => r.id !== id && r.source.startsWith("https://"))));
            if (rates.has(name)) assert.deepEqual(plan.cases.map(c => c.rate), rates.get(name));
            const hits = name === holy ? 2 : name === quake ? 3 : 1;
            assert.equal(plan.hits, hits);
            const results = rows.flatMap(row => equippedSkillHit(m.kind, stats, d, {
                rule: defenseRule(m), ...row.options, rate: row.rate,
            }).map(value => value * hits));
            assert.deepEqual(summaryDamage(plan, m, stats, d, 100000, false), [Math.min(...results), Math.max(...results)]);
        }
    }
    assert.deepEqual(Object.fromEntries(counts), { [quake]: 128, [aura]: 124, [holy]: 55,
        ライトニングボルト: 60, ダークサンダー: 45, Mコメット: 27 });
});

test("EQは本人・ホムンクルス・精霊の3体なら、各発で3体に分散してから念鎧とECを適用する", () => {
    const mob = registeredStats(592), kind = "earthquake";
    const defense = { ghost: true, energyRate: 30, resist: {} };
    for (const pattern of [{ quakeLevel: 2, divisor: 3 }, { quakeLevel: 2, divisor: 1 },
        { quakeTotals: [1500, 4500] }, { rate: 1500 }]) {
        const base = estimateSkillHit(kind, mob, null, { ...pattern, targets: 1 });
        for (const targets of [1, 2, 3, 6, 100]) {
            const options = { ...pattern, targets };
            const share = base.map(x => Math.floor(x / targets));
            assert.deepEqual(estimateSkillHit(kind, mob, null, options), share);
            assert.deepEqual(equippedSkillHit(kind, mob, defense, options), share.map(x => Math.floor(x * 0.25 * 70 / 100)));
        }
        for (const targets of [0, -1, 2.5, NaN]) {
            assert.throws(() => estimateSkillHit(kind, mob, null, { ...pattern, targets }), RangeError);
        }
    }
});
