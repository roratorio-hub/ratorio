import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

// 2026-12-01 の公式スキルリニューアル（https://ragnarokonline.gungho.jp/cms/news/skillrenewal2612）の
// 「攻撃力」を固定する仕様テスト。
// 公式の攻撃力は BaseLv100・特性ステータス0・習得Lv0 の値なので、その条件で比較する。
// 特性ステータス係数・習得Lv係数に依存しないため、係数を実測値で埋めてもこのテストの値は変わらない。

let sm: any;
let S: any;
let CHARA: number[];
let Used: Record<number, number>;
let Learned: Record<number, number>;
let Spec: Record<number, number>;
let P: any;
const idByRef: Record<string, number> = {};

const opt = (v = 0) => ({ GetOptionValue: (i: number) => (i === 0 ? v : 0) });
const range = (n: number, f: (lv: number) => number) => Array.from({ length: n }, (_, i) => f(i + 1));
const linear = (n: number, base: number, step: number) => range(n, (lv) => base + step * lv);

beforeAll(async () => {
    S = await import('@engine/skill/skill.dat.js');
    await import('@engine/runtime/global.js');
    const mod = await import('@engine/skill/CSkillManager.js');
    sm = new mod.CSkillManager();
    const search = await import('@engine/bridge/skill-search-bridge.js');
    search.RegisterUsedSkillSearch((id: number) => Used[id] ?? 0);
    search.RegisterLearnedSkillSearch((id: number) => Learned[id] ?? 0);
    const hmjob = await import('@engine/bridge/hmjob-bridge.js');
    hmjob.__registerHmjobFunctions({ GetTotalSpecStatus: (id: number) => Spec[id] ?? 0 });
    P = await import('@engine/const/EnumMigItemParamId.js');
    const state = await import('@engine/runtime/ro4-state.js');
    state.set_n_A_BaseLV(100);
    // MaxHP・MaxSP を参照するスキル（ドラゴニックブレス）用。公式の攻撃力は 0 のときの値
    CHARA = new Array(200).fill(0);
    for (const id of Object.keys(S.SkillObjNew)) {
        const ref = S.SkillObjNew[id][3];
        if (ref) idByRef[ref] = Number(id);
    }
});

beforeEach(() => {
    Used = {};
    Learned = {};
    Spec = {};
});

type State = { option?: number; used?: () => [number, number]; race?: string };
// [公式スキルコード, 状態の名前, 公式の攻撃力(Lv1→最大Lv), 状態の作り方]
type Case = [string, string, number[], State?];

const option = (v: number): State => ({ option: v });
const used = (name: string, v = 1): State => ({ used: () => [S[name], v] });
// ヴィゴール状態は「ヴィゴールLv > 0」で判定される。習得Lvの項を 0 にするため極小値を入れる
const vigor = used('SKILL_ID_VIGOR', Number.MIN_VALUE);

