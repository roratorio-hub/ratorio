// node tests/check-ads-reports.mjs
// 2024年の報告。calc は当時の計算値、observed は実測値。各行で攻撃側やDEF等が異なる。
// https://github.com/roratorio-hub/ratorio/issues/497#issuecomment-2240962287
// https://github.com/roratorio-hub/ratorio/issues/497#issuecomment-2241097748
import assert from 'node:assert/strict';

const reports = [
    // エリア, VIT, calc, observed, 鎧, 無, 一般, 遠距離, 人
    ['YE', 100, 584, 584, '無1', 0, 0, 0, 0],
    ['YE', 100, 221, 221, '無1', 0, 0, 0, 0],
    ['YE', 100, 388, 388, '無1', 0, 0, 0, 0],
    ['YE', 100, 428, 428, '無1', 0, 0, 25, 0],
    ['YE', 100, 570, 570, '火1', 0, 0, 0, 0],
    ['YE', 100, 421, 421, '無1', 0, 20, 0, 0],
    ['YE', 100, 465, 385, '無1', 20, 0, 0, 0],
    ['YE', 100, 319, 262, '無1', 0, 0, 20, 30],
    ['YE', 100, 165, 101, '無1', 20, 0, 30, 49],
    ['モデルルーム', 109, 141, 141, '無1', 0, 0, 0, 0],
    ['モデルルーム', 109, 118, 100, '無1', 20, 0, 0, 0],
    ['モデルルーム', 109, 29, 27, '念1', 0, 0, 0, 7],
    ['モデルルーム', 109, 23, 18, '念1', 20, 0, 0, 7],
    ['模擬戦', 109, 508, 508, '無1', 0, 0, 0, 0],
    ['模擬戦', 109, 283, 283, '無1', 0, 0, 0, 0],
    ['模擬戦', 109, 236, 201, '無1', 20, 0, 0, 0],
    ['模擬戦', 109, 57, 54, '念1', 0, 0, 0, 7],
    ['模擬戦', 109, 46, 36, '念1', 20, 0, 0, 7],
].map(([area, vit, calc, observed, armor, neutral, normal, ranged, human]) =>
    ({ area, vit, calc, observed, armor, neutral, normal, ranged, human }));

// 報告のモデルルーム1/20、模擬戦1/10を仮定。属性相性の前にエリア補正する。
// 無属性攻撃を念1で受けると n - trunc(0.75*n) で、正の整数では ceil(n/4)。
function beforeArea(row, field) {
    const divisor = row.area === '模擬戦' ? 10 : 20;
    const factor = row.armor === '念1' ? 4 : 1;
    const top = row[field] * factor;
    const lo = Math.max(0, top - factor + 1) * divisor;
    const hi = (top + 1) * divisor - 1;
    const display = n => Math.ceil(Math.floor(n / divisor) / factor);
    assert.equal(display(lo), row[field]);
    assert.equal(display(hi), row[field]);
    assert.notEqual(display(hi + 1), row[field]);
    return [lo, hi];
}

function intersect(group, field) {
    const ranges = group.map(row => beforeArea(row, field));
    const lo = Math.max(...ranges.map(range => range[0]));
    const hi = Math.min(...ranges.map(range => range[1]));
    assert.ok(lo <= hi, JSON.stringify(group));
    return [lo, hi];
}

const controls = reports.filter(r => !r.neutral && !r.human);
console.log('無・人耐性がともに0の行の一致数', controls.filter(r => r.calc === r.observed).length, '/', controls.length);
console.table(reports.filter(r => r.calc !== r.observed));

// 同一装備でエリアだけを変えた4組に限定。YEの別装備や模擬戦508の行は混ぜない。
const paired = reports.filter(r => r.area === 'モデルルーム').map(room => {
    const mock = reports.filter(r => r.area === '模擬戦' && r.calc !== 508 &&
        ['vit', 'armor', 'neutral', 'normal', 'ranged', 'human'].every(k => r[k] === room[k]));
    assert.equal(mock.length, 1);
    return [room, mock[0]];
});
console.table(paired.map(group => ({
    neutral: group[0].neutral, human: group[0].human, armor: group[0].armor,
    calc: intersect(group, 'calc').join('–'), observed: intersect(group, 'observed').join('–'),
})));

// 当時のエリア補正前ダメージ全体に一定の係数を掛ける仮説。
// 切り捨て・切り上げの両方を含むよう、補正後の上下に1未満の丸め幅を持たせる。
const neutralOnly = r => r.neutral === 20 && !r.human && !r.normal && !r.ranged && r.armor === '無1';
const groups = [
    ...reports.filter(r => r.area === 'YE' && neutralOnly(r)).map(r => [r]),
    ...paired.filter(group => neutralOnly(group[0])),
];
const bounds = groups.map(group => {
    const [beforeMin, beforeMax] = intersect(group, 'calc');
    const [afterMin, afterMax] = intersect(group, 'observed');
    const low = (afterMin - 1) / beforeMax;
    const high = (afterMax + 1) / beforeMin;
    return { area: group.map(r => r.area).join('/'), low, high, includes80: low < 0.8 && high > 0.8 };
});
console.table(bounds);
console.log('単一の係数で両立可能な範囲あり',
    Math.max(...bounds.map(r => r.low)) < Math.min(...bounds.map(r => r.high)));

