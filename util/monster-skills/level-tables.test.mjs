import assert from "node:assert/strict";
import { test } from "node:test";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { monsterSkillModel, registeredStats, isRangeEstimate } from "../../engine/battle/monster-skill-defaults.js";
import { defenseRule, equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { summaryPlan, summaryDamage, limitPlan } from "../../engine/battle/monster-skill-summary.js";
import { sharedLevelSkills } from "../../engine/battle/monster-skill-level-reports.js";
import { checkLevelTables } from "./check-level-tables.mjs";

const get = (id, name) => monsterSkillModel(id, catalog(id), name);

test("掲載Lv・個別報告・保留を上書きせず、攻撃側の基本値と被弾側の防御を各条件に反映", () => {
    const names = new Set(["テレキネシスアタック", "アンデッドアタック", "ファイアストーム", "グリムトゥース",
        "バッシュ", "アシッドテラー", "スピアブーメラン", "サイトラッシャー", "シャープシューティング", "ダーククロス",
        "スピアスタブ", "ナパームビート", "ボウリングバッシュ", "フロストノヴァ", "メテオアサルト", "Mポイズンバスター",
        "ファイアーピラー", "Mエレクトリックウォーク", "Mファイアーウォーク", "インティミデイト"]);
    const seen = new Set();
    let count = 0, limits = 0;
    for (const [id] of MonsterObjNew) {
        const c = catalog(id);
        for (const name of c?.skills ?? []) {
            if (!names.has(name)) continue;
            const m = get(id, name);
            if (!m?.levelTable && !m?.listedElements && !m?.hitChoices) continue;
            seen.add(name);
            count++;
            const key = id + "/" + name;
            assert.equal(c.status, m.incomingEstimate ? "能力値に差あり" : "名前・能力値一致", key);
            assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport && !m.hold && !m.report, key);
            assert.ok(!reviewLevels[c.key]?.skills[name] && !withheldLevels[c.key]?.skills.includes(name), key);
            const mob = registeredStats(id);
            const d = { hard: 690, soft: 120, mHard: 120, mSoft: 310, res: 53, mres: 79, armorRate: 75,
                resist: { category: 40, element: 20, longRange: 80 } };
            const plan = summaryPlan(name, m);
            if (m.retainLimit) {
                limits++;
                assert.equal(limitPlan(m).hits, 1);
            }
            for (const rush of [false, true]) {
                const values = plan.cases.flatMap(({rate, hits = 1, ranged}) =>
                    equippedSkillHit(m.kind, mob, d, { rate, rush, rule: defenseRule(m, ranged) }).map(n => n * hits));
                assert.ok(values.every(Number.isSafeInteger), key);
                assert.deepEqual(summaryDamage(plan, m, mob, d, 50000, rush), [Math.min(...values), Math.max(...values)], key);
                assert.deepEqual(summaryDamage(plan, m, mob, { ...d, skillResistance: 100 }, 50000, rush), [0, 0], key);
            }
        }
    }
    assert.deepEqual(seen, names);
    assert.equal(count, 667);
    assert.equal(limits, 30);
});

test("同名の実測と掲載Lvの区別、分割前合計・各発の区別", () => {
    const ghost = "テレキネシスアタック";
    const rows = get(2291, ghost).rateCases;
    assert.deepEqual(rows.map(c => c.rate), [200, 300, 500, 800, 1000]);
    assert.equal(rows[0].reports[0].id, 1693);
    assert.equal(get(1693, ghost).levelReport.level, 2);
    assert.deepEqual(get(1337, "アンデッドアタック").rateCases.map(c => c.rate), [100, 200, 300, 400, 500, 1000]);
    assert.deepEqual(get(2147, "アシッドテラー").rateCases.map(c => c.rate), [280, 360, 440, 520, 600]);
    assert.deepEqual(get(2146, "グリムトゥース").commonHit.cases.map(c => c.ranged), [false, false, true, true, true]);
    assert.deepEqual(get(1275, "ファイアストーム").hitChoices, [1, 3, 5]);
    assert.equal(get(2291, "ダーククロス").divisions, 2);
    assert.equal(get(1275, "メテオストーム").levelTable, undefined);
    assert.equal(get(592, "フロストダイバー").levelTable, undefined);
});

test("スキル説明の変更や欠損をLvごとに検出", () => {
    const { id: id_num, ref } = sharedLevelSkills.get("アシッドテラー");
    const levels = Object.fromEntries([280, 360, 440, 520, 600].map((value, i) => [i + 1, { label: "攻撃力", value }]));
    const data = { [ref]: { id_num, info: { SkillName: "アシッドテラー", MaxLv: 5 }, description: { levels } } };
    const differences = () => checkLevelTables(data).differences.filter(s => s.includes("アシッドテラー"));
    assert.deepEqual(differences(), []);
    delete levels[1];
    levels[5].value = 1000;
    assert.deepEqual(differences().map(s => s.split("　")[0]), ["アシッドテラー Lv1", "アシッドテラー Lv5"]);
});

test("プレッシャーのSPだけの変更、通常版ストームガストの倍率変更も検出する", () => {
    const lines = Object.fromEntries([800, 1100, 1400, 1700, 2000].map((hp, i) =>
        [i + 1, ["ダメージ " + hp + " / 現在SP - " + (20 + i * 5) + "%"]]));
    const levels = Object.fromEntries(Array.from({ length: 10 }, (_, i) =>
        [i + 1, { label: "攻撃力", value: 120 + 50 * i }]));
    const skills = {
        PA_PRESSURE: { id_num: 367, info: { SkillName: "プレッシャー", MaxLv: 5 }, description: { percent_lines: lines } },
        WZ_STORMGUST: { id_num: 89, info: { SkillName: "ストームガスト", MaxLv: 10 }, description: { levels } },
    };
    const diff = () => checkLevelTables(skills).differences.filter(s => /プレッシャー|ストームガスト/.test(s));
    assert.deepEqual(diff(), []);
    lines[2][0] = "ダメージ 1100 / 現在SP - 20%";
    levels[9].value++;
    assert.deepEqual(diff().map(s => s.split("　")[0]), ["プレッシャー Lv2", "ストームガスト Lv9"]);
});
