import assert from "node:assert/strict";
import { test } from "node:test";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as lookup, getMonsterSkillVariants } from "../../engine/monster/monster-skill.dat.js";
import { monsterSkillModel, registeredStats, measurementInterval, isRangeEstimate, resolveMeasurement } from "../../engine/battle/monster-skill-defaults.js";
import { defenseRule, equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { summaryDamage, summaryPlan } from "../../engine/battle/monster-skill-summary.js";

const get = (id, name) => monsterSkillModel(id, lookup(id), name);

test("シルヴァパピリアは武器部分が消えた聖・毒の3,613から独立に逆算", () => {
    for (const name of ["ポイズンアタック", "ホーリーアタック"]) {
        const model = get(1330, name);
        const { sample, interval, rate } = model.initial;
        assert.equal(sample.historical, true);
        assert.equal(sample.observations[0].value, 3613);
        assert.deepEqual(interval, [1000, 1000]);
        assert.equal(rate, 1000);
        assert.ok(!isRangeEstimate(model));
        assert.equal(resolveMeasurement(model, { ...registeredStats(1330), str: 581 }, sample), null);
    }
});

test("ランドグリスゴーストの聖鎧7条件。種族耐性はLv＋Str部分にも有効", () => {
    const model = get(481, "ホーリーアタック");
    assert.deepEqual(model.rates, [1000]);
    for (const [hard, soft, resist, value] of [
        [445, 206, {}, 1345], [163, 190, {}, 1991], [759, 197, {}, 1014],
        [227, 177, { element: 75 }, 1811], [309, 177, { category: 40 }, 1615],
        [532, 197, { race: 20 }, 950], [624, 196, { race: 20 }, 869],
    ]) {
        const result = equippedSkillHit(model.kind, registeredStats(481), { hard, soft, resist, armorRate: 0 },
            { rate: model.rates[0], rule: defenseRule(model) });
        assert.deepEqual(result, [value, value]);
    }
});

test("得体の知れない生命体はボス耐性の仮定に依存。対策目安は独立した実測に数えない", () => {
    const m = get(1567, "ダークネスアタック");
    const stats = registeredStats(1567);
    const { sample, interval, rate } = m.initial;
    assert.ok(sample.conditional);
    assert.equal(sample.observations.length, 1);
    assert.deepEqual(interval, [1087, 1152]);
    assert.equal(rate, 1100);
    const [o] = sample.observations;
    const observations = [{ ...o, defense: { ...o.defense, resist: { category: 55 } } }];
    assert.deepEqual(measurementInterval(m, stats, sample, { observations }), [980, 1044]);
    assert.deepEqual(equippedSkillHit(m.kind, stats, {
        hard: 1000, armorRate: 50, resist: { category: 60, element: 80 },
    }, { rate, rule: defenseRule(m) }), [9691, 12060]);
});

test("ウォーターアタックも各属性アタックと同じLv倍率。個別の発数と報告値は維持", () => {
    const name = "ウォーターアタック";
    const deep = get(1701, name);
    assert.equal(deep.perLevel, 100);
    assert.equal(deep.hits, 5);
    assert.equal(deep.proposals[0].rate, 10 * deep.perLevel);
    const plan = summaryPlan(name, deep);
    assert.equal(plan.hits, 5);
    assert.equal(plan.cases[9].rate, 1000);
    assert.equal(get(454, name).levelReport.rate, 400);
    assert.equal(get(1281, name).perLevel, deep.perLevel);
    assert.equal(get(1281, name).levelReport, undefined);
});

test("保留中の個体・特殊な発数・出典不足の技に他個体の倍率を割り当てない", () => {
    for (const [id, name] of [
        [546, "ダークネスブレス"], [479, "ダークネスアタック"], [1701, "ウォーターアタック"],
        [1340, "アシッドブレス"], [1693, "テレキネシスアタック"], [680, "アンデッドアタック"],
        [1275, "ファイアーアタック"], [1337, "ファイアーブレス"],
    ]) {
        assert.equal(get(id, name).rateCases, undefined, id + name);
    }
    const name = "ホーリーアタック", m = get(1337, name);
    assert.deepEqual(summaryPlan(name, m).cases.map(c => c.rate), [600, 700, 1000]);
    assert.equal(m.rateCases.at(-1).reports.length, 2);
});

test("全ての属性攻撃候補で出典、自己参照、現在の装備による個別・一括計算を確認", () => {
    const pairs = new Set(), names = new Set();
    for (const [id] of MonsterObjNew) {
        const base = lookup(id);
        for (const catalog of [base, ...getMonsterSkillVariants(id)]) {
            for (const name of catalog.skills) {
                if (catalog !== base && base.skills.includes(name)) continue;
                const m = monsterSkillModel(id, catalog, name);
                if (!m?.rateCases || m.kind !== "element") continue;
                assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport && !m.hold);
                pairs.add(id + "/" + name);
                names.add(name);
                const refs = m.rateCases.flatMap(c => c.reports);
                assert.ok(new Set(refs.map(x => x.id)).size >= 2);
                assert.ok(refs.every(r => r.id !== id && r.basis && /^https?:/.test(r.source)));
                const mob = registeredStats(id);
                const plan = summaryPlan(name, m);
                assert.ok(!plan.reference && plan.cases.length >= 2);
                for (const rush of [false, true]) {
                    const defense = { hard: 700, soft: 116, res: 78, armorRate: rush ? 0 : 125,
                        resist: { category: 60, race: 20, longRange: 10 } };
                    const direct = m.rateCases.flatMap(({ rate }) => equippedSkillHit(m.kind, mob, defense,
                        { rate, rush, rule: defenseRule(m) }));
                    assert.deepEqual(summaryDamage(plan, m, mob, defense, 100000, rush),
                        [Math.min(...direct), Math.max(...direct)]);
                }
            }
        }
    }
    assert.equal(names.size, 14);
    assert.equal(pairs.size, 1323);
});

