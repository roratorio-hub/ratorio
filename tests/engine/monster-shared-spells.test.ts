import { describe, expect, it } from 'vitest';
import { sharedSkill } from '@engine/battle/monster-shared-spells.js';
import { getMonsterSkillCatalog } from '@engine/monster/monster-skill.dat.js';
import { monsterSkillModel, reportedSkillModel, calculationGroup } from '@engine/battle/monster-skill-defaults.js';
import { defenseRule, equippedSkillHit } from '@engine/battle/monster-skill-damage.js';
import { matchingRates } from '@engine/battle/monster-skill-observation.js';
import {
    ELM_ID_DARK, ELM_ID_EARTH, ELM_ID_FIRE, ELM_ID_HOLY, ELM_ID_PSYCO, ELM_ID_VANITY, ELM_ID_WIND,
} from '@engine/const/EnumElmId.js';

// プレイヤースキルの公式名、最初と最後の候補、候補数を固定する。
const cases: [string, string, string, number, number, number][] = [
    ['バッシュ', 'SM_BASH', 'melee', 130, 400, 10],
    ['マグナムブレイク', 'SM_MAGNUM', 'melee', 120, 150, 20],
    ['メマーナイト', 'MC_MAMMONITE', 'melee', 150, 600, 10],
    ['ピアース', 'KN_PIERCE', 'melee', 110, 200, 10],
    ['ブランディッシュスピア', 'KN_BRANDISHSPEAR', 'melee', 120, 562, 17],
    ['スピアスタブ', 'KN_SPEARSTAB', 'ranged', 120, 300, 10],
    ['スピアブーメラン', 'KN_SPEARBOOMERANG', 'ranged', 150, 350, 5],
    ['ボウリングバッシュ', 'KN_BOWLINGBASH', 'melee', 140, 500, 10],
    ['シールドチャージ', 'CR_SHIELDCHARGE', 'melee', 120, 200, 5],
    ['ホーリークロス', 'CR_HOLYCROSS', 'melee', 135, 450, 10],
    ['ソニックブロー', 'AS_SONICBLOW', 'melee', 440, 800, 10],
    ['グリムトゥース', 'AS_GRIMTOOTH', 'melee', 120, 200, 5],
    ['メテオアサルト', 'ASC_METEORASSAULT', 'melee', 80, 440, 10],
    ['インティミデイト', 'RG_INTIMIDATE', 'melee', 130, 250, 5],
    ['ダブルストレイフィング', 'AC_DOUBLE', 'ranged', 100, 190, 10],
    ['アローシャワー', 'AC_SHOWER', 'ranged', 160, 250, 10],
    ['チャージアロー', 'AC_CHARGEARROW', 'ranged', 150, 150, 1],
    ['シャープシューティング', 'SN_SHARPSHOOTING', 'ranged', 250, 450, 5],
    ['トマホーク投げ', 'ITM_TOMAHAWK', 'ranged', 100, 100, 1],
    ['指弾', 'MO_FINGEROFFENSIVE', 'ranged', 150, 250, 5],
    ['寸勁', 'MO_BALKYOUNG', 'melee', 300, 300, 1],
    ['フェオリチャギ', 'TK_STORMKICK', 'melee', 180, 300, 7],
    ['ティオアプチャギ', 'TK_JUMPKICK', 'ranged', 40, 100, 7],
    ['ファイアーボール', 'MG_FIREBALL', 'spell', 160, 255, 20],
    ['ファイアーウォール', 'MG_FIREWALL', 'spell', 50, 50, 1],
    ['ソウルストライク', 'MG_SOULSTRIKE', 'spell', 100, 150, 11],
    ['ロードオブヴァーミリオン', 'WZ_VERMILION', 'spell', 100, 330, 10],
    ['アースストレイン', 'WL_EARTHSTRAIN', 'spell', 2100, 2500, 5],
    ['ナパームビート', 'MG_NAPALMBEAT', 'spell', 80, 170, 10],
    ['ナパームバルカン', 'HW_NAPALMVULCAN', 'spell', 80, 120, 5],
    ['ファイアーピラー', 'WZ_FIREPILLAR', 'spell', 60, 240, 10],
];