const CASES: Case[] = [
    // ドラゴンナイト
    ['DK_SERVANT_W_PHANTOM', '通常', [3850, 4250, 4650, 5000, 5400]],
    ['DK_SERVANT_W_DEMOL', '通常', [3850, 4250, 4650, 5000, 5400]],
    ['DK_HACKANDSLASHER', '通常', [4000, 4350, 4700, 5050, 5400, 5800, 6150, 6500, 6850, 7200]],
    ['DK_STORMSLASH', '通常', [2150, 2300, 2450, 2550, 2700]],
    ['DK_DRAGONIC_BREATH', '通常', linear(10, 5200, 800)],
    ['DK_DRAGONIC_BREATH', 'ドラゴニックオーラ状態', linear(10, 6500, 1000), used('SKILL_ID_DRAGONIC_AURA_STATE', 2)],
    ['DK_DRAGONIC_PIERCE', '通常', [15450, 16950, 18500, 20050, 21600]],
    ['DK_DRAGONIC_PIERCE', 'ドラゴニックオーラ状態', [19300, 21200, 23150, 25050, 27000], option(1)],
    ['DK_SERVANTWEAPON', '通常', [4750, 5450, 6150, 6800, 7500]],
    ['DK_SERVANTWEAPON', 'ヴィゴール状態', [5250, 5900, 6600, 7300, 8000], vigor],
    ['DK_SERVANT_W_CLEAVE', '通常', linear(5, 6150, 1050)],
    ['DK_SERVANT_W_CLEAVE', 'ヴィゴール状態', [7850, 8900, 9900, 10950, 12000], vigor],
    // インペリアルガード
    ['IG_RADIANT_SPEAR', '通常', [4750, 5050, 5350, 5650, 5950, 6300, 6600, 6900, 7200, 7500]],
    ['IG_RADIANT_SPEAR', 'グランドジャッジメント状態', [5250, 5550, 5850, 6150, 6450, 6750, 7100, 7400, 7700, 8000], option(1)],
    // アークメイジ
    ['AG_VIOLENT_QUAKE', '通常', [7200, 7950, 8650, 9400, 10100]],
    ['AG_ALL_BLOOM', '通常', [7200, 7950, 8650, 9400, 10100]],
    // エレメンタルマスター
    ['EM_DIAMOND_STORM', '通常', linear(5, 6750, 750)],
    ['EM_DIAMOND_STORM', '召喚中', [9650, 10600, 11550, 12600, 13500], used('SKILL_ID_SERE', 14)],
    ['EM_TERRA_DRIVE', '通常', linear(5, 6750, 750)],
    ['EM_TERRA_DRIVE', '召喚中', [9650, 10600, 11550, 12600, 13500], used('SKILL_ID_SERE', 16)],
    // ウィンドホーク
    ['WH_HAWKRUSH', '通常', linear(5, 1450, 150)],
    ['WH_HAWKBOOMERANG', '通常', linear(5, 2500, 400)],
    // カーディナル
    ['CD_EFFLIGO', '通常', [8800, 9500, 10250, 10950, 11700, 12400, 13150, 13850, 14600, 15300]],
    ['CD_PETITIO', '通常', linear(10, 0, 500)],
    ['CD_PUNITIO', '通常', [5100, 5800, 6450, 7150, 7800]],
    // インクイジター
    ['IQ_MASSIVE_F_BLASTER', '通常', [11150, 11850, 12500, 13150, 13850, 14500, 15200, 15850, 16550, 17200]],
    ['IQ_EXPOSION_BLASTER', '通常', [4150, 4550, 4950, 5400, 5800]],
    ['IQ_BLAZING_FLAME_BLAST', '通常', [10300, 11300, 12350, 13350, 14400]],
    ['IQ_BLAZING_FLAME_BLAST', '炎火滅魔神弾状態', [12850, 14150, 15450, 16700, 18000], option(1)],
    ['IQ_OLEUM_SANCTUM', '通常', [4150, 4550, 4950, 5400, 5800]],
    ['IQ_BROKENHEAVEN', '通常', [6450, 7300, 8150, 9050, 9900]],
    // アビスチェイサー
    ['ABC_FROM_THE_ABYSS', '通常', linear(5, 6750, 750)],
    // マイスター
    ['MT_TRIPLE_LASER', '通常', [3450, 3750, 4100, 4450, 4800]],
    ['MT_OVERDRIVE_PROTOCAL', '通常', [9500, 11350, 13150, 15000]],
    ['MT_OVERDRIVE_PROTOCAL', 'デュアルキャノン召喚中', linear(4, 8600, 1850), option(1)],
    // バイオロ
    ['BO_ACIDIFIED_ZONE_WATER', '使用時', linear(5, 1850, 350)],
    ['BO_ACIDIFIED_ZONE_GROUND', '使用時', linear(5, 1850, 350)],
    ['BO_ACIDIFIED_ZONE_FIRE', '使用時', linear(5, 1850, 350)],
    ['BO_ACIDIFIED_ZONE_WIND', '使用時', linear(5, 1850, 350)],
    ['BO_MAYHEMIC_THORNS', '通常', [6850, 7150, 7450, 7750, 8100, 8400, 8700, 9000, 9300, 9600]],
    ['BO_MAYHEMIC_THORNS', 'リサーチレポート状態', [8550, 8950, 9350, 9700, 10100, 10500, 10850, 11250, 11600, 12000], used('SKILL_ID_RESEARCH_REPORT')],
    ['BO_DUST_EXPLOSION', '通常', [11800, 12950, 14150, 15300, 16500]],
    ['BO_DUST_EXPLOSION', 'リサーチレポート状態', [14700, 16150, 17650, 19100, 20600], option(1)],
    ['BO_RAMPANT_VINE', '通常', [8550, 9800, 11050, 12250, 13500]],
    ['BO_RAMPANT_VINE', 'クリーパー召喚中', linear(5, 8150, 1250), option(1)],
    // 蜃気楼・不知火
    ['SS_KAGEGISSEN', '通常', linear(10, 3100, 100)],
    ['SS_ANKOKURYUUAKUMU', '初撃', [30000]],
    ['SS_KAGEGEKIRYU', '通常', [4400, 4650, 4950, 5250, 5500, 5800, 6050, 6350, 6600, 6900]],
    ['SS_KAGEGEKIRYU', '影満ち状態', [4850, 5150, 5400, 5700, 6000, 6250, 6550, 6850, 7100, 7400], used('SKILL_ID_KAGE_MICHI')],
    // アリテア（攻撃オプション「狂気」: クロー類は 1=I・II / 2=III、フレンジファングは 1=I / 2=II / 3=III）
    ['AT_PRIMAL_CLAW', '通常', [4600, 5000, 5450, 5850, 6300]],
    ['AT_PRIMAL_CLAW', '狂気I・II状態', [7300, 8000, 8750, 9450, 10200], option(1)],
    ['AT_PRIMAL_CLAW', '狂気III状態', [7300, 8000, 8750, 9450, 10200], option(2)],
    ['AT_FERAL_CLAW', '通常', linear(5, 4650, 550)],
    ['AT_FERAL_CLAW', '狂気状態', [8550, 9450, 10300, 11150, 12000], option(1)],
    ['AT_ALPHA_CLAW', '通常', [6050, 6700, 7350, 7950, 8600]],
    ['AT_ALPHA_CLAW', '狂気状態', [9850, 10850, 11850, 12800, 13800], option(1)],
    ['AT_SAVAGE_LUNGE', '通常', [14150, 15000, 15850, 16700, 17500, 18350, 19200, 20050, 20850, 21700]],
    ['AT_SAVAGE_LUNGE', '狂気状態', [18700, 19800, 20950, 22050, 23200, 24300, 25450, 26550, 27700, 28800], option(1)],
    ['AT_FRENZY_FANG', '通常', [7950, 8750, 9550, 10400, 11200]],
    ['AT_FRENZY_FANG', '狂気I状態', [9550, 10550, 11550, 12500, 13500], option(1)],
    ['AT_FRENZY_FANG', '狂気II状態', [11200, 12300, 13450, 14550, 15700], option(2)],
    ['AT_FRENZY_FANG', '狂気III状態', [12850, 14150, 15450, 16700, 18000], option(3)],
    ['AT_PINION_SHOT', '通常', [16050, 16800, 17500, 18200, 18950, 19650, 20350, 21050, 21800, 22500]],
    ['AT_QUILL_SPEAR', '通常', [10700, 11200, 11650, 12150, 12600, 13100, 13550, 14050, 14500, 15000]],
    ['AT_TEMPEST_FLAP', '通常', linear(10, 22000, 1400)],
    ['AT_PLUME_PIERCER', '通常', [10700, 11800, 12850, 13950, 15000]],
    // ハイパーノービス
    ['HN_DOUBLEBOWLINGBASH', '通常', [1600, 1650, 1700, 1750, 1800, 1900, 1950, 2000, 2050, 2100]],
    ['HN_MEGA_SONIC_BLOW', '通常', [4650, 4850, 5000, 5200, 5400, 5550, 5750, 5950, 6100, 6300]],
    ['HN_GROUND_GRAVITATION', '使用時', [1100, 1150, 1200, 1200, 1250, 1300, 1300, 1350, 1350, 1400]],
    ['HN_GROUND_GRAVITATION', '設置', linear(10, 700, 50), option(1)],
    ['HN_HIGH_MAGNUM_BREAK', '通常', [4450, 4700, 4950, 5250, 5500, 5750, 6000, 6300, 6550, 6800]],
    // スピリットハンドラー
    ['SH_CHUL_HO_SONIC_CLAW', '通常', [4950, 5650, 6350, 7000, 7700, 8400, 9100]],
    ['SH_CHUL_HO_SONIC_CLAW', '強化状態', [6350, 7200, 8050, 8900, 9800, 10650, 11500], used('SKILL_ID_SANREI_ITTAI')],
    ['SH_HOWLING_OF_CHUL_HO', '通常', [2400, 2800, 3200, 3550, 3950, 4300, 4700]],
    ['SH_HOWLING_OF_CHUL_HO', '強化状態', [3250, 3700, 4200, 4650, 5150, 5600, 6100], used('SKILL_ID_SANREI_ITTAI')],
    ['SH_HOGOGONG_STRIKE', '通常', [650, 800, 900, 1050, 1150, 1300, 1400]],
    ['SH_HOGOGONG_STRIKE', '強化状態', linear(7, 950, 150), used('SKILL_ID_SANREI_ITTAI')],
    ['SH_CHUL_HO_BATTERING', '通常', [3650, 3900, 4150, 4350, 4600, 4850, 5100]],
];

