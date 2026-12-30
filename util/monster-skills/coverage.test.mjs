// 試算値そのものの正しさは個別実測テストで確認する。このテストは全個体の
// 使用名・能力値と計算式を組み合わせ、入力不足やNaN、範囲の逆転を検出する。
import { test } from "node:test";
import { nonDamageFor } from "../../engine/battle/monster-non-damage.js";
import assert from "node:assert/strict";
import {
    MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_STR, MONSTER_DATA_INDEX_INT, MONSTER_DATA_INDEX_DEX,
    MONSTER_DATA_INDEX_HP, MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK,
} from "../../engine/const/EnumMonsterDataIndex.js";
import { ELM_ID_VANITY, ELM_ID_POISON, ELM_ID_PSYCO, ELM_ID_UNDEAD } from "../../engine/const/EnumElmId.js";
import { zokusei } from "../../engine/data/element-affinity.dat.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../../engine/monster/monster-skill.dat.js";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { monsterSkillModel, calculationGroup, automaticGroup, reviewSkillModel } from "../../engine/battle/monster-skill-defaults.js";
import { reportedSkills } from "../../engine/battle/monster-skill-conditions.js";
import { defenseRule, equippedSkillHit, tetraDamage } from "../../engine/battle/monster-skill-damage.js";

function checkPair(row, model, title) {
    const matk = row[MONSTER_DATA_INDEX_MATK];
    const mob = {
        level: row[MONSTER_DATA_INDEX_LEVEL], dex: row[MONSTER_DATA_INDEX_DEX], str: row[MONSTER_DATA_INDEX_STR], int: row[MONSTER_DATA_INDEX_INT],
        hp: row[MONSTER_DATA_INDEX_HP], atk: row[MONSTER_DATA_INDEX_ATK], matk,
        matkMin: Math.floor(matk * 0.7), matkMax: Math.floor(matk * 1.3),
    };
    // 未確認の技に与える仮の数値はテスト内に限定する。
    const options = {
        effect: model.effects?.[0],
        level: model.levelReport?.level ?? 1, enemyHp: mob.hp, currentHp: 100000, maxHp: 100000, dealt: [12000, 17200],
        quakeLevel: model.levelReport?.quake ? model.levelReport.level : 1, divisor: 1,
        raw: 10000, fixedDamage: model.initial?.fixedDamage ?? model.fixedDamage ?? 10000,
        rate: model.initial?.rate ?? model.levelReport?.rate ?? model.levelReport?.shieldRate ??
            model.reflection ?? model.rates?.[0] ?? model.proposals?.[0]?.rate ?? 100,
        rule: defenseRule(model), capped: model.capped,
    };
    const armors = model.kind === "corrupt" ? [ELM_ID_UNDEAD] : [ELM_ID_VANITY, ELM_ID_POISON, ELM_ID_PSYCO, ELM_ID_UNDEAD];
    for (const armorElement of armors) {
        const defense = {
            resist: { element: 30, category: 40, individual: 10 }, magicResist: { element: 30 },
            armorElement, armorRate: 100 + zokusei[armorElement * 10 + 1][model.element ?? ELM_ID_VANITY],
            ghost: armorElement === ELM_ID_PSYCO, hard: 1000, soft: 300, res: 70, mHard: 107, mSoft: 300, mres: 40,
        };
        const result = model.automaticInterval
            ? model.automaticInterval.map((rate, i) => equippedSkillHit(model.kind, mob, defense, { ...options, rate })[i])
            : model.kind === "tetra" ? tetraDamage(mob, defense, options).total
            : equippedSkillHit(model.kind, mob, defense, options);
        assert.ok(result.length === 2 && result.every(Number.isSafeInteger) && result[0] >= 0 && result[1] >= result[0],
            title + " 鎧属性" + armorElement + " 被ダメージ範囲 " + result);
    }
}

test("公式の掲載組と個別報告の全試算で被ダメージが非負整数の範囲になる", () => {
    const skills = new Set();
    const separate = new Map();
    let pairs = 0, automatic = 0;
    for (const row of MonsterObjNew) {
        const [id] = row;
        const catalog = getMonsterSkillCatalog(id);
        for (const form of getMonsterSkillVariants(id)) {
            for (const skill of form.skills) {
                const model = monsterSkillModel(id, form, skill);
                if (!model) continue;
                assert.ok(!model.initial && !model.levelReport, "別の形態の報告を流用しない");
                checkPair(row, model, "#" + id + " " + form.key + " " + skill);
            }
        }
        for (const skill of [...catalog.skills, ...reportedSkills(catalog)]) {
            const model = monsterSkillModel(id, catalog, skill);
            if (nonDamageFor(catalog, skill)) {
                assert.equal(model, null, "#" + id + " " + skill);
                separate.set(skill, (separate.get(skill) ?? 0) + 1);
            }
            if (!model) continue;
            checkPair(row, model, "#" + id + " " + skill);
            const preview = reviewSkillModel(id, catalog, skill);
            if (preview) checkPair(row, preview, "#" + id + " " + skill + " 掲載Lvの手動比較");
            if (!catalog.skills.includes(skill)) continue;
            skills.add(skill);
            pairs++;
            if (automaticGroup(calculationGroup(model))) automatic++;
        }
    }
    // 2026-12-30。形態限定の技や報告だけの技を含まない。公式で技が削除された場合は変更内容を確認する。
    const removed = ["ブレイクアーマー", "ブレイクヘルム", "ブレイクシールド", "メンタルブレイカー", "ワイドストーン", "ワイドブリーディング", "ドラゴンフィアー"];
    assert.deepEqual(removed.map(name => separate.get(name)), [198, 37, 53, 89, 210, 31, 74]);
    assert.equal(separate.get("チェンジアンデッドアタック"), 29);
    assert.equal(separate.get("Unknown-Skill"), 1);
    assert.equal(nonDamageFor({ key: "OTHER" }, "Unknown-Skill"), undefined);
    assert.equal(skills.size, 170 - removed.length);
    assert.equal(pairs, 10824 - 377 - 315);
    assert.equal(automatic, 8923 - 7 - 177);
});
