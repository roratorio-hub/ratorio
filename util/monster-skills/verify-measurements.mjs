// 既存の個体別測定と試算欄の両方を使う。追加の資料なしで再検査できる。
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { monsterSkillModel } from "../../engine/battle/monster-skill-defaults.js";
import { playerMeasurements, venomMeasurements } from "../../engine/battle/monster-skill-measurements.js";
import { describeSkillElement } from "../../engine/battle/monster-skill-view.js";
import { gravityReports } from "../../engine/battle/monster-field-skills.js";
import { databaseLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { levelReports, ragnaPlaceUrl } from "../../engine/battle/monster-skill-level-reports.js";

export function checkGravityReports(lookup) {
    const ids = new Set();
    for (const row of gravityReports) {
        const catalog = lookup(row.id);
        const label = "#" + row.id + " " + row.skill;
        assert.ok(!ids.has(row.id), label + " 重複");
        assert.equal(catalog.key, row.key, label + " 公式キーを再確認");
        assert.ok(catalog.skills.includes(row.skill), label + " 使用名を再確認");
        const model = monsterSkillModel(row.id, catalog, row.skill);
        assert.equal(model?.gravityReport, row, label + " 報告と登録内容を再確認");
        ids.add(row.id);
    }
    return ids.size;
}

export function checkLevelReports(lookup, report) {
    const rows = [];
    const keys = new Set();
    for (const { key, skills, mobId, source, otherSource } of levelReports) {
        assert.ok(!keys.has(key), key + " 使用Lvの報告が重複");
        keys.add(key);
        const ids = MonsterObjNew.filter(([id]) => lookup(id).key === key);
        assert.equal(ids.length, 1, key + " 登録の対応が変化");
        const [[id, name]] = ids;
        if (report && mobId) assert.deepEqual(report.official[key]?.ids, [mobId], key + " ゲーム内IDの対応が変化");
        const catalog = lookup(id);
        for (const [skill, level] of Object.entries(skills)) {
            const model = monsterSkillModel(id, catalog, skill);
            assert.equal(model?.levelReport?.level, level, key + " " + skill + " の使用Lv・個体・計算式を再確認");
            const lower = model.levelReport.lower;
            rows.push({ id, name, skill, level: lower ? lower.level + "～" + level : level, source, otherSource });
        }
    }
    return rows;
}

// 実測の追加や登録内容の変更で自動試算から外れた掲載Lvを検出する。
export function checkDatabaseLevels(lookup, report) {
    let count = 0;
    for (const [key, { id, gameId, skills }] of Object.entries(databaseLevels)) {
        const catalog = lookup(id);
        assert.equal(catalog.key, key, key + " 個体の対応が変化");
        if (report) assert.deepEqual(report.official[key]?.ids, [gameId], key + " ゲーム内IDの対応が変化");
        for (const [skill, { level, chasing, others }] of Object.entries(skills)) {
            const label = key + " " + skill;
            const model = monsterSkillModel(id, catalog, skill);
            const applied = model?.levelReport;
            assert.equal(model?.chasing?.levelReport?.level, chasing?.level, label + " 追跡中");
            assert.ok(applied?.database, label + " 実測・登録・計算式を再確認して掲載Lvの一覧を更新してください");
            assert.equal(applied.level, level, label);
            assert.deepEqual(model.variants?.map(v => v.levelReport.level),
                others && [level, ...others.map(v => v.level)], label + " 掲載Lv候補");
            assert.equal(applied.source, ragnaPlaceUrl(gameId), label);
            count++;
        }
    }
    return count;
}

export function checkMeasurements(lookup) {
    const rows = [];
    const seen = new Set();
    const byKey = new Map();
    for (const [id] of MonsterObjNew) {
        const entry = lookup(id);
        if (entry.status !== "名前・能力値一致") continue;
        if (!byKey.has(entry.key)) byKey.set(entry.key, []);
        byKey.get(entry.key).push(id);
    }
    for (const sample of playerMeasurements) {
        const { key, skill, reportOnly } = sample;
        const label = key + " " + skill;
        assert.ok(!seen.has(label), label + " 測定定義が重複");
        seen.add(label);
        const ids = byKey.get(key);
        assert.equal(ids?.length, 1, label + " 登録の対応が変化");
        const [id] = ids;
        const catalog = lookup(id);
        const model = monsterSkillModel(id, catalog, skill);
        assert.equal(!!model?.report, !!reportOnly, label + " 公式の記載が変化");
        assert.ok(model?.initial?.sample === sample, label + " 試算を再確認してください");
        for (const [i, group] of (sample.conditions ?? [sample]).entries()) {
            const { interval, rate, fixedDamage, quakeTotals, bounds } = model.initial.results[i];
            assert.ok(group.observations.length, label + " 条件が空");
            const proposal = sample.conditions ? model.proposals[i] : model.proposals?.length === 1 ? model.proposals[0] : null;
            // プレイヤー版の威力を敵の実測値と等しいものとして検査しない。
            if (proposal && !model.playerReference) assert.equal(rate, proposal.rate, label + " 個体別の比較候補と推定結果の差");
            rows.push({
                id, name: catalog.name, skill, reportOnly: !!reportOnly,
                element: describeSkillElement(model), conditions: group.observations.length,
                interval, rate, fixedDamage, quakeTotals, bounds, source: sample.source,
            });
        }
    }
    return rows;
}

// 調整前の上位精霊の測定結果は、公式掲載・登録対応・実測一致の3条件を維持した場合だけ扱う。
export function checkVenomSamples(lookup, report) {
    const found = new Set();
    for (const row of report.evidence) {
        if (row.skillId !== 706 || row.tag !== "prior" || !row.listed) continue;
        for (const id of row.calculatorIds) {
            const catalog = lookup(id);
            const label = "#" + id + " " + catalog.name + " " + row.skill;
            const model = monsterSkillModel(id, catalog, row.skill);
            const result = model?.initial;
            assert.equal(catalog.key, row.key, label + " 個体の対応が変化");
            assert.ok(result?.sample.spirit, label + " 参考値が未登録または不一致");
            assert.equal(result.sample.source, row.source, label + " 出典");
            assert.equal(result.sample.observations[0].value, row.observed, label + " 観測値");
            assert.deepEqual([result.rate], row.percent, label + " 倍率");
            assert.ok(!found.has(row.key), label + " 重複");
            found.add(row.key);
        }
    }
    // 同じ記事の後半表は照合帳にまだ収録されていない。掲載時には重複計上しない。
    for (const [key, sample] of venomMeasurements) {
        if (!sample.tableDef || found.has(key)) continue;
        const ids = MonsterObjNew.filter(([id]) => lookup(id).key === key);
        assert.equal(ids.length, 1, key + " 後半表の個体対応が変化");
        const [[id]] = ids;
        const initial = monsterSkillModel(id, lookup(id), "ベナムフォグ")?.initial;
        assert.ok(initial?.sample.spirit && initial.rate === 1000, key + " 後半表の実測と不一致");
        assert.ok(sample.tableDef >= 2183 && sample.tableDef <= 2200, key + " 精霊のDEF範囲外");
        found.add(key);
    }
    assert.deepEqual(found, new Set(venomMeasurements.keys()), "上位精霊のベナムフォグ測定に変更があります");
    return found.size;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { getMonsterSkillCatalog } = await import("../../engine/monster/monster-skill.dat.js");
    const rows = checkMeasurements(getMonsterSkillCatalog);
    console.log("プレイヤーの報告", playerMeasurements.length, "組・", rows.reduce((n, r) => n + r.conditions, 0), "条件");
    console.log("ID\t個体\t技\t属性\t条件数\t共通倍率(%)\t初期値または距離別候補\t出典");
    for (const r of rows) {
        console.log([r.id, r.name, r.skill, r.element, r.conditions, r.interval?.join("～") ?? "固定",
            r.bounds ? r.bounds.join("～") + "%（Lv候補）" : r.quakeTotals ? "3発合計 " + r.quakeTotals.join("%・") + "%" : r.fixedDamage ?? (r.rate == null ? "区間の両端" : r.rate + "%"), r.source].join("\t"));
    }
    const levels = checkLevelReports(getMonsterSkillCatalog);
    console.log("個体別の使用Lv報告", levels.length, "組");
    console.log("ID\t個体\t技\tLv\t出典\t照合資料");
    for (const r of levels) console.log([r.id, r.name, r.skill, r.level, r.source, r.otherSource ?? ""].join("\t"));
}