test("物理・複合技の候補は同じ分割単位で再計算し、命中数やCP補正を移さない", () => {
    const expected = new Map([
        ["パルスストライク", [100, 300, 500]],
        ["ヘルジャッジメント", [100, 400, 500, 800, 900, 1000]],
        ["スパイラルピアース", [150, 250, 350]],
        ["ソニックブロー", [480, 520, 560, 600, 800]],
        ["デモンストレーション", [160, 180, 200]],
        ["Mドラゴンブレス", [1000, 2000]],
    ]);
    const pairs = new Set(), users = new Set();
    for (const [id] of MonsterObjNew) {
        const catalog = lookup(id);
        for (const name of catalog.skills) {
            const m = get(id, name);
            if (!m?.rateCases || !expected.has(name)) continue;
            assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport && !m.hold && !m.report);
            const plan = summaryPlan(name, m);
            assert.equal(plan.reference, false);
            assert.deepEqual(plan.cases.map(c => c.rate), expected.get(name));
            assert.equal(plan.hits, m.kind === "spiral" ? 5 : 1);
            const refs = m.rateCases.flatMap(c => c.reports);
            assert.ok(new Set(refs.map(r => r.id)).size >= 2);
            for (const ref of refs) {
                const source = get(ref.id, name);
                assert.ok(ref.id !== id && ref.id !== 1242 && !source.rateCases && !source.levelReport?.database);
                assert.equal(source.kind, m.kind);
                assert.equal(source.element, m.element);
                assert.equal(source.divisions, m.divisions);
                assert.match(ref.source, /^https?:\/\//);
                if (source.initial) {
                    const [low, high] = source.initial.interval;
                    assert.ok(low <= ref.rate && ref.rate <= high);
                } else assert.equal(ref.rate, source.levelReport.rate);
            }
            const mob = registeredStats(id);
            for (const rush of [false, true]) {
                const defense = { armorRate: 75, hard: 650, soft: 150, mHard: 90, mSoft: 210,
                    res: 84, mres: 70, resist: { category: 50, element: 15 }, magicResist: { element: 80 } };
                const direct = m.rateCases.flatMap(({ rate }) => equippedSkillHit(m.kind, mob, defense,
                    { rate, rush, rule: defenseRule(m) }).map(value => value * plan.hits));
                assert.deepEqual(summaryDamage(plan, m, mob, defense, 100000, rush),
                    [Math.min(...direct), Math.max(...direct)]);
            }
            users.add(id);
            pairs.add(id + "/" + name);
        }
    }
    assert.equal(pairs.size, 317);
    assert.equal(users.size, 274);
    assert.equal(get(1567, "パルスストライク").variant, "ghost");
    assert.equal(get(1567, "パルスストライク").rateCases, undefined);
    assert.equal(get(1709, "ソニックブロー").hits, 3);
    assert.equal(get(2146, "ソニックブロー").divisions, 8);
    assert.equal(get(2147, "デモンストレーション").variableHits, true);
    assert.equal(get(2150, "パルスストライク").variant, "physical");
});
