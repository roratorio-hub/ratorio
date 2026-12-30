// node util/monster-skills/compare-observations.mjs <report.json> [--observations <enemy-results.json>] [--json | --markdown]
// ローカル専用。計算機の画面と同じ関数で試算し、外部データは計算機に組み込まない。
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { equippedSkillHit, estimateSkillHit, skillPreset } from "../../engine/battle/monster-skill-damage.js";
import { getMonsterSkillCatalog } from "../../engine/monster/monster-skill.dat.js";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import {
    MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_STR, MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK,
} from "../../engine/const/EnumMonsterDataIndex.js";

// 報告にない追加補正を当てない。耐性は補正後の残率で渡す。
const neutral = {
    hard: 0, soft: 0, mHard: 0, mSoft: 0, res: 0, mres: 0,
    category: 1, race: 1, size: 1, monsterElement: 1, element: 1,
    affinity: 1, energy: 1, environment: 1, longRange: 1,
};
const remaining = pct => (100 - pct) / 100;

// 不一致の2組は検証用にのみ再現する。通常のプリセットには登録しない。
const rejected = new Map([
    ["JP_E_MONSTER_344/NPC_VENOMFOG", { kind: "venom", rates: [1000] }],
    ["MD_C_RAYDRIC/NPC_ACIDBREATH", { kind: "element", rates: [1000] }],
]);

function defenseFor(kind, row, prior) {
    switch (kind) {
    case "critical":
        return {};
    case "venom":
        // この調査で残っている防御値は合計のみ。
        return { hard: prior.defSum, affinity: prior.element / 100 };
    case "judgement":
        return { res: prior.res, soft: prior.soft };
    case "spiral":
        return {
            hard: prior.hard, soft: prior.soft, category: remaining(prior.category),
            race: remaining(prior.race), element: remaining(prior.neutral),
        };
    case "jack":
        return {
            mHard: prior.hard, mSoft: prior.soft, size: remaining(prior.size),
            race: remaining(prior.race), monsterElement: remaining(prior.attribute),
            element: remaining(prior.water),
        };
    case "element": {
        // 聖鎧と毒鎧の固定成分の報告は相性0。聖鎧の2条件は耐性が注記にだけ載る。
        const holyArmor = row.ref === "NPC_HOLYATTACK" && row.note?.includes("聖鎧");
        const poisonArmor = row.ref === "NPC_ACIDBREATH" && row.note?.includes("毒鎧");
        const immune = holyArmor || poisonArmor || row.elementRemaining === 0;
        const boss = holyArmor && row.note.match(/ボス耐性(\d+)%/);
        const holy = holyArmor && row.note.match(/聖耐性(\d+)%/);
        return {
            hard: row.hard, soft: row.flat, race: row.raceRemaining / 100,
            category: row.bossRemaining != null ? row.bossRemaining / 100 : remaining(boss ? Number(boss[1]) : 0),
            affinity: immune ? 0 : 1,
            element: immune ? remaining(holy ? Number(holy[1]) : 0) : row.elementRemaining / 100,
            energy: (row.ecRemaining ?? 100) / 100,
        };
    }
    default:
        throw new Error("未対応の実測条件 " + kind);
    }
}

// 固定値、最小・最大、最小・平均・最大のいずれからも比較用の両端を取り出す。
function endpoints(value) {
    const list = Array.isArray(value) ? value : [value];
    assert.ok(list.length >= 1 && list.length <= 3 && list.every(Number.isFinite));
    assert.ok(list[0] <= list.at(-1));
    return [list[0], list.at(-1)];
}

