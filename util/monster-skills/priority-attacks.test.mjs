import assert from "node:assert/strict";
import { test } from "node:test";
import { zokusei } from "../../engine/data/element-affinity.dat.js";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { monsterSkillModel, isRangeEstimate, registeredStats } from "../../engine/battle/monster-skill-defaults.js";
import { corruptPhysicalHit, corruptPhysicalTrial, corruptAttackTrial, corruptPreview, defenseRule, equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { fireWallContacts } from "../../engine/battle/monster-spell-ranges.js";
import { ELM_ID_UNDEAD, ELM_ID_POISON, ELM_ID_PSYCO, ELM_ID_VANITY } from "../../engine/const/EnumElmId.js";

const wall = "ファイアーウォール", cloud = "Mクラウドキル", corrupt = "コラプトアンデッド";
const get = (id, name) => monsterSkillModel(id, catalog(id), name);

test("火柱の接触回数と保留Lvを区別する", () => {
    assert.deepEqual(fireWallContacts().map(([n]) => n), [1, 14, 15]);
    assert.deepEqual(fireWallContacts(8).map(([n]) => n), [1, 13]);
    assert.deepEqual(fireWallContacts(5).map(([n]) => n), [1, 10]);
    assert.deepEqual(fireWallContacts(11), []);
    assert.deepEqual(get(1266, wall).hitRange, [1, 15]);
    assert.equal(get(1275, wall).hitRange, undefined);
    assert.equal(get(765, wall).levelReport.level, 8);
});

test("防御無視でガーリンのAtk150%と最大HP150%を区別し、ECは各行に1回だけ適用", () => {
    const mob = registeredStats(2083);
    const [atk, physical, max] = corruptAttackTrial(mob, 188022, 30);
    assert.deepEqual(atk.before, [34735, 34735]);
    assert.deepEqual(atk.after, [24315, 24315]);
    assert.deepEqual(physical.before, [28730, 42624]);
    assert.deepEqual(max.before, [282033, 282033]);
    assert.deepEqual(max.after, [197424, 197424]);
    assert.deepEqual(corruptAttackTrial(mob, 100000, 30)[0], atk);
    assert.deepEqual(corruptAttackTrial(mob, 188022, 30, true)[2], max);

});

test("毒鎧15%説は防御と耐性を通し、Lv＋Strの置き方でガーリンの実測が範囲に入る条件を区別", () => {
    const mob = registeredStats(2083);
    const shown = { hard: 722, soft: 248, resist: {}, armorRate: 100, armorElement: ELM_ID_POISON };
    const calc = (extra = {}, settings = {}) =>
        corruptPhysicalTrial(mob, { ...shown, ...extra }, settings).map(row => row.damage);
    assert.deepEqual(calc(), [[921, 1506], [961, 1545], [1185, 1770]]);
    assert.deepEqual(calc().map(([lo, hi]) => lo <= 1632 && 1632 <= hi), [false, false, true]);
    assert.deepEqual(calc({ res: 500 }), calc());
    assert.deepEqual(corruptPhysicalHit(mob, { ...shown, res: 500 }), [1185, 1770]);
    assert.deepEqual(calc({ armorRate: 50 })[2], [601, 893]);
    // 毒対毒ではAtk部分が消える。Lv＋Strを残す仮定でも実測1,632を説明できない。
    const poisonRate = 100 + zokusei[ELM_ID_POISON * 10 + 1][ELM_ID_POISON];
    assert.equal(poisonRate, 0);
    assert.deepEqual(calc({ armorRate: poisonRate })[2], [16, 16]);
    assert.equal(calc({ res: 37 }, { ignoreRes: false })[2][1], 1633);
    assert.equal(calc({ res: 38 }, { ignoreRes: false })[2][1], 1630);
    assert.equal(calc({ resist: { category: 10 } })[2][1], 1595);
    const ranged = { resist: { longRange: 50 } };
    assert.deepEqual(calc(ranged), calc());
    assert.ok(calc(ranged, { ranged: true })[2][1] < 1000);
    assert.ok(calc({ energyRate: 30 })[2][1] < 1632);
    assert.ok(calc({ armorRate: 50 })[0][1] < calc()[0][1]);
});

test("コラプトの無属性物理説は不死以外の9属性を比較し、念鎧でもLv＋Strは等倍", () => {
    const defenses = Array.from({ length: 10 }, (_, armorElement) => ({
        armorElement, armorRate: 100 + zokusei[armorElement * 10 + 1][ELM_ID_VANITY],
        hard: 722, soft: 248, res: 500, resist: {},
    })).filter(d => d.armorElement !== ELM_ID_UNDEAD);
    for (const d of defenses) {
        const expected = d.armorElement === ELM_ID_PSYCO ? [308, 454] : [1185, 1770];
        assert.deepEqual(corruptPhysicalHit(registeredStats(2083), d), expected);
    }
    for (const [id] of MonsterObjNew) {
        if (!catalog(id)?.skills.includes(corrupt)) continue;
        const mob = registeredStats(id);
        for (const d of defenses) {
            const [lo, hi] = corruptPhysicalHit(mob, d);
            assert.ok(Number.isSafeInteger(lo) && Number.isSafeInteger(hi) && lo >= 0 && lo <= hi, id + "/" + d.armorElement);
        }
    }
});

test("不死鎧だけの仮定を区別し、ガーリンのECあり・なしの実測を再現", () => {
    const d = Object.freeze({ resist: {}, armorElement: ELM_ID_POISON, energyRate: 30 });
    const hp = 188022;
    const actual = { ...d, armorElement: ELM_ID_UNDEAD };
    const m = get(2083, corrupt);
    assert.throws(() => equippedSkillHit("corrupt", {}, d, { maxHp: hp, rate: 150 }), RangeError);
    assert.deepEqual(corruptPreview(m, { ...actual, energyRate: 0 }, hp).damage, [282033, 282033]);
    assert.deepEqual(corruptPreview(m, actual, hp), { rate: 150, current: true, damage: [197424, 197424] });
    let count = 0;
    for (const [id] of MonsterObjNew) {
        if (!catalog(id)?.skills.includes(corrupt)) continue;
        const trial = corruptPreview(get(id, corrupt), d, hp);
        if ([1947, 1959, 1966].includes(id)) assert.equal(trial, null);
        else {
            assert.deepEqual(trial, { rate: 150, current: false, damage: [197424, 197424] });
            count++;
        }
    }
    assert.equal(count, 136);
    assert.equal(corruptPreview(get(2086, corrupt), d, 1000, 120).damage[0], 840);
});

test("6技の比較では実測・保留を保存し、分割と連撃を個別計算と同じ順で処理する", () => {
    const tables = {
        コンボアタック: [125, 25], メマーナイト: [150, 50],
        アローシャワー: [160, 10], ダブルストレイフィング: [100, 10],
    };
    const counts = {};
    const defense = { armorRate: 100, hard: 550, soft: 110, res: 50, mHard: 90, mSoft: 220,
        mres: 50, resist: { category: 35, element: 20, longRange: 40 } };
    for (const [id] of MonsterObjNew) {
        const c = catalog(id);
        for (const name of c?.skills ?? []) {
            if (![cloud, wall].includes(name) && !tables[name]) continue;
            const m = get(id, name);
            if (!m?.levelTable && !(name === cloud && m?.rateCases) && !(name === wall && m?.hitRange)) continue;
            const key = id + "/" + name;
            counts[name] = (counts[name] ?? 0) + 1;
            assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport && !m.hold && !m.report, key);
            assert.equal(c.status, m.incomingEstimate ? "能力値に差あり" : "名前・能力値一致", key);
            assert.ok(!reviewLevels[c.key]?.skills[name] && !withheldLevels[c.key]?.skills.includes(name), key);
            const plan = summaryPlan(name, m), mob = registeredStats(id);
            const hits = name === "ダブルストレイフィング" ? 2 : 1;
            assert.equal(plan.hits, hits, key);
            const rates = name === cloud ? [164, 201, 203, 250, 259, 2950, 3687] : name === wall ? [50, 50] :
                Array.from({ length: 10 }, (_, i) => tables[name][0] + tables[name][1] * i);
            assert.deepEqual(plan.cases.map(c => c.rate), rates, key);
            if (name === "コンボアタック") assert.ok(m.rateCases.every(c => c.divisions === c.level + 1));
            const results = rates.flatMap((rate, i) => equippedSkillHit(m.kind, mob, defense,
                { rate, rule: defenseRule(m) }).map(n => n * (name === wall && i ? 15 : hits)));
            const calculate = d => summaryDamage(plan, m, mob, d, 100000, false);
            const base = calculate(defense);
            assert.deepEqual(base, [Math.min(...results), Math.max(...results)], key);
            assert.deepEqual(calculate({ ...defense, skillResistance: 100 }), [0, 0], key);
            if (name === cloud) {
                assert.deepEqual(calculate({ ...defense, armorRate: 0 }), [0, 0], key);
                assert.ok(calculate({ ...defense, resist: { ...defense.resist, element: 75 } })[1] < base[1], key);
            }
        }
    }
    assert.deepEqual(counts, { [cloud]: 229, [wall]: 31, コンボアタック: 87, メマーナイト: 39,
        アローシャワー: 46, ダブルストレイフィング: 45 });
});
