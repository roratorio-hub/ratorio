import { test } from "node:test";
import assert from "node:assert/strict";
import { compareRecords } from "./ragnaplace.mjs";
import { ELM_ID_UNDEAD, ELM_ID_VANITY } from "../../engine/const/EnumElmId.js";
import { getMonsterSkillCatalog as lookup } from "../../engine/monster/monster-skill.dat.js";
import { calculationGroup, monsterSkillModel, registeredStats, reportedSkillModel, resolveMeasurement } from "../../engine/battle/monster-skill-defaults.js";
import { ragnaPlaceUrl } from "../../engine/battle/monster-skill-level-reports.js";
import { repeatedSpellModel, spellRateBounds } from "../../engine/battle/monster-spell-ranges.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { equippedSkillHit, defenseRule } from "../../engine/battle/monster-skill-damage.js";
import { totalForHits } from "../../engine/battle/monster-skill-view.js";

const get = (id, name) => monsterSkillModel(id, lookup(id), name);

test("プラズマラットと夜間闘技場の攻撃は個別の被弾値と能力値を再検査する", () => {
    for (const [id, name, rate, interval, rejected] of [
        [1100, "サンダーストーム", 100, [82, 144], 150],
        [1571, "Mイグニッションブレイク", 1000, [972, 1433], 750],
        [1584, "ファイアーボルト", 100, [62, 113], 120],
    ]) {
        const model = get(id, name);
        assert.equal(calculationGroup(model), "player");
        assert.equal(model.initial.rate, rate);
        assert.deepEqual(model.initial.interval, interval);
        const { sample } = model.initial;
        const stats = registeredStats(id);
        assert.equal(resolveMeasurement(model, stats, { ...sample, rate: rejected }), null);
        assert.equal(resolveMeasurement(model, { ...stats, hp: stats.hp + 1 }, sample), null);
    }
    assert.deepEqual(get(1100, "サンダーストーム").initial.sample.observations.map(o => o.value), [338, 368]);
    assert.equal(get(1584, "ファイアーボルト").initial.sample.hits, 10);
});

test("命中数は合計倍率に変換せず、1発ごとの減算と切り捨てを済ませてから合計する", () => {
    const name = "ヘヴンズドライブ", id = 1275;
    const model = get(id, name);
    assert.equal(calculationGroup(model), "multi");
    assert.equal(model.levelReport, undefined);
    assert.deepEqual(model.hitRange, [1, 5]);
    const defense = { mHard: 175, mSoft: 253, mres: 32, armorRate: 75, resist: { category: 60 } };
    const mob = registeredStats(id);
    const one = equippedSkillHit("spell", mob, defense, { rule: defenseRule(model), rate: 125 });
    const result = summaryDamage(summaryPlan(name, model), model, mob, defense, 100000, false);
    assert.deepEqual(result, [one[0], one[1] * 5]);
    assert.deepEqual(result, totalForHits(one, model.hitRange));
    assert.deepEqual(totalForHits(one, 2), one.map(x => x * 2));
    assert.deepEqual(summaryDamage(summaryPlan(name, model), model, mob, { ...defense, armorRate: 0 }, 1, false), [0, 0]);
    const base = reportedSkillModel(id, lookup(id), name);
    for (const patch of [{ element: 3 }, { hold: true }, { hits: 3 }, { divisions: 2 }, { report: {} },
        { levelReport: {} }, { initial: {} }, { hitReport: "記事" }, { proposals: [{ rate: 100 }] }]) {
        assert.equal(repeatedSpellModel({ ...base, ...patch }, name, lookup(id).key), null);
    }
    for (let id = 570; id <= 574; id++) assert.equal(get(id, name).hitRange, undefined);
    assert.equal(get(617, name).levelReport.level, 5);
});

test("不死鎧のソウルストライクは同じ命中数でも2通りの倍率を比較し、掲載Lvがあれば固定する", () => {
    const name = "ソウルストライク";
    const model = get(326, name);
    assert.deepEqual(spellRateBounds(model, ELM_ID_VANITY), [100, 100]);
    assert.deepEqual(spellRateBounds(model, ELM_ID_UNDEAD), [105, 150]);
    assert.deepEqual(spellRateBounds(model, ELM_ID_UNDEAD, 3), [125, 130]);
    assert.equal(spellRateBounds(model, ELM_ID_UNDEAD, 6), null);
    const known = get(104, name);
    const fixed = 100 + 5 * known.levelReport.level;
    assert.deepEqual(spellRateBounds(known, ELM_ID_UNDEAD), [fixed, fixed]);
    for (const current of [known, model]) {
        const mob = registeredStats(326);
        const plan = summaryPlan(name, current);
        const defense = { armorElement: ELM_ID_UNDEAD, armorRate: 100, resist: {} };
        const top = current === known ? fixed : 150;
        const hit = equippedSkillHit("spell", mob, defense, { rule: defenseRule(current), rate: top });
        assert.equal(summaryDamage(plan, current, mob, defense, 1, false)[1], hit[1] * (current.hits ?? 5));
    }
    const napalm = get(501, "ナパームバルカン");
    assert.deepEqual(spellRateBounds(napalm, ELM_ID_UNDEAD), [80, 120]);
    assert.deepEqual(spellRateBounds(napalm, ELM_ID_UNDEAD, 3), [100, 100]);
});

