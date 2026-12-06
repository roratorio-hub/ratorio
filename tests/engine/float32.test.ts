import { describe, it, expect } from 'vitest';
import { ToFloat32, ScaleByBaseLvF32 } from '@engine/runtime/float32.js';

describe('ToFloat32', () => {
    it('単精度で表せない値を最も近い単精度の値に丸める', () => {
        expect(ToFloat32(0.1)).toBe(Math.fround(0.1));
        expect(ToFloat32(0.1)).not.toBe(0.1);
        expect(ToFloat32(16777217)).toBe(16777216); // 2^24 を超えると奇数を表せない
    });

    it('単精度で表せる値はそのまま返す', () => {
        expect(ToFloat32(0.5)).toBe(0.5);
        expect(ToFloat32(21600)).toBe(21600);
    });
});

describe('ScaleByBaseLvF32', () => {
    // SIA氏の実測表（blog-entry-994）でランパントヴァインが整数演算より1低かった6行の倍率。
    // BaseLv261 では 261/100 が単精度で 2.61 より小さく丸まり、積が整数ちょうどのとき切り下がる
    it.each([
        [21600, 56375],
        [21500, 56114],
        [24300, 63422],
        [20300, 52982],
        [21300, 55592],
        [25100, 65510],
    ])('BaseLv261 で倍率 %i は整数演算（%i + 1）より1小さくなる', (ratio, expected) => {
        expect(ScaleByBaseLvF32(ratio, 261)).toBe(expected);
        expect(Math.floor(ratio * 261 / 100)).toBe(expected + 1);
    });

    // 同じ表で整数演算と一致した行
    it.each([
        [15050, 39280],
        [16700, 43587],
        [18350, 47893],
        [19950, 52069],
    ])('BaseLv261 でも積が整数にならない倍率 %i は整数演算と同じ %i', (ratio, expected) => {
        expect(ScaleByBaseLvF32(ratio, 261)).toBe(expected);
    });

    it('BaseLv100 は倍率をそのまま返す', () => {
        expect(ScaleByBaseLvF32(21600, 100)).toBe(21600);
    });

    it('BaseLv220 は整数演算と同じ（220/100 は単精度で切り上がる）', () => {
        expect(ScaleByBaseLvF32(21600, 220)).toBe(47520);
    });
});