export function observationCases(report, observations) {
    assert.equal(report.schema, 1, "照合帳の形式を確認してください");
    const cases = [];
    for (const [index, row] of report.evidence.entries()) {
        if (!["hit", "range", "diff"].includes(row.tag)) continue;
        const name = row.key + " " + row.skill;
        assert.ok(row.listed && row.calculatorIds.length, name + " の登録IDがありません");
        const prior = observations.rows[row.previousIndex];
        if (row.previousIndex != null) {
            assert.equal(prior?.key, row.key, name + " 観測ファイルの個体");
            assert.equal(prior.skill, row.ref, name + " 観測ファイルのスキル");
            assert.deepEqual(prior.measured, row.observed, name + " 観測ファイルの報告値");
        }
        for (const id of row.calculatorIds) {
            const catalog = getMonsterSkillCatalog(id);
            assert.equal(catalog?.key, row.key, name + " 個体の対応");
            assert.ok(catalog.skills.includes(row.skill), name + " 所持名");
            const preset = skillPreset(catalog, row.skill);
            const knownDiff = row.tag === "diff";
            if (knownDiff) assert.equal(preset, null, name + " 不一致の倍率がプリセットに登録されています");
            const model = knownDiff ? rejected.get(row.key + "/" + row.ref) : preset;
            assert.ok(model && !model.hypothetical, name + " 対応する計算方式がありません");
            const { kind } = model;
            const rates = model.rates ?? [100];
            if (!knownDiff || row.percent.length) assert.deepEqual(rates, row.percent, name + " 倍率候補");
            assert.equal(row.hits ?? 1, kind === "spiral" ? 5 : 1, name + " Hit数");
            const entry = MonsterObjNew[id];
            const mob = {
                level: entry[MONSTER_DATA_INDEX_LEVEL], str: entry[MONSTER_DATA_INDEX_STR],
                atk: entry[MONSTER_DATA_INDEX_ATK], matk: entry[MONSTER_DATA_INDEX_MATK],
            };
            const defense = { ...neutral, ...defenseFor(kind, row, prior) };
            assert.ok(Object.values(defense).every(Number.isFinite), name + " 防御条件の欠落");
            for (const [i, rate] of rates.entries()) {
                const prediction = Array.isArray(row.predicted[0]) ? row.predicted[i] : row.predicted;
                cases.push({
                    id, key: row.key, skill: row.skill, index, source: row.source, note: row.note,
                    tag: row.tag, kind, mob, defense, hits: row.hits ?? 1, samples: row.samples,
                    options: { rate, rush: (prior?.rush ?? row.scale) === 3, lex: row.scale === 2 },
                    observed: endpoints(row.observed), reference: endpoints(prediction).map(Math.floor),
                });
            }
        }
    }
    return cases;
}

function evaluate(sample, estimate) {
    const { kind, mob, defense, options, hits, observed } = sample;
    const hit = estimate(kind, mob, defense, options);
    assert.ok(hit.length === 2 && hit.every(Number.isSafeInteger) && hit[0] <= hit[1], "試算範囲が不正です");
    const range = hit.map(d => d * hits);
    const delta = range.map((d, i) => d - observed[i]);
    const matches = sample.tag === "hit" ? delta.every(x => x === 0) : delta[0] <= 0 && delta[1] >= 0;
    return { range, delta, matches };
}

export function compareCases(cases, equipped = equippedSkillHit) {
    const rows = cases.map(sample => {
        const baseline = evaluate(sample, estimateSkillHit);
        const actual = evaluate(sample, equipped);
        const changed = actual.range.some((v, i) => v !== baseline.range[i]);
        const regression = baseline.range.some((v, i) => v !== sample.reference[i]) ||
            baseline.matches !== (sample.tag !== "diff");
        return { ...sample, baseline, equipped: actual, changed, regression };
    });
    const pairCount = samples => new Set(samples.map(r => r.id + "/" + r.skill)).size;
    const adopted = rows.filter(r => r.tag !== "diff");
    const summary = {
        pairs: pairCount(adopted),
        fixedPairs: pairCount(adopted.filter(r => r.tag === "hit")),
        rangePairs: pairCount(adopted.filter(r => r.tag === "range")),
        conditions: new Set(adopted.map(r => r.index)).size,
        candidates: adopted.length,
        knownDifferences: pairCount(rows.filter(r => r.tag === "diff")),
        regressions: rows.filter(r => r.regression).length,
        equippedChanges: adopted.filter(r => r.changed).length,
        equippedMisses: adopted.filter(r => !r.equipped.matches).length,
    };
    return { summary, rows };
}

function printReport({ summary: s, rows }) {
    const range = ([lo, hi]) => lo === hi ? String(lo) : lo + "〜" + hi;
    console.log("採用 " + s.pairs + " 組（単一値 " + s.fixedPairs + " 組・範囲 " + s.rangePairs + " 組）・" + s.conditions + " 条件・倍率別 " + s.candidates + " 件、既知の不一致 " + s.knownDifferences + " 組");
    console.log("実測再現式の回帰 " + s.regressions + " 件、採用分の実戦式での予測変化 " + s.equippedChanges + " 件、実測との不一致 " + s.equippedMisses + " 件");
    console.log("報告にない防御補正は無効、5 Hitは合計値。範囲内は観測の両端を含む場合。");
    console.log("登録ID\t使用名\t倍率\t実測\t再現式\t実戦式\t実戦式の判定\t注記");
    for (const r of rows) {
        const verdict = r.equipped.matches ? (r.tag === "hit" ? "一致" : "範囲内") : "不一致";
        const notes = [r.tag === "diff" && "既知の不一致・未採用", r.regression && "回帰", r.changed && "式間差あり",
            r.options.rush && "ラッシュアタック", r.options.lex && "レックスエーテルナ"];
        const rate = r.kind === "critical" ? "Atk＋Matk" : r.options.rate + "%";
        console.log(["#" + r.id, r.skill, rate, range(r.observed), range(r.baseline.range),
            range(r.equipped.range), verdict, notes.filter(Boolean).join("・")].join("\t"));
    }
}

