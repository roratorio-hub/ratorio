import { describe, expect, it } from 'vitest';
import { getMonsterSkillCatalog as catalog } from '@engine/monster/monster-skill.dat.js';
import { MonsterObjNew } from '@engine/monster/monster.dat.js';
import { MONSTER_DATA_INDEX_MATK } from '@engine/const/EnumMonsterDataIndex.js';
import { reportedSkills } from '@engine/battle/monster-skill-conditions.js';
import { equippedSkillHit, manualSkillModel, skillPreset } from '@engine/battle/monster-skill-damage.js';
import { matchingRates } from '@engine/battle/monster-skill-observation.js';
import { ELM_ID_DARK, ELM_ID_HOLY, ELM_ID_PSYCO, ELM_ID_WATER } from '@engine/const/EnumElmId.js';

const tetra = 'テトラボルテックス';
const psychic = 'Mサイキックウェーブ';
const ray = 'Mレイオブジェネシス';
const model = (id: number, skill: string) => manualSkillModel(catalog(id), skill);
const mob = (id: number) => ({ matk: MonsterObjNew[id][MONSTER_DATA_INDEX_MATK] });

describe('公式リストと実測報告を分離する', () => {
    it('幻影の使用報告は元の一覧を変更せず同一個体にだけ表示', () => {
        expect(reportedSkills(catalog(1673))).toEqual([psychic, ray]);
        expect(reportedSkills(catalog(1687))).toEqual([tetra]);
        expect(reportedSkills(catalog(1688))).toEqual([tetra]);
        expect(catalog(1687).skills).not.toContain(tetra);
        expect(model(1687, tetra).report).toContain('2026/08/26');
        expect(model(1687, tetra).proposals.map((row: { rate: number }) => row.rate)).toEqual([2500, 10000]);
        expect(model(1559, tetra).proposals[0].rate).toBe(10000);
        expect(model(1871, tetra).proposals).toEqual([]);
        expect(reportedSkills({ ...catalog(1687), skills: [tetra] })).toEqual([]);
        expect(reportedSkills({ ...catalog(1687), status: '能力値に差あり' })).toEqual([]);
        for (const id of [786, 1165, 1584]) expect(model(id, tetra)).toBeNull();
    });

    it('未検証の倍率と照合帳で採用済みの値を混ぜない', () => {
        expect(model(1340, 'アシッドブレス')).toMatchObject({ hold: true, proposals: [] });
        expect(model(1340, 'アシッドブレス').perLevel).toBeUndefined();
        expect(model(1567, 'パルスストライク')).toMatchObject({ choosePulse: true, variant: 'ghost', proposals: [] });
        expect(model(1681, 'パルスストライク').kind).toBe('hell');
        expect(model(1681, 'ヘルジャッジメント').proposals).toHaveLength(2);
        expect(skillPreset(catalog(1331), psychic)).toBeNull();
        expect(model(1559, ray).proposals).toEqual([]);
        expect(model(1736, ray).proposals).toEqual([]); // Sユンケアは測定条件不足
        expect(model(1740, ray).proposals[0]).toMatchObject({ rate: 8567, title: '上位精霊の平均から逆算' });
        expect(manualSkillModel({ ...catalog(1740), status: '能力値に差あり' }, ray).proposals).toEqual([]);
    });

    it('プレイヤー技の倍率は比較用だけに使う', () => {
        const spell = model(1687, 'ウォーターボール');
        expect(spell).toMatchObject({ playerReference: true, variableHits: true, element: ELM_ID_WATER });
        expect(spell.proposals.map((p: { rate: number }) => p.rate)).toEqual([130, 160, 190, 220, 250]);
        expect(spell.rates).toBeUndefined();
    });
});

