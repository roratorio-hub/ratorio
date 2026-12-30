import { describe, expect, it } from 'vitest';
import { getMonsterSkillCatalog as lookup } from '@engine/monster/monster-skill.dat.js';
import { MonsterObjNew } from '@engine/monster/monster.dat.js';
import { ELM_ID_FIRE, ELM_ID_WATER, ELM_ID_WIND } from '@engine/const/EnumElmId.js';
import { monsterSkillModel, calculationGroup, resolveMeasurement, measurementInterval } from '@engine/battle/monster-skill-defaults.js';
import { equippedSkillHit, manualSkillModel } from '@engine/battle/monster-skill-damage.js';
import { playerMeasurements, venomMeasurements } from '@engine/battle/monster-skill-measurements.js';
import { compareSpirit } from '@engine/battle/monster-skill-cross-check.js';

const get = (id: number, name: string) => monsterSkillModel(id, lookup(id), name);

describe('装備を変えた実測から属性と倍率を照合', () => {
    it.each([
        [872, 'サンダーブレス', ELM_ID_WIND, 1000, 10],
        [468, 'ファイアーブレス', ELM_ID_FIRE, 1000, 10],
        [589, 'アイスブレス', ELM_ID_WATER, 400, 4],
    ] as const)('#%i は耐性あり・なしの両方を再現できる属性と倍率だけ残す', (id, name, element, rate, level) => {
        const model = get(id, name);
        const { sample } = model.initial;
        const matches = [];
        for (let attack = 0; attack < 10; attack++) {
            const interval = measurementInterval(model, sample.stats, sample, sample, attack);
            if (interval) matches.push([attack, ...interval]);
        }
        expect(matches).toEqual([[element, rate, rate]]);
        expect(model.initial).toMatchObject({ rate, level });
        expect(model.element).toBe(element);
        // 0%側を除くと他属性でも説明可能。推定値の自動適用を止める。
        expect(resolveMeasurement(model, sample.stats, { ...sample, observations: [sample.observations[1]] })).toBeNull();
    });

    it('個体名、ステータス、スキル、実測が変化したら適用しない', () => {
        const name = 'Mサイキックウェーブ';
        const entry = lookup(1331);
        const model = get(1331, name);
        const { sample } = model.initial;
        expect(resolveMeasurement(model, { matk: 13000 }, sample)).toBeNull();
        expect(resolveMeasurement(model, sample.stats, { ...sample, rate: 5339 })).toBeNull();
        expect(monsterSkillModel(1331, { ...entry, key: 'unknown' }, name).initial).toBeUndefined();
        expect(monsterSkillModel(1331, { ...entry, status: '能力値に差あり' }, name).initial).toBeUndefined();
        expect(monsterSkillModel(1331, { ...entry, skills: [] }, name)).toBeNull();
        expect(get(1747, 'ベナムフォグ').initial).toBeUndefined();
        const withheld = get(1340, 'アシッドブレス');
        expect(withheld.hold).toBe(true);
        expect(calculationGroup(withheld)).toBe('manual');
        expect(withheld.initial).toBeUndefined();
        expect(withheld.levelReport).toBeUndefined();
        expect(get(1736, 'Mレイオブジェネシス').initial).toBeUndefined();
        expect(get(1687, 'テトラボルテックス').initial).toBeUndefined();
    });

    it.each([
        [2004, 'グラウンドドライブ', 9500, 3, undefined],
        [2012, 'Mダイヤモンドダスト', 3000, 5, undefined],
        [2027, 'レインオブメテオ', 2000, undefined, 3],
        [2031, 'Mダーククロー', 4930, 3, undefined],
        [2047, 'ライトニングジャッジメント', 2840, undefined, undefined],
    ] as const)('#%i は標本環境の調整後の能力値で個体別の実測を照合', (id, skill, rate, divisions, hits) => {
        const entry = lookup(id);
        const model = get(id, skill);
        expect(entry.status).toBe('名前・能力値一致');
        expect(model.initial).toMatchObject({ rate, sample: { conditional: true } });
        expect(model.divisions).toBe(divisions);
        expect(model.hits).toBe(hits);
        expect(calculationGroup(model)).toBe('player');
        const sample = model.initial.sample;
        const stat = model.kind === 'spell' ? 'matk' : 'str';
        expect(resolveMeasurement(model, { ...sample.stats, [stat]: sample.stats[stat] + 1 }, sample)).toBeNull();
        expect(monsterSkillModel(id, { ...entry, status: '能力値に差あり' }, skill).initial).toBeUndefined();
        expect(monsterSkillModel(id, { ...entry, skills: [] }, skill)).toBeNull();
        expect(get(2349, 'Mダイヤモンドダスト').initial).toBeUndefined();
        expect(get(2050, 'ライトニングジャッジメント').initial).toBeUndefined();
    });

    it.each([1038, 1041])('#%i は敵のRes・MRes差だけなら共通初撃を試算できる', id => {
        const entry = lookup(id);
        const skill = '致命的な傷';
        expect(get(id, skill).commonHit.rate).toBe(100);
        expect(monsterSkillModel(id, { ...entry, physicalStats: false }, skill).commonHit).toBeUndefined();
        expect(monsterSkillModel(id, { ...entry, defenseOnly: false }, skill).commonHit).toBeUndefined();
        expect(get(id, 'メテオストーム').levelReport).toBeUndefined();
    });

    it('プレイヤー測定をすべて検算し、上位精霊の測定・ギミックと区別する', () => {
        const confirmed = new Set();
        const counts = { spirit: 0, compared: 0 };
        for (const [id] of MonsterObjNew) {
            const entry = lookup(id);
            for (const name of entry.skills) {
                const model = get(id, name);
                if (!model?.initial) continue;
                if (model.initial.sample.spirit) {
                    const group: string = calculationGroup(model);
                    if (group !== 'spirit' && group !== 'compared') throw new Error('上位精霊の測定を直接測定として集計');
                    counts[group]++;
                    if (name === 'ベナムフォグ') {
                        expect(venomMeasurements.has(entry.key)).toBe(true);
                        expect(model.initial.interval).toEqual([model.initial.rate, model.initial.rate]);
                    }
                } else confirmed.add(model.initial.sample);
            }
        }
        expect(confirmed).toEqual(new Set(playerMeasurements.filter((row: { reportOnly?: boolean }) => !row.reportOnly)));
        expect(counts).toEqual({ spirit: 53, compared: 2 });
        const impulse = get(2332, 'ダークインパルス');
        expect(impulse.initial).toMatchObject({ interval: [9000, 9000], rate: 9000, sample: { reportOnly: true } });
        const { sample } = impulse.initial;
        expect(sample.observations).toHaveLength(6);
        for (const obs of sample.observations) {
            expect(measurementInterval(impulse, sample.stats, sample, { observations: [obs] })).toEqual([9000, 9000]);
        }
        expect(resolveMeasurement({ ...impulse, resBeforeRate: false }, sample.stats, sample)).toBeNull();
        const comparison = get(2022, 'ダークインパルス');
        expect(comparison.initial).toBeUndefined();
        expect(comparison.resBeforeRate).toBe(true);
        expect(comparison.rateCases).toMatchObject([{ rate: 9000, reports: [{ id: 2332 }] }]);
        const miguel = get(1242, 'パルスストライクII');
        expect(miguel.report).toContain('909');
        expect(miguel.initial.rate).toBe(340);
        expect(lookup(1242).skills).not.toContain('パルスストライクII');
    });

    it('ベナムフォグは同じ個体の被弾画像と整数倍が合った場合に限り条件付き。実測DEFとは扱わない', () => {
        const name = 'ベナムフォグ';
        const model = get(1567, name);
        expect(calculationGroup(model)).toBe('compared');
        expect(model.initial.rate).toBe(500);
        expect(model.comparison).toMatchObject({ observed: 186963, requiredDef: 1472, hit: 186963, conditional: true });
        expect(compareSpirit({ ...model.initial, rate: 600 })?.conditional).toBe(false);
        expect(get(1564, name).comparison).toBeNull();
        const ring = get(1537, name);
        expect(calculationGroup(ring)).toBe('spirit');
        expect(ring.comparison).toMatchObject({ neutralDef: [8163, 9163], darkDef: [1163, 3164] });
        expect(get(1537, 'Mクラウドキル').initial).toBeUndefined();
    });

    it('Mレイの7分割・耐性変更は同一人物だけで照合。別キャラの値や別技と混ぜない', () => {
        const ray = get(1740, 'Mレイオブジェネシス');
        expect(calculationGroup(ray)).toBe('spirit');
        expect(ray.initial.rate).toBe(8567);
        expect(ray.comparison).toMatchObject({
            before: [4827, 8963], after: [4330, 5876], shared: [4827, 5876], other: [2776, 5155],
        });
        expect(get(1740, 'ベナムフォグ').comparison).toBeNull();
    });

    it('ウミウシのMDEFを表示順に適用すると実測と共通範囲がない。プレイヤー側で推定した範囲を優先する', () => {
        const model = get(1914, 'Mクラウドキル');
        expect(calculationGroup(model)).toBe('compared');
        expect(model.automaticInterval).toEqual([2950, 3687]);
        expect(model.initial).toMatchObject({ rate: 5604, interval: [4312, 8006] });
        expect(model.comparison).toMatchObject({ predicted: [15353, 28771], compatible: [2950, 3687], shared: null });
    });

    it.each([
        [1323, 203, 191, 225], [1231, 164, 161, 169], [1307, 201, 189, 222], [1330, 259, 257, 262],
    ])('#%i のMクラウドキルはプレイヤー測定の最小・最大両方に合う', (id, rate, low, high) => {
        const name = 'Mクラウドキル';
        const model = get(id, name);
        expect(calculationGroup(model)).toBe('player');
        expect(model).toMatchObject({ kind: 'spell', originalCloud: true, initial: { rate, interval: [low, high] } });
        const { sample } = model.initial;
        const [{ defense, average }] = sample.observations;
        const [mid] = equippedSkillHit('spell', sample.stats, defense, { rate, spread: 0 });
        expect(Math.abs(mid - average)).toBeLessThanOrEqual(Math.ceil((average + defense.mSoft) / rate / 2));
        expect(resolveMeasurement(model, { matk: sample.stats.matk + 1 }, sample)).toBeNull();
        expect(get(1530, name).initial.sample.spirit).toBe(true);
    });

    it('単発の実測と合う範囲を残し、分割表示の合計と区別する', () => {
        expect(get(1331, 'Mサイキックウェーブ').initial).toMatchObject({ rate: 551, interval: [509, 578] });
        expect(get(1321, 'Mレイオブジェネシス').initial).toMatchObject({ rate: 10752, interval: [10537, 11254] });
        expect(get(1559, 'テトラボルテックス').initial).toMatchObject({ rate: 10000, interval: [9910, 10695] });
        expect(get(1584, 'Mコメット').initial).toMatchObject({ rate: 4000, interval: [3012, 5593] });
        expect(get(1229, 'Mイグニッションブレイク').initial.results.map((v: {rate: number}) => v.rate)).toEqual([1000, 750, 500]);
        expect(get(1189, 'ファイアーアタック').initial).toMatchObject({ rate: 300, interval: [300, 305] });
    });

    it('セイレンは通常と爆裂の15条件を満たすLv5。別個体の爆裂は従来通り', () => {
        const name = 'スパイラルピアース';
        const { sample, interval, level } = get(364, name).initial;
        expect(sample.observations).toHaveLength(15);
        expect(level).toBe(5);
        expect(interval).toEqual([348, 355]);
        const d = { resist: {}, soft: 152 };
        expect(equippedSkillHit('spiral', sample.stats, d, { rate: 350, rush: true, spiralRush: true })).toEqual([13340, 19322]);
        expect(equippedSkillHit('spiral', sample.stats, d, { rate: 350, rush: true })).toEqual([23660, 35080]);
        expect(manualSkillModel(lookup(54), name).initial).toBeUndefined();
    });

    it('固定値は個体別。ケーンオブイビルアイだけアンチマジックを適用', () => {
        expect(get(1575, 'キリングオーラ').initial.fixedDamage).toBe(100000);
        expect(get(1736, 'キリングオーラ').initial.fixedDamage).toBe(200000);
        expect(get(2479, 'キリングオーラ').initial).toBeUndefined();
        const d = { ghost: true, antiMagic: 20, resist: {} };
        const options = { fixedDamage: 150000 };
        expect(equippedSkillHit('evilEye', {}, d, options)).toEqual([30000, 30000]);
        expect(equippedSkillHit('fixed', {}, d, options)).toEqual([37500, 37500]);
    });
});
