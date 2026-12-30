import { describe, expect, it } from 'vitest';
import { estimateSkillHit, skillPreset } from '@engine/battle/monster-skill-damage.js';
import { MonsterObjNew } from '@engine/monster/monster.dat.js';
import { getMonsterSkillCatalog } from '@engine/monster/monster-skill.dat.js';
import {
    MONSTER_DATA_INDEX_LEVEL, MONSTER_DATA_INDEX_STR,
    MONSTER_DATA_INDEX_ATK, MONSTER_DATA_INDEX_MATK,
} from '@engine/const/EnumMonsterDataIndex.js';

// 2026-12-29 の照合で採用した報告条件。耐性は軽減後に残る割合で指定する。
const neutral = {
    hard: 0, soft: 0, mHard: 0, mSoft: 0, res: 0,
    race: 1, category: 1, size: 1, monsterElement: 1, element: 1, affinity: 1, energy: 1,
};

function preset(id: number, skill: string) {
    return skillPreset(getMonsterSkillCatalog(id), skill);
}

function hit(id: number, skill: string, defense: Partial<typeof neutral> = {},
    options: { rush?: boolean; lex?: boolean; ghost?: boolean; dealt?: number; quakeLevel?: number; divisor?: number } = {}, choice = 0) {
    const model = preset(id, skill);
    expect(model).not.toBeNull();
    const row = MonsterObjNew[id];
    const mob = {
        level: row[MONSTER_DATA_INDEX_LEVEL], str: row[MONSTER_DATA_INDEX_STR],
        atk: row[MONSTER_DATA_INDEX_ATK], matk: row[MONSTER_DATA_INDEX_MATK],
    };
    return estimateSkillHit(model.kind, mob, { ...neutral, ...defense }, {
        ...options, rate: model.rates?.[choice],
    });
}

describe('敵スキルの個体別プリセット', () => {
    it('インフェルノで告知された個体だけに固定ダメージと反射率を設定する', () => {
        const ids = (skill: string) => Array.from({ length: MonsterObjNew.length }, (_, id) => id)
            .filter(id => preset(id, skill));
        expect(ids('キリングオーラ')).toEqual([2410, 2412, 2413, 2415]);
        expect(ids('Mリフレクトダメージ')).toEqual([2405, 2406, 2407, 2410, 2412, 2413, 2415, 2416]);
        expect(preset(2479, 'キリングオーラ')).toBeNull(); // 同名のチャレンジ個体
        expect(hit(2412, 'キリングオーラ', { hard: 2000, soft: 200 })).toEqual([400000, 400000]);
        expect(hit(2416, 'Mリフレクトダメージ', {}, { dealt: 12349 })).toEqual([1234, 1234]);
    });

    it('個体キーが合っても所持名や個体の照合が不十分なら採用しない', () => {
        const matching = getMonsterSkillCatalog(481);
        const skill = 'ホーリーアタック';
        expect(preset(481, skill)?.rates).toEqual([1000]);
        expect(skillPreset({ ...matching, skills: [] }, skill)).toBeNull();
        for (const status of ['能力値に差あり', '複数個体', '対応保留', '未対応']) {
            expect(skillPreset({ ...matching, status }, skill)).toBeNull();
        }
        expect(skillPreset(null, skill)).toBeNull();
    });

    it.each([
        [1537, 'ベナムフォグ'], // 上位精霊の旧条件
        [1747, 'ベナムフォグ'], // 旧条件でも不一致
        [1347, 'デモニックヘルジャッジメント'], // 使用Lvの調整前
        [1340, 'アシッドブレス'], // 実測との差が残る
        [1767, 'スパイラルピアース'], // 同名だが推定倍率の対象外
    ] as const)('所持していても旧条件、未検証、不一致の倍率を転用しない (#%i %s)', (id, skill) => {
        expect(getMonsterSkillCatalog(id).skills).toContain(skill);
        expect(preset(id, skill)).toBeNull();
    });
});

