import { expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';

// util/skill/verify からの実測表を、計算機が使う GetPower に入力する。
// 既存の skill-renewal-2026-12.test.ts と同じブリッジを、このテストファイル内だけで差し替える。
interface Measurement {
    name: string;
    ref?: string;
    index: number;
    base: number;
    race?: 'SOLID' | 'UNDEAD';
    lv: number;
    stat: Record<string, number>;
    learned: Record<string, number>;
    used: Record<string, number | true>;
    option: number;
    hp: number;
    sp: number;
    basis: number;
    damage: number;
}

const normalize = (s: string) => s.normalize('NFKC').replace(/^\([×△]\)/, '').replace(/\s/g, '')
    .replace(/^サーヴァントウェポンアタック$/, 'サーヴァントウェポン');

async function createEvaluator() {
    const skills = await import('@engine/skill/skill.dat.js');
    await import('@engine/runtime/global.js');
    const { CSkillManager } = await import('@engine/skill/CSkillManager.js');
    const sm = new CSkillManager();
    const search = await import('@engine/bridge/skill-search-bridge.js');
    const hmjob = await import('@engine/bridge/hmjob-bridge.js');
    const params = await import('@engine/const/EnumMigItemParamId.js');
    const { MONSTER_DATA_INDEX_RACE } = await import('@engine/const/EnumMonsterDataIndex.js');
    const race = await import('@engine/const/EnumRaceId.js');
    const char = await import('@engine/const/EnumCharaDataIndex.js');
    const state = await import('@engine/runtime/ro4-state.js');
    const basic = await import('@engine/runtime/roro-state.js');
    const byName = new Map<string, number[]>();
    const byRef = new Map<string, number[]>();
    for (const [key, entry] of Object.entries(skills.SkillObjNew)) {
        if (!entry?.[2] || typeof entry[2] !== 'string') continue;
        const name = normalize(entry[2]);
        byName.set(name, [...(byName.get(name) ?? []), Number(key)]);
        const ref = entry[3];
        if (typeof ref === 'string' && ref) byRef.set(ref, [...(byRef.get(ref) ?? []), Number(key)]);
    }
    function indices(values: Record<string, number | true>, constants: Record<string, unknown>, prefix: string) {
        const output: Record<number, number> = {};
        for (const [name, value] of Object.entries(values)) {
            const id = constants[prefix + name.toUpperCase()];
            if (typeof id !== 'number') throw new Error('未対応の条件 ' + name);
            output[id] = value === true ? Number.MIN_VALUE : value;
        }
        return output;
    }
    let learned: Record<number, number>, used: Record<number, number>, spec: Record<number, number>;
    search.RegisterLearnedSkillSearch((id: number) => learned[id] ?? 0);
    search.RegisterUsedSkillSearch((id: number) => used[id] ?? 0);
    hmjob.__registerHmjobFunctions({ GetTotalSpecStatus: (id: number) => spec[id] ?? 0 });

    return (m: Measurement) => {
        const ids = (m.ref ? byRef.get(m.ref) : byName.get(normalize(m.name))) ?? [];
        if (ids.length !== 1) throw new Error('スキル候補 ' + ids.length + ' 件');
        const id = ids[0];
        const [, max, , ref] = skills.SkillObjNew[id];
        if (m.lv < 1 || m.lv > max) throw new Error('スキルLvが範囲外');
        const data = new Array(200).fill(0);
        data[char.CHARA_DATA_INDEX_MAXHP] = m.hp;
        data[char.CHARA_DATA_INDEX_MAXSP] = m.sp;
        learned = indices(m.learned, skills, 'SKILL_ID_');
        used = indices(m.used, skills, 'SKILL_ID_');
        spec = indices(m.stat, params, 'MIG_PARAM_ID_');
        const options = { GetOptionValue: (i: number) => i === 0 ? m.option : 0 };
        const mob: number[] = [];
        if (m.race) mob[MONSTER_DATA_INDEX_RACE] = race['RACE_ID_' + m.race];
        const power = () => sm.GetPower(id, m.lv, data, options, mob, 0);
        state.set_n_A_BaseLV(m.base);
        if (m.ref) {
            // 説明表の基礎倍率と比べるための仮想入力。分割や特性の推定は不要。
            const stats = ['STR', 'AGI', 'INT', 'VIT', 'DEX', 'LUK', 'JobLV'] as const;
            const initial = stats.map(stat => basic[`n_A_${stat}`]);
            try {
                stats.forEach(stat => basic[`set_n_A_${stat}`](0));
                const probes = [100, 120, 150].map(base => {
                    state.set_n_A_BaseLV(base);
                    return power();
                });
                if (!Number.isFinite(probes[0]) || probes[0] <= 0) throw new Error('倍率が未定義');
                return { id, ref, name: skills.SkillObjNew[id][2], ratio: probes[0], probes };
            } finally {
                stats.forEach((stat, index) => basic[`set_n_A_${stat}`](initial[index]));
                state.set_n_A_BaseLV(m.base);
            }
        }
        const ratio = power();
        if (!Number.isFinite(ratio) || ratio <= 0) throw new Error('倍率が未定義');
        // 多段の表では1Hit列を優先。分割表示は物理計算と同様、各段の端数を捨てる。
        const split = sm.GetDividedHitCount(id, m.lv, data, options, 0);
        const magic = 'Spl' in m.stat;
        const count = split > 1 && (!magic || sm.HasMagicalSingleHitLoop(id)) ? split : 1;
        const raw = m.basis * ratio / 100;
        let calculated = Math.floor(raw / count) * count;
        if (magic && count > 1) {
            const previous = state.w_DMG[0];
            try {
                state.w_DMG[0] = Math.floor(raw);
                const CS = { wActiveHitNum: count, Last_DMG_B: [state.w_DMG[0]] };
                sm.ApplyMagicalSingleHitLoop(id, { CS }, 0, [options]);
                calculated = state.w_DMG[0];
                if (!Number.isFinite(calculated)) throw new Error('分割計算に必要な条件が不足');
            } finally {
                state.w_DMG[0] = previous;
            }
        }
        // 他の入力はそのまま、特性値だけを 0 → 100 に変えたときの差を記録。
        state.set_n_A_BaseLV(100);
        spec = {};
        const intercept = power();
        spec = indices({ [Object.keys(m.stat)[0]]: 100 }, params, 'MIG_PARAM_ID_');
        const slope = (power() - intercept) / 100;
        return { id, ref, ratio, count, calculated, delta: calculated - m.damage, intercept, slope };
    };
}

it('実測表の条件を行ごとに独立して倍率関数に渡す', async () => {
    const evaluate = await createEvaluator();
    const sample: Measurement = {
        name: 'サーヴァントウェポンアタック', index: 1, base: 100, lv: 1,
        stat: { Pow: 100 }, learned: { VIGOR: 0 }, used: {}, option: 0,
        hp: 0, sp: 0, basis: 100, damage: 6350,
    };
    expect(evaluate(sample)).toMatchObject({ ratio: 6350, slope: 16, delta: 0 });
    expect(evaluate({ ...sample, used: { VIGOR: true } })).toMatchObject({ ratio: 7850, slope: 26 });
    expect(evaluate(sample).delta).toBe(0);
    expect(evaluate({ ...sample, name: '', ref: 'SM_BASH' })).toMatchObject({ id: 6, ref: 'SM_BASH' });
    expect(evaluate({ ...sample, ref: 'GC_CROSSIMPACT' })).toMatchObject({ probes: [916, 1100, 1375] });
    expect(evaluate({ ...sample, ref: 'LG_CANNONSPEAR' })).toMatchObject({ ratio: 50 });
    expect(() => evaluate({ ...sample, ref: 'UNKNOWN_REF' })).toThrow('候補 0 件');
    expect(() => evaluate({ ...sample, lv: 20 })).toThrow('範囲外');
    expect(() => evaluate({ ...sample, name: '未登録スキル' })).toThrow('候補 0 件');

    const input = process.env.RATORIO_REPORT_CASES;
    if (!input) return;
    const rows: Measurement[] = JSON.parse(readFileSync(input, 'utf8'));
    const results = rows.map(row => {
        try {
            return evaluate(row);
        } catch (error) {
            return { error: String(error) };
        }
    });
    writeFileSync(input + '.result.json', JSON.stringify(results), { flag: 'wx' });
}, 60000);
