import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { estimateSkillHit, skillPreset } from "../../engine/battle/monster-skill-damage.js";
import { checkMeasurements, checkVenomSamples, checkLevelReports, checkGravityReports, checkDatabaseLevels } from "./verify-measurements.mjs";
import { monsterSkillModel } from "../../engine/battle/monster-skill-defaults.js";
import { spiritProposal } from "../../engine/battle/monster-skill-conditions.js";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { MONSTER_DATA_INDEX_ID, MONSTER_DATA_INDEX_NAME, MONSTER_DATA_INDEX_MATK, MONSTER_DATA_INDEX_ELEMENT } from "../../engine/const/EnumMonsterDataIndex.js";

const output = new URL("../../engine/monster/monster-skill.dat.js", import.meta.url);
const [input, option] = process.argv.slice(2);
if (!input || (option && option !== "--check") || process.argv.length > 4) {
    throw new Error("node util/monster-skills/generate.mjs <report.json> [--check]");
}
const report = JSON.parse(await readFile(input, "utf8"));
assert.equal(report.schema, 1, "未対応の照合帳形式");
assert.match(report.source.date, /^\d{4}-\d{2}-\d{2}$/);
const monsterFile = new URL("../../engine/monster/monster.dat.js", import.meta.url);
const checksum = createHash("sha256").update(await readFile(monsterFile)).digest("hex");
assert.equal(checksum, report.source.calculatorHash, "モンスターデータが変わりました。照合帳の再作成が必要です");
assert.equal(report.mobs.length, MonsterObjNew.length, "計算機との登録件数に差があります");

const single = new Set(["exact", "variant", "change"]);
const withheld = new Set(["possible", "special", "unlisted", "missing", "conflict"]);
const skillIds = new Map();
const states = new Map();
const rows = [];
const variants = [];
const defenseOnly = [];
const criticalStats = [];
const attackStats = [];
const incomingStats = [];
const dashAliases = [];
const totals = { total: 0, pairs: 0, withSkill: 0, noSkill: 0, shared: 0 };

function lookup(key) {
    assert.match(key, /^[A-Za-z0-9_]+$/);
    const row = report.official[key];
    assert.equal(row?.key, key, `公式候補がありません ${key}`);
    assert.ok(Array.isArray(row.skills) && row.skills.every(s => typeof s === "string" && s.trim()));
    assert.equal(row.skills.length, new Set(row.skills).size, `スキル名が重複しています ${key}`);
    return row.skills;
}

