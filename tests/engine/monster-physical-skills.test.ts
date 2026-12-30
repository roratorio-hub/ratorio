import { describe, expect, it } from 'vitest';
import { nonDamageSkills, mentalBreaker } from '@engine/battle/monster-non-damage.js';
import { monsterPhysicalSkill } from '@engine/battle/monster-physical-skills.js';
import { defenseRule, equippedSkillHit } from '@engine/battle/monster-skill-damage.js';
import { calculationGroup, monsterSkillModel, reportedSkillModel } from '@engine/battle/monster-skill-defaults.js';
import {
    ELM_ID_DARK, ELM_ID_EARTH, ELM_ID_POISON, ELM_ID_VANITY, ELM_ID_WATER,
} from '@engine/const/EnumElmId.js';
import { getMonsterSkillCatalog } from '@engine/monster/monster-skill.dat.js';

function fromCatalog(id: number, skill: string) {
    const catalog = getMonsterSkillCatalog(id);
    expect(catalog.skills).toContain(skill);
    return monsterPhysicalSkill(skill, catalog.key);
}

describe('敵専用の物理攻撃', () => {
    it('古のメガリスのスタンと古のフレイムシューターの貫通攻撃を遠距離で扱う', () => {
        const stun = fromCatalog(1201, 'スタンアタック');
        const pierce = fromCatalog(1200, 'ピアーシングアタック');
        expect(stun).toMatchObject({ kind: 'ranged', proposals: [], chooseElement: true });
        expect(pierce).toMatchObject({ kind: 'ranged', ignoreHard: true, proposals: [{ rate: 75 }] });
        expect(pierce.ignoreRes).toBeFalsy();
        expect(pierce.ignoreSoft).toBeFalsy();
        expect(pierce.source).toContain('blog-entry-844');
        expect(pierce.proposals[0].source).not.toBe(pierce.source);
    });

    it.each([
        ['ブラインドアタック', ELM_ID_DARK], ['カースアタック', ELM_ID_DARK],
        ['ペトリファイアタック', ELM_ID_EARTH], ['スリープアタック', ELM_ID_VANITY],
        ['サイレンスアタック', ELM_ID_VANITY], ['ブリーディングアタック', ELM_ID_VANITY],
    ] as const)('%s には属性の仮説を出し、付与率を攻撃倍率に使わない', (skill, element) => {
        expect(monsterPhysicalSkill(skill, null)).toMatchObject({
            element, chooseElement: true, proposals: [], note: expect.stringContaining('仮定'),
        });
    });

    it('カースアタックは掲載Lvがある場合に闇属性の初撃を仮定し、鎧相性を基礎部分にも反映する', () => {
        const skill = monsterSkillModel(22, getMonsterSkillCatalog(22), 'カースアタック');
        expect(skill).toMatchObject({ chooseRange: true, element: ELM_ID_DARK, levelReport: { level: 3, rate: 100 } });
        const hit = (armorRate: number) => equippedSkillHit(skill.kind, { level: 55, str: 20, atk: 500 },
            { armorRate, resist: {} }, { rate: 100, rule: defenseRule(skill) });
        expect(hit(0)).toEqual([1, 1]);
        expect(hit(100)[0]).toBeGreaterThan(75);
        expect(monsterPhysicalSkill('カースアタック', null).levelReport).toBeUndefined();
    });

    it('コンボアタックは総倍率と表示分割数をLvごとに組み合わせ、独立した連撃にしない', () => {
        const combo = fromCatalog(21, 'コンボアタック');
        expect(combo.proposals).toHaveLength(10);
        expect(combo.proposals[0]).toMatchObject({ rate: 125, divisions: 2 });
        expect(combo.proposals[4]).toMatchObject({ rate: 225, divisions: 6 });
        expect(combo.proposals[9]).toMatchObject({ rate: 350, divisions: 11 });
        expect(combo.hits).toBeUndefined();
        expect(combo.variableHits).toBeUndefined();
    });

    it.each(['ガイデッドアタック', 'スプラッシュアタック', 'レンジアタック', '致命的な傷'])(
        '%s の旧資料の候補には出典を付ける', skill => {
            const model = monsterPhysicalSkill(skill, null);
            expect(model.proposals).toMatchObject([{ rate: 100, source: expect.stringMatching(/^https:\/\//) }]);
            expect(model.perLevel).toBeUndefined();
        },
    );

    it('闇のダーククロスは2分割、タフィーのダンシングブレイドは被弾回数を選ぶ', () => {
        expect(monsterPhysicalSkill('ダーククロス', null)).toMatchObject({
            kind: 'melee', element: ELM_ID_DARK, divisions: 2, proposals: [],
        });
        expect(fromCatalog(999, 'ダンシングブレイド')).toMatchObject({
            kind: 'ranged', variableHits: true, chooseElement: true, proposals: [],
        });
    });

    it('エクリプスは公式の無属性近接。金剛中の補正には倍率を仮置きしない', () => {
        expect(monsterPhysicalSkill('エクリプス', null)).toMatchObject({
            kind: 'melee', element: ELM_ID_VANITY, source: expect.stringContaining('/news/399'), proposals: [],
        });
    });

    it('補助、破壊付与、割合ダメージ、別の専用モデルを取り込まない', () => {
        for (const name of [
            'ラッシュアタック', 'ウェポンブレイカー', 'コラプトアンデッド', 'ワイドスタン',
            'ダークブレス', 'ポイズンアタック', 'ピアース', 'パルスストライク', 'スパイラルピアース',
            'Mアローストーム', 'デモニックヘルジャッジメント', '未登録',
        ]) expect(monsterPhysicalSkill(name, null)).toBeNull();
    });
});

describe('攻撃が伴う場合の物理ダメージを防御条件ごとに比較', () => {
    it.each([
        [1257, 'ワイドクリティカルウーンズ'], [855, 'ダークピアーシング'],
        [129, 'オートカウンター'],
    ] as const)('%i %s に推定の100%を採用しない', (id, skill) => {
        const model = monsterSkillModel(id, getMonsterSkillCatalog(id), skill);
        expect(calculationGroup(model)).toBe('manual');
        expect(model).toMatchObject({ chooseElement: true, proposals: [] });
        expect(model.source).toMatch(/^https:\/\//);
        if (skill !== 'オートカウンター') {
            expect(defenseRule(model, true).ranged).toBe(true);
            expect(defenseRule(model, false).ranged).toBe(false);
        }
    });

    it.each([
        [35, 'ブレイクアーマー', 'break'], [48, 'ブレイクヘルム', 'break'], [56, 'ブレイクシールド', 'break'],
        [396, 'ストリップアーマー', 'strip'], [31, 'フルストリップ', 'strip'], [1561, 'Mストリップシャドウ', 'strip'],
        [23, 'メンタルブレイカー', 'sp'],
    ] as const)('%i %s はHP被害を試算しない', (id, name, group) => {
        expect(fromCatalog(id, name)).toBeNull();
        expect(monsterSkillModel(id, getMonsterSkillCatalog(id), name)).toBeNull();
        expect(nonDamageSkills.get(name)?.group).toBe(group);
    });

    it('メンタルブレイカーは最大SPの割合を切り捨て、実際の減少量を残SPで制限する', () => {
        expect(mentalBreaker(1019).map((row: { amount: number }) => row.amount)).toEqual([122, 163, 254, 509, 1019]);
        expect(mentalBreaker(1019, 200)[2]).toEqual({ level: 3, rate: 25, amount: 254, loss: 200, remaining: 0 });
        expect(mentalBreaker(1019, 0).every((row: { loss: number; remaining: number }) => row.loss === 0 && row.remaining === 0)).toBe(true);
        for (const name of ['マグナムブレイク', 'Mイグニッションブレイク', 'ソウルブレイカー']) {
            expect(nonDamageSkills.has(name)).toBe(false);
        }
    });

    it.each([
        [67, '砂まき', ELM_ID_EARTH, 130], [77, 'インベナム', ELM_ID_POISON, 100],
        [283, 'フリージングトラップ', ELM_ID_WATER, 100],
    ] as const)('%i %s はプレイヤーの1発分だけを比較', (id, skill, element, rate) => {
        const model = reportedSkillModel(id, getMonsterSkillCatalog(id), skill);
        expect(model).toMatchObject({ kind: 'melee', element, playerReference: true, proposals: [{ rate }] });
        expect(calculationGroup(model)).toBe('manual');
    });

    it.each([
        [672, 'シールドブーメラン', true, 1], [1204, 'シールドチェーン', true, 5],
        [129, '一閃', true, 1], [607, '阿修羅覇凰拳', false, 1],
    ] as const)('%i %s は軽減前1発分から直接DEFを減算。敵のAtk・消費SPは推測しない', (id, skill, ranged, hits) => {
        const model = fromCatalog(id, skill);
        const rule = defenseRule(model);
        expect(rule).toMatchObject({ flatHard: true, ignoreRes: true, rawInput: true });
        expect(model.hits).toBe(hits);
        const defense = { resist: { longRange: 20 }, hard: 100, soft: 30, res: 400, armorRate: 100 };
        const hit = equippedSkillHit(model.kind, {}, defense, { rule, raw: 1000 });
        expect(hit).toEqual(ranged ? [670, 670] : [870, 870]);
        expect(equippedSkillHit(model.kind, {}, defense, { rule, raw: 1 })).toEqual([1, 1]);
    });

    it.each([
        [10, 'アシッドテラー', 280, 600], [181, 'デモンストレーション', 120, 200], [61, 'ソウルブレイカー', 350, 800],
    ] as const)('%i %s の同名技は比較用。RES無視で装備DEF・MDEFも減算する', (id, skill, low, high) => {
        const model = reportedSkillModel(id, getMonsterSkillCatalog(id), skill);
        expect(calculationGroup(model)).toBe('manual');
        expect(model.proposals[0].rate).toBe(low);
        expect(model.proposals.at(-1).rate).toBe(high);
        const d = { hard: 80, soft: 20, mHard: 50, mSoft: 30, resist: {}, res: 400, armorRate: 100 };
        const mob = { atk: 1000, str: 100, matk: 2000, int: 80 };
        const options = { rule: defenseRule(model), rate: 100 };
        expect(equippedSkillHit(model.kind, mob, d, options)).toEqual([2200, 3800]);
        expect(equippedSkillHit(model.kind, mob, { ...d, armorRate: 25 }, options))
            .toEqual(skill === 'ソウルブレイカー' ? [2200, 3800] : [550, 950]);
    });

    it('エクスプロージョンのデモンストレーションは掲載Lv1の1発120%を仮定し、命中数は変更できる', () => {
        const model = monsterSkillModel(36, getMonsterSkillCatalog(36), 'デモンストレーション');
        expect(calculationGroup(model)).toBe('database');
        expect(model.initial).toBeUndefined();
        expect(model.levelReport).toMatchObject({ database: true, level: 1, rate: 120 });
        expect(model).toMatchObject({ kind: 'combined', variableHits: true });
        expect(model.hits).toBeUndefined();
    });

    it('デモンストレーションは物理と魔法の耐性を分け、MRESを魔法側だけに適用する', () => {
        const model = fromCatalog(36, 'デモンストレーション');
        const mob = { atk: 1000, str: 100, matk: 2000, int: 100 };
        const options = { rule: defenseRule(model), rate: 100 };
        const d = { resist: { element: 50 }, magicResist: { element: 20 }, mres: 400, armorRate: 100 };
        // (100 + 800×0.5) + (100 + 1400)×0.8×0.6 = 1220
        expect(equippedSkillHit(model.kind, mob, d, options)).toEqual([1220, 1996]);
        expect(equippedSkillHit(model.kind, mob, { ...d, skillResistance: 100 }, options)).toEqual([0, 0]);
    });

    it('アシッドデモンストレーションはVit補正込みの入力から1発ごとに対人半減。0は維持する', () => {
        const model = fromCatalog(611, 'アシッドデモンストレーション');
        expect(model).toMatchObject({ maxHits: 10, proposals: [], halfVsPlayer: true });
        const options = { rule: defenseRule(model), rate: 100 };
        const mob = { atk: 1000, matk: 1000 };
        const d = { resist: {}, hard: 99, mHard: 100, armorRate: 100 };
        expect(equippedSkillHit(model.kind, mob, d, options)).toEqual([650, 1150]);
        expect(equippedSkillHit(model.kind, mob, { ...d, zephyr: true }, options)).toEqual([0, 0]);
    });
});

describe('個体別の報告', () => {
    it.each([
        [267, 'ポイズンブロー', ELM_ID_POISON, 100],
        [1168, 'ブラッドドレイン', ELM_ID_DARK, 100],
        [1567, 'ヴァンパイアギフト', ELM_ID_VANITY, 500],
    ] as const)('登録ID %i の %s の倍率候補を別の個体に広げない', (id, skill, element, rate) => {
        const model = fromCatalog(id, skill);
        expect(model.element).toBe(element);
        expect(model.proposals).toMatchObject([{ rate, source: expect.stringMatching(/^https:\/\//) }]);
        expect(monsterPhysicalSkill(skill, null).proposals).toEqual([]);
        expect(monsterPhysicalSkill(skill, 'OTHER').proposals).toEqual([]);
    });

    it('ヴァンパイアギフトのLv参考値は倍率表で比較できる範囲に限る', () => {
        expect(fromCatalog(1567, 'ヴァンパイアギフト')).toMatchObject({
            kind: 'melee', perLevel: 100, maxLevel: 5,
        });
    });

    it('ダークインパルスは迷宮のダークロードの報告時だけ旧倍率を提案し、現在の3分割を適用する', () => {
        const key = getMonsterSkillCatalog(2332).key;
        const model = monsterPhysicalSkill('ダークインパルス', key);
        expect(model).toMatchObject({
            kind: 'melee', element: ELM_ID_DARK, divisions: 3,
            resBeforeRate: true,
            proposals: [{ rate: 9000 }, { rate: 9010, source: expect.stringContaining('blog-entry-900') }],
        });
        expect(model.hits).toBeUndefined();
        expect(fromCatalog(2022, 'ダークインパルス')).toMatchObject({ divisions: 3, proposals: [] });
    });
});
