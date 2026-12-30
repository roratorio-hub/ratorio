import assert from "node:assert/strict";
import test from "node:test";
import { equippedSkillHit, estimateSkillHit } from "../../engine/battle/monster-skill-damage.js";
import { compareCases, observationCases } from "./compare-observations.mjs";

// ローカルの調査フォルダがなくても実行できる、照合帳の代表的な入力形式。
const critical = {
    key: "SALAMANDER", skill: "クリティカルスラッシュ", ref: "NPC_CRITICALSLASH",
    listed: true, calculatorIds: [471], tag: "hit", scale: 1, percent: [100],
    observed: 5139, predicted: 5139,
};
const raydric = {
    key: "MD_C_RAYDRIC", skill: "グラウンドアタック", ref: "NPC_GROUNDATTACK",
    listed: true, calculatorIds: [1340], tag: "range", percent: [1000, 1100],
    flat: 187, hard: 1780, raceRemaining: 95, bossRemaining: 40, elementRemaining: 100,
    observed: [31131, 39689], predicted: [[26975, 39960], [29691, 43975]],
};
const spiral = {
    key: "RAYDRIC_H", skill: "スパイラルピアース", ref: "LK_SPIRALPIERCE",
    listed: true, calculatorIds: [1258], tag: "range", percent: [350], hits: 5,
    observed: [51700, 56505], predicted: [51595, 56585], previousIndex: 0,
};
const prior = {
    key: spiral.key, skill: spiral.ref, measured: spiral.observed,
    hard: 742, soft: 212, race: 5, category: 65, neutral: 50, rush: 1,
};
const cases = (...evidence) => observationCases({ schema: 1, evidence }, { rows: [prior] });

test("同一条件の異なる倍率は個別に比較し、採用件数や実測条件数には重複して加えない", () => {
    const samples = cases(critical, raydric, spiral, { ...critical, tag: "prior" });
    const { summary, rows } = compareCases(samples, estimateSkillHit);
    assert.equal(summary.pairs, 3);
    assert.equal(summary.conditions, 3);
    assert.equal(summary.candidates, 4);
    assert.equal(summary.regressions, 0);
    assert.deepEqual(rows.map(r => r.baseline.range), [
        [5139, 5139], ...raydric.predicted, [51595, 56585],
    ]);
    assert.ok(rows.every(r => r.baseline.matches && !r.changed));
});

test("実戦式が再現式と異なる場合も、実測を含むかと式間の差を独立して記録する", () => {
    const { rows, summary } = compareCases(cases(critical, spiral),
        kind => kind === "spiral" ? [10000, 12000] : [5000, 5000]);
    assert.equal(summary.regressions, 0);
    assert.equal(summary.equippedChanges, 2);
    assert.equal(summary.equippedMisses, 1);
    assert.deepEqual(rows[0].equipped.delta, [-139, -139]);
    assert.equal(rows[1].equipped.matches, true);
    assert.deepEqual(rows[1].equipped.range, [50000, 60000]);
});

test("聖鎧で相性が0になる条件でも、注記にだけある耐性を実戦式に渡す", () => {
    const holy = {
        key: "G_RANDGRIS", skill: "ホーリーアタック", ref: "NPC_HOLYATTACK",
        listed: true, calculatorIds: [481], tag: "hit", percent: [1000],
        raceRemaining: 100, flat: 177,
    };
    const samples = cases(
        { ...holy, hard: 227, note: "聖鎧 聖耐性75%", observed: 1811, predicted: 1811 },
        { ...holy, hard: 309, note: "聖鎧 ボス耐性40%", observed: 1615, predicted: 1615 },
    );
    const { summary, rows } = compareCases(samples);
    assert.equal(summary.regressions, 0);
    assert.deepEqual(rows.map(({ defense: d }) => [d.affinity, d.element, d.category]), [[0, 0.25, 1], [0, 1, 0.6]]);
    for (const { kind, mob, defense, options, equipped } of rows) {
        assert.deepEqual(equipped.range, equippedSkillHit(kind, mob, defense, options));
    }
});

test("不一致のアシッドブレスは未採用と明記して実測との差を残す", () => {
    const { summary, rows } = compareCases(cases({
        ...raydric, skill: "アシッドブレス", ref: "NPC_ACIDBREATH", elementRemaining: 0,
        observed: [1006, 1006], predicted: [[1004, 1004]], percent: [], tag: "diff",
    }), estimateSkillHit);
    assert.equal(summary.pairs, 0);
    assert.equal(summary.knownDifferences, 1);
    assert.equal(summary.regressions, 0);
    assert.deepEqual(rows[0].baseline.delta, [-2, -2]);
    assert.equal(rows[0].baseline.matches, false);
});

test("再現式の出力変化と実測範囲の逸脱をそれぞれ回帰として検出する", () => {
    const modified = cases({ ...critical, predicted: 5140 }, { ...raydric, observed: [27000, 39689] });
    assert.equal(compareCases(modified, estimateSkillHit).summary.regressions, 2);
});

test("同名の別個体や観測ファイルの取り違えで比較しない", () => {
    assert.throws(() => cases({ ...critical, calculatorIds: [410] }), /個体の対応/);
    assert.throws(() => cases({ ...spiral, previousIndex: 5 }), /観測ファイルの個体/);
});
