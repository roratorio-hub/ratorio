import { test } from "node:test";
import assert from "node:assert/strict";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { ELM_ID_UNDEAD } from "../../engine/const/EnumElmId.js";
import { monsterSkillModel, registeredStats, automaticGroup, calculationGroup } from "../../engine/battle/monster-skill-defaults.js";
import { equippedSkillHit, defenseRule } from "../../engine/battle/monster-skill-damage.js";
import { summaryPlan, summaryDamage } from "../../engine/battle/monster-skill-summary.js";
import { statusEffectModel } from "../../engine/battle/monster-field-skills.js";
import { acidRate } from "../../engine/battle/monster-physical-skills.js";
import { physicalReferences, physicalReference } from "../../engine/battle/monster-physical-references.js";
import { checkLevelTables } from "./check-level-tables.mjs";

const skill = (id, name) => monsterSkillModel(id, catalog(id), name);
const acid = "アシッドデモンストレーション";
const def = { hard: 1000, soft: 0, armorRate: 25, resist: { category: 70 }, vit: 100 };

test("4thの念鎧とボス耐性の仮定でADSの1発を照合。10発の報告を別個体に固定しない", () => {
    const m = skill(1829, acid), stats = registeredStats(1829);
    const hit = (vit, extra = {}) => equippedSkillHit(m.kind, stats, { ...def, vit, ...extra }, { rule: defenseRule(m), fromVit: true });
    assert.deepEqual([0, 50, 100, 120, 150].map(acidRate), [0, 700, 1400, 1680, 1680]);
    assert.deepEqual(hit(0), [0, 0]);
    assert.deepEqual(hit(50), [7186, 11244]);
    assert.deepEqual(hit(100), [14498, 22613]);
    assert.deepEqual(hit(120), hit(150));
    assert.deepEqual(hit(100), hit(100, { res: 500 }));
    assert.ok(hit(100, { mres: 500 })[1] < hit(100)[1]);
    assert.deepEqual(summaryDamage(summaryPlan(acid, m), m, stats, def, 50000, false), [144980, 226130]);
    assert.deepEqual(summaryPlan(acid, skill(2147, acid)).cases.map(c => c.hits), [1, 10]);
    assert.ok(skill(1185, acid).incomingEstimate);
    assert.deepEqual(summaryPlan(acid, skill(1185, acid)).cases.map(c => c.hits), [1, 10]);
    assert.deepEqual(equippedSkillHit(m.kind, stats, { ...def, vit: 0 }, { rule: defenseRule(m), rate: 1400 }), hit(100));
});

test("幻影80階のみ。無口なマヤーの報告は10発を1回分にして3連打と分離", () => {
    const m = skill(1716, acid), mob = registeredStats(1716);
    assert.ok(m.report && !catalog(1716).skills.includes(acid));
    assert.equal(m.hits, 10);
    assert.equal(m.reportedCasts, 3);
    assert.equal(skill(1441, acid), null);
    assert.equal(skill(1864, acid).reportedCasts, undefined);
    const defense = { ...def, hard: 0, mHard: 200, mres: 300, energyRate: 30, resist: { category: 75, element: 15 } };
    assert.deepEqual(summaryDamage(summaryPlan(acid, m), m, mob, defense, 100000, false), [492720, 812590]);
    assert.equal(physicalReference(m, acid, { ...mob, hp: 1 }, 1716, catalog(1716).key), null);
});

test("4thの約12,000と約5,000×3を同名技の表と比較。別個体や能力値変更時は候補を転用しない", () => {
    for (const [id, name, parts, observed] of [[1829, "Mマグマイラプション", 1, 12000], [1830, "Mアローストーム", 3, 5000]]) {
        const model = skill(id, name), mob = registeredStats(id);
        for (const c of model.rateCases) {
            const [lo, hi] = equippedSkillHit(model.kind, mob, { ...def, armorRate: parts === 1 ? 100 : 25 },
                { rule: defenseRule(model, c.ranged), rate: c.rate });
            assert.ok(Math.floor(lo / parts) <= observed && Math.floor(hi / parts) >= observed);
        }
        assert.equal(physicalReference(model, name, { ...mob, atk: mob.atk + 1 }, id, catalog(id).key), null);
        assert.equal(physicalReference(model, name, mob, id, "OTHER"), null);
    }
    assert.ok(skill(1184, "Mマグマイラプション").incomingEstimate);
    assert.ok(!skill(1184, "Mマグマイラプション").initial);
});

