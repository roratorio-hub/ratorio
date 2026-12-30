import assert from "node:assert/strict";
import { test } from "node:test";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { monsterSkillModel, registeredStats, isRangeEstimate, reportedSkillModel } from "../../engine/battle/monster-skill-defaults.js";
import { summaryPlan, summaryDamage, limitPlan } from "../../engine/battle/monster-skill-summary.js";
import { defenseRule, equippedSkillHit, tetraDamage } from "../../engine/battle/monster-skill-damage.js";
import { referenceEstimate } from "../../engine/battle/monster-reference-cases.js";

const get = (id, name) => monsterSkillModel(id, catalog(id), name);
const defense = { hard: 900, soft: 150, res: 265, mHard: 200, mSoft: 300, mres: 274, armorElement: 8,
    armorRate: 100, resist: { category: 40, element: 10 }, applicable: true, resistance: 50 };
const attack = { dealt: [10000, 12000] };

test("9技の比較は関連能力値が一致する個体だけ。全213組の初期値を各候補の個別計算と照合する", () => {
    const expected = { Mリフレクトダメージ: 52, テトラボルテックス: 45, ダークインパルス: 44, アースストレイン: 23,
        プレッシャー: 18, Mストームガスト: 13, ピアース: 11, ティオアプチャギ: 6, フェオリチャギ: 1 };
    const counts = {};
    for (const [id] of MonsterObjNew) {
        const c = catalog(id);
        for (const name of c?.skills ?? []) {
            if (!Object.hasOwn(expected, name)) continue;
            const m = get(id, name);
            if (!m?.rateCases) continue;
            counts[name] = (counts[name] ?? 0) + 1;
            const key = id + "/" + name;
            assert.equal(c.status, m.incomingEstimate ? "能力値に差あり" : "名前・能力値一致", key);
            assert.ok(isRangeEstimate(m) && !m.initial && !m.levelReport && !m.hold && !m.report, key);
            assert.ok(!reviewLevels[c.key]?.skills[name] && !withheldLevels[c.key]?.skills.includes(name), key);
            assert.ok(m.commonHit.source.startsWith("https://"), key);
            const plan = summaryPlan(name, m), mob = registeredStats(id);
            assert.equal(plan.reference, false, key);
            assert.equal(plan.hits, 1, key);
            if (m.retainLimit) assert.equal(limitPlan(m).field, "rate", key);
            for (const rush of [false, true]) {
                const values = m.rateCases.flatMap(({ rate, fixedDamage }) => {
                    if (m.kind === "tetra") return tetraDamage(mob, defense, { rate }).total;
                    if (m.kind === "pressure") return [fixedDamage];
                    if (m.kind === "reflect") return attack.dealt.map(n => n * rate / 200);
                    return equippedSkillHit(m.kind, mob, defense, { rate, rush, rule: defenseRule(m) });
                });
                assert.deepEqual(summaryDamage(plan, m, mob, defense, 50000, rush, attack),
                    [Math.min(...values), Math.max(...values)], key);
            }
        }
    }
    assert.deepEqual(counts, expected);
});

test("被弾報告を再現できない場合はテトラとダークインパルスの仮定を取り消す", () => {
    for (const [id, name, rates] of [[1871, "テトラボルテックス", [9910, 10000, 10695]], [2146, "ダークインパルス", [9000]]]) {
        const base = reportedSkillModel(id, catalog(id), name);
        assert.deepEqual(get(id, name).rateCases.map(c => c.rate), rates);
        assert.equal(referenceEstimate(base, name, () => null, registeredStats(id)), null);
        assert.equal(referenceEstimate(base, name, reportedSkillModel, { atk: 0, matk: 0 }), null);
        assert.equal(monsterSkillModel(id, { ...catalog(id), status: "能力値に差あり" }, name).rateCases, undefined);
    }
    assert.equal(get(1559, "テトラボルテックス").initial.rate, 10000);
    assert.equal(get(2332, "ダークインパルス").initial.sample.reportOnly, true);
});

test("個体別の反射条件・固定値と、別個体の比較条件を混ぜない", () => {
    const name = "Mリフレクトダメージ";
    const m = get(2152, name), plan = summaryPlan(name, m);
    assert.equal(summaryDamage(plan, m, {}, { ...defense, applicable: false }, 50000, false, attack), null);
    assert.equal(summaryDamage(plan, m, {}, defense, 50000, false, {}), null);
    assert.equal(get(2405, name).rateCases, undefined);
    const pressure = get(768, "プレッシャー");
    assert.equal(pressure.levelReport.level, 1);
    assert.deepEqual(summaryDamage(summaryPlan("プレッシャー", pressure), pressure, {}, defense, 50000, false), [800, 800]);
    assert.equal(get(619, "プレッシャー").rateCases, undefined);
    assert.equal(get(2152, "プレッシャー").rateCases[4].fixedDamage, 2000);
});

test("アースストレインでは敵Lvを一度だけ反映し、2分割を2命中にしない", () => {
    const id = 1320, name = "アースストレイン";
    const m = get(id, name);
    assert.equal(m.divisions, 2);
    assert.deepEqual(m.rateCases.map(c => c.rate), [21, 22, 23, 24, 25].map(x => x * registeredStats(id).level));
    assert.equal(get(1340, name).initial.rate, 4758);
});

test("反射・自爆・毒・設置技・デモニックヘルジャッジメントの91組を各条件で検算", () => {
    const expected = { リフレクトシールド: 36, インベナム: 13, Mセルフディストラクション: 14,
        デモニックヘルジャッジメント: 21, フロストフィールド: 7 };
    const counts = {};
    for (const [id] of MonsterObjNew) {
        const c = catalog(id);
        for (const name of c?.skills ?? []) {
            if (!Object.hasOwn(expected, name)) continue;
            const m = get(id, name);
            if (!isRangeEstimate(m)) continue;
            const mob = registeredStats(id), key = id + "/" + name;
            const plan = summaryPlan(name, m, mob.level);
            counts[name] = (counts[name] ?? 0) + 1;
            assert.ok(!m.initial && !m.levelReport && !m.hold && !m.report && !plan.reference, key);
            assert.equal(c.status, m.incomingEstimate ? "能力値に差あり" : "名前・能力値一致", key);
            const d = { ...defense, resist: { element: 25, longRange: 70 } };
            const calc = opts => equippedSkillHit(m.kind, mob, d, opts);
            let values;
            if (m.shield) {
                values = Array.from({ length: 10 }, (_, i) => calc({ ...attack, resistance: 50, rate: 13 + 3 * i, capped: true })).flat();
            } else if (m.trigger) {
                const limit = Math.ceil(mob.hp * m.trigger.below / 100) - 1;
                values = [1, limit];
            } else if (m.kind === "frostField") {
                values = [344444, 177777].flatMap(raw => calc({ raw }));
            } else if (m.kind === "judgement") {
                const ranges = m.chooseRange ? [false, true] : [true];
                values = ranges.flatMap(ranged => [1000, 10000].flatMap(rate => calc({ rate, rule: defenseRule(m, ranged) })));
                assert.equal(plan.cases.length, 2 * ranges.length);
            } else {
                values = [15, 150].flatMap(weaponBonus => calc({ rate: 100, rule: { ...defenseRule(m), weaponBonus } }));
            }
            assert.deepEqual(summaryDamage(plan, m, mob, d, 50000, false, attack), [Math.min(...values), Math.max(...values)], key);
        }
    }
    assert.deepEqual(counts, expected);
});