describe('2026-12 スキルリニューアル: 攻撃力（公式サイトの値）', () => {
    for (const [ref, stateName, expected, state] of CASES) {
        it(`${ref}: ${stateName}`, () => {
            const sid = idByRef[ref];
            expect(sid, `${ref} が skill.dat.js に登録されていること`).toBeDefined();
            expect(sm.GetMaxLv(sid)).toBe(expected.length);
            if (state?.used) {
                const [usedId, value] = state.used();
                expect(usedId).toBeDefined();
                Used[usedId] = value;
            }
            const actual = range(expected.length, (lv) => sm.GetPower(sid, lv, CHARA, opt(state?.option), [], 0));
            expect(actual).toEqual(expected);
        });
    }
});

// 特性ステータス・習得Lvの係数（情報提供で確定した値）。
// BaseLv100 で「その項目を入れた攻撃力 − 入れない攻撃力」を比較する。
type Input = { spec?: [string, number]; learned?: [string, number] };
// [公式スキルコード, 状態と入力の名前, 入れる項目, 増分(Lv1→最大Lv), 状態の作り方]
type CoefCase = [string, string, Input, number[], State?];

const spec = (name: string, v = 100): Input => ({ spec: [name, v] });
const mastery: Input = { learned: ['SKILL_ID_SPIRIT_MASTERY', 10] };
const seven = (v: number) => range(7, () => v);
const five = (v: number) => range(5, () => v);
const ten = (v: number) => range(10, () => v);
const spl = spec('MIG_PARAM_ID_SPL');
const pow = spec('MIG_PARAM_ID_POW');
const dilbio = used('SKILL_ID_SERE', 14);
const telemotus = used('SKILL_ID_SERE', 16);
const research = used('SKILL_ID_RESEARCH_REPORT');
const researchOnPlant: State = { ...research, race: 'RACE_ID_PLANT' };
const ACIDIFIED = ['WATER', 'GROUND', 'FIRE', 'WIND'].map((e) => `BO_ACIDIFIED_ZONE_${e}`);

