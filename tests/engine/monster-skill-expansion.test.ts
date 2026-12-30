import { describe, expect, it } from 'vitest';
import { getMonsterSkillCatalog as catalog } from '@engine/monster/monster-skill.dat.js';
import { MonsterObjNew } from '@engine/monster/monster.dat.js';
import { commonRates, matchingRates } from '@engine/battle/monster-skill-observation.js';
import { reportedSkills } from '@engine/battle/monster-skill-conditions.js';
import { defenseRule, equippedRules, equippedSkillHit, manualSkillModel, skillPreset } from '@engine/battle/monster-skill-damage.js';

describe('敵別の比較条件', () => {
    it('使用名と追加報告を重複させず、各試算に防御設定・属性・有効な比較倍率がある', () => {
        const kinds = new Set(Object.keys(equippedRules));
        const invalid: string[] = [];
        let count = 0;
        for (const [id] of MonsterObjNew) {
            const entry = catalog(id);
            const skills = [...entry.skills, ...reportedSkills(entry)];
            if (new Set(skills).size !== skills.length) invalid.push('#' + id + ' 重複');
            for (const name of skills) {
                const model = skillPreset(entry, name) ?? manualSkillModel(entry, name);
                if (!model && entry.skills.includes(name)) continue;
                const ok = model && kinds.has(model.kind)
                    && (model.kind === 'reflect' || (Number.isInteger(model.element) && model.element >= 0 && model.element <= 9))
                    && (!model.conditional || (Array.isArray(model.proposals)
                        && model.proposals.every(({ rate }: {rate: number}) => Number.isInteger(rate) && rate >= 1 && rate <= 60000)));
                if (!ok) invalid.push('#' + id + ' ' + name);
                count++;
            }
        }
        expect(invalid).toEqual([]);
        expect(count).toBeGreaterThan(9000);
    });

    it('2025年7月調整の4個体は遠距離固定。他の未確認個体は射程を変えられる', () => {
        const model = (id: number) => manualSkillModel(catalog(id), 'デモニックヘルジャッジメント');
        for (const id of [1346, 1347, 1492, 1852]) {
            expect(model(id).chooseRange).toBe(false);
            expect(defenseRule(model(id), false).ranged).toBe(true);
        }
        expect(model(1814).chooseRange).toBe(true);
        const hit = (ranged: boolean) => equippedSkillHit('judgement', { level: 0, str: 0, atk: 1000 },
            { resist: { longRange: 50 } }, { rate: 100, rule: defenseRule(model(1814), ranged) });
        expect(hit(true)).toEqual([400, 600]);
        expect(hit(false)).toEqual([800, 1200]);
    });

    it('ガーリンの不死鎧への割合ダメージはECを反映。他の鎧に最大HP比は適用しない', () => {
        const model = manualSkillModel(catalog(2083), 'コラプトアンデッド');
        const hit = (armorElement: number, energyRate: number) => equippedSkillHit(model.kind, {},
            { resist: {}, armorElement, energyRate }, { maxHp: 188022, rate: model.proposals[0].rate });
        expect(hit(9, 0)).toEqual([282033, 282033]);
        expect(hit(9, 30)).toEqual([197424, 197424]);
        expect(() => hit(0, 0)).toThrow(/不死鎧限定/);
    });

    it('パルスストライクIIはAtk基準。念魔法版は軽減前の1発分から試す', () => {
        const d = { resist: { element: 95 }, mHard: 600, armorRate: 25, hard: 900, pulseBuff: 90 };
        expect(equippedSkillHit('pulseII', { atk: 1224 }, { ...d, pulseBuff: 0 }, { rate: 100 })).toEqual([306, 306]);
        expect(equippedSkillHit('ghostPulse', {}, d, { raw: 10000 })).toEqual([2500, 2500]);
    });

    it('マックスペインは攻撃1回を一度だけ半減する。個体耐性、念鎧、ECを反映', () => {
        const hit = (d: object) => equippedSkillHit('maxPain', {}, { resist: { individual: 20 }, ...d }, { dealt: [80000, 100000] });
        expect(hit({})).toEqual([32000, 40000]);
        expect(hit({ ghost: true, energyRate: 30 })).toEqual([5600, 7000]);
        expect(hit({ zephyr: true })).toEqual([0, 0]);
    });
});

describe('装備を切り替えて実測を照合', () => {
    it('両条件に共通する倍率だけ残す。端点で一致した場合も含む', () => {
        expect(commonRates([983, 1095], [978, 1082])).toEqual([983, 1082]);
        expect(commonRates([10, 100], [100, 400])).toEqual([100, 100]);
        expect(commonRates([10, 99], [100, 400])).toBeNull();
        expect(commonRates(null, [100, 400])).toBeNull();
    });

    it('無効の実測を0で扱う。未入力や負数は照合しない', () => {
        expect(matchingRates(() => [0, 0], 0)).toEqual([1, 60000]);
        expect(matchingRates(() => [1, 30], 0)).toBeNull();
        expect(matchingRates(() => [0, 0], -1)).toBeNull();
        expect(matchingRates(() => [0, 0], NaN)).toBeNull();
    });
});
