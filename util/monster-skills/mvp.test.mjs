import test from "node:test";
import assert from "node:assert/strict";
import { getMonsterSkillCatalog as catalog } from "../../engine/monster/monster-skill.dat.js";
import { automaticGroup, calculationGroup, monsterSkillModel, registeredStats, resolveMeasurement } from "../../engine/battle/monster-skill-defaults.js";
import { defenseRule, equippedSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { matchingLevels, ratesBelow } from "../../engine/battle/monster-skill-observation.js";
import { poisonSequence } from "../../engine/battle/monster-field-skills.js";
import { attackRecord } from "../../engine/battle/monster-attack-records.js";

const get = (id, skill) => monsterSkillModel(id, catalog(id), skill);

test("ミストレスは30発、女王と女帝・同名別個体は区別する", () => {
    const jt = get(294, "ユピテルサンダー");
    assert.equal(jt.levelReport.level, 28);
    assert.equal(jt.hits, 30);
    assert.notEqual(calculationGroup(get(1865, "ユピテルサンダー")), "levels");
    assert.equal(get(569, "ブランディッシュスピア").levelReport.rate, 300);
    assert.equal(get(569, "ヘヴンズドライブ").hits, 5);
    assert.equal(get(574, "ヘヴンズドライブ").levelReport, undefined);
    assert.equal(get(456, "ストームガスト").levelReport.rate, 570);
    const water = get(399, "ウォーターボール");
    assert.equal(water.levelReport.level, 5);
    assert.equal(water.chasing.levelReport.level, 3);
    assert.equal(water.chasing.levelReport.rate, 190);
    assert.equal(water.levelReport.rate, 250);
});

test("共通初撃の仮定・同名技1発・命中数だけの記録を別集計にする", () => {
    for (const [id, skill] of [[995, "致命的な傷"], [1079, "スプラッシュアタック"], [1237, "レンジアタック"]]) {
        const m = get(id, skill);
        assert.equal(m.commonHit.rate, 100);
        assert.equal(m.levelReport, undefined);
        assert.ok(automaticGroup(calculationGroup(m)));
        assert.equal(monsterSkillModel(id, { ...catalog(id), skills: [] }, skill), null);
        assert.ok(!automaticGroup(calculationGroup(monsterSkillModel(id, { ...catalog(id), status: "形態指定" }, skill))));
    }
    const meteor = get(374, "メテオストーム");
    assert.equal(meteor.levelReport.rate, 125);
    assert.equal(meteor.hits, 15);
    assert.equal(calculationGroup(meteor), "database");
    for (const [skill, hits] of [["ダークストライク", 5], ["ダークサンダー", 12]]) {
        const m = get(2127, skill);
        assert.equal(m.hits, hits);
        assert.equal(calculationGroup(m), "manual");
        assert.ok(m.hitReport);
    }
    assert.equal(get(2073, "コラプトアンデッド").proposals[0].rate, 150);
    assert.deepEqual(get(2347, "コラプトアンデッド").proposals, []);
});

test("耐性を変えた2条件で照合。ミグエルでは掲載Lv5の200%を使わない", () => {
    for (const [id, skill, rate, interval, ranges] of [
        [1036, "ダークサンダー", 66, [52, 93], [[6930, 12870], [4158, 7722]]],
        [1242, "デモンストレーション", 312, [273, 364], [[15880, 22903], [11113, 15824]]],
        [1528, "Mサイキックウェーブ", 1288, [991, 1841], [[1399, 2599], [659, 1224]]],
    ]) {
        const model = get(id, skill);
        const { sample } = model.initial;
        const stats = registeredStats(id);
        assert.equal(model.initial.rate, rate);
        assert.deepEqual(model.initial.interval, interval);
        assert.equal(sample.conditional, true);
        assert.equal(model.levelReport, undefined);
        assert.equal(resolveMeasurement(model, { ...stats, matk: stats.matk + 1 }, sample), null);
        const options = { rate, rule: defenseRule(model), armorAfterMdef: model.armorAfterMdef };
        assert.deepEqual(sample.observations.map(({ defense }) =>
            equippedSkillHit(model.kind, stats, { armorRate: id === 1528 ? 75 : 100, resist: {}, ...defense }, options)), ranges);
    }
    assert.deepEqual(ratesBelow(n => [n * 3, n * 6], 10), [1, 3]);
    assert.equal(ratesBelow(() => [10, 11], 10), null);
    assert.equal(ratesBelow(() => [0, 0], 0), null);
});

test("星座の塔のEQは3発分の候補を重複なく残し、念鎧とECだけを適用", () => {
    for (const [id, quakeTotals, energyRate, expected] of [
        [1856, [3000], 18, [144709, 216435]], [1866, [2500, 3000], 0, [118626, 212858]],
    ]) {
        const m = get(id, "アースクエイク");
        assert.deepEqual(m.initial.quakeTotals, quakeTotals);
        const d = { ghost: true, energyRate, hard: 5000, mHard: 1000, resist: { element: 95, category: 80 } };
        assert.deepEqual(equippedSkillHit(m.kind, registeredStats(id), d, { quakeTotals }), expected);
        assert.equal(resolveMeasurement(m, { ...registeredStats(id), atk: 1 }, m.initial.sample), null);
    }
    assert.equal(get(592, "アースクエイク").initial, undefined);
});

test("赤いハエの9割を別難易度や別攻撃に転用しない。通常毒はHP25%で止まる", () => {
    const skill = "ブレイジングイラプション";
    assert.equal(get(1997, skill).gravityReport.percent, 90);
    assert.equal(get(1953, skill).gravityReport, undefined);
    assert.equal(get(1997, "グラデュアルグラビティ").gravityReport, undefined);
    assert.equal(get(1998, "エイムドシャワー").gravityReport, undefined);
    const inputs = { maxHp: 10001, currentHp: 2700, ticks: 3 };
    assert.deepEqual(poisonSequence(inputs).map(i => i.remaining), [2547, 2501, 2501]);
    assert.equal(poisonSequence({ ...inputs, currentHp: 900 })[0].remaining, 900);
    assert.ok(attackRecord(catalog(1345), "デモニックイービルランド").options);
    assert.equal(attackRecord(catalog(1346), "デモニックイービルランド").options, undefined);
    assert.equal(attackRecord(catalog(1346), "イービルランド"), null);
});

test("混沌のバフォメットのEQは分散と単独の両報告で絞る。人数と3発の配分は別", () => {
    const skill = "アースクエイク";
    const m = get(1694, skill);
    assert.deepEqual(m.initial.quakeTotals, [3000]);
    const check = targets => equippedSkillHit("earthquake", registeredStats(1694),
        { resist: {}, ghost: true, energyRate: 24 }, { quakeTotals: [3000], targets });
    assert.deepEqual(check(2), [68661, 102492]);
    assert.deepEqual(check(1), [137323, 204984]);
    for (const count of [0, 1.5, -1, NaN]) assert.throws(() => check(count), RangeError);
    assert.deepEqual(get(1607, skill).initial.quakeTotals, [7500, 9000]);
    assert.deepEqual(get(1598, skill).initial.quakeTotals, [3000, 3500]);
    assert.deepEqual(get(1579, skill).initial.quakeTotals, [3000, 3500, 4000]);
    assert.equal(get(56, skill).levelReport.level, 5);
    assert.equal(get(56, skill).initial, undefined);
    assert.equal(get(592, skill).levelReport, undefined);
    assert.equal(get(1694, "ヘルジャッジメント").initial.rate, 1000);
    assert.deepEqual(get(1694, "ヘルジャッジメント").initial.interval, [901, 1092]);
    assert.equal(get(1694, "ダークブレス").levelReport.level, 3);
});

test("ブラッドドレインの鎧相性は素手部分にも適用し、ポイズンスポアの残る28と区別", () => {
    function damage(id, skill, armorRate, soft = 0) {
        const m = get(id, skill);
        return equippedSkillHit(m.kind, registeredStats(id), { armorRate, soft, resist: {} },
            { rate: m.commonHit?.rate ?? m.initial.rate, rule: defenseRule(m) });
    }
    assert.deepEqual(damage(1168, "ブラッドドレイン", 0), [1, 1]);
    assert.deepEqual(damage(1168, "ブラッドドレイン", 50), [2558, 3771]);
    for (const s of ["ポイズンアタック", "ポイズンブロー"]) {
        assert.deepEqual(damage(267, s, 0), [28, 28]);
        assert.deepEqual(damage(267, s, 0, 40), [1, 1]);
    }
    assert.equal(get(1567, "ヴァンパイアギフト").initial.rate, 500);
    assert.equal(get(1715, "アシッドブレス").initial.level, 1);
});

test("個体の命中数と7分割前の総倍率、掲載倍率と実測優先を区別", () => {
    const wave = "Mサイキックウェーブ";
    for (const [id, hits, rate] of [[1567, 7, 784], [1573, 5, 757], [1533, 7, 1320], [1715, 7, 295], [1673, 7, 494]]) {
        const m = get(id, wave);
        assert.equal(m.initial.sample.hits ?? m.hits, hits);
        assert.equal(m.initial.rate, rate);
        assert.equal(m.initial.sample.conditional, true);
    }
    const ray = get(1673, "Mレイオブジェネシス");
    assert.equal(ray.divisions, 7);
    assert.equal(ray.initial.rate, 2072);
    assert.ok(ray.report);
    assert.equal(get(1670, "ダークストライク").initial.sample.hits, 5);
    assert.equal(get(1670, "ダークストライク").initial.rate, 100);
    assert.deepEqual(get(1670, "エナジードレイン").initial.interval, [145, 220]);
    assert.equal(get(1577, "ファイアーボルト").hits, 10);
    assert.equal(calculationGroup(get(1577, "ファイアーボルト")), "manual");
    assert.equal(get(1036, "ダークサンダー").initial.rate, 66);
    assert.equal(get(57, "ダークサンダー").levelReport.rate, 100);
    assert.equal(get(57, "ダークサンダー").levelReport.hits, 12);
    assert.equal(get(1414, "ダークサンダー").singleHit.rate, 100);
    assert.equal(get(181, "ファイアーピラー").levelReport.rate, 140);
    assert.equal(get(181, "デモンストレーション").levelReport.rate, 200);
    assert.equal(get(10, "アシッドテラー").levelReport.rate, 600);
    assert.equal(get(67, "砂まき").levelReport.rate, 130);
});

test("仮Lv式は基本倍率を除いて区間を内側に丸め、式に該当しない実測を残す", () => {
    const spiral = { baseRate: 100, perLevel: 50, maxLevel: 5 };
    assert.deepEqual(matchingLevels(spiral, [276, 400]), [4, 5]);
    assert.deepEqual(matchingLevels(spiral, [150, 150]), [1, 1]);
    assert.deepEqual(matchingLevels(spiral, [1, 60000]), [1, 5]);
    assert.equal(matchingLevels(spiral, [151, 199]), null);
    assert.equal(matchingLevels(spiral, [351, 390]), null);
    assert.equal(matchingLevels({}, [100, 100]), null);
});


test("狂乱が成立した後のHP減少は直接攻撃の自動件数に加算しない", () => {
    for (const id of [2149, 2150, 2164, 2544]) {
        const m = get(id, "Mフライデーナイトフィーバー");
        assert.equal(m.statusPercent, 1);
        assert.equal(calculationGroup(m), "status");
        assert.equal(automaticGroup(calculationGroup(m)), false);
    }
});

test("将軍デヒョンの終盤約5万を通常時のグラウンドアタックに決め打ちしない", () => {
    const model = get(1039, "グラウンドアタック");
    assert.equal(calculationGroup(model), "manual");
    const damage = rate => equippedSkillHit(model.kind, registeredStats(1039), {
        armorRate: 100, resist: { element: 75 },
    }, { rule: defenseRule(model), rate });
    assert.deepEqual(damage(model.perLevel * model.maxLevel), [26378, 38159]);
    assert.ok(damage(1441)[1] < 50000);
    assert.ok(damage(1442)[1] >= 50000);
});

test("EQは3発の戦闘ログ全体を再現する。既存のLv表に合わない場合は実効倍率の区間を使う", () => {
    for (const [id, expected, totals] of [
        [1060, [526, 645], [1578, 1935]],
        [1036, [773, 803], [2319, 2409]],
    ]) {
        const m = get(id, "アースクエイク");
        const { interval, quakeRange, quakeTotals, sample } = m.initial;
        assert.equal(quakeRange, true);
        assert.deepEqual(interval, expected);
        assert.deepEqual(quakeTotals, totals);
        const stats = registeredStats(id);
        const partial = { ...sample, observations: sample.observations.slice(0, 2) };
        assert.equal(resolveMeasurement(m, stats, partial), null);
        assert.equal(resolveMeasurement(m, stats, { ...sample, quakeLog: false }), null);
        const range = equippedSkillHit("earthquake", stats, { resist: {}, energyRate: 30, ghost: true }, { targets: 2, quakeTotals });
        for (const { value, historicalFog } of sample.observations) {
            const [lo, hi] = range.map(n => historicalFog ? Math.floor(n * 0.75) : n);
            assert.ok(lo <= value && value <= hi);
            if (historicalFog) assert.ok(value < range[0], "現行の試算は旧フォグ軽減を含まない");
        }
    }
    assert.deepEqual(get(1058, "アースクエイク").initial.quakeTotals, [2000, 2500, 3000]);
});

test("超越前のMレイジェネは7分割前。三次通常ランデルの倍率を同名の別個体に転用しない", () => {
    const skill = "Mレイオブジェネシス";
    for (const [id, expected, interval] of [[936, 4589, [4555,4913]], [1361, 16584, [16251,18509]]]) {
        const model = get(id, skill);
        assert.equal(model.divisions, 7);
        assert.equal(model.initial.sample.historical, true);
        assert.equal(model.initial.rate, expected);
        assert.deepEqual(model.initial.interval, interval);
        assert.equal(resolveMeasurement(model, { ...registeredStats(id), hp: 1 }, model.initial.sample), null);
    }
    for (const id of [949, 1282]) assert.equal(get(id, skill).initial, undefined);
});

test("平原の念鎧のログは3発とも合う候補だけを使い、地下洞窟には流用しない", () => {
    const skill = "アースクエイク";
    const { initial } = get(1880, skill);
    assert.deepEqual(initial.quakeTotals, [4000]);
    assert.deepEqual(initial.interval, [1173, 1354]);
    const hit = (quakeLevel, divisor) => equippedSkillHit("earthquake", registeredStats(1880),
        { ghost: true }, { quakeLevel, divisor, targets: 1 });
    const [low, high] = hit(7, 3);
    assert.deepEqual([low, high], [46420, 68586]);
    for (const n of [60327, 47169, 51789]) assert.ok(low <= n && n <= high);
    assert.ok(hit(6, 3)[1] < 60327);
    assert.ok(hit(8, 3)[0] > 47169);
    assert.ok(low > 44000 && initial.sample.comparisonSource);
    assert.equal(get(1883, skill).initial, undefined);
});

test("今回のMVP5体は掲載Lvと公式の共通Lv1を区別し、他のスキルに転用しない", () => {
    for (const [id, skill, rate] of [[1267, "ホーリーライト", 125], [1469, "トマホーク投げ", 100], [2149, "チャージアロー", 150]]) {
        const model = get(id, skill);
        assert.equal(calculationGroup(model), "common");
        assert.equal(model.commonHit.rate, rate);
        assert.match(model.commonHit.source, /rotool\.gungho\.jp\/skill/);
        assert.equal(model.levelReport, undefined);
    }
    assert.equal(get(1413, "ファイアーボール").levelReport.rate, 1000);
    assert.equal(get(1416, "サンダーストーム").levelReport.hits, 20);
    // #2223 は掲載Lv20を移さず、使用Lv未確認の命中数の幅を使う。
    const pulse = get(1469, "パルスストライク");
    assert.equal(pulse.levelReport, undefined);
    assert.equal(pulse.initial, undefined);
    assert.deepEqual(pulse.rateCases.map(row => row.rate), [100, 300, 500]);
    const storm = get(2223, "サンダーストーム");
    assert.equal(storm.levelReport, undefined);
    assert.deepEqual(storm.hitRange, [1, 20]);
    const fireball = get(2222, "ファイアーボール");
    assert.equal(fireball.levelReport, undefined);
    assert.equal(fireball.initial, undefined);
    assert.deepEqual(fireball.rateCases.map(row => row.rate), [240, 280, 320, 1000]);
    const quake = get(1469, "アースクエイク");
    assert.ok(!quake.initial && !quake.levelReport && quake.damageCases.length > 1);
    const cloud = get(1267, "Mクラウドキル");
    assert.equal(calculationGroup(cloud), "common");
    assert.equal(cloud.initial, undefined);
    assert.equal(cloud.levelReport, undefined);
    assert.equal(cloud.rateCases.length, 7);
});

test("インベナムの追加ダメージは乱数の外で一度だけ足し、毒耐性などの軽減を適用", () => {
    const skill = "インベナム";
    const model = get(371, skill);
    assert.equal(model.levelReport.rate, 100);
    assert.equal(defenseRule(model).weaponBonus, 150);
    assert.equal(defenseRule(get(358, skill)).weaponBonus, 135);
    const mob = { level: 100, str: 50, atk: 1000 };
    const hit = (rule, element) => equippedSkillHit("melee", mob, { resist: { element }, armorRate: 100 }, { rate: 100, rule });
    assert.deepEqual(hit(defenseRule(model), 0), [1100, 1500]);
    assert.deepEqual(hit(defenseRule(model), 50), [625, 825]);
    assert.equal(get(498, skill).levelReport, undefined);
    assert.deepEqual(hit(defenseRule(get(498, skill)), 0), [950, 1350]);
});

test("4thの報告条件を照合し、使用Lvや未確認の別個体に転用しない", () => {
    assert.equal(get(1825, "キリングオーラ").initial.fixedDamage, 200000);
    for (const [id, name, interval] of [[1826, "Mレイオブジェネシス", [2223, 3095]],
        [1828, "Mサイキックウェーブ", [622, 923]]]) {
        const model = get(id, name);
        assert.deepEqual(model.initial.interval, interval);
        assert.equal(model.levelReport, undefined);
        assert.equal(resolveMeasurement(model, { ...registeredStats(id), matk: 1 }, model.initial.sample), null);
    }
    for (const [id, skill] of [[574, "ガイデッドアタック"], [1033, "サイレンスアタック"]]) {
        const model = get(id, skill);
        assert.equal(model.commonHit.rate, 100);
        assert.equal(model.levelReport, undefined);
        assert.equal(calculationGroup(model), "common");
        assert.equal(monsterSkillModel(id, { ...catalog(id), status: "形態指定" }, skill).commonHit, undefined);
    }
    const current = get(1347, "デモニックヘルジャッジメント");
    assert.equal(current.initial, undefined);
    assert.equal(current.levelReport, undefined);
    assert.equal(current.ranged, true);
    assert.match(current.rateCases[1].reports[0].basis, /旧実測/);
    assert.equal(calculationGroup(get(1852, "デモニックヘルジャッジメント")), "manual");
});

test("2019年のフェンリルのテトラで4属性を検査し、現行の使用技には加えない", () => {
    // https://siarodiary.blog.fc2.com/blog-entry-359.html の上下限を含む6点
    const observation = (part, value, mHard, mSoft, armorElement, element, category = 50) =>
        ({ part, value, defense: { mHard, mSoft, armorElement, resist: { element, category } } });
    const sample = { element: 0, conditional: true, rangeOnly: true, observations: [
        observation(0, 7219, 5, 237, 3, 5), observation(1, 2557, 5, 237, 3, 5), observation(2, 9808, 5, 237, 3, 5), observation(3, 4568, 5, 251, 0, 0),
        observation(0, 1578, 0, 269, 8, 5, 40), observation(0, 2418, 15, 251, 0, 50),
    ] };
    assert.deepEqual(resolveMeasurement(get(1559, "テトラボルテックス"), { matk: 2250 }, sample).interval, [561, 639]);
    assert.equal(get(786, "テトラボルテックス"), null);
});

test("威力未確認の技は現装備で致死になる境界だけ逆算。念鎧とEC、毒鎧、魔法無効を反映", async () => {
    const { limitPlan, skillLimits } = await import("../../engine/battle/monster-skill-summary.js");
    const defense = { armorRate: 100, armorElement: 0, hard: 0, soft: 0, resist: {} };
    const check = (model, patch) => skillLimits(limitPlan(model), model, { atk: 1000, matk: 1000 },
        { ...defense, ...patch }, 7000, false);
    const aura = { kind: "fixed", manualFixed: true };
    assert.deepEqual(check(aura, { ghost: true, energyRate: 30 }), { possible: 40000, certain: 40000 });
    assert.deepEqual(check({ kind: "venom", manualRate: true }, { armorRate: 0 }), { zero: true });
    const magic = { kind: "spell", conditional: true, hits: 7 };
    assert.deepEqual(check(magic, { magicImmune: true }), { zero: true });
    assert.deepEqual(check(magic, { mSoft: 0, mHard: 0 }), { possible: 77, certain: 143 });
    assert.equal(limitPlan({ ...magic, hold: true }), null);
    assert.equal(limitPlan({ ...magic, chooseKind: true }), null);
    const bomb = { kind: "selfDestruct", conditional: true };
    const explode = hp => skillLimits(limitPlan(bomb), bomb, { hp }, { ...defense, armorRate: 25 }, 7000, false);
    assert.deepEqual(explode(28000), { possible: 28000, certain: 28000 });
    assert.deepEqual(explode(27999), { zero: false });
});

test("4thのクリティカルスラッシュは既存式のまま。概数1個からの倍率確定は避ける", () => {
    // https://ro-eagle.hatenablog.com/entry/2026/07/24/111530
    for (const [id, ghost, expected] of [[1825, false, 302385], [1825, true, 75597], [1827, true, 7338]]) {
        const { kind } = get(id, "クリティカルスラッシュ");
        const [min, max] = equippedSkillHit(kind, registeredStats(id), { ghost, resist: {} });
        assert.ok(min <= expected && expected <= max);
    }
    for (const [id, name, value] of [[1829, "Mマグマイラプション", 12000], [1830, "Mアローストーム", 15000]]) {
        const model = get(id, name);
        const sample = { element: model.element, conditional: true, rangeOnly: true,
            observations: [{ value, defense: { armorElement: 8, hard: 1000, resist: { category: 70 } } }] };
        assert.equal(resolveMeasurement(model, registeredStats(id), sample), null);
        assert.equal(calculationGroup(model), "common");
        assert.ok(!model.initial && !model.levelReport);
        assert.deepEqual([...new Set(model.rateCases.map(c => c.rate))],
            id === 1829 ? [500, 550] : [1480, 1560, 1640, 1720, 1800]);
    }
});

test("装備破壊を除外し、射程の仮説と反射耐性・反射上限を区別する", async () => {
    const { summaryPlan, summaryDamage } = await import("../../engine/battle/monster-skill-summary.js");
    assert.equal(get(35, "ブレイクアーマー"), null);
    const mob = registeredStats(1257);
    const skill = "ワイドクリティカルウーンズ", model = get(1257, skill), plan = summaryPlan(skill, model, mob.level);
    const defense = { hard: 0, soft: 0, armorRate: 100, resist: { longRange: 50 } };
    assert.ok(plan.reference);
    const compare = row => summaryDamage({ ...plan, cases: [row] }, model, mob, defense, 10000, false);
    const [close, far] = plan.cases.map(compare);
    assert.ok(close[1] > far[1]);
    assert.deepEqual(summaryDamage(plan, model, mob, defense, 10000, false), [far[0], close[1]]);
    const mirror = { kind: "reflect", magic: true, reflection: 100, capped: true };
    const reflect = applicable => summaryDamage(summaryPlan("マジックミラー", mirror), mirror,
        { level: 50, hp: 2000 }, { applicable, resistance: 20 }, 10000, false, { dealt: [1000, 2000] });
    assert.equal(reflect(false), null);
    assert.deepEqual(reflect(true), [800, 1000]);
});

test("全対象技で計算・条件比較・逆算を区別し、攻撃種別や与ダメージの仮定を混ぜない", async () => {
    const { limitPlan, skillLimits, summaryPlan } = await import("../../engine/battle/monster-skill-summary.js");
    const model = (kind, fields = {}) => ({ kind, conditional: true, ...fields });
    const gravity = model("gravity");
    const limits = limitPlan(gravity).alternatives;
    const d = { armorElement: 0, armorRate: 100, energyRate: 30, resist: {} };
    assert.deepEqual(limits.map(plan => skillLimits(plan, gravity, {}, d, 10001, false).possible), [51, 34, 21]);
    const corrupt = model("corrupt");
    assert.equal(skillLimits(limitPlan(corrupt), corrupt, {}, d, 10000, false).possible, 143);
    assert.equal(d.armorElement, 0);
    const divine = model("melee", { chooseKind: true, divisions: 3 });
    assert.deepEqual(limitPlan(divine).alternatives.map(row => row.kind), ["melee", "ranged", "spell"]);
    const acid = get(1829, "アシッドデモンストレーション");
    assert.deepEqual(limitPlan(acid).alternatives.map(row => row.hits), [1, 10]);
    const mirror = { kind: "reflect" };
    const result = skillLimits(limitPlan(mirror), mirror, {}, { applicable: true, resistance: 50 },
        2000, false, { dealt: [5000, 10000] });
    assert.deepEqual(result, { possible: 40, certain: 80 });
    const held = get(1340, "アシッドブレス");
    assert.equal(summaryPlan("アシッドブレス", held, 190), null);
    assert.match(limitPlan(held).unit, /実測不一致/);
    const pulse = limitPlan(get(1567, "パルスストライク"));
    assert.equal(pulse.kind, "ghostPulse");
    assert.equal(pulse.element, 8);
});