// YE末尾3行は攻撃側と鎧属性が同じ。DEFと遠距離耐性は行ごとに異なる。
// それらが既に当時の計算値に正しく反映されているという仮定の下で、
// 「追加の無耐性補正 × (1 - 人耐性 × 一定係数)」を併用行で検証する。
// 人耐性30%の行には遠距離耐性20%もあるので、人耐性単独の実測とは扱わない。
const ye = reports.filter(r => r.area === 'YE' && (r.human || r.neutral));
const [neutral, human, both] = ye;
assert.deepEqual(ye.map(r => [r.neutral, r.human, r.ranged]), [[20, 0, 0], [0, 30, 20], [20, 49, 30]]);
function extraRatio(row) {
    const [c0, c1] = beforeArea(row, 'calc');
    const [o0, o1] = beforeArea(row, 'observed');
    return [(o0 - 1) / c1, (o1 + 1) / c0];
}
const factorN = extraRatio(neutral);
const factorH = extraRatio(human).map(f => 1 - (1 - f) * both.human / human.human);
const mixed = beforeArea(both, 'calc');
const expected = mixed.map((d, i) => {
    // 各補正段の丸め誤差を両方向に許容した外側の範囲。
    const error = i ? 1 : -1;
    return Math.floor(((d * factorN[i] + error) * factorH[i] + error) / 20);
});
console.log('YE併用時の独立補正仮説', { expected, observed: both.observed });

// 素手ATKは無属性耐性の対象外と仮定して、VIT補正の直前まで戻す。
// 参考 https://rrenewal-ro.daa.jp/skill_rc_creator.html#AcidDemonstration
// 同一の攻撃側・同じ鎧の組に限定。表の4防御値の合計と素手ATKも原画像から取得。
// YEは無1・遠距離25の行を基準とする。火1やディフェンダー使用時の行は使わない。
const sets = [
    { name: 'モデルルーム・模擬戦', status: 131,
        control: paired[0], def0: 105 + 0 + 56 + 0,
        target: paired[1], defTarget: 105 + 10 + 56 + 0 },
    { name: 'YE', status: 235,
        control: [reports.find(r => r.area === 'YE' && r.ranged === 25)], def0: 150 + 8 + 71 + 0,
        target: [neutral], defTarget: 150 + 10 + 71 + 0 },
];

// 2024年の式に基づく条件付き逆算。各段で正の整数の切り捨てを再現する。
// 1Hitのエリア補正前の表示範囲に入る、耐性適用後の物理・魔法合計値を列挙。
function possibleSums(rows, defense, hits, field) {
    const { vit, ranged, human } = rows[0];
    const [lo, hi] = intersect(rows, field);
    const sums = [];
    assert.ok(vit > 0 && ranged >= 0 && ranged < 100 && human >= 0 && human < 100);
    for (let sum = 0; ; sum++) {
        const total = Math.floor(sum * 14 * hits * vit / 100);
        let damage = Math.floor((total - defense) / (4 * hits));
        damage -= Math.floor(damage * human / 100);
        damage -= Math.floor(damage * ranged / 100);
        if (damage > hi) return sums;
        if (damage >= lo) sums.push(sum);
    }
}

// 報告にHit数の記載がないので、同じ組で同じHit数と仮定し1～10を確認。
// 装備DEF/MDEF・遠距離耐性の扱い、素手ATKの値、実測時の乱数が異なれば再検証する。
function remaining({ status, control, def0, target, defTarget }, hits, field) {
    const before = possibleSums(control, def0, hits, field);
    const after = possibleSums(target, defTarget, hits, field);
    assert.ok(before.length && after.length && before[0] > status);
    return [
        (after[0] - status) / (before.at(-1) - status),
        (after.at(-1) - status) / (before[0] - status),
    ];
}
const trials = [];
for (const group of sets) {
    for (let hits = 1; hits <= 10; hits++) {
        const [low, high] = remaining(group, hits, 'observed');
        const [oldLow, oldHigh] = remaining(group, hits, 'calc');
        trials.push({ group: group.name, hits, low, high, oldLow, oldHigh });
    }
}
console.log('無耐性20%時、素手ATKを除いた合計値の残存率（この条件だけの推定）');
console.table(trials);

// YE3行での別の検査。素手ATK以外の残存率を C とし、無20%で C=N、
// 人30%で C=1-0.30k としたとき、併用で C=N(1-0.49k) が成立するか。
// 当時の計算結果に追加補正する検査とは切り分け、実測同士のみを使う。
const yeSet = sets[1];
const combination = trials.filter(r => r.group === yeSet.name).map(({ hits, low, high }) => {
    const withHuman = remaining({ ...yeSet, target: [human], defTarget: 150 + 90 + 71 + 0 }, hits, 'observed');
    const withBoth = remaining({ ...yeSet, target: [both], defTarget: 151 + 252 + 71 + 10 }, hits, 'observed');
    const [predMin, predMax] = withHuman.map((f, i) =>
        (i ? high : low) * (1 - (1 - f) * both.human / human.human));
    return { hits, predMin, predMax, actualMin: withBoth[0], actualMax: withBoth[1],
        overlaps: predMin <= withBoth[1] && predMax >= withBoth[0] };
});
console.log('人耐性を併用したときの素手ATK以外の残存率');
console.table(combination);