test("石化耐性は成功時の減少率と別。25%の下限をまたぐ3回分を過大計上しない", () => {
    const name = "ワイドストーン", m = statusEffectModel(catalog(1337), name);
    assert.equal(skill(1337, name), null);
    const loss = (currentHp, stoneResistance, armorElement = 0) =>
        equippedSkillHit(m.kind, {}, { ...def, stoneResistance, armorElement }, { maxHp: 10099, currentHp, ticks: 3 })[0];
    assert.equal(loss(10099, 99), 300);
    assert.equal(loss(10099, 100), 0);
    assert.equal(loss(10099, 0, ELM_ID_UNDEAD), 0);
    assert.equal(loss(2700, 0), 175);
    assert.equal(loss(2000, 0), 0);
    assert.ok(m.stoneLoss);
});

test("追加160組の一覧が個別の倍率・距離・命中数・装備による計算と一致", () => {
    const counts = new Map();
    const names = new Set([...physicalReferences.keys(), acid, "ストーンカース"]);
    const d = { ...def, mHard: 100, soft: 150, mSoft: 80, res: 120, mres: 80, resist: { category: 30, longRange: 80 } };
    for (const [id] of MonsterObjNew) for (const name of catalog(id).skills) {
        if (!names.has(name)) continue;
        const m = skill(id, name);
        if (!m?.vitEstimate && !m?.stoneLoss && !m?.playerTableTrial) continue;
        assert.equal(catalog(id).status, m.incomingEstimate ? "能力値に差あり" : "名前・能力値一致");
        assert.ok(!m.initial && !m.levelReport && !m.hold && automaticGroup(calculationGroup(m)));
        counts.set(name, (counts.get(name) ?? 0) + 1);
        const mob = registeredStats(id);
        const hp = 10099;
        const rows = m.rateCases ?? m.damageCases.map(c => c.options);
        const expected = rows.flatMap(c => {
            const options = { rule: defenseRule(m, c.ranged), rate: m.vitEstimate ? 1400 : c.rate, maxHp: hp, currentHp: hp };
            return equippedSkillHit(m.kind, mob, d, options).map(v => v * (c.hits ?? c.ticks ?? 1));
        });
        assert.deepEqual(summaryDamage(summaryPlan(name, m), m, mob, d, hp, false),
            [Math.min(...expected), Math.max(...expected)], id + " " + name);
    }
    assert.deepEqual(Object.fromEntries(counts), { Mアローストーム: 34, Mマグマイラプション: 25, Mファントムスラスト: 30,
        Mフェイタルメナス: 3, [acid]: 23, ストーンカース: 45 });
});

test("敵版の数値出現・プレイヤー版の倍率変更・ADSの命中数変更を分けて検出", () => {
    const levels = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [i + 1, { label: "攻撃力", value: 500 + 50 * i }]));
    const data = {
        NC_MAGMA_ERUPTION: { id_num: 5006, info: { SkillName: "マグマイラプション", MaxLv: 5 }, description: { levels } },
        NPC_MAGMA_ERUPTION: { id_num: 733, info: { SkillName: "Mマグマイラプション" }, description: {} },
        CR_ACIDDEMONSTRATION: { id_num: 490, info: { SkillName: acid, MaxLv: 10 }, description: { percent_lines: { 1: ["攻撃回数 1回"] } } },
    };
    const changes = () => checkLevelTables(data).differences.filter(s => /マグマイラプション|デモンストレーション Lv1　/.test(s));
    assert.deepEqual(changes(), []);
    levels[1].value++;
    data.NPC_MAGMA_ERUPTION.description.levels = levels;
    data.CR_ACIDDEMONSTRATION.description.percent_lines[1] = ["攻撃回数 2回"];
    assert.equal(changes().length, 3);
});
