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