describe('同名プレイヤー技の比較候補', () => {
    it.each(cases)('%s は敵の倍率を確定せず公式資料にリンクする', (skill, id, kind, first, last, count) => {
        const model = sharedSkill(skill)!;
        expect(model).toMatchObject({
            kind, playerReference: true, source: 'https://rotool.gungho.jp/skill/' + id,
        });
        expect(model).not.toHaveProperty('rate');
        expect(model.note.length).toBeGreaterThan(0);
        expect(model.proposals).toHaveLength(count);
        expect(model.proposals[0].rate).toBe(first);
        expect(model.proposals[count - 1].rate).toBe(last);
        for (const { title, rate } of model.proposals) {
            expect(Number.isInteger(rate) && rate > 0).toBe(true);
            expect(title.length).toBeGreaterThan(0);
        }
    });

    it('既存の計算、名称の部分一致、特殊な防御計算、回復技には候補を出さない', () => {
        for (const name of [
            'テトラボルテックス', 'スパイラルピアース', 'ファイアーボルト', 'Mコメット',
            'ダークストライク', 'メガソニックブロー', 'Mアローストーム', 'バッシュ ',
            'ファイアーピラー ', 'アシッドテラー', 'シールドチェーン', 'ヒール', '',
        ]) expect(sharedSkill(name)).toBeNull();
    });

    it('武器や矢の属性は選択でき、固定属性の候補とは区別する', () => {
        for (const name of ['バッシュ', 'アローシャワー', 'チャージアロー']) {
            expect(sharedSkill(name)).toMatchObject({ chooseElement: true, element: ELM_ID_VANITY });
        }
        for (const [name, element] of [
            ['マグナムブレイク', ELM_ID_FIRE], ['ファイアーウォール', ELM_ID_FIRE],
            ['ファイアーボール', ELM_ID_FIRE], ['ホーリークロス', ELM_ID_HOLY],
            ['トマホーク投げ', ELM_ID_WIND], ['ロードオブヴァーミリオン', ELM_ID_WIND],
            ['ソウルストライク', ELM_ID_PSYCO], ['アースストレイン', ELM_ID_EARTH],
        ] as const) {
            expect(sharedSkill(name)?.element).toBe(element);
            expect(sharedSkill(name)).not.toHaveProperty('chooseElement');
        }
        expect(sharedSkill('グリムトゥース')).toMatchObject({ chooseRange: true });
    });

    it('独立した連続攻撃と、ダメージの分割表示を区別する', () => {
        const double = sharedSkill('ダブルストレイフィング');
        expect(double).toMatchObject({ hits: 2 });
        expect(double).not.toHaveProperty('divisions');
        for (const [name, divisions] of [
            ['ソニックブロー', 8], ['ホーリークロス', 2], ['フェオリチャギ', 3],
            ['ティオアプチャギ', 3], ['アースストレイン', 2], ['ロードオブヴァーミリオン', 10],
        ] as const) {
            expect(sharedSkill(name)).toMatchObject({ divisions });
            expect(sharedSkill(name)).not.toHaveProperty('hits');
        }
        for (const name of ['指弾', 'ピアース', 'ボウリングバッシュ', 'ソウルストライク', 'ファイアーウォール', 'ロードオブヴァーミリオン']) {
            expect(sharedSkill(name)).toMatchObject({ variableHits: true });
        }
    });

    it('距離と位置による変化を区別し、表にない中間値を作らない', () => {
        const rates = (name: string) => sharedSkill(name)!.proposals.map(({ rate }: { rate: number }) => rate);
        expect(rates('マグナムブレイク').slice(10)).toEqual([60, 70, 80, 90, 100, 110, 120, 130, 140, 150]);
        expect(rates('ファイアーボール').slice(10)).toEqual([120, 135, 150, 165, 180, 195, 210, 225, 240, 255]);
        expect(rates('ブランディッシュスピア').slice(10)).toEqual([270, 300, 330, 420, 455, 490, 562]);
        expect(rates('ロードオブヴァーミリオン')).toEqual([100, 105, 115, 130, 150, 175, 205, 240, 280, 330]);
    });
});