// 計算機のIDで照合する。名称だけで難易度や同名の別個体を選ばない。
for (const mob of report.mobs.toSorted((a, b) => a.id - b.id)) {
    const { id, name, state, keys } = mob;
    assert.equal(id, rows.length, `IDの欠番または重複 ${id}`);
    assert.equal(MonsterObjNew[id][MONSTER_DATA_INDEX_ID], id);
    assert.equal(MonsterObjNew[id][MONSTER_DATA_INDEX_NAME], name, `登録名が一致しません #${id}`);
    const status = report.status[state];
    assert.ok(typeof status === "string" && status.length);
    states.set(state, status);
    let key = null;
    let skills = [];
    if (single.has(state)) {
        assert.equal(keys.length, 1, `公式候補が一意ではありません #${id}`);
        key = keys[0];
        skills = lookup(key);
        // 素の攻撃能力に差がなく、違いが敵の防御属性・Res・MResに限られる登録を明記する。
        const changes = Object.keys(mob.changes);
        // 公式ID・名前・属性が一意なときだけ、式が参照する攻撃能力を個別に照合。
        const official = report.official[key];
        if (state === "variant" && official.key === key && official.name.replaceAll("―", "ー") === name &&
            official.property === mob.property && official.ids.length === 1 && !official.conflict.length && !changes.length) {
            assert.deepEqual(mob.stats, official.stats, "#" + id + " 横棒の別表記候補の能力値を再確認");
            dashAliases.push(id);
        }
        if (state === "change" && official.key === key && official.name === name &&
            official.property === mob.property && official.ids.length === 1 && !official.conflict.length &&
            Number.isInteger(mob.stats[0]) && mob.stats[0] === official.stats[0]) {
            const matches = i => Number.isInteger(mob.stats[i]) && mob.stats[i] === official.stats[i];
            if (changes.length && changes.every(f => ["Res", "MRes"].includes(f)) && matches(8) && matches(2)) {
                attackStats.push([id, { level: mob.stats[0], atk: mob.stats[8], str: mob.stats[2] }]);
            }
        }
        if (state === "change" && changes.length && changes.every(field => ["属性", "Res", "MRes"].includes(field))) {
            assert.deepEqual(mob.stats, report.official[key].stats, `#${id} 戦闘能力の再照合が必要です`);
            defenseOnly.push(id);
            // 被ダメージ側の「○属性モンスター耐性」は属性の種類だけを使う。属性Lvは使わない。
            const element = value => /^(.+)[1-4]$/.exec(value)?.[1];
            if (official.key === key && official.name === name && official.ids.length === 1 && !official.conflict.length &&
                element(mob.property) && element(mob.property) === element(official.property) &&
                mob.stats.length === 13 && mob.stats.every(Number.isInteger)) {
                incomingStats.push([id, { name, stats: mob.stats, element: MonsterObjNew[id][MONSTER_DATA_INDEX_ELEMENT] }]);
            }
        } else if (state === "change" && skills.includes("クリティカルスラッシュ")) {
            // HPやStrに差があっても、共通のクリティカル式はAtkとMatkだけを使う。
            const candidate = report.official[key];
            const fields = [0, 8, 9]; // 照合帳のLv、Atk、Matk
            if (candidate.key === key && candidate.name === name && candidate.kind === "BOSS" &&
                candidate.property === mob.property && candidate.ids.length === 1 && !candidate.conflict.length &&
                fields.every(i => Number.isInteger(mob.stats[i]) && mob.stats[i] === candidate.stats[i])) {
                criticalStats.push([id, fields.map(i => mob.stats[i])]);
            }
        }
        totals[skills.length ? "withSkill" : "noSkill"]++;
        totals.pairs += skills.length;
    } else if (state === "multiple") {
        assert.ok(new Set(keys).size >= 2);
        const lists = keys.map(lookup);
        skills = lists[0].filter(s => lists.every(list => list.includes(s))).sort();
        assert.deepEqual(skills, mob.common, `共通スキルの再集計が一致しません #${id}`);
        // 共通欄と形態を指定した場合の一覧を分ける。攻撃能力値や属性の違う別個体を混ぜない。
        const partial = [...new Set(lists.flat())].filter(skill => !skills.includes(skill)).sort();
        assert.deepEqual(partial, mob.partial, `形態別スキルの再集計が一致しません #${id}`);
        const forms = keys.map((key, index) => {
            const candidate = report.official[key];
            const reason = `#${id} ${key} 形態別データを再確認してください`;
            assert.equal(candidate.key, key, reason);
            assert.ok(candidate.name && candidate.conflict.length === 0, reason);
            assert.deepEqual(candidate.stats, mob.stats, reason);
            assert.equal(candidate.property, mob.property, reason);
            assert.deepEqual(candidate.res, mob.res, reason);
            return { key, name: candidate.name, skills: lists[index] };
        });
        variants.push(`    ${id}: [\n` + forms.map(form => "        " + JSON.stringify(form) + ",").join("\n") + "\n    ],");
        totals.shared += skills.length;
    } else {
        assert.ok(withheld.has(state), `未知の判定 ${state}`);
    }
    const ids = skills.map(skill => {
        if (!skillIds.has(skill)) skillIds.set(skill, skillIds.size);
        return skillIds.get(skill);
    });
    rows.push(`    ${id}: [${state},${JSON.stringify(key)}${ids.length ? "," + ids.join(",") : ""}],`);
    totals.total++;
}