describe('敵の被ダメージ報告から得た単発値と予測範囲', () => {
    it('クリティカルスラッシュはAtkとMatkの合計を基準にする', () => {
        const skill = 'クリティカルスラッシュ';
        expect(hit(471, skill)).toEqual([5139, 5139]);
        expect(hit(1652, skill)).toEqual([33670, 33670]);
        expect(hit(1652, skill, {}, { ghost: true })).toEqual([8417, 8418]);
        expect(hit(1652, skill, {}, { rush: true })).toEqual([101010, 101010]);
        expect(hit(1673, skill, {}, { lex: true })).toEqual([264732, 264732]);
    });

    it('試練のイフリートのアースクエイクは複数の仮説で同じ範囲を再現する', () => {
        const skill = 'アースクエイク';
        const one = hit(1598, skill, {}, { quakeLevel: 1, divisor: 1 });
        expect(one).toEqual([91250, 134250]);
        expect(hit(1598, skill, {}, { quakeLevel: 5, divisor: 3 })).toEqual(one);
        expect(hit(1598, skill, {}, { quakeLevel: 1, divisor: 3, rush: true })).toEqual([87750, 130750]);
    });

    it('属性相性が0でもLvとStrの成分は残り、種族耐性とDEFの影響を受ける', () => {
        const skill = 'ホーリーアタック';
        expect(hit(481, skill, { affinity: 0, hard: 445, soft: 206 })).toEqual([1345, 1345]);
        expect(hit(481, skill, { affinity: 0, hard: 309, soft: 177, category: 0.6 })).toEqual([1615, 1615]);
        expect(hit(481, skill, { affinity: 0, hard: 1248, soft: 196, race: 0.8 })).toEqual([555, 555]);
    });

    it('パースタクイーンの毒鎧でのアシッドブレスは減算DEFを引いてからECで軽減する', () => {
        expect(hit(1663, 'アシッドブレス', {
            affinity: 0, hard: 1678, soft: 219, race: 0.7, energy: 0.7,
        })).toEqual([60172, 60172]);
    });

    it('呪われたレイドリックの火属性攻撃と地属性攻撃の複数候補を区別する', () => {
        const defense = { hard: 1780, soft: 187, category: 0.4, race: 0.95 };
        expect(hit(1340, 'ファイアーアタック', { ...defense, element: 0.9 })).toEqual([24378, 36064]);
        const skill = 'グラウンドアタック';
        expect(preset(1340, skill).rates).toEqual([1000, 1100]);
        expect(hit(1340, skill, defense)).toEqual([26975, 39960]);
        expect(hit(1340, skill, defense, {}, 1)).toEqual([29691, 43975]);
    });

    it('ベナムフォグは除算DEFと減算DEFを合算して引く', () => {
        const defense = { hard: 100, soft: 56 };
        expect(hit(880, 'ベナムフォグ', defense)).toEqual([6406, 6406]);
        expect(hit(1366, 'ベナムフォグ', defense)).toEqual([157869, 157869]);
    });

    it('スパイラルピアースは各Hitを切り捨てた後に5倍すると報告条件の予測範囲になる', () => {
        const skill = 'スパイラルピアース';
        const sword = { hard: 75, soft: 177, category: 0.6 };
        const fiveHits = (v: number) => v * 5;
        expect(hit(1210, skill, sword).map(fiveHits)).toEqual([6030, 8345]);
        expect(hit(1210, skill, sword, { rush: true }).map(fiveHits)).toEqual([15295, 22245]);
        expect(hit(1258, skill, {
            hard: 742, soft: 212, category: 0.35, race: 0.95, element: 0.5,
        }).map(fiveHits)).toEqual([51595, 56585]);
    });

    it('デモニックヘルジャッジメントはResと減算DEFを反映する', () => {
        expect(hit(1567, 'デモニックヘルジャッジメント', {
            res: 8, soft: 200,
        })).toEqual([308978, 457362]);
    });

    it('MジャックフロストはMatkの振れ幅とMDEF、種族・敵属性・サイズ・水耐性を使う', () => {
        const skill = 'Mジャックフロスト';
        expect(hit(1037, skill, {
            mHard: 81, mSoft: 254, element: 0.25, race: 0.5,
        })).toEqual([3839, 7348]);
        expect(hit(1326, skill, {
            mHard: 131, mSoft: 341, element: 0.25, monsterElement: 0.75, size: 0.85,
        })).toEqual([2087, 4169]);
    });
});
