import { test } from "node:test";
import assert from "node:assert/strict";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_MDEF_DIV, MONSTER_DATA_INDEX_ELEMENT } from "../../engine/const/EnumMonsterDataIndex.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { monsterSkillModel, registeredStats, calculationGroup, automaticGroup, canUseDatabase } from "../../engine/battle/monster-skill-defaults.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";

test("敵側の防御値だけ異なる33体。直接攻撃の推定を掲載Lvや個体の実測に変換しない", () => {
    const ids = new Set(), names = new Set();
    let count = 0;
    for (const [id] of MonsterObjNew) {
        const c = catalog(id);
        if (!c?.incomingStats) continue;
        for (const name of c.skills) {
            const m = monsterSkillModel(id, c, name);
            if (!m?.incomingEstimate) continue;
            const key = id + "/" + name;
            assert.equal(c.status, "能力値に差あり", key);
            assert.ok(c.defenseOnly && !m.hold && !m.levelReport && !m.initial && !m.report, key);
            assert.ok(!["reflect", "maxPain"].includes(m.kind), key);
            assert.ok(!canUseDatabase(m, c, name) && automaticGroup(calculationGroup(m)), key);
            const mob = registeredStats(id);
            const plan = summaryPlan(name, m, mob.level);
            assert.equal(plan.reference, false, key);
            const range = summaryDamage(plan, m, mob, { hard: 710, soft: 100, mHard: 90, mSoft: 210,
                vit: 100, res: 10, mres: 30, armorRate: 100, resist: { category: 50 } }, 100000, false, { targets: 2 });
            assert.ok(range?.every(Number.isSafeInteger) && range[1] >= range[0] && range[0] >= 0, key);
            for (const changed of [{ incomingStats: false }, { defenseOnly: false }, { key: "OTHER" }]) {
                assert.ok(!monsterSkillModel(id, { ...c, ...changed }, name)?.incomingEstimate, key);
            }
            count++;
            ids.add(id);
            names.add(name);
        }
    }
    assert.deepEqual([count, ids.size, names.size], [92, 33, 48]);
});

test("登録値の編集後に古い照合結果を使わず、公式ID未確認・反射・個別保留も残す", () => {
    const id = 1038, skill = "サンダーストーム", original = catalog(id);
    const raw = MonsterObjNew[id];
    const fields = Array.from({ length: MONSTER_DATA_INDEX_MDEF_DIV - MONSTER_DATA_INDEX_LEVEL + 1 },
        (_, i) => MONSTER_DATA_INDEX_LEVEL + i);
    for (const field of [...fields, MONSTER_DATA_INDEX_ELEMENT]) {
        const before = raw[field];
        try {
            raw[field] = before + 1;
            assert.ok(!catalog(id).incomingStats);
            assert.ok(!monsterSkillModel(id, original, skill)?.incomingEstimate);
        } finally {
            raw[field] = before;
        }
    }
    assert.ok(monsterSkillModel(id, original, skill).incomingEstimate);
    assert.ok(!catalog(978).incomingStats);
    for (const [other, name] of [[964, "リフレクトシールド"], [1039, "グラウンドアタック"]]) {
        assert.equal(calculationGroup(monsterSkillModel(other, catalog(other), name)), "manual");
    }
});
