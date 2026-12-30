import assert from "node:assert/strict";
import { test } from "node:test";
import { monsterSkillModel } from "../../engine/battle/monster-skill-defaults.js";
import { reportedSkills } from "../../engine/battle/monster-skill-conditions.js";
import { findBosses } from "../../engine/battle/monster-boss-search.js";
import { archivedBoss } from "../../engine/monster/monster-skill-archive.js";
import { MONSTER_DATA_INDEX_BOSS_TYPE, MONSTER_DATA_INDEX_HP } from "../../engine/const/EnumMonsterDataIndex.js";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { g_MonsterMapDataArray, MONSTER_MAP_ID_MVP_MONSTER } from "../../engine/monster/monstermap.dat.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../../engine/monster/monster-skill.dat.js";
import { auditBosses, renderBosses } from "./bosses.mjs";

const rows = auditBosses();
const byId = new Map(rows.map(row => [row.id, row]));
const mvpIds = g_MonsterMapDataArray[MONSTER_MAP_ID_MVP_MONSTER][3];

test("計算機の全ボスを一度ずつ集計し、MVPマップの全登録で試算できる", () => {
    assert.equal(rows.length, MonsterObjNew.filter(m => m[MONSTER_DATA_INDEX_BOSS_TYPE] === 1).length);
    assert.equal(byId.size, rows.length);
    assert.deepEqual(new Set(rows.filter(r => r.mvp).map(r => r.id)), new Set(mvpIds));
    for (const id of mvpIds) {
        const r = byId.get(id);
        assert.ok(r.matched && (r.base.supported || r.extra.supported), "#" + id);
    }
    for (const row of rows) {
        for (const { skills, database, automatic, supported } of [row.base, row.extra]) {
            assert.ok(database <= automatic && automatic <= supported && supported <= skills.length, "#" + row.id);
        }
    }
});

test("形態限定技を共通技に含めず、複数形態が使う技も1登録で1組", () => {
    const b = byId.get(644);
    assert.equal(b.base.skills.length, 0);
    assert.ok(b.extra.supported > 0);
    assert.equal(b.forms.filter(f => f.skills.includes("メテオストーム")).length, 2);
    assert.equal(b.extra.skills.filter(s => s === "メテオストーム").length, 1);
    const w = byId.get(1831);
    assert.ok(w.extra.skills.includes("Mサイキックウェーブ"));
    assert.ok(w.base.skills.every(s => !w.extra.skills.includes(s)));
    assert.ok(!byId.has(1213), "非ボスの形態候補は除外");
});

test("公式で使用なしと、個体が不明で技を確認できない場合を分ける", () => {
    const lines = renderBosses(rows);
    assert.ok(byId.get(503).matched);
    assert.equal(byId.get(503).extra.skills.length, 0);
    assert.ok(!byId.get(1139).matched);
    assert.match(lines.split("## 公式の個体を特定できない登録")[1].split("##")[0], /#1139 生体MVP/);
    const empty = lines.split("## 公式の使用スキル欄に技がない登録")[1].split("##")[0];
    assert.match(empty, /#503 守護石/);
    assert.doesNotMatch(empty, /#644 |#1139 /);
});

test("MVPの重複、非ボス混入、専用試算の欠落、公式形態の不整合を検出する", () => {
    const [first] = mvpIds;
    assert.throws(() => auditBosses({ mvpIds: [first, first] }), /重複/);
    assert.throws(() => auditBosses({ mvpIds: [1] }), /ボス属性/);
    const lookup = id => id === first ? { ...getMonsterSkillCatalog(id), skills: [] } : getMonsterSkillCatalog(id);
    assert.throws(() => auditBosses({ lookup }), /MVPの試算対象なし/);
    const variants = id => id === 503 ? [] : getMonsterSkillVariants(id);
    assert.throws(() => auditBosses({ variants }), /形態候補/);
});

test("公式との差が敵の防御側だけの場合、個別の報告に依存しない仮説のみ使用する", () => {
    const lora = getMonsterSkillCatalog(971);
    assert.equal(lora.defenseOnly, true);
    assert.equal(monsterSkillModel(971, lora, "クリティカルスラッシュ").hypothetical, true);
    assert.equal(monsterSkillModel(971, lora, "アースクエイク").hypothetical, true);
    assert.equal(monsterSkillModel(971, { ...lora, defenseOnly: false }, "クリティカルスラッシュ"), null);
});

test("標本環境56体は公式名・全能力値の一致を確認し、再度差が生じた場合は自動適用しない", () => {
    for (let id = 2004; id <= 2059; id++) {
        const catalog = getMonsterSkillCatalog(id);
        assert.equal(catalog.status, "名前・能力値一致");
        assert.match(catalog.key, /^ECO_/);
    }
    for (const id of [2028, 2029, 2033]) {
        const catalog = getMonsterSkillCatalog(id);
        assert.equal(catalog.criticalStats, undefined);
        assert.equal(monsterSkillModel(id, catalog, "クリティカルスラッシュ").hypothetical, true);
        assert.equal(monsterSkillModel(id, { ...catalog, status: "能力値に差あり" }, "クリティカルスラッシュ"), null);
        assert.equal(monsterSkillModel(id, { ...catalog, status: "能力値に差あり", skills: ["アースクエイク"] }, "アースクエイク"), null);
    }
});

test("全ボスから技・名前・IDで検索し、MVPマップや旧資料の影を正しく扱う", () => {
    assert.equal(findBosses().length, rows.length);
    for (const filter of ["mvpAuto", "mvpPending"]) {
        const expected = rows.filter(row => row.mvp && !!(row.base.automatic || row.extra.automatic) === (filter === "mvpAuto"));
        assert.deepEqual(findBosses("", filter).map(row => row.id), expected.map(row => row.id));
    }
    assert.deepEqual(new Set(findBosses("ＭＶＰ").map(row => row.id)), new Set(mvpIds));
    assert.equal(findBosses("ばこなわ ウォーターボール")[0].id, 644);
    assert.deepEqual(findBosses("#975 EQ").map(row => row.id), [975]);
    assert.equal(findBosses("1139", "lab").length, 6);
    assert.equal(findBosses("1140", "lab").length, 7);
    const shadow = getMonsterSkillCatalog(975);
    assert.deepEqual(shadow.skills, []);
    assert.deepEqual(reportedSkills(shadow), ["アースクエイク"]);
    assert.ok(monsterSkillModel(975, shadow, "アースクエイク").report);
    assert.equal(monsterSkillModel(975, shadow, "ファイアーボルト"), null);
    assert.equal(archivedBoss(MonsterObjNew[1041]), null);
    const changed = [...MonsterObjNew[975]];
    changed[MONSTER_DATA_INDEX_HP]++;
    assert.equal(archivedBoss(changed), null);
});

test("過去の記録19件の根拠リンクを保ち、食い違いのあるイベント個体に技を補わない", () => {
    const archived = findBosses("", "archive");
    assert.equal(archived.length, 19);
    for (const { id } of archived) {
        const catalog = getMonsterSkillCatalog(id);
        assert.match(catalog.archive.official ?? catalog.archive.source, /^https:\/\//);
        if (id !== 975) assert.deepEqual(reportedSkills(catalog), []);
    }
    assert.match(getMonsterSkillCatalog(731).archive.note, /HP642,003/);
    assert.match(getMonsterSkillCatalog(718).archive.note, /Lv105/);
    assert.deepEqual(findBosses("", "unknown").map(row => row.id), [518, 1442]);
});
