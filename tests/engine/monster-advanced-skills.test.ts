import { describe, expect, it } from 'vitest';
import { advancedSkill } from '@engine/battle/monster-advanced-skills.js';
import { mitigateHit } from '@engine/battle/incoming-defense.js';
import { getMonsterSkillCatalog } from '@engine/monster/monster-skill.dat.js';
import {
    ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_POISON, ELM_ID_VANITY, ELM_ID_WATER, ELM_ID_WIND,
} from '@engine/const/EnumElmId.js';

function forMonster(id: number, skill: string) {
    const mob = getMonsterSkillCatalog(id)!;
    expect(mob.skills).toContain(skill);
    return advancedSkill(skill, mob.key)!;
}

describe('敵専用スキルの実測候補', () => {
    it('プラガの距離別実測を再現し、4セル以遠だけ遠距離と仮定する', () => {
        // https://siarodiary.blog.fc2.com/blog-entry-445.html
        // 2020年の火耐性100%ではLv174＋Str144だけが残る。
        const model = forMonster(1229, 'Mイグニッションブレイク');
        expect(model).toMatchObject({ kind: 'melee', chooseRange: true, element: ELM_ID_FIRE });
        const actual = model.proposals.map(({ rate, ranged }: { rate: number; ranged: boolean }) => ({
            ranged, damage: mitigateHit(0, 318 * rate / 100, { hard: 223, soft: 156 }, { ranged, deferRounding: true }),
        }));
        expect(actual).toEqual([
            { ranged: false, damage: 1999 }, { ranged: false, damage: 1460 }, { ranged: true, damage: 921 },
        ]);
    });

    it('ストーリーのミグエルと通常ボスを区別する', () => {
        const skill = 'Mイグニッションブレイク';
        expect(forMonster(1243, skill).proposals).toHaveLength(3);
        expect(advancedSkill(skill, 'MD_MIGUEL')!.proposals).toEqual([]);
    });

    it.each([
        [997, ELM_ID_WATER, 1000], [999, ELM_ID_FIRE, 1000], [1233, ELM_ID_FIRE, 1000],
        [943, ELM_ID_FIRE, 2000], [1702, ELM_ID_FIRE, 3000],
    ])('Mドラゴンブレスの攻撃属性と倍率を個体 %i で確認', (id, element, rate) => {
        expect(forMonster(id, 'Mドラゴンブレス')).toMatchObject({
            kind: 'melee', element, chooseElement: [ELM_ID_FIRE, ELM_ID_WATER],
            proposals: [{ rate }], variableHits: id === 1702,
        });
    });

    it('オーラ個体の倍率を同名の別個体へ引き継がない', () => {
        for (const key of ['V_SEYREN', 'V_B_SEYREN', null]) {
            expect(advancedSkill('Mドラゴンブレス', key)!.proposals).toEqual([]);
        }
    });

    it.each([
        { id: 2004, skill: 'グラウンドドライブ', kind: 'spell', element: ELM_ID_EARTH, rate: 9500 },
        { id: 2012, skill: 'Mダイヤモンドダスト', kind: 'spell', element: ELM_ID_WATER, rate: 3000 },
        { id: 2027, skill: 'レインオブメテオ', kind: 'spell', element: ELM_ID_FIRE, rate: 2000 },
        { id: 2031, skill: 'Mダーククロー', kind: 'melee', element: ELM_ID_VANITY, rate: 4930 },
        { id: 2047, skill: 'ライトニングジャッジメント', kind: 'melee', element: ELM_ID_WIND, rate: 2840 },
    ])('標本環境の $skill は実測対象だけに比較倍率を提示', ({ id, skill, kind, element, rate }) => {
        const model = forMonster(id, skill);
        expect(model).toMatchObject({ kind, element, proposals: [{ rate }] });
        expect(model).not.toHaveProperty('rate');
        expect(model).not.toHaveProperty('perLevel');
        expect(advancedSkill(skill, 'OTHER')!.proposals).toEqual([]);
    });

    it('隕石の独立した3回とアローストームの3分割を区別する', () => {
        const meteor = forMonster(2027, 'レインオブメテオ');
        expect(meteor).toMatchObject({ hits: 3, variableHits: true });
        expect(meteor).not.toHaveProperty('divisions');
        expect(advancedSkill('レインオブメテオ', 'OTHER')).not.toHaveProperty('hits');
        const arrow = forMonster(932, 'Mアローストーム');
        expect(arrow).toMatchObject({ kind: 'ranged', chooseElement: true, divisions: 3, proposals: [] });
        expect(arrow).not.toHaveProperty('hits');
    });
});

describe('敵専用スキルの参考条件', () => {
    it.each([
        { skill: 'Mエレクトリックウォーク', element: ELM_ID_WIND, levels: 5, step: 100 },
        { skill: 'Mファイアーウォーク', element: ELM_ID_FIRE, levels: 5, step: 100 },
        { skill: 'Mポイズンバスター', element: ELM_ID_POISON, levels: 2, step: 1500 },
        { skill: 'デモニックアイスブレス', element: ELM_ID_WATER, levels: 10, step: 100 },
    ])('$skill には第三者DBの参考値と出典だけを提示', ({ skill, element, levels, step }) => {
        const model = advancedSkill(skill, null)!;
        expect(model.element).toBe(element);
        expect(model.proposals).toHaveLength(levels);
        expect(model.source).toMatch(/^https:\/\/ragnaplace\.com\/ja\/ro\/jp\/skill\//);
        model.proposals.forEach((p: { source: string; rate: number }, i: number) => {
            expect(p).toMatchObject({ source: model.source, rate: step * (i + 1) });
        });
        expect(model).not.toHaveProperty('rate');
        expect(model).not.toHaveProperty('perLevel');
    });

    it('デモニックアシッドブレスの倍率を通常版やアイスブレスから補わない', () => {
        expect(advancedSkill('デモニックアシッドブレス', null)).toMatchObject({
            element: ELM_ID_POISON, chooseRange: true, proposals: [],
        });
    });

    it.each(['Mフェイタルメナス', 'Mファントムスラスト', 'Mマグマイラプション'])(
        '%s の一律100%%表記を実測倍率扱いしない', skill => {
            expect(advancedSkill(skill, null)).toMatchObject({ proposals: [], chooseRange: true });
        },
    );

    it.each(['アシッドブレス', 'アイスブレス', 'ドラゴンブレス', 'アイスブレス2', 'M振動残響', 'Mアルージョ'])(
        '通常版や未対応の %s は既存処理に委ねる', skill => {
            expect(advancedSkill(skill, 'SEASON_MOB_037')).toBeNull();
        },
    );
});