const COEF_CASES: CoefCase[] = [
    // ウィンドホーク
    ['WH_HAWKRUSH', 'Con100', spec('MIG_PARAM_ID_CON'), [500, 600, 600, 700, 700]],
    ['WH_HAWKBOOMERANG', 'Con100', spec('MIG_PARAM_ID_CON'), [1000, 1100, 1200, 1400, 1500]],
    // スピリットハンドラー
    ['SH_CHUL_HO_SONIC_CLAW', '通常・スピリットマスタリー10', mastery, seven(4600)],
    ['SH_CHUL_HO_SONIC_CLAW', '強化状態・スピリットマスタリー10', mastery, seven(5800), used('SKILL_ID_SANREI_ITTAI')],
    ['SH_CHUL_HO_SONIC_CLAW', 'Pow100', spec('MIG_PARAM_ID_POW'), seven(500)],
    ['SH_HOWLING_OF_CHUL_HO', '通常・スピリットマスタリー10', mastery, seven(2400)],
    ['SH_HOWLING_OF_CHUL_HO', '強化状態・スピリットマスタリー10', mastery, seven(3000), used('SKILL_ID_SANREI_ITTAI')],
    ['SH_HOWLING_OF_CHUL_HO', 'Pow100', spec('MIG_PARAM_ID_POW'), seven(500)],
    ['SH_CHUL_HO_BATTERING', 'スピリットマスタリー10', mastery, [1900, 2000, 2100, 2200, 2400, 2500, 2600]],
    ['SH_CHUL_HO_BATTERING', 'Pow100', spec('MIG_PARAM_ID_POW'), [1900, 2000, 2100, 2200, 2400, 2500, 2600]],
    // エレメンタルマスター
    ['EM_DIAMOND_STORM', '通常・Spl100', spl, [2500, 2800, 3000, 3300, 3500]],
    ['EM_DIAMOND_STORM', '召喚中・Spl100', spl, [3200, 3500, 3900, 4200, 4500], dilbio],
    ['EM_TERRA_DRIVE', '通常・Spl100', spl, [2500, 2800, 3000, 3300, 3500]],
    ['EM_TERRA_DRIVE', '召喚中・Spl100', spl, [3200, 3500, 3900, 4200, 4500], telemotus],
    // アークメイジ
    ['AG_VIOLENT_QUAKE', 'Spl100', spl, [2400, 2700, 2900, 3200, 3400]],
    ['AG_ALL_BLOOM', 'Spl100', spl, [2400, 2700, 2900, 3200, 3400]],
    // バイオロ
    ...ACIDIFIED.flatMap((ref): CoefCase[] => [
        [ref, 'Pow100', pow, five(700)],
        [ref, 'リサーチレポート状態・Pow100', pow, five(1050), research],
        [ref, 'リサーチレポート状態・植物・Pow100', pow, five(1575), researchOnPlant],
    ]),
    ['BO_DUST_EXPLOSION', 'Pow100', pow, [3900, 4300, 4700, 5100, 5500]],
    ['BO_DUST_EXPLOSION', 'リサーチレポート状態・Pow100', pow, [4900, 5400, 5900, 6400, 6900], research],
    ['BO_RAMPANT_VINE', 'Pow100', pow, [2900, 3300, 3700, 4100, 4500], option(0)],
    ['BO_RAMPANT_VINE', 'クリーパー召喚中・Pow100', pow, [4700, 5300, 6000, 6600, 7200], option(1)],
    ['BO_RAMPANT_VINE', 'バイオニックスマスタリー10', { learned: ['SKILL_ID_BIONICS_MASTERY', 10] }, five(7200)],
    // ハイパーノービス
    ['HN_HIGH_MAGNUM_BREAK', 'Pow100', pow, [2200, 2300, 2400, 2500, 2700, 2800, 2900, 3000, 3200, 3300]],
    ['HN_HIGH_MAGNUM_BREAK', '独学 -戦闘学-10', { learned: ['SKILL_ID_DOKUGAKU_SENTOGAKU', 10] }, ten(3300)],
    // 蜃気楼・不知火
    ['SS_KAGEGEKIRYU', 'Pow100', pow, [1500, 1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400]],
    ['SS_KAGEGEKIRYU', '影満ち・Pow100', pow, [2500, 2600, 2800, 2900, 3100, 3200, 3400, 3500, 3700, 3800], used('SKILL_ID_KAGE_MICHI')],
    ['SS_KAGEGEKIRYU', '影の舞10', { learned: ['SKILL_ID_KAGE_NO_MAI', 10] }, ten(3700)],
    ['SS_KAGEGISSEN', '影の舞10', { learned: ['SKILL_ID_KAGE_NO_MAI', 10] }, range(10, (lv) => 210 * lv)],
    // マイスター
    ['MT_TRIPLE_LASER', 'Pow100', pow, [1100, 1300, 1400, 1500, 1600]],
    ['MT_OVERDRIVE_PROTOCAL', '通常・Pow100', pow, [3200, 3800, 4400, 5000], option(0)],
    ['MT_OVERDRIVE_PROTOCAL', 'デュアルキャノン召喚中・Pow100', pow, [5200, 6200, 7100, 8000], option(1)],
    ['MT_OVERDRIVE_PROTOCAL', 'ABRマスタリー10', { learned: ['SKILL_ID_ABR_MASTERY', 10] }, range(4, () => 8000)],
    // アビスチェイサー
    ['ABC_FROM_THE_ABYSS', 'Spl100', spl, [2500, 2800, 3000, 3300, 3500]],
    // アリテア（狂気の有無で Pow の係数は変わらない）
    ['AT_PRIMAL_CLAW', 'Pow100', pow, [2400, 2700, 2900, 3200, 3400], option(0)],
    ['AT_PRIMAL_CLAW', '狂気状態・Pow100', pow, [2400, 2700, 2900, 3200, 3400], option(1)],
    ['AT_FERAL_CLAW', 'Pow100', pow, [2900, 3100, 3400, 3700, 4000], option(0)],
    ['AT_FERAL_CLAW', '狂気状態・Pow100', pow, [2900, 3100, 3400, 3700, 4000], option(1)],
    ['AT_ALPHA_CLAW', 'Pow100', pow, [3300, 3600, 3900, 4300, 4600], option(0)],
    ['AT_ALPHA_CLAW', '狂気状態・Pow100', pow, [3300, 3600, 3900, 4300, 4600], option(1)],
    ['AT_SAVAGE_LUNGE', 'Pow100', pow, [6200, 6600, 7000, 7400, 7700, 8100, 8500, 8900, 9200, 9600], option(0)],
    ['AT_SAVAGE_LUNGE', '狂気状態・Pow100', pow, [6200, 6600, 7000, 7400, 7700, 8100, 8500, 8900, 9200, 9600], option(1)],
    ['AT_PLUME_PIERCER', 'Con100', spec('MIG_PARAM_ID_CON'), [3600, 3900, 4300, 4600, 5000]],
    ['AT_FRENZY_FANG', 'Pow100', pow, [4300, 4700, 5100, 5600, 6000], option(0)],
    ['AT_FRENZY_FANG', '狂気III状態・Pow100', pow, [4300, 4700, 5100, 5600, 6000], option(3)],
    ['AT_PINION_SHOT', 'Con100', spec('MIG_PARAM_ID_CON'), [5400, 5600, 5800, 6100, 6300, 6500, 6800, 7000, 7300, 7500]],
    ['AT_QUILL_SPEAR', 'Con100', spec('MIG_PARAM_ID_CON'), [3600, 3700, 3900, 4000, 4200, 4400, 4500, 4700, 4800, 5000]],
    ['AT_TEMPEST_FLAP', 'Con100', spec('MIG_PARAM_ID_CON'), [7800, 8300, 8700, 9200, 9700, 10100, 10600, 11100, 11500, 12000]],
    // インペリアルガード
    ['IG_RADIANT_SPEAR', '通常・Pow100', pow, [1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400, 2500], option(0)],
    ['IG_RADIANT_SPEAR', 'グランドジャッジメント状態・Pow100', pow, [2600, 2800, 2900, 3100, 3200, 3400, 3500, 3700, 3800, 4000], option(1)],
    ['IG_RADIANT_SPEAR', '槍＆片手剣修練10', { learned: ['SKILL_ID_YARI_KATATE_KEN_SHUREN', 10] }, ten(4000)],
    // ドラゴンナイト（SIA氏の実測 https://siarodiary.blog.fc2.com/blog-entry-1014.html 、1018〜1022）
    ['DK_SERVANT_W_PHANTOM', 'Pow100', pow, [1300, 1400, 1500, 1700, 1800]],
    ['DK_SERVANT_W_DEMOL', 'Pow100', pow, [1300, 1400, 1500, 1700, 1800]],
    ['DK_HACKANDSLASHER', 'Pow100', pow, [1300, 1500, 1600, 1700, 1800, 1900, 2000, 2200, 2300, 2400]],
    ['DK_STORMSLASH', 'Pow100', pow, five(900)],
    ['DK_DRAGONIC_BREATH', 'Pow100', pow, ten(4400)],
    ['DK_DRAGONIC_BREATH', 'ドラゴニックオーラ状態・Pow100', pow, ten(5500), used('SKILL_ID_DRAGONIC_AURA_STATE', 2)],
    ['DK_DRAGONIC_PIERCE', 'Pow100', pow, [5100, 5700, 6200, 6700, 7200], option(0)],
    ['DK_DRAGONIC_PIERCE', 'ドラゴニックオーラ状態・Pow100', pow, [6400, 7100, 7700, 8400, 9000], option(1)],
    // カーディナル（SIA氏の実測 blog-entry-1015〜1017。もなこ氏の調査とも一致）
    ['CD_EFFLIGO', 'Pow100', pow, [4400, 4800, 5200, 5500, 5900, 6200, 6600, 7000, 7300, 7700]],
    ['CD_EFFLIGO', '鈍器＆本修練10', { learned: ['SKILL_ID_DONKI_HON_SHUREN', 10] }, ten(7700)],
    ['CD_PETITIO', 'Pow100', pow, ten(2600)],
    ['CD_PETITIO', '鈍器＆本修練10', { learned: ['SKILL_ID_DONKI_HON_SHUREN', 10] }, range(10, (lv) => 260 * lv)],
    ['CD_PUNITIO', 'Pow100', pow, [2500, 2800, 3100, 3500, 3800]],
    ['CD_PUNITIO', '鈍器＆本修練10', { learned: ['SKILL_ID_DONKI_HON_SHUREN', 10] }, five(3800)],
    // バイオロ（もなこ氏の調査）
    ['BO_MAYHEMIC_THORNS', 'Pow100', pow, [2300, 2400, 2500, 2600, 2700, 2800, 2900, 3000, 3100, 3200]],
    ['BO_MAYHEMIC_THORNS', 'リサーチレポート状態・Pow100', pow, [2900, 3000, 3100, 3200, 3400, 3500, 3600, 3700, 3900, 4000], research],
    // インクイジター
    ['IQ_OLEUM_SANCTUM', 'Pow100', pow, [1400, 1500, 1600, 1800, 1900]],
    ['IQ_EXPOSION_BLASTER', 'Pow100', pow, [1400, 1500, 1600, 1800, 1900]],
    ['IQ_MASSIVE_F_BLASTER', 'Pow100', pow, [3800, 4000, 4200, 4400, 4700, 4900, 5100, 5300, 5600, 5800]],
    ['IQ_BROKENHEAVEN', 'Pow100', pow, [2100, 2400, 2700, 3000, 3300]],
    ['IQ_BLAZING_FLAME_BLAST', 'Pow100', pow, [3400, 3800, 4100, 4500, 4800], option(0)],
    ['IQ_BLAZING_FLAME_BLAST', '炎火滅魔神弾状態・Pow100', pow, [4300, 4700, 5100, 5600, 6000], option(1)],
];

