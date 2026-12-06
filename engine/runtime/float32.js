/**
 * 単精度浮動小数点（float32）で計算するスキル・計算式向けの補助関数。
 * ゲーム側が単精度で計算していると実測で確認できたものにだけ使う（整数演算のスキルもあるため）。
 */

/**
 * 値を単精度に丸める。
 * @param {number} value
 * @returns {number}
 */
export function ToFloat32(value) {
    return Math.fround(value);
}

/**
 * `Math.floor(ratio * baseLv / 100)` の単精度版。倍率・BaseLv/100・積の3か所で単精度に丸める。
 * BaseLv/100 が切り下がる BaseLv（例: 251〜262）で、整数演算と1の位がずれる。
 * @param {number} ratio スキル倍率（%）
 * @param {number} baseLv
 * @returns {number}
 */
export function ScaleByBaseLvF32(ratio, baseLv) {
    return Math.floor(ToFloat32(ToFloat32(ratio) * ToFloat32(baseLv / 100)));
}