test("掲載Lv・ID・識別名の変更で再生成を中止する", () => {
    const id = 141, gameId = 1131;
    const { key, skills } = lookup(id);
    const row = { skill: "ヘヴンズドライブ", skillId: 91, ref: "WZ_HEAVENDRIVE", state: "Chasing", condition: "Anytime", level: 5 };
    const check = change => compareRecords([{ key, calculatorId: id, gameId, stats: registeredStats(id),
        source: ragnaPlaceUrl(gameId), rows: [{ ...row, ...change }] }], { official: { [key]: { skills, ids: [gameId] } } });
    assert.doesNotThrow(() => check({}));
    for (const change of [{ skillId: 90 }, { ref: "WZ_EARTHSPIKE" }, { level: 20 }, { level: 0 }]) {
        assert.throws(() => check(change), /命中数と掲載Lv/);
    }
});

test("三次職のセリアは通常、オーラ、MVPで区別し、超越前の記録を転用しない", () => {
    const name = "Mサイキックウェーブ";
    for (const [id, rate, interval] of [
        [937, 1824, [1670, 1827]], [950, 2830, [2477, 3443]], [1344, 5947, [5635, 6364]],
    ]) {
        const { initial } = get(id, name);
        assert.equal(initial.sample.historical, true);
        assert.equal(initial.rate, rate);
        assert.deepEqual(initial.interval, interval);
    }
    assert.equal(get(1283, name).initial, undefined);
    const raydric = get(1340, name).initial;
    assert.equal(raydric.sample.observations.length, 2);
    assert.deepEqual(raydric.interval, [5386, 5867]);
    assert.equal(raydric.rate, 5591);
    assert.equal(get(1331, name).initial.rate, 551);
});

test("自動試算が命中数・距離や他個体の倍率の仮定に限られるMVPを再現できる", async () => {
    const { findBosses } = await import("../../engine/battle/monster-boss-search.js");
    const { mvpAttacks } = await import("../../engine/battle/monster-mvp-attacks.js");
    const auto = mvpAttacks().filter(row => row.automatic && !row.reportOnly);
    const only = findBosses("", "mvpRange").map(row => row.id);
    const expected = new Set(auto.map(row => row.id));
    for (const row of auto) {
        if (!row.model.distanceEstimate && !row.model.hitRange && !row.model.rateCases && !row.model.damageCases) expected.delete(row.id);
    }
    assert.deepEqual(new Set(only), expected);
    assert.ok(only.includes(1470) && only.includes(592) && only.includes(1860) && only.includes(2529));
    const name = "Mイグニッションブレイク";
    const model = get(1470, name);
    assert.deepEqual(summaryPlan(name, model).cases, [
        { rate: 1000, ranged: false }, { rate: 750, ranged: false }, { rate: 500, ranged: true },
    ]);
    assert.equal(get(1242, name).distanceEstimate, undefined);
});

test("フロストフィールドは壁役と支援の被弾を別々に比較し、ペスカの実測にはしない", async () => {
    const { frostExamples } = await import("../../engine/battle/monster-field-skills.js");
    const name = "フロストフィールド";
    const model = get(2529, name);
    assert.equal(model.initial, undefined);
    assert.equal(model.levelReport, undefined);
    assert.deepEqual(summaryPlan(name, model).cases.map(c => c.raw), frostExamples.map(x => x.raw));
    assert.deepEqual(frostExamples.map(x => x.raw), [344444, 177777]);
    for (const { element, raw, observed } of frostExamples) {
        const defense = { armorRate: 100, resist: { element } };
        assert.deepEqual(equippedSkillHit(model.kind, {}, defense, { raw }), [observed, observed]);
    }
});

test("命中数や距離を仮定する全個体で耐性を増やしても試算の上下限は増えない", async () => {
    const { MonsterObjNew } = await import("../../engine/monster/monster.dat.js");
    const { getMonsterSkillVariants } = await import("../../engine/monster/monster-skill.dat.js");
    const checked = new Set();
    for (const [id] of MonsterObjNew) {
        const base = lookup(id);
        for (const catalog of [base, ...getMonsterSkillVariants(id)]) {
            for (const name of catalog?.skills ?? []) {
                if (catalog !== base && base?.skills.includes(name)) continue;
                const model = monsterSkillModel(id, catalog, name);
                if (!model?.hitRange && !model?.distanceEstimate) continue;
                const key = id + " " + name;
                const plan = summaryPlan(name, model);
                assert.ok(plan?.cases.length >= 2, key);
                for (const armorElement of [ELM_ID_VANITY, ELM_ID_UNDEAD]) {
                    const calculate = (category, armorRate = 100, skillResistance = 0) => summaryDamage(plan, model, registeredStats(id), {
                        armorElement, armorRate, skillResistance, vit: 100, hard: 500, soft: 120, res: 50, mHard: 85, mSoft: 253,
                        mres: 50, resist: { category },
                    }, 100000, false);
                    const baseRange = calculate(0), reduced = calculate(60);
                    assert.ok(baseRange && reduced && reduced.every((v, i) => v <= baseRange[i]), key);
                    if (model.distanceEstimate) {
                        const compare = (ranged, longRange) => summaryDamage({
                            ...plan, cases: plan.cases.filter(row => row.ranged === ranged),
                        }, model, registeredStats(id), { armorElement, armorRate: 100, resist: { longRange } }, 100000, false);
                        assert.deepEqual(compare(false, 80), compare(false, 0), key);
                        assert.ok(compare(true, 80)[1] < compare(true, 0)[1], key);
                        assert.ok(compare(true, 80)[1] < compare(false, 80)[0], key);
                    }
                    // Mイグニッションブレイクでは鎧相性の後にLv＋Str部分が加算される。
                    if (model.kind === "spell") assert.deepEqual(calculate(0, 0), [0, 0], key);
                    assert.deepEqual(calculate(0, 100, 100), [0, 0], key);
                }
                checked.add(key);
            }
        }
    }
    assert.equal(checked.size, 751);
});
