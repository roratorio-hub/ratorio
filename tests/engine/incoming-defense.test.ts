import { describe, it, expect } from 'vitest';
import { mitigateHit } from '@engine/battle/incoming-defense.js';
import { zokusei } from '@engine/data/element-affinity.dat.js';
import { ELM_ID_POISON, ELM_ID_UNDEAD } from '@engine/const/EnumElmId.js';
import { equippedSkillHit, manualSkillModel } from '@engine/battle/monster-skill-damage.js';

describe('装備・ステータスからの被ダメージ', () => {
    const monster = { atk: 10000, matk: 10000, level: 100, str: 100 };

    it('装備耐性をAtkに、種族と遠距離耐性を素手部分にも適用し、除算DEF → RES → 減算DEFの順に処理', () => {
        const defense = {
            resist: { category: 50, size: 20, element: 50, race: 20, longRange: 25 },
            armorRate: 50, hard: 200, soft: 10, res: 100,
        };
        // Atk 1000 → 100、素手分込みで300、種族・距離で180、DEFで126、RESで106。
        expect(mitigateHit(1000, 200, defense, { ranged: true })).toBe(96);
        expect(mitigateHit(1000, 200, defense, { ranged: true, ignoreRes: true })).toBe(116);
        expect(mitigateHit(1000, 200, defense, { ranged: true, ignoreHard: true })).toBe(142);
        expect(mitigateHit(1000, 200, defense, {
            ignoreHard: true, ignoreSoft: true, ignoreRes: true, ignoreResists: true,
        })).toBe(700); // 鎧相性だけ有効
        expect(mitigateHit(1000, 200, defense, {
            armor: false, ignoreHard: true, ignoreSoft: true, ignoreRes: true, ignoreResists: true,
        })).toBe(1200);
    });

    it('魔法はMRES・MDEF・EC・排他支援を一回ずつ適用。物理防御は無関係', () => {
        const defense = { res: 1000, hard: 999, soft: 999, mres: 100, mHard: 200, mSoft: 8, energyRate: 30, buffRate: 40 };
        // 1000 → 840 → 588 → 580 → 406 → 244
        expect(mitigateHit(1000, 0, defense, { magic: true })).toBe(244);
        expect(mitigateHit(1000, 0, defense, { magic: true, ignoreRes: true })).toBe(291);
    });

    it('念鎧のクリスラは端数を丸める向きの異なる2件を包含する', () => {
        const defense = { resist: {}, ghost: true };
        const data = [
            { atk: 20360, matk: 13310, observed: 8418 },
            { atk: 83451, matk: 48495, observed: 32986 },
        ];
        for (const example of data) {
            const range = equippedSkillHit('critical', example, defense);
            expect(range).toContain(example.observed);
            expect(range[1] - range[0]).toBe(1);
        }
    });

    it('EQは念鎧とECが有効。装備耐性、DEF系・RES系、支援の重ね掛けなし', () => {
        const defense = {
            resist: { category: 40, size: 15, element: 30, race: 30, monsterElement: 20, longRange: 45 },
            hard: 550, soft: 300, mHard: 91, mSoft: 301, res: 218, mres: 218, buffRate: 90, penaltyRate: 20,
        };
        const ifrit = { ...monster, level: 165, str: 360, atk: 10750 };
        const options = { quakeLevel: 1, divisor: 1 };
        const eq = (adjust: object) => equippedSkillHit('earthquake', ifrit, { ...defense, ...adjust }, options);
        expect(eq({})).toEqual([91250, 134250]);
        expect(eq({ ghost: true })).toEqual([22812, 33562]);
        expect(eq({ ghost: true, energyRate: 30 })).toEqual([15968, 23493]);
        expect(eq({ magicImmune: true })).toEqual([0, 0]);
    });

    it('スパイラルは念鎧の相性を無視し無属性耐性と遠距離補正を使う', () => {
        const defense = { armorRate: 25, resist: { element: 50, longRange: 20 } };
        const spin = (extra: object) => equippedSkillHit('spiral', monster, { ...defense, ...extra }, { rate: 150 });
        expect(spin({})).toEqual([5040, 7440]);
        expect(spin({ armorRate: 100 })).toEqual(spin({}));
        expect(spin({ defenderRate: 50 })).toEqual([2520, 3720]);
        expect(spin({ zephyr: true })).toEqual([0, 0]);
        expect(equippedSkillHit('element', monster, defense, { rate: 150 })).toEqual([1440, 2040]);
    });

    it('ベナムフォグはDEF合計を引き、毒耐性・一般耐性で軽減しない。毒鎧で0', () => {
        const defense = { resist: { element: 95, category: 95 }, hard: 200, soft: 100, res: 100, armorRate: 100 };
        expect(equippedSkillHit('venom', monster, defense, { rate: 200 })).toEqual([19700, 19700]);
        expect(equippedSkillHit('venom', monster, { ...defense, armorRate: 0 }, { rate: 200 })).toEqual([0, 0]);
    });

    it('毒鎧と不死鎧で毒沼を無効化。Mクラウドキルは毒属性耐性で軽減する', () => {
        const mob = { ...monster, matkMin: 900, matkMax: 1200 };
        const catalog = { skills: ['ベナムフォグ', 'Mクラウドキル', 'ポイズンアタック'] };
        expect(manualSkillModel(catalog, 'ポイズンアタック')).toMatchObject({ kind: 'element', element: ELM_ID_POISON });
        expect(manualSkillModel({ skills: [] }, 'ベナムフォグ')).toBeNull();
        expect(manualSkillModel(catalog, 'Mクラウドキル')).toMatchObject({ element: ELM_ID_POISON, manualRate: true });
        const defense = { resist: { element: 30 }, armorRate: 100, hard: 0, soft: 0 };
        expect(equippedSkillHit('cloud', mob, defense, { rate: 100 })).toEqual([630, 840]);
        expect(equippedSkillHit('venom', mob, defense, { rate: 100 })).toEqual([10000, 10000]);
        for (const armorElement of [ELM_ID_POISON, ELM_ID_UNDEAD]) {
            const armorRate = 100 + zokusei[armorElement * 10 + 1][ELM_ID_POISON];
            expect(equippedSkillHit('venom', mob, { ...defense, armorElement, armorRate })).toEqual([0, 0]);
        }
    });

    it('キリングオーラは念鎧とECのみ。ほかの支援やペナルティ、魔法無効は影響しない', () => {
        const defense = {
            hard: 888, soft: 230, res: 500, resist: { race: 50, element: 75 }, criticalResistance: 100,
            buffRate: 90, penaltyRate: 40, magicImmune: true, gospel: true, zephyr: true,
        };
        const hit = (ghost: boolean, energyRate: number, options = {}) =>
            equippedSkillHit('fixed', monster, { ...defense, ghost, energyRate }, options);
        expect(hit(false, 0)).toEqual([400000, 400000]);
        expect(hit(false, 30)).toEqual([280000, 280000]);
        expect(hit(true, 0)).toEqual([100000, 100000]);
        expect(hit(true, 30)).toEqual([70000, 70000]);
        expect(hit(true, 30, { fixedDamage: 120000 })).toEqual([21000, 21000]);
    });

    it('クリスラの専用耐性・念鎧・EC・防御支援を重複させず、反射とは区別する', () => {
        const defense = {
            hard: 888, res: 500, resist: { race: 50, element: 75 }, criticalResistance: 50,
            ghost: true, energyRate: 30, buffRate: 20,
        };
        expect(equippedSkillHit('critical', monster, defense)).toEqual([1400, 1400]);
        expect(equippedSkillHit('reflect', monster, defense, { dealt: 11234 })).toEqual([1123, 1123]);
    });
});