function markdown({ summary, rows }, date) {
    const fmt = n => n.toLocaleString("ja-JP");
    const range = ([low, high]) => low === high ? fmt(low) : fmt(low) + "～" + fmt(high);
    const lines = [
        "# 敵スキルの被ダメージと公開実測の比較", "",
        date + " の照合帳から採用した " + summary.pairs + " 組・" + summary.conditions +
            " 条件を、計算機の装備反映式で再計算しました。倍率候補ごとの比較は " + summary.candidates + " 件です。",
        "", "採用分の実測との不一致は " + summary.equippedMisses + " 件、実測再現式からの予測変化は " +
            summary.equippedChanges + " 件です。", "",
        "「範囲内」は報告の最小値と最大値がともに予測範囲に入ったことを示します。未報告の防御補正は加えていません。倍率の推定にも使った報告なので、他の装備・使用Lvでの精度は未確認です。スパイラルピアースは5 Hitの合計です。",
    ];
    for (const [tag, heading] of [["diff", "差が残るため未採用"], ["hit", "単一値の報告"], ["range", "範囲の報告"]]) {
        lines.push("", "## " + heading, "", "| 敵・出典 | スキル | 倍率・状態 | 防御条件の抜粋 | 実測 | 装備反映式 | 判定 |",
            "|---|---|---|---|---:|---:|---|");
        for (const row of rows.filter(r => r.tag === tag)) {
            const d = row.defense;
            const cond = [];
            if (row.kind === "venom") cond.push("DEF計 " + d.hard);
            else if (d.hard || d.soft) cond.push("DEF " + d.hard + "＋" + d.soft);
            if (d.mHard || d.mSoft) cond.push("MDEF " + d.mHard + "＋" + d.mSoft);
            if (d.res) cond.push("RES " + d.res);
            if (d.affinity !== 1) cond.push("鎧相性 " + fmt(d.affinity * 100) + "%");
            for (const [key, name] of [["category", "一般／ボス"], ["race", "種族"], ["size", "サイズ"],
                ["element", "属性"], ["monsterElement", "敵属性"], ["energy", "EC"]]) {
                if (d[key] !== 1) cond.push(name + " " + fmt(100 - d[key] * 100) + "%");
            }
            const source = new URL(row.source);
            assert.equal(source.protocol, "https:");
            const mob = "[" + getMonsterSkillCatalog(row.id).name + " #" + row.id + "](" + source.href + ")";
            const rate = row.kind === "critical" ? "Atk＋Matk" : fmt(row.options.rate) + "%";
            const extra = row.options.lex ? "・LA" : row.options.rush ? "・爆裂" : "";
            const delta = row.equipped.delta;
            const verdict = row.equipped.matches ? (tag === "hit" ? "一致" : "範囲内") :
                "差 " + (delta[0] === delta[1] ? fmt(delta[0]) : delta.join("／"));
            lines.push("| " + [mob, row.skill, rate + extra, cond.join("、") || "―", range(row.observed),
                range(row.equipped.range), verdict].join(" | ") + " |");
        }
    }
    return lines.join("\n");
}

async function main() {
    const { positionals, values } = parseArgs({
        allowPositionals: true,
        options: { markdown: { type: "boolean" }, json: { type: "boolean" }, observations: { type: "string" } },
    });
    assert.equal(positionals.length, 1, "node util/monster-skills/compare-observations.mjs <report.json> [--observations <enemy-results.json>] [--json | --markdown]");
    const path = positionals[0];
    const read = async file => JSON.parse(await readFile(file, "utf8"));
    const report = await read(path);
    const observations = await read(values.observations ?? resolve(dirname(path), "../../enemy-results.json"));
    const results = compareCases(observationCases(report, observations));
    assert.equal(results.summary.pairs, report.summary.withHitRange, "採用した個体とスキルの組数に差があります");
    assert.equal(results.summary.conditions, report.summary.tags.hit + report.summary.tags.range, "実測条件に欠落があります");
    assert.equal(results.rows.filter(r => r.tag === "diff").length, report.summary.tags.diff, "不一致の条件に欠落があります");
    assert.ok(!(values.json && values.markdown), "出力形式はどちらか一方を指定してください");
    if (values.json) console.log(JSON.stringify(results, null, 2));
    else if (values.markdown) console.log(markdown(results, report.source.date));
    else printReport(results);
    // 実戦式は未測定の防御条件を既定値とした比較用。予測差だけでは回帰にしない。
    if (results.summary.regressions || results.summary.equippedMisses) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