describe('2026-12 スキルリニューアル: 係数', () => {
    for (const [ref, name, input, expected, state] of COEF_CASES) {
        it(`${ref}: ${name}`, async () => {
            const sid = idByRef[ref];
            if (state?.used) {
                const [usedId, value] = state.used();
                Used[usedId] = value;
            }
            const mobData: number[] = [];
            if (state?.race) {
                const race = await import('@engine/const/EnumRaceId.js') as Record<string, any>;
                const index = await import('@engine/const/EnumMonsterDataIndex.js');
                expect(race[state.race]).toBeDefined();
                mobData[index.MONSTER_DATA_INDEX_RACE] = race[state.race];
            }
            const power = () => range(expected.length, (lv) => sm.GetPower(sid, lv, CHARA, opt(state?.option), mobData, 0));
            const without = power();
            if (input.spec) {
                expect(P[input.spec[0]]).toBeDefined();
                Spec[P[input.spec[0]]] = input.spec[1];
            }
            if (input.learned) {
                expect(S[input.learned[0]]).toBeDefined();
                Learned[S[input.learned[0]]] = input.learned[1];
            }
            expect(power().map((v, i) => v - without[i])).toEqual(expected);
        });
    }
});

describe('2026-12 スキルリニューアル: ランパントヴァインの BaseLv 補正', () => {
    it('BaseLv261 では BaseLv/100 を単精度で計算するため、倍率21600 は整数演算の56376ではなく56375になる', async () => {
        const state = await import('@engine/runtime/ro4-state.js');
        Spec[P.MIG_PARAM_ID_POW] = 100;
        Learned[S.SKILL_ID_BIONICS_MASTERY] = 5;
        state.set_n_A_BaseLV(261);
        try {
            // 13500 + 45 * Pow100 + 720 * バイオニックスマスタリー5 = 21600
            expect(sm.GetPower(idByRef['BO_RAMPANT_VINE'], 5, CHARA, opt(0), [], 0)).toBe(56375);
        } finally {
            state.set_n_A_BaseLV(100);
        }
    });
});

