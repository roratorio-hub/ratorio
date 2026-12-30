import { describe, expect, it } from 'vitest';
import { lethalRates } from '@engine/battle/monster-skill-observation.js';
import { registeredStats } from '@engine/battle/monster-skill-defaults.js';
import { tetraDamage } from '@engine/battle/monster-skill-damage.js';
import {
    ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_PSYCO, ELM_ID_VANITY, ELM_ID_WATER,
} from '@engine/const/EnumElmId.js';

const neutral = {
    armorElement: ELM_ID_VANITY, mHard: 0, mSoft: 0, mres: 0,
    resist: { category: 0, element: 0 }, skillResistance: 0, energyRate: 0, magicImmune: false,
};

function expectIncludes(range: number[], low: number, high = low) {
    expect(range[0]).toBeLessThanOrEqual(low);
    expect(range[1]).toBeGreaterThanOrEqual(high);
}

// https://siarodiary.blog.fc2.com/blog-entry-679.html
// 実測値は概数。各Hit 10,000%を仮定し、報告された範囲を含むかを確認する。
describe('デミフレイヤのテトラボルテックス', () => {
    const mob = { matk: 130_000 };
    const defense = { ...neutral, armorElement: ELM_ID_PSYCO, mSoft: 280, mres: 9 };
    const options = { rate: 10_000 };

    it('念鎧で1発目は約239万、残り3発は約1,300万～1,500万', () => {
        const { hits } = tetraDamage(mob, defense, options);
        expect(hits).toHaveLength(4);
        expectIncludes(hits[0].range, 2_390_000);
        for (const hit of hits.slice(1)) expectIncludes(hit.range, 13_000_000, 15_000_000);
        // ±20%では1発目の下限が高すぎる。
        expect(tetraDamage(mob, defense, { ...options, spread: 20 }).hits[0].range[0]).toBeGreaterThan(2_390_000);
    });

    it('Mres274で2発目以降は約720万～1,130万', () => {
        const { hits } = tetraDamage(mob, { ...defense, mres: 274 }, options);
        for (const hit of hits.slice(1)) expectIncludes(hit.range, 7_200_000, 11_300_000);
    });

    it('MDEF206・Mres274・ボス耐性5%・無属性耐性60%で約100万～120万', () => {
        const { hits } = tetraDamage(mob, {
            ...defense, mHard: 206, mres: 274, resist: { category: 5, element: 60 },
        }, options);
        for (const hit of hits.slice(1)) expectIncludes(hit.range, 1_000_000, 1_200_000);
    });
});

// https://ro-eagle.hatenablog.com/entry/2026/08/26/172047
// 記事の試算条件を再現する。敵の使用Lvや倍率を確定するテストではない。
describe('覚醒クトルラナックス（幻影）の記事の試算', () => {
    it.each([
        [100, 0, 68_826, 103_239],
        [200, 0, 50_055, 75_083],
        [100, 300, 45_228, 67_843],
    ])('MDEF%i・Mres%i の各Hitが記事の上下限と誤差1以内で一致する', (mHard, mres, min, max) => {
        const defense = { ...neutral, mHard, mres, resist: { category: 75, element: 50 }, energyRate: 30 };
        const { hits } = tetraDamage({ matk: 71_508 }, defense, { rate: 2500, spread: 20 });
        expect(hits).toHaveLength(4);
        for (const { range } of hits) {
            expect(Math.abs(range[0] - min)).toBeLessThanOrEqual(1);
            expect(Math.abs(range[1] - max)).toBeLessThanOrEqual(1);
        }
    });
});

describe('テトラボルテックスの4発と軽減条件', () => {
    const mob = { matk: 4000 };

    it('鎧相性は無・地・水・火の順に切り替え、無属性耐性50%は全発に適用する', () => {
        const { hits, total } = tetraDamage(mob, {
            ...neutral, armorElement: ELM_ID_FIRE, resist: { category: 0, element: 50 },
        }, { rate: 100, spread: 30 });
        expect(hits).toMatchObject([
            { element: ELM_ID_VANITY, armorRate: 100, range: [1400, 2600] },
            { element: ELM_ID_EARTH, armorRate: 50, range: [700, 1300] },
            { element: ELM_ID_WATER, armorRate: 150, range: [2100, 3900] },
            { element: ELM_ID_FIRE, armorRate: 25, range: [350, 650] },
        ]);
        expect(total).toEqual([4550, 8450]);
    });

    it('各Hitを切り捨ててから4発分の下限と上限をそれぞれ合算する', () => {
        const { total } = tetraDamage({ matk: 1001 }, { ...neutral, armorElement: ELM_ID_PSYCO }, {
            rate: 100, spread: 20,
        });
        expect(total).toEqual([200 + 800 * 3, 300 + 1201 * 3]);
    });

    // https://siarodiary.blog.fc2.com/blog-entry-887.html
    it('専用耐性とウォールオブフォグの25%軽減を別々に1回ずつ適用する', () => {
        const total = (skillResistance: number, fog: boolean) =>
            tetraDamage(mob, { ...neutral, skillResistance }, { rate: 100, fog }).total;
        expect(total(0, false)).toEqual([11_200, 20_800]);
        expect(total(50, false)).toEqual([5600, 10_400]);
        expect(total(0, true)).toEqual([8400, 15_600]);
        expect(total(50, true)).toEqual([4200, 7800]);
    });

    it('専用耐性が負の場合はダメージを増加させる', () => {
        const { total } = tetraDamage(mob, { ...neutral, skillResistance: -25 }, { rate: 100 });
        expect(total).toEqual([14_000, 26_000]);
    });

    it('専用耐性100%と魔法無効はそれぞれ4発ともダメージを0にする', () => {
        for (const condition of [{ skillResistance: 100 }, { magicImmune: true }]) {
            const { hits, total } = tetraDamage(mob, { ...neutral, ...condition }, { rate: 100 });
            expect(hits).toHaveLength(4);
            for (const hit of hits) expect(hit.range).toEqual([0, 0]);
            expect(total).toEqual([0, 0]);
        }
    });
});

// https://note.com/shino2511/n/n9fc986f91c58 にある初討伐時の装備URLを現行版で再生。
// 10,000%は試験入力。途中回復があり、実際の使用倍率やダメージを示すものではない。
it('ベテルギウスの壁装備で各段・合計とHP境界を別々に計算する', () => {
    const hp = 658750;
    const defense = {
        ...neutral, armorElement: ELM_ID_PSYCO, mHard: 240, mSoft: 300, mres: 280,
        resist: { category: 60, element: 95 },
    };
    const mob = registeredStats(1871);
    const calc = (rate: number) => tetraDamage(mob, defense, { rate });
    expect(calc(10000).total).toEqual([577446, 1073428]);
    expect(lethalRates((rate: number) => calc(rate).total, hp)).toEqual({ possible: 6142, certain: 11406 });
    expect(lethalRates((rate: number) => calc(rate).hits[1].range, hp)).toEqual({ possible: 19932, certain: 37016 });
    expect(calc(6141).total[1]).toBeLessThan(hp);
    expect(calc(6142).total[1]).toBeGreaterThanOrEqual(hp);
});