for (const [field, value] of Object.entries(totals)) {
    assert.equal(report.summary[field], value, `集計に差があります ${field}`);
}
const source = `// util/monster-skills/generate.mjs で生成（公式照合 ${report.source.date}）
import { MonsterObjNew } from "./monster.dat.js";
import { archivedBoss } from "./monster-skill-archive.js";
import { MONSTER_DATA_INDEX_NAME, MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_STR, MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK, MONSTER_DATA_INDEX_ELEMENT } from "../const/EnumMonsterDataIndex.js";

${Array.from(states, ([k, v]) => `const ${k} = ${JSON.stringify(v)};`).join("\n")}

// スキル番号はこのファイル内の辞書専用。ゲーム内のIDやスキルLvには使わない。
const skillNames = {
${Array.from(skillIds, ([name, id]) => `    ${id}: ${JSON.stringify(name)},`).join("\n")}
};

// 計算機のモンスターIDごとに [判定, 公式キー, ...スキル番号] を保持する。
const entries = {
${rows.join("\n")}
};

// 公式との差が敵自身の防御属性・Res・MResだけの登録。
const defenseOnly = new Set([${defenseOnly.join(",")}]);
// 能力値差のある個体のうち、再照合できた項目だけを保持。
const attackStats = new Map(${JSON.stringify(attackStats)});
// Lv～Mdefの13項目、名前、属性種を照合済み。敵からの直接被害の比較に限る。
const incomingStats = new Map(${JSON.stringify(incomingStats)});
// 長音符と横棒だけが違い、属性・全能力値・公式IDを確認した個体。
const dashAliases = new Set([${dashAliases.join(",")}]);

// 公式値と照合したLv、Atk、Matk。HPやStrの異なる個体ではクリティカル式に限る。
const criticalStats = new Map(${JSON.stringify(criticalStats)});

// 形態を明示した場合だけ使う。照合済みの単独個体に対する実測・掲載Lvは流用しない。
const variants = {
${variants.join("\n")}
};

export function getMonsterSkillVariants(id) {
    if (!Object.hasOwn(variants, id)) return [];
    return variants[id].map(({ key, name, skills }) => ({ key, name, skills: [...skills], status: "形態指定" }));
}

/** 複数個体は共通スキルのみ。key が null の空配列は所持不明を表す。 */
export function getMonsterSkillCatalog(id) {
    if (typeof id === "string" && /^(0|[1-9]\\d*)$/.test(id)) id = Number(id);
    if (!Number.isInteger(id) || !Object.hasOwn(entries, id) || !MonsterObjNew[id]) return null;
    const [status, key, ...ids] = entries[id];
    const catalog = { name: MonsterObjNew[id][MONSTER_DATA_INDEX_NAME], status, key, skills: ids.map(i => skillNames[i]) };
    if (status === variant && dashAliases.has(id)) catalog.dashAlias = true;
    if (status === change && defenseOnly.has(id)) catalog.defenseOnly = true;
    const stats = attackStats.get(id);
    const raw = MonsterObjNew[id];
    const incoming = incomingStats.get(id);
    if (status === change && incoming && incoming.name === catalog.name &&
        raw[MONSTER_DATA_INDEX_ELEMENT] === incoming.element &&
        incoming.stats.every((value, i) => raw[MONSTER_DATA_INDEX_LEVEL + i] === value)) catalog.incomingStats = true;
    if (status === change && stats && raw[MONSTER_DATA_INDEX_LEVEL] === stats.level) {
        if (stats.atk != null && raw[MONSTER_DATA_INDEX_ATK] === stats.atk && raw[MONSTER_DATA_INDEX_STR] === stats.str) catalog.physicalStats = true;
    }
    if (status === change && criticalStats.has(id)) {
        const fields = [MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK];
        catalog.criticalStats = fields.every((field, i) => MonsterObjNew[id][field] === criticalStats.get(id)[i]);
    }
    if (status === unlisted) {
        const archive = archivedBoss(MonsterObjNew[id]);
        if (archive) catalog.archive = archive;
    }
    return catalog;
}
`;