describe('敵の魔法と同名技を参考にした試算', () => {
    it.each([
        [57, 'ダークサンダー', ELM_ID_DARK, []],
        [22, 'エナジードレイン', ELM_ID_DARK, [200]],
        [28, 'マジカルアタック', ELM_ID_VANITY, []],
        [1275, 'ファイアストーム', ELM_ID_FIRE, [300]],
        [397, 'ナパームビート', ELM_ID_PSYCO, [80, 90, 100, 110, 120, 130, 140, 150, 160, 170]],
        [368, 'ナパームバルカン', ELM_ID_PSYCO, [80, 90, 100, 110, 120]],
        [181, 'ファイアーピラー', ELM_ID_FIRE, [60, 80, 100, 120, 140, 160, 180, 200, 220, 240]],
    ] as const)('#%i %s は掲載Lvや共通の初期値を加える前に候補を照合する', (id, skill, element, rates) => {
        const catalog = getMonsterSkillCatalog(id);
        expect(catalog.skills).toContain(skill);
        const model = reportedSkillModel(id, catalog, skill);
        expect(calculationGroup(model)).toBe('manual');
        expect(model).toMatchObject({ element, kind: 'spell', conditional: true });
        expect(model.initial).toBeUndefined();
        expect(model.proposals.map(({ rate }: {rate: number}) => rate)).toEqual(rates);
        expect(model.source).toMatch(/^https:\/\//);
        expect(monsterSkillModel(id, { ...catalog, skills: [] }, skill)).toBeNull();
    });

    it('カーサの火柱は掲載Lv5から総倍率140%を仮定し、7発の連続攻撃にしない', () => {
        const model = monsterSkillModel(468, getMonsterSkillCatalog(468), 'ファイアーピラー');
        expect(calculationGroup(model)).toBe('database');
        expect(model.initial).toBeUndefined();
        expect(model.levelReport).toMatchObject({ database: true, level: 5, rate: 140 });
        expect(model.proposals[model.levelReport.level - 1]).toMatchObject({ rate: 140, divisions: 7 });
        expect(model.hits).toBeUndefined();
    });

    it('連続攻撃と総量の分割を分け、武器属性を固定しない', () => {
        expect(sharedSkill('マジカルアタック')).toMatchObject({ chooseElement: true });
        for (const skill of ['ダークサンダー', 'ファイアストーム', 'ナパームバルカン']) {
            expect(sharedSkill(skill)).toMatchObject({ variableHits: true });
            expect(sharedSkill(skill)).not.toHaveProperty('divisions');
        }
        const pillar = sharedSkill('ファイアーピラー')!;
        expect(pillar.proposals.map(({ divisions }: { divisions: number }) => divisions))
            .toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        expect(pillar).not.toHaveProperty('variableHits');
    });

    const hit = (skill: string, rate: number, extra: Record<string, unknown> = {}) => {
        const d = { mHard: 100, mSoft: 50, armorRate: 100, resist: {}, ...extra };
        return equippedSkillHit('spell', { matk: 1000 }, d, { rule: defenseRule(sharedSkill(skill)), rate });
    };

    it('MDEF合計の減算は3技に限定し、MRESは減算前に適用する', () => {
        for (const skill of ['ナパームビート', 'ナパームバルカン']) {
            expect(hit(skill, 100)).toEqual([550, 1150]);
            expect(hit(skill, 100, { mres: 2000 })).toEqual([83, 283]);
        }
        expect(hit('ダークサンダー', 100)).toEqual([335, 665]);
        expect(hit('エナジードレイン', 200)).toEqual([720, 1380]);
        expect(hit('ファイアーボール', 100)).toEqual([335, 665]);
    });

    it('ナパームバルカンは調査された耐性だけを除き、鎧相性・EC・専用耐性を維持する', () => {
        const resist = { element: 80, race: 40, category: 50 };
        const skill = 'ナパームバルカン';
        expect(hit(skill, 100, { resist })).toEqual([550, 1150]);
        expect(hit(skill, 100, { resist, armorRate: 50 })).toEqual([200, 500]);
        expect(hit(skill, 100, { resist, energyRate: 30 })).toEqual([385, 805]);
        expect(hit(skill, 100, { resist, skillResistance: 100 })).toEqual([0, 0]);
        expect(hit('ナパームビート', 100, { resist })).not.toEqual([550, 1150]);
        expect(resist.element).toBe(80);
    });

    it('火柱の加算は乱数の対象外で、鎧相性・属性耐性・MDEF・倍率逆算の対象になる', () => {
        const skill = 'ファイアーピラー';
        expect(hit(skill, 60)).toEqual([420, 780]);
        expect(hit(skill, 240)).toEqual([2130, 3570]);
        expect(hit(skill, 60, { armorRate: 50, resist: { element: 20 } })).toEqual([78, 222]);
        expect(hit(skill, 60, { armorRate: 0 })).toEqual([0, 0]);
        expect(hit(skill, 240, { magicImmune: true })).toEqual([0, 0]);
        expect(matchingRates((rate: number) => hit(skill, rate), 420, 780)).toEqual([60, 60]);
    });
});
