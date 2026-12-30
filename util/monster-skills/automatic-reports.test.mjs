import assert from "node:assert/strict";
import { test } from "node:test";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { monsterSkillModel, registeredStats, calculationGroup } from "../../engine/battle/monster-skill-defaults.js";
import { defenseRule, equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { listedExamples, otherExamples, referenceRates } from "../../engine/battle/monster-skill-examples.js";
import { summaryPlan, summaryDamage, limitPlan, limitCalculation } from "../../engine/battle/monster-skill-summary.js";

const get = (id, name, changes) => monsterSkillModel(id, { ...catalog(id), ...changes }, name);
const plan = (id, name) => summaryPlan(name, get(id, name), registeredStats(id).level);

test("Mジャックフロストの推定幅は既存の3体や深海の魔女の表示数を上書きしない", () => {
    const name = "Mジャックフロスト";
    for (const id of [1884, 2090, 2157]) {
        const model = get(id, name);
        assert.equal(calculationGroup(model), "common");
        assert.deepEqual(plan(id, name).cases, [{ rate: 2800 }, { rate: 3200 }]);
        assert.equal(model.divisions, undefined);
        assert.equal(model.levelReport, undefined);
        assert.equal(get(id, name, { status: "未対応" }).automaticInterval, undefined);
        assert.deepEqual(summaryDamage(plan(id, name), model, { matk: 100 }, { resist: {}, armorRate: 100 }, 100, false), [1960, 4160]);
    }
    for (const id of [1037, 1326, 1344]) assert.equal(calculationGroup(get(id, name)), "preset");
    const witch = get(1702, name);
    assert.equal(witch.divisions, 5);
    assert.equal(plan(1702, name).hits, 1);
    assert.deepEqual(summaryDamage(plan(1702, name), witch, { matk: 100 }, { resist: {}, armorRate: 100 }, 100, false), [2100, 3900]);
});

test("イグニッションの距離とレヤックのHP条件を合算しない", () => {
    const name = "Mイグニッションブレイク";
    for (const id of [1233, 1243]) {
        assert.deepEqual(plan(id, name).cases, [{ rate: 1000, ranged: false }, { rate: 750, ranged: false }, { rate: 500, ranged: true }]);
        assert.equal(get(id, name, { status: "未対応" }).commonHit, undefined);
    }
    assert.equal(calculationGroup(get(1229, name)), "player");
    assert.equal(get(1242, name).commonHit, undefined);
    const combo = plan(1681, "ヘルジャッジメント");
    assert.deepEqual(combo.cases.map(c => [c.level, c.rate, c.hits ?? combo.hits]), [[5, 500, 1], [10, 1000, 1]]);
});

test("異形カトリの被弾例を同名技の連続攻撃として比較。メテオの不一致は保留", () => {
    const id = 1610;
    for (const [name, hits, rate, armorRate, amount] of [
        ["ナパームバルカン", 5, 120, 100, 35000], ["ナパームバルカン", 5, 120, 25, 10000],
        ["ウォーターボール", 25, 250, 100, 10000],
    ]) {
        const model = get(id, name);
        assert.equal(model.hits, hits);
        assert.equal(model.levelReport.rate, rate);
        const defense = { armorRate, mHard: 95, resist: { category: 65 } };
        const range = equippedSkillHit(model.kind, registeredStats(id), defense, { rate, rule: defenseRule(model) });
        assert.ok(range[0] <= amount && amount <= range[1]);
        assert.deepEqual(summaryDamage(plan(id, name), model, registeredStats(id), defense, 100, false), range.map(n => n * hits));
    }
    assert.equal(get(id, "メテオストーム").levelReport, undefined);
});

test("コラプトの不死鎧比較はガーリンのEC前後の値を再現し、本人の報告と区別", () => {
    const name = "コラプトアンデッド";
    const model = get(2347, name);
    const limit = limitPlan(model);
    assert.equal(calculationGroup(model), "manual");
    assert.equal(model.armorReport, undefined);
    assert.equal(get(2083, name).initial.rate, 150);
    assert.equal(get(2086, name).armorReference, undefined);
    assert.equal(get(2347, name, { status: "未対応" }).armorReference, undefined);
    const [ref] = referenceRates({ name, model, limit });
    for (const [energyRate, damage] of [[0, 282033], [30, 197424]]) {
        const def = { armorElement: 0, resist: {}, energyRate };
        const calc = limitCalculation(limit, model, {}, def, 188022, false);
        assert.deepEqual(calc.totalAt(ref.rate), [damage, damage]);
        assert.equal(def.armorElement, 0);
    }
});

test("他個体の掲載Lv比較はLvを重複させず、個体の初期値や被弾報告を優先", () => {
    const name = "グリムトゥース";
    const model = get(660, name);
    const examples = listedExamples(660, name, model);
    assert.deepEqual(examples.map(x => x.sample.level), [5]);
    assert.equal(defenseRule(examples[0].plan.model).ranged, true);
    assert.equal(model.levelReport, undefined);
    assert.deepEqual(listedExamples(660, name, { ...model, hold: true }), []);
    assert.deepEqual(listedExamples(660, name, { ...model, element: -1 }), []);
    assert.deepEqual(listedExamples(660, name, { ...model, divisions: 9 }), []);
    const bolt = "ナパームバルカン";
    assert.equal(otherExamples(501, bolt, get(501, bolt))[0].sample.id, 1610);
    assert.deepEqual(listedExamples(501, bolt, get(501, bolt)), []);
    assert.deepEqual(listedExamples(368, bolt, get(368, bolt)), []);
});

test("堕落した天使ウミウシは公式欄外。雪嵐天使の使用欄や3体の倍率を流用しない", () => {
    const name = "Mジャックフロスト";
    const enemy = get(1914, name);
    assert.equal(calculationGroup(enemy), "manual");
    assert.ok(enemy.report);
    assert.equal(enemy.divisions, 5);
    assert.deepEqual(enemy.observedBounds, [485, 900]);
    assert.equal(plan(1914, name).reference, true);
    assert.equal(enemy.commonHit, undefined);
    assert.equal(get(1893, name), null);
});

test("未測定の分割技は同じ資料の総倍率を1回だけ適用し、個体の分割設定は空のまま", () => {
    for (const [id, name, split, rate] of [[2155, "Mダイヤモンドダスト", 5, 3000],
        [2146, "Mダーククロー", 3, 4930], [2529, "Mダイヤモンドダスト", 5, 3000]]) {
        const model = get(id, name);
        const [trial] = otherExamples(id, name, model);
        assert.equal(trial.plan.hits, 1);
        assert.equal(trial.plan.cases[0].rate, rate);
        assert.equal(trial.plan.model.divisions, split);
        assert.equal(model.divisions, undefined);
        assert.deepEqual(otherExamples(id, name, { ...model, divisions: 2 }), []);
        assert.deepEqual(otherExamples(id, name, { ...model, source: "別の資料" }), []);
    }
});

test("Mリフレクトダメージは指定個体だけ初期10%。他個体では100%と10%を別に比較", () => {
    const name = "Mリフレクトダメージ";
    assert.equal(get(2405, name).reflection, 10);
    const model = get(2152, name);
    assert.equal(model.reflection, undefined);
    const limit = limitPlan(model);
    const refs = referenceRates({ name, model, limit });
    const attack = { dealt: [10000, 12000] };
    const calc = (applicable) => limitCalculation(limit, model, {}, { applicable, resistance: 50 }, 11000, false, attack);
    assert.equal(calc(false).inactive, true);
    assert.deepEqual(refs.map(p => calc(true).totalAt(p.rate)), [[500, 600], [5000, 6000]]);
});

test("他個体を使う全比較で出典・命中数・Lv重複と、対象の個別報告の優先を確認", () => {
    for (const [id] of MonsterObjNew) {
        for (const name of catalog(id).skills) {
            const model = get(id, name);
            if (!model) continue;
            const reports = otherExamples(id, name, model);
            const listed = listedExamples(id, name, model, reports);
            assert.ok(!reports.length || !listed.length);
            assert.equal(new Set(listed.map(({ sample }) => sample.level)).size, listed.length);
            for (const { sample, plan } of [...reports, ...listed]) {
                const tag = "#" + id + " " + name + " ← #" + sample.id;
                assert.notEqual(id, sample.id, tag);
                assert.match(sample.source, /^https:\/\//, tag);
                assert.equal(sample.element, model.element, tag);
                assert.ok(Number.isInteger(plan.hits) && plan.hits > 0, tag);
                assert.equal(plan.hits, sample.hits, tag);
                if (model.hitReport) assert.equal(plan.hits, model.hits, tag);
                if (sample.database) {
                    assert.equal(calculationGroup(get(sample.id, name)), "database", tag);
                    assert.equal(plan.model.levelReport.level, sample.level, tag);
                    assert.equal(model.levelReport, undefined, tag);
                }
            }
        }
    }
});