// 名前の一覧を更新しても手書きの実測式は自動では変えない。追加・撤回の両方を照合する。
function checkPresets(lookup) {
    const expected = new Set();
    for (const row of report.evidence) {
        if (!row.listed || !["hit", "range", "patch"].includes(row.tag)) continue;
        for (const id of row.calculatorIds) {
            const name = "#" + id + " " + row.key + " " + row.skill;
            const catalog = lookup(id);
            assert.equal(catalog.key, row.key, name);
            const model = skillPreset(catalog, row.skill);
            assert.ok(model && !model.hypothetical, name + " の登録を確認してください");
            assert.equal(model.source, row.source, name + " 出典");
            if (row.fixedDamage != null || row.reflectionPct != null) {
                // 反射率は与ダメージ100のときの反射量として比較。
                const amount = row.fixedDamage ?? row.reflectionPct;
                assert.equal(model.kind, row.fixedDamage != null ? "fixed" : "reflect", name);
                assert.deepEqual(estimateSkillHit(model.kind, {}, {}, { dealt: 100 }), [amount, amount], name);
            } else if (model.kind === "critical") {
                const hit = estimateSkillHit(model.kind, row, {}, { rush: row.scale === 3, lex: row.scale === 2 });
                assert.deepEqual(hit, [row.observed, row.observed], name);
            } else {
                assert.deepEqual(model.rates, row.percent, name + " 倍率");
                assert.deepEqual(model.levels, row.levels, name + " Lv");
            }
            expected.add(name);
        }
    }
    for (const { id } of report.mobs) {
        const catalog = lookup(id);
        for (const skill of catalog.skills) {
            const model = skillPreset(catalog, skill);
            if (!model || model.hypothetical) continue;
            const name = "#" + id + " " + catalog.key + " " + skill;
            assert.ok(expected.has(name), name + " の根拠が照合帳にありません");
        }
    }
    return expected.size;
}

// 参考用の上位精霊の測定は本人への実測や公式告知と別に照合する。
function checkSpiritSamples(lookup) {
    const expected = new Map();
    for (const row of report.evidence) {
        if (![737, 739].includes(row.skillId) || row.tag !== "average" || !row.listed) continue;
        for (const id of row.calculatorIds) expected.set(id + "/" + row.skill, row);
    }
    let checked = 0;
    for (const { id } of report.mobs) {
        const catalog = lookup(id);
        for (const skill of ["Mレイオブジェネシス", "Mクラウドキル"]) {
            const sample = spiritProposal(catalog.key, skill);
            const row = expected.get(id + "/" + skill);
            if (!sample && !row) continue;
            const label = "#" + id + " " + catalog.name + " " + skill;
            assert.ok(sample && row && row.key === catalog.key && catalog.skills.includes(skill), label + " 対応の変化");
            assert.equal(monsterSkillModel(id, catalog, skill)?.initial?.rate, sample.rate, label + " 参考試算の初期値");
            assert.equal(sample.matk, MonsterObjNew[id][MONSTER_DATA_INDEX_MATK], label + " Matk");
            assert.equal(sample.source, row.source, label + " 出典");
            assert.equal(sample.average, row.observed, label + " 精霊の観測平均");
            assert.equal(sample.rate, Math.round(row.derivedMeanPct), label + " 参考倍率");
            checked++;
        }
    }
    return checked;
}

if (option === "--check") {
    const current = await readFile(output, "utf8");
    assert.ok(current === source, "生成済みデータと照合帳が異なります。再生成してください");
    const { getMonsterSkillCatalog } = await import(output.href);
    console.log("根拠と照合した個体・スキルの組数", checkPresets(getMonsterSkillCatalog));
    const checks = checkMeasurements(getMonsterSkillCatalog);
    console.log("プレイヤー実測からの自動試算", checks.reduce((n, r) => n + r.conditions, 0), "条件");
    console.log("RagnaPlaceの掲載Lv（未実測）", checkDatabaseLevels(getMonsterSkillCatalog, report), "組");
    console.log("攻略報告のHP割合", checkGravityReports(getMonsterSkillCatalog), "組");
    console.log("使用Lvの報告", checkLevelReports(getMonsterSkillCatalog, report).length, "組");
    console.log("上位精霊の平均", checkSpiritSamples(getMonsterSkillCatalog), "毒沼", checkVenomSamples(getMonsterSkillCatalog, report));
} else {
    await writeFile(output, source, "utf8");
}
console.log({ ...totals, skills: skillIds.size, bytes: Buffer.byteLength(source) });
