import { test } from "node:test";
import assert from "node:assert/strict";
import { mvpAttacks, attackExamples, examplePlan } from "../../engine/battle/monster-mvp-attacks.js";
import { statusEffectModel, fieldSkill, effectDamage } from "../../engine/battle/monster-field-skills.js";
import { getMonsterSkillCatalog as catalog, getMonsterSkillVariants as forms } from "../../engine/monster/monster-skill.dat.js";
import { findBosses } from "../../engine/battle/monster-boss-search.js";
import { monsterSkillModel, calculationGroup } from "../../engine/battle/monster-skill-defaults.js";
import { attackRecord } from "../../engine/battle/monster-attack-records.js";
import { reportedSkills } from "../../engine/battle/monster-skill-conditions.js";
import { summaryDamage } from "../../engine/battle/monster-skill-summary.js";

const rows = mvpAttacks();
const find = (id, name) => rows.find(r => r.id === id && r.name === name);
test("MVPの各形態と報告技を照合し、同じ登録と技は重複させない", () => {
    const expected = new Set();
    const members = findBosses("", "mvp");
    for (const { id } of members) {
        for (const form of [catalog(id), ...forms(id)]) {
            for (const name of [...form.skills, ...reportedSkills(form)]) {
                if (monsterSkillModel(id, form, name) || attackRecord(form, name)) expected.add(id + "/" + name);
            }
        }
    }
    assert.equal(new Set(rows.map(r => r.id)).size, members.length);
    assert.equal(rows.length, expected.size);
    assert.deepEqual(new Set(rows.map(r => r.id + "/" + r.name)), expected);
    for (const row of rows) {
        assert.equal([row.plan, row.limit, row.recorded].filter(Boolean).length, 1, row.id + row.name);
        if (row.review) {
            assert.equal(row.review.plan.reference, true);
            assert.ok(row.review.model.levelReport.preview);
            assert.ok(!row.automatic || row.model.commonHit);
        }
    }
    assert.equal(find(1242, "パルスストライクII").reportOnly, true);
    assert.equal(find(592, "アースクエイク").review.model.levelReport.level, 2);
    assert.equal(find(592, "アースクエイク").automatic, false);
    assert.deepEqual(attackRecord(catalog(1345), "デモニックイービルランド").options.map(v => v[1]), [20000, 30000]);
    assert.deepEqual(find(1345, "デモニックイービルランド").limit.alternatives.map(r => r.landMode), ["fixed", "element"]);
    assert.ok(find(2333, "ワイドブラッド").plan.reference);
});

test("別の個体の報告を使うのは同名、同種、同属性、同じ分割方式のときだけ", () => {
    const row = find(2063, "グランドダークネス");
    const example = attackExamples(row.name).find(r => r.id === 479);
    assert.equal(example.level, 10);
    const trial = examplePlan(row, example);
    assert.equal(trial.hits, 3);
    assert.equal(trial.model, row.model);
    assert.ok(row.automatic && !row.model.levelReport && !row.model.initial);
    assert.deepEqual(row.model.hitRange, [1, 3]);
    for (const diff of [{ element: -1 }, { name: "グランドクロス" }, { kind: "spell" }, { divisions: 8 }]) {
        assert.equal(examplePlan(row, { ...example, ...diff }), null);
    }
    const pending = new Set(findBosses("", "mvpRange").map(b => b.id));
    const matches = rows.filter(r => pending.has(r.id) && attackExamples(r.name).some(s => examplePlan(r, s)));
    assert.deepEqual(new Set(matches.map(r => r.id)), pending);
});

test("状態成立後は別集計で、出血・毒の種類を足し合わせない", () => {
    for (const skill of ["ドラゴンフィアー", "ワイドストーン", "ワイドブリーディング"]) {
        assert.ok(!rows.some(row => row.name === skill));
        assert.equal(attackRecord({ skills: [skill] }, skill), null);
    }
    const bleed = statusEffectModel(catalog(101), "ドラゴンフィアー");
    assert.equal(calculationGroup(bleed), "status");
    assert.deepEqual(effectDamage(bleed.effects[0], 100), [200, 800]);
    const smoke = fieldSkill("Mポイズンスモーク", "ECO_ANGRA_MANTIS");
    assert.match(smoke.note, /20秒/);
    assert.deepEqual(smoke.effects.map(e => effectDamage(e, 10001)), [[1, 1], [300, 300]]);
    const row = find(2146, "Mポイズンスモーク");
    assert.match(row.model.note, /未確認/);
    assert.ok(!row.automatic);
    assert.deepEqual(summaryDamage(row.plan, row.model, {}, {}, 10001, false), [1, 300]);
    assert.deepEqual(fieldSkill("Mホワイトインプリズン").effects.map(e => effectDamage(e, 1)[0]), [400, 800, 1200, 1600, 2000]);
});

test("マレフィックノヴァは範囲から分割数を決めず、3種の防御で1発ずつ逆算する", () => {
    for (const id of [2428, 2628]) {
        const row = find(id, "マレフィックノヴァ");
        assert.ok(!row.automatic && !row.model.divisions);
        assert.deepEqual(row.limit.alternatives.map(r => r.kind), ["melee", "ranged", "spell"]);
        assert.ok(row.limit.alternatives.every(r => r.hits === 1));
        assert.ok(attackRecord(catalog(id), row.name));
    }
});

test("Mジャックフロストは別個体の幅を表示し、Mイグニッションブレイクは距離と倍率が対応する", () => {
    const row = find(1884, "Mジャックフロスト");
    const examples = attackExamples(row.name);
    assert.deepEqual(examples.map(r => r.id), [1037, 1326, 1344]);
    assert.deepEqual(examplePlan(row, examples[0]).cases, [{ rate: 2800 }, { rate: 3200 }]);
    assert.equal(row.group, "common");
    assert.deepEqual(row.model.automaticInterval, [2800, 3200]);
    assert.equal(row.model.initial, undefined);
    assert.equal(row.model.levelReport, undefined);
    const fire = find(1275, "Mイグニッションブレイク");
    const trials = attackExamples(fire.name).filter(r => r.id === 1229);
    assert.deepEqual(trials.map(r => examplePlan(fire, r).cases[0]), [
        { rate: 1000, ranged: false }, { rate: 750, ranged: false }, { rate: 500, ranged: true },
    ]);
});
