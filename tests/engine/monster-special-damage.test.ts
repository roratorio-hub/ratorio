import { describe, expect, it } from 'vitest';
import { getMonsterSkillCatalog } from '@engine/monster/monster-skill.dat.js';
import { MonsterObjNew } from '@engine/monster/monster.dat.js';
import { equippedSkillHit } from '@engine/battle/monster-skill-damage.js';
import { monsterSkillModel, calculationGroup } from '@engine/battle/monster-skill-defaults.js';
import { maxPainDamage, maxPainSafeDamage } from '@engine/battle/incoming-defense.js';
import { pressureDamage } from '@engine/battle/monster-special-damage.js';

const model = (id: number, skill: string) => monsterSkillModel(id, getMonsterSkillCatalog(id), skill);

describe('反射・固定ダメージとコーマ', () => {
    it('マックスペインで念鎧・EC併用の被弾報告（1発約10万から約9千）と比較する', () => {
        // https://siarodiary.blog.fc2.com/blog-entry-477.html は概算値。EC30%は試算上の仮定。
        const d = { resist: { individual: 0 } };
        expect(maxPainDamage(100000, d)).toBe(50000);
        expect(maxPainDamage(100000, { ...d, ghost: true })).toBe(12500);
        const withCoat = { ...d, ghost: true, energyRate: 30 };
        expect(maxPainDamage(100000, withCoat)).toBe(8750);
        expect(maxPainDamage(50000, withCoat, true)).toBe(8750);
    });

    it('マックスペインに耐えられる与ダメージの上限を半減前・半減済みの両方で求める', () => {
        const d = { resist: { individual: 0 } };
        expect(maxPainDamage(100001, d)).toBe(50000);
        expect(maxPainDamage(50000, d, true)).toBe(50000);
        expect(maxPainDamage(0, d)).toBe(0);
        expect(maxPainSafeDamage(40000, d)).toBe(79999);
        expect(maxPainSafeDamage(40000, d, true)).toBe(39999);
        expect(maxPainSafeDamage(40000, { ...d, zephyr: true })).toBe(Infinity);
        const custom = { ghost: true, energyRate: 30, resist: { individual: 16 }, buffRate: 50 };
        for (const reduced of [true, false]) {
            const limit = maxPainSafeDamage(8732, custom, reduced);
            expect(maxPainDamage(limit, custom, reduced)).toBeLessThan(8732);
            expect(maxPainDamage(limit + 1, custom, reduced)).toBeGreaterThanOrEqual(8732);
        }
    });

    it('マジックミラーは実測の反射耐性による端数と、耐性を適用した後の上限を再現する', () => {
        const reflect = (id: number, dealt: number | number[], resistance: number) => {
            const [, , level, hp] = MonsterObjNew[id];
            const { reflection: rate, capped } = model(id, 'マジックミラー');
            return equippedSkillHit('reflect', { level, hp }, null, { dealt, resistance, rate, capped });
        };
        expect(reflect(544, 15190, 0)).toEqual([15190, 15190]);
        expect(reflect(544, 19324, 40)).toEqual([11595, 11595]);
        expect(reflect(543, [440000, 500000], 40)).toEqual([213836, 213836]);
        expect(reflect(543, [300000, 500000], 40)).toEqual([180000, 213836]);
        expect(reflect(543, 500000, 100)).toEqual([0, 0]);
    });

    it('反射の10%は公式告知の対象8体に限定する。通常の盾や他の難度には流用しない', () => {
        const fixed = [];
        const skill = 'Mリフレクトダメージ';
        for (const [id] of MonsterObjNew) {
            const entry = model(id, skill);
            if (entry?.reflection != null) {
                expect(entry.reflection).toBe(10);
                fixed.push(id);
            } else if (entry) {
                expect(entry.reflection).toBeUndefined();
                expect(entry.rateCases.map((c: { rate: number }) => c.rate)).toEqual([10, 100]);
            }
        }
        expect(fixed).toEqual([2405, 2406, 2407, 2410, 2412, 2413, 2415, 2416]);
        expect(model(2472, skill).reflection).toBeUndefined();
        expect(calculationGroup(model(45, 'リフレクトシールド'))).toBe('levels');
        expect(calculationGroup(model(553, 'リフレクトシールド'))).toBe('manual');
        expect(model(45, 'マジックミラー')).toBeNull();
        expect(equippedSkillHit('reflect', {}, null, { rate: 10, dealt: [12349, 12359], resistance: 50 })).toEqual([617, 618]);
    });

    it('ダークブレッシングは成功時に現在HPを1だけ残す。通常のダメージ軽減や最低ダメージを使わない', () => {
        const { kind } = model(1713, 'ダークブレッシング');
        const defense = { resist: { element: 95 }, ghost: true, energyRate: 30, armorRate: 0 };
        expect(equippedSkillHit(kind, {}, defense, { currentHp: 230000 })).toEqual([229999, 229999]);
        expect(equippedSkillHit(kind, {}, defense, { currentHp: 1 })).toEqual([0, 0]);
        expect(model(1713, 'ダークブレス')?.kind).not.toBe(kind);
    });

    it('石投げは行動表のLv1と、アルヒの公式解説からの共通固定値を区別する', () => {
        expect([1, 2, 3, 4, 5].map(pressureDamage)).toEqual([800, 1100, 1400, 1700, 2000]);
        expect(() => pressureDamage(6)).toThrow();
        expect(model(1713, 'プレッシャー').rateCases.map((c: { fixedDamage: number }) => c.fixedDamage))
            .toEqual([800, 1100, 1400, 1700, 2000]);
        expect(calculationGroup(model(103, '石投げ'))).toBe('database');
        expect(model(103, '石投げ').levelReport).toMatchObject({ level: 1, fixedDamage: 50 });
        for (const id of [769, 2154]) {
            const stone = model(id, '石投げ');
            expect(calculationGroup(stone)).toBe('common');
            expect(stone.levelReport).toBeUndefined();
            expect(stone.commonHit).toMatchObject({ fixedDamage: 50, source: 'https://ro-blog.livedoor.biz/archives/4675584.html' });
            expect(stone.commonHit.rate).toBeUndefined();
        }
        expect(equippedSkillHit('stone', {}, null, { fixedDamage: 30 })).toEqual([30, 30]);
    });
});