describe('2026-12 スキルリニューアル: 実測で確認した BaseLv 補正の丸め', () => {
    const atBaseLv = async (baseLv: number, f: () => void) => {
        const state = await import('@engine/runtime/ro4-state.js');
        state.set_n_A_BaseLV(baseLv);
        try { f(); } finally { state.set_n_A_BaseLV(100); }
    };

    // #608 / #673 のルナティック実測（68～71行）。2024年の強化Lv3・SPL30 と
    // 現行の強化Lv1・SPL10 は、いずれも BaseLv 補正前が 10750%。
    // https://docs.google.com/spreadsheets/d/1HWCIJtMD-ZrFl330QsEA39mqy4YTe8tB4JsxbpYqjtI/edit#gid=427434673&range=B69:H69
    it('ディアーキャノン: BaseLv210 の強化倍率を単精度で丸める', async () => {
        Learned[S.SKILL_ID_SPIRIT_MASTERY] = 10;
        Learned[S.SKILL_ID_NYANTOMO_KENROKU] = 1;
        await atBaseLv(210, () => {
            const power = () => sm.GetPower(S.SKILL_ID_DEER_CANON, 1, CHARA, opt(), [], 0);
            Spec[P.MIG_PARAM_ID_SPL] = 10;
            expect(power()).toBe(22574);
            expect(Math.floor(606 * power() / 100)).toBe(136798);
            Spec[P.MIG_PARAM_ID_SPL] = 11;
            expect(power()).toBe(22585);
        });
    });

    it('ディアーキャノン: 通常版も同じ位置で丸め、BaseLvによっては整数演算と一致する', async () => {
        Learned[S.SKILL_ID_SPIRIT_MASTERY] = 10;
        Spec[P.MIG_PARAM_ID_SPL] = 40;
        const power = () => sm.GetPower(S.SKILL_ID_DEER_CANON, 5, CHARA, opt(), [], 0);
        // 4350 + 750 * 5 + 280 * 10 + 5 * 40 = 11100
        await atBaseLv(210, () => expect(power()).toBe(23309));
        await atBaseLv(220, () => expect(power()).toBe(24420));
    });

    it('プライマルクロー: BaseLv260 では単精度で計算するため、倍率10700は整数演算の27820ではなく27819になる', async () => {
        Spec[P.MIG_PARAM_ID_POW] = 100;
        // 狂気状態Lv2: 8000 + 27 * Pow100 = 10700
        await atBaseLv(260, () => expect(sm.GetPower(idByRef['AT_PRIMAL_CLAW'], 2, CHARA, opt(1), [], 0)).toBe(27819));
    });

    it('オーバードライブプロトコル: BaseLv211 では単精度で計算するため、倍率23600は整数演算の49796ではなく49795になる', async () => {
        Spec[P.MIG_PARAM_ID_POW] = 65;
        Learned[S.SKILL_ID_ABR_MASTERY] = 3;
        // デュアルキャノン召喚中Lv4: 16000 + 80 * Pow65 + 800 * ABRマスタリー3 = 23600
        await atBaseLv(211, () => expect(sm.GetPower(idByRef['MT_OVERDRIVE_PROTOCAL'], 4, CHARA, opt(1), [], 0)).toBe(49795));
    });

    it('フロムジアビス: BaseLv230 では BaseLv/100 を先に割るため、倍率11050は整数演算の25415ではなく25414になる', async () => {
        Spec[P.MIG_PARAM_ID_SPL] = 100;
        // Lv2: 8250 + 28 * Spl100 = 11050
        await atBaseLv(230, () => expect(sm.GetPower(idByRef['ABC_FROM_THE_ABYSS'], 2, CHARA, opt(0), [], 0)).toBe(25414));
    });

    it('フレンジファング: BaseLv260 では単精度で計算するため、倍率12250は整数演算の31850ではなく31849になる', async () => {
        Spec[P.MIG_PARAM_ID_POW] = 100;
        // Lv1: 7950 + 43 * Pow100 = 12250
        await atBaseLv(260, () => expect(sm.GetPower(idByRef['AT_FRENZY_FANG'], 1, CHARA, opt(0), [], 0)).toBe(31849));
    });

    it('ピニオンショット: BaseLv260 では単精度で計算するため、倍率21450は整数演算の55770ではなく55769になる', async () => {
        Spec[P.MIG_PARAM_ID_CON] = 100;
        // Lv1: 16050 + 54 * Con100 = 21450
        await atBaseLv(260, () => expect(sm.GetPower(idByRef['AT_PINION_SHOT'], 1, CHARA, opt(0), [], 0)).toBe(55769));
    });

    it('クイールスピア: BaseLv260 では単精度で計算するため、倍率20600は整数演算の53560ではなく53559になる', async () => {
        Spec[P.MIG_PARAM_ID_CON] = 112;
        // Lv10: 15000 + 50 * Con112 = 20600
        await atBaseLv(260, () => expect(sm.GetPower(idByRef['AT_QUILL_SPEAR'], 10, CHARA, opt(0), [], 0)).toBe(53559));
    });

    it('テンペストフラップ: BaseLv260 では単精度で計算するため、倍率42400は整数演算の110240ではなく110239になる', async () => {
        Spec[P.MIG_PARAM_ID_CON] = 100;
        // Lv7: 31800 + 106 * Con100 = 42400
        await atBaseLv(260, () => expect(sm.GetPower(idByRef['AT_TEMPEST_FLAP'], 7, CHARA, opt(0), [], 0)).toBe(110239));
    });

    it('烈火気弾: BaseLv230 では BaseLv/100 を先に割るため、倍率13700は整数演算の31510ではなく31509になる', async () => {
        Spec[P.MIG_PARAM_ID_POW] = 100;
        // Lv1: 10300 + 34 * Pow100 = 13700
        await atBaseLv(230, () => expect(sm.GetPower(idByRef['IQ_BLAZING_FLAME_BLAST'], 1, CHARA, opt(0), [], 0)).toBe(31509));
    });
});

describe('2026-12 スキルリニューアル: 最大Lvを超える指定', () => {
    it('装備オートスペルで最大Lvより高いLvを指定しても、召喚中のダイヤモンドストームは最大Lvの値になる', () => {
        Used[S.SKILL_ID_SERE] = 14;
        expect(sm.GetPower(idByRef['EM_DIAMOND_STORM'], 10, CHARA, opt(), [], 0)).toBe(13500);
        Spec[P.MIG_PARAM_ID_SPL] = 100;
        expect(sm.GetPower(idByRef['EM_DIAMOND_STORM'], 10, CHARA, opt(), [], 0)).toBe(18000);
    });
});

describe('2026-12 スキルリニューアル: ヒット数', () => {
    it('第零撃：破天撃は 第一章：信念の力 で3回、第二章：審判者 と 最終章：滅魔の炎 で4回連続', () => {
        const sid = idByRef['IQ_BROKENHEAVEN'];
        expect([0, 1, 2].map((v) => sm.GetHitCount(sid, 1, opt(v), 0))).toEqual([3, 4, 4]);
    });
});
