import { describe, expect, it } from 'vitest';
import { getMonsterSkillCatalog as lookup } from '@engine/monster/monster-skill.dat.js';
import { MONSTER_DATA_INDEX_DEX } from '@engine/const/EnumMonsterDataIndex.js';
import { MonsterObjNew } from '@engine/monster/monster.dat.js';
import { monsterSkillModel, calculationGroup, resolveMeasurement } from '@engine/battle/monster-skill-defaults.js';
import { equippedSkillHit, manualSkillModel } from '@engine/battle/monster-skill-damage.js';
import { applyLevelReport, levelReports, withReportedLevel } from '@engine/battle/monster-skill-level-reports.js';

const get = (id: number, skill: string) => monsterSkillModel(id, lookup(id), skill);

describe('被弾報告と個体別の使用Lv', () => {
    it('マジカルアタックは一致したLv1だけ効果中の魔法1発を仮定する', () => {
        const name = 'マジカルアタック';
        expect(get(28, name)).toMatchObject({
            kind: 'spell', chooseElement: true, levelReport: { level: 1, database: true, rate: 100 },
        });
        expect(get(326, name).levelReport).toBeUndefined();
        expect(get(484, name).levelReport).toBeUndefined();
        const manual = manualSkillModel(lookup(28), name);
        expect(withReportedLevel(manual, name, { level: 3, database: true })).toBe(manual);
    });

    it('試練の設置攻撃は二つの耐性条件または報告の上下端で絞り、別個体や単発には適用しない', () => {
        const name = 'デモンストレーション';
        expect(get(1603, name).automaticInterval).toEqual([145, 207]);
        expect(get(1614, name).automaticInterval).toEqual([168, 204]);
        for (const id of [1604, 1615, 1413, 2222]) expect(get(id, name).initial).toBeUndefined();
        const { sample } = get(1614, name).initial;
        const model = manualSkillModel(lookup(1614), name);
        for (const value of [35000, [35000, 35000]]) {
            const observations = [{ ...sample.observations[0], value }];
            expect(resolveMeasurement(model, sample.stats, { ...sample, observations })).toBeNull();
        }
    });

    it('真理の魔法使いは敵の実測を優先し、分割数と命中数を分ける', () => {
        const water = get(1703, 'ウォーターボール');
        expect(water.initial).toMatchObject({ rate: 208, interval: [207, 209], sample: { hits: 25 } });
        expect(water.proposals.map((p: {rate: number}) => p.rate)).not.toContain(208);
        expect(get(1703, 'ロードオブヴァーミリオン')).toMatchObject({
            divisions: 10, initial: { rate: 489, sample: { hits: 4 } },
        });
        expect(get(1703, 'メテオストーム').initial).toMatchObject({ rate: 110, sample: { hits: 35 } });
        expect(get(1703, 'ストームガスト').initial).toMatchObject({ rate: 489, sample: { hits: 10 } });
        expect(get(1610, 'ストームガスト').initial.rate).toBe(308);
        expect(get(1610, 'メテオストーム').initial).toBeUndefined();
    });

    it('Mサイキックとアイスブレスは仮定した条件で実測の両端を含む', () => {
        const spell = get(1702, 'Mサイキックウェーブ');
        expect(spell.initial).toMatchObject({ rate: 5000, interval: [4546, 5627] });
        expect(get(1340, 'Mサイキックウェーブ').initial.rate).toBe(5591);
        const ice = get(1702, 'アイスブレス');
        expect(ice.initial).toMatchObject({ level: 10, rate: 1000, interval: [998, 1005] });
        const { stats, observations } = ice.initial.sample;
        const defense = { ...observations[0].defense, armorRate: 100 };
        expect(equippedSkillHit('element', stats, defense, { rate: 1000 })).toEqual([397634, 430980]);
        expect(resolveMeasurement(ice, stats, { ...ice.initial.sample,
            observations: [{ value: [400000, 430000], defense: { ...defense, energyRate: 0 } }],
        })?.rate).not.toBe(1000);
    });

    it('同名・同Matkの深海のクラーケンでも通常とMDで推定を共有しない', () => {
        const water = 'ウォーターボール', poison = 'Mクラウドキル';
        expect(get(1370, water).initial.rate).toBe(400);
        expect(get(1701, water).initial).toBeUndefined();
        expect(get(1370, poison).initial).toBeUndefined();
        const cloud = get(1701, poison);
        expect(cloud.initial).toMatchObject({ rate: 250, interval: [213, 296] });
        const sample = cloud.initial.sample;
        const row = sample.observations[0];
        expect(resolveMeasurement(cloud, sample.stats, { ...sample,
            observations: [{ ...row, defense: { ...row.defense, energyRate: 0 } }],
        })).toBeNull();
    });

    it('登録キー・Lv・HP・技が一致するときだけ報告を使い、資料の違う個体には適用しない', () => {
        const skill = 'グラウンドアタック';
        const c = lookup(54), model = manualSkillModel(c, skill);
        expect(get(54, skill).levelReport).toMatchObject({ level: 5, rate: 500 });
        expect(get(54, 'スパイラルピアース').levelReport).toMatchObject({ level: 5, rate: 350 });
        expect(get(587, 'パルスストライク')).toMatchObject({ variant: 'physical', levelReport: { rate: 100 } });
        expect(get(411, 'リフレクトシールド').levelReport.shieldRate).toBe(25);
        expect(get(468, 'リフレクトシールド').levelReport.shieldRate).toBe(13);
        const shield = get(1298, 'リフレクトシールド');
        expect(shield.levelReport).toBeUndefined();
        expect(shield.rateCases.map((c: { rate: number }) => c.rate)).toEqual([13, 16, 19, 22, 25, 28, 31, 34, 37, 40]);
        expect(get(681, 'ヘルジャッジメント').variants.map((v: { levelReport: { level: number } }) => v.levelReport.level)).toEqual([10, 8, 6, 5]);
        for (const field of [2, 3]) {
            const row = [...MonsterObjNew[54]];
            row[field]++;
            expect(applyLevelReport(model, c, skill, row)).toBe(model);
        }
        for (const entry of [{ ...c, skills: [] }, { ...c, key: 'unknown' }, { ...c, status: '能力値に差あり' }]) {
            expect(applyLevelReport(model, entry, skill, MonsterObjNew[54])).toBe(model);
        }
    });

    it('試練のルキフルとリゲル★★★★の実測条件を、名前の似た別個体に転用しない', () => {
        const skill = 'Mサイキックウェーブ';
        const psychic = get(1713, skill);
        expect(psychic.initial).toMatchObject({ rate: 5100, interval: [5048, 5231], sample: { hits: 7 } });
        expect(get(1714, skill)?.initial).toBeUndefined();
        expect(get(1715, skill).initial).toMatchObject({ rate: 295, interval: [246, 386] });
        const aura = get(1929, 'キリングオーラ');
        expect(aura.initial.fixedDamage).toBe(200000);
        expect(equippedSkillHit(aura.kind, {}, { resist: {}, ghost: true, energyRate: 30 },
            { fixedDamage: aura.initial.fixedDamage })).toEqual([35000, 35000]);
        expect(get(1928, 'キリングオーラ')?.initial).toBeUndefined();
    });

    it('グランドクロスの耐性4条件と、物理・魔法の防御効果を分けて再現する', () => {
        const model = get(612, 'グランドクロス');
        expect(model.initial).toMatchObject({ rate: 500, interval: [474, 508] });
        const hit = (d: object) => equippedSkillHit(model.kind, model.initial.sample.stats,
            { armorRate: 100, resist: {}, magicResist: {}, ...d }, { rate: model.initial.rate });
        const ranges = model.initial.sample.observations.map((obs: {defense?: object}) => hit(obs.defense ?? {}));
        expect(ranges).toEqual([[20558, 31921], [13721, 21665], [14425, 21135], [5895, 8399]]);
        expect(hit({ res: 400, resist: { longRange: 80 }, defenderRate: 80 })).toEqual(hit({}));
        expect(hit({ mres: 274 })[1]).toBeLessThan(hit({})[1]);
        expect(hit({ mHard: 50, mSoft: 70, hard: 300, soft: 200 })).toEqual([19938, 31301]);
        expect(hit({ armorRate: 0 })).toEqual([0, 0]);
        expect(hit({ magicImmune: true })).toEqual([0, 0]);
        const dark = get(1013, 'グランドダークネス');
        expect(dark.initial).toMatchObject({ rate: 500, level: 10, interval: [499, 504],
            sample: { historical: true, conditional: true } });
        expect(dark.initial.sample.observations).toHaveLength(6);
        for (const { defense, value } of dark.initial.sample.observations) {
            const [min, max] = equippedSkillHit(dark.kind, dark.initial.sample.stats,
                { armorRate: 100, ...defense }, { rate: 500 });
            expect(min).toBeLessThanOrEqual(value[0]);
            expect(max).toBeGreaterThanOrEqual(value[1]);
        }
        expect(get(2063, 'グランドダークネス').initial).toBeUndefined();
        expect(get(680, 'グランドダークネス')).toMatchObject({ element: 7, hits: 3, levelReport: { rate: 500 } });
        expect(get(1688, 'グランドダークネス').levelReport).toBeUndefined();
    });

    it('自爆の発動時HPと鎧相性だけを使い、火耐性と防御値を加えない', () => {
        const skill = get(1015, 'Mセルフディストラクション');
        expect(calculationGroup(skill)).toBe('manual');
        const hit = (enemyHp: number, armorRate: number) => equippedSkillHit(skill.kind, {},
            { resist: { element: 100 }, hard: 1000, mHard: 150, res: 100, armorRate }, { enemyHp });
        expect(hit(60000, 100)).toEqual([60000, 60000]);
        expect(hit(30000, 25)).toEqual([7500, 7500]);
    });

    it('掲載Lvより個体ごとの報告を優先し、ウォーターボールは行動でLvを特定できる場合だけ切り替える', () => {
        expect(get(1688, 'ホーリークロス')).toMatchObject({ hits: 2, levelReport: { rate: 450 } });
        expect(get(1688, 'ホーリークロス').divisions).toBeUndefined();
        expect(get(1688, 'パルスストライク').levelReport.rate).toBe(500);
        expect(get(479, '致命的な傷').levelReport).toMatchObject({ rate: 100, level: 2 });
        expect(get(176, 'ソニックブロー')).toMatchObject({ divisions: 8, levelReport: { rate: 800 } });
        expect(get(481, 'ユピテルサンダー')).toMatchObject({ hits: 30, levelReport: { level: 28, rate: 100 } });
        expect(get(487, 'ウォーターボール')).toMatchObject({
            levelReport: { level: 2, rate: 160 }, chasing: { levelReport: { level: 1, rate: 130 } },
        });
        expect(get(176, 'ウォーターボール')).toMatchObject({
            levelReport: { level: 5, rate: 250 }, chasing: { levelReport: { level: 10, rate: 400 } },
        });
        expect(calculationGroup(get(604, 'ウォーターボール'))).toBe('manual');
    });

    it.each(['ウォーターアタック', 'ウィンドアタック', 'ダークネスアタック'])('幽霊船の艦長の%sは推定範囲の両端を持つ', skill => {
        expect(get(2127, skill).levelReport).toMatchObject({ level: 4, rate: 400, lower: { level: 3, rate: 300 } });
        expect(get(2127, 'ダークサンダー').levelReport).toBeUndefined();
    });

    it('バフォメットの旧EQ記録は通常個体に限定し、他の同名技に引き継がない', () => {
        expect(get(228, 'アースクエイク').levelReport).toMatchObject({
            level: 5, quake: true, otherSource: expect.stringContaining('/1039/1039'),
        });
        expect(get(1257, 'アースクエイク').levelReport).toBeUndefined();
        expect(get(1858, 'アースクエイク').levelReport).toBeUndefined();
        expect(get(228, 'ヘルジャッジメント').levelReport).toMatchObject({
            database: true, level: 5, rate: 500, source: expect.stringContaining('ragnaplace.com/en/ro/jp/mob/1039/1039'),
        });
    });

    it('四怨将の報告Lvは敵のRes・Mresだけが違う場合に限定し、疑問符や下限だけの技は補わない', () => {
        expect(get(1039, 'ソニックブロー').levelReport).toMatchObject({ level: 10, rate: 800 });
        expect(get(1039, 'ウォーターボール').levelReport).toBeUndefined();
        expect(get(1040, 'ピアース').levelReport).toBeUndefined();
        expect(get(1040, 'アーススパイク').levelReport).toMatchObject({ hits: 5, rate: 100 });
        expect(get(1040, 'ヘヴンズドライブ').levelReport).toMatchObject({ hits: 5, rate: 125 });
        expect(get(1041, 'ファイアーボルト').levelReport.hits).toBe(10);
        const changed = { ...lookup(1039), defenseOnly: false };
        expect(monsterSkillModel(1039, changed, 'ソニックブロー').levelReport).toBeUndefined();
    });

    it('幻影30階のソニックブローは分割表示の切り捨て込みで試算し、代表倍率は決めない', () => {
        const m = get(1709, 'ソニックブロー');
        expect(m.initial).toMatchObject({ interval: [471, 620], rangeOnly: true });
        expect(m.initial.rate).toBeUndefined();
        const sample = m.initial.sample;
        expect(resolveMeasurement({ ...m, divisions: 7 }, sample.stats, sample)).toBeNull();
        expect(get(1180, 'ソニックブロー').initial).toBeUndefined();
    });

    it('幻影の複合技と異形の分割魔法は、画像に合う区間の両端を使い、距離は変えない', () => {
        const breaker = get(1686, 'ソウルブレイカー');
        expect(breaker).toMatchObject({ automaticInterval: [493, 744], hits: 1, maxHits: 3 });
        expect(breaker.chooseRange).toBeFalsy();
        expect(breaker.initial.rate).toBeUndefined();
        const sample = breaker.initial.sample;
        expect(resolveMeasurement(breaker, { ...sample.stats, matk: 62876 }, sample)).toBeNull();
        const lov = get(1610, 'ロードオブヴァーミリオン');
        expect(lov).toMatchObject({ automaticInterval: [200, 289], hits: 4, divisions: 10 });
        expect(lov.chooseRange).toBeFalsy();
        expect(get(1709, 'ソニックブロー').chooseRange).toBe(true);
    });

    it('画像と仮Lv式の両方に合う端点だけを使い、全Lvが残る場合は保留する', () => {
        expect(get(1598, 'ファイアーブレス').automaticInterval).toEqual([500, 700]);
        expect(get(1599, 'ファイアーブレス').automaticInterval).toBeUndefined();
        const holy = get(1673, 'ホーリーアタック');
        expect(holy.initial).toMatchObject({ interval: [539, 792], levels: [6, 7] });
        expect(holy.automaticInterval).toEqual([600, 700]);
        expect(holy.initial.level).toBeUndefined();
        expect(holy.variableHits).toBe(false);
        const sample = holy.initial.sample;
        expect(resolveMeasurement(holy, sample.stats, { ...sample, boundLevels: false })).toBeNull();
        const hell = get(1686, 'ヘルジャッジメント');
        expect(hell.initial).toMatchObject({ interval: [752, 1114], levels: [8, 10] });
        expect(hell.automaticInterval).toEqual([800, 1000]);
        const changed = { ...hell, baseRate: 700, maxLevel: 3 };
        expect(resolveMeasurement(changed, hell.initial.sample.stats, hell.initial.sample)).toBeNull();
    });

    it('幻影のEQは分散人数と被弾ごとのEC候補を照合し、通常個体の設定を変えない', () => {
        const bear = get(1688, 'アースクエイク');
        expect(bear.initial.quakeTotals).toEqual([15000, 16500]);
        const one = equippedSkillHit('earthquake', bear.initial.sample.stats, { ghost: true, resist: {} },
            { targets: 7, quakeTotals: bear.initial.quakeTotals });
        expect(one).toEqual([69862, 111581]);
        expect(get(1197, 'アースクエイク').initial).toBeUndefined();
        const kraken = get(1701, 'アースクエイク');
        expect(kraken.initial.quakeTotals).toEqual([2000, 2500, 3000, 3500]);
        const sample = kraken.initial.sample;
        const [poison, ghost] = sample.observations;
        const fixed = { ...sample, observations: [
            { ...poison, energyRates: [0] }, { ...ghost, energyRates: [30] },
        ] };
        expect(resolveMeasurement(kraken, sample.stats, fixed)?.quakeTotals).toEqual([2500]);
        expect(resolveMeasurement(kraken, sample.stats, { ...sample, observations: [{ ...ghost, energyRates: [] }] })).toBeNull();
        expect(get(592, 'アースクエイク').initial).toBeUndefined();
    });

    it('行動表を使う罠は敵のDexが変わったら自動試算を停止する', () => {
        for (const [id, skill, level] of [[73, 'クレイモアトラップ', 5], [350, 'クレイモアトラップ', 5],
            [373, 'クレイモアトラップ', 5], [465, 'ランドマイン', 2]] as const) {
            const row = MonsterObjNew[id];
            const original = row[MONSTER_DATA_INDEX_DEX];
            expect(get(id, skill).levelReport).toMatchObject({ level, database: true, special: true });
            try {
                row[MONSTER_DATA_INDEX_DEX] = original + 1;
                expect(get(id, skill).levelReport).toBeUndefined();
            } finally {
                row[MONSTER_DATA_INDEX_DEX] = original;
            }
        }
    });

    it('HP割合の攻略報告は不死鎧の別枠に分け、亜空の同名個体には適用しない', () => {
        for (const id of [2073, 2086]) {
            const m = get(id, 'コラプトアンデッド');
            expect(m.armorReport.rate).toBe(150);
            expect(calculationGroup(m)).toBe('armor');
        }
        expect(get(2347, 'コラプトアンデッド').armorReport).toBeUndefined();
    });

    it('幻影の個体と公式未掲載の技を区別し、異なる階や表記の未検証候補に流用しない', () => {
        expect(get(1711, 'コールドボルト').hits).toBe(10);
        expect(get(1711, 'ユピテルサンダー')).toMatchObject({ hits: 30, report: expect.stringContaining('2026/08/04') });
        expect(get(1710, 'コールドボルト')?.levelReport).toBeUndefined();
        expect(get(1709, 'ウォーターボール').hits).toBe(25);
        const turtle = get(1180, 'ウォーターボール');
        expect(turtle.levelReport).toMatchObject({ level: 10, rate: 400, database: true, source: expect.stringContaining('/3804/') });
        expect(turtle.levelReport.note).toContain('出血技');
        expect(turtle.hits).not.toBe(25);
        expect(get(1693, 'ダークブレス')).toMatchObject({ maxLevel: 6, levelReport: { level: 6 } });
        expect(get(1688, 'ダークブレス').maxLevel).toBe(5);
        expect(get(1716, 'ヘヴンズドライブ').hits).toBe(5);
        expect(monsterSkillModel(1716, { ...lookup(1716), dashAlias: false }, 'ヘヴンズドライブ').levelReport).toBeUndefined();
        expect(get(1642, 'パルスストライク').initial.rate).toBe(500);
    });

    it('記事の推定Lvも画像の両条件に一致する場合だけ採用する', () => {
        const m = get(1711, 'アイスブレス');
        const { sample } = m.initial;
        expect(m.initial).toMatchObject({ level: 10, rate: 1000, interval: [838, 1165] });
        for (const reportedLevel of [undefined, 8, 12, 10.5]) {
            expect(resolveMeasurement(m, sample.stats, { ...sample, reportedLevel })).toBeNull();
        }
        expect(get(1642, 'ウィンドアタック').initial).toMatchObject({ level: 4, interval: [389, 438] });
    });

    it('報告Lvの全件で公式の掲載有無を確認し、実測と重複しない', () => {
        let listed = 0;
        const onlyReports: string[] = [];
        const seen = new Set();
        for (const { key, skills, reportOnly } of levelReports) {
            expect(seen.has(key)).toBe(false);
            seen.add(key);
            const ids = MonsterObjNew.filter(([id]: [number]) => lookup(id).key === key);
            expect(ids).toHaveLength(1);
            for (const [name, level] of Object.entries(skills)) {
                const model = get(ids[0][0], name);
                expect(calculationGroup(model)).toBe('levels');
                expect(model.initial).toBeUndefined();
                expect(!!model.report).toBe(!!reportOnly?.includes(name));
                expect(model.levelReport.level).toBe(level);
                if (model.report) onlyReports.push(key + '/' + name);
                else listed++;
            }
        }
        expect(listed).toBe(80);
        expect(onlyReports).toEqual(['JP_MAZEMOB_119/ユピテルサンダー']);
    });
});