describe('超越後の実測との比較', () => {
    // https://siarodiary.blog.fc2.com/blog-entry-519.html
    it('スウィーティのMサイキックは無鎧で1発13,217～21,603を含む。旧倍率は除外', () => {
        const m = model(1331, psychic);
        expect(m).toMatchObject({ hits: 7, element: ELM_ID_PSYCO, armorAfterMdef: true });
        const calc = (rate: number) => equippedSkillHit(m.kind, mob(1331),
            { armorRate: 25, resist: {}, mSoft: 220 }, { rate, armorAfterMdef: m.armorAfterMdef });
        expect(m.proposals[0].rate).toBe(551);
        expect(calc(551)).toEqual([12588, 23425]);
        expect(matchingRates(calc, 13217, 21603)).toEqual([509, 578]);
        expect(calc(5339)[0]).toBeGreaterThan(21603);
    });

    // https://siarodiary.blog.fc2.com/blog-entry-534.html
    it('レッドペッパーカッパのMレイジェネは総量で照合し、7倍しない', () => {
        const m = model(1321, ray);
        expect(m).toMatchObject({ divisions: 7, element: ELM_ID_HOLY });
        expect(m.hits).toBeUndefined();
        const calc = (rate: number) => equippedSkillHit(m.kind, mob(1321), { armorRate: 100, resist: {}, mSoft: 220 }, { rate });
        expect(m.proposals[0].rate).toBe(10752);
        expect(calc(10752)).toEqual([242506, 450557]);
        // 記事の逆算表は減算MDEFを戻した値。実際に比較する時は再度引く。
        expect(matchingRates(calc, 254068 - 220, 441738 - 220)).toEqual([10537, 11254]);
        expect(equippedSkillHit(m.kind, mob(1321), { armorRate: 0, resist: {} }, { rate: 10752 })).toEqual([0, 0]);
    });

    it('Mコメットは真夜中のフェンリルで報告の4,934×20を含む', () => {
        const m = model(1584, 'Mコメット');
        const [low, high] = equippedSkillHit(m.kind, mob(1584),
            { resist: { category: 60, race: 5, element: 50 }, mHard: 175, mres: 32, armorRate: 100 },
            { rate: m.proposals[0].rate });
        expect(m.divisions).toBe(20);
        expect(low).toBeLessThanOrEqual(98680);
        expect(high).toBeGreaterThanOrEqual(98680);
    });

    it('倍率候補は境界を含み、逆順や入力範囲外、無効条件に候補を出さない', () => {
        const linear = (rate: number) => [2 * rate, 3 * rate];
        expect(matchingRates(linear, 2, 3)).toEqual([1, 1]);
        expect(matchingRates(linear, 180000)).toEqual([60000, 60000]);
        expect(matchingRates(linear, 2, 4)).toBeNull();
        expect(matchingRates(linear, 3, 2)).toBeNull();
        expect(matchingRates(linear, 0)).toBeNull();
        expect(matchingRates(() => [0, 0], 123)).toBeNull();
    });
});

describe('物理・割合攻撃の条件', () => {
    it.each([[132, 1508], [264, 1231], [528, 914]])('旧火耐性100%%、カーサのブレス、除算DEF%i', (hard, hit) => {
        const mob = { level: 115, str: 91, atk: 692 };
        const defense = { hard, soft: 91, armorRate: 100, resist: { element: 100 } };
        const m = model(468, 'ファイアーブレス');
        expect(equippedSkillHit(m.kind, mob, defense, { rate: m.proposals[0].rate })).toEqual([hit, hit]);
    });

    it('爆裂の仮説を二重適用せず属性攻撃は鎧相性0%でも素手分が残る', () => {
        const mob = { atk: 1000, level: 100, str: 50 };
        const calc = (armorRate: number, additiveRush: boolean) => equippedSkillHit('element', mob,
            { resist: {}, armorRate }, { rate: 1000, rush: true, additiveRush });
        expect(calc(100, false)).toEqual([25500, 37500]);
        expect(calc(100, true)).toEqual([11100, 15900]);
        expect(calc(0, false)).toEqual([1500, 1500]);
    });

    it('ダークブレスは現在HPを参照。闇属性の物理ブレスと混同しない', () => {
        const options = { currentHp: 333, level: 3 };
        expect(model(1688, 'ダークブレス').kind).toBe('darkBreath');
        expect(equippedSkillHit('darkBreath', {}, { armorRate: 100, resist: {} }, options)).toEqual([99, 99]);
        expect(equippedSkillHit('darkBreath', {}, { armorRate: 0, resist: {} }, options)).toEqual([0, 0]);
        const name = 'ダークネスブレス';
        expect(manualSkillModel({ skills: [name] }, name)).toMatchObject({ kind: 'element', element: ELM_ID_DARK });
    });
});
