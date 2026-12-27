import { describe, it, expect, beforeAll } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { g_constDataManager } from '@engine/runtime/global.js';
import { n_A_AGI, n_A_DEX, n_A_INT, n_A_LUK, n_A_STR, n_A_VIT } from '@engine/runtime/roro-state.js';
import { GetBasicStatusBonus } from '@engine/chara/hmjob.js';
import { setN_Skill1SW } from '@engine/ui/BuffJobSpecificSelf.js';
import { CONST_DATA_KIND_JOB } from '@engine/const/EnumConstDataKind.js';
import { CHARA_DATA_INDEX_CAST_PARAM } from '@engine/const/EnumCharaDataIndex.js';
import {
    MIG_PARAM_ID_AGI, MIG_PARAM_ID_DEX, MIG_PARAM_ID_INT, MIG_PARAM_ID_LUK, MIG_PARAM_ID_STR, MIG_PARAM_ID_VIT,
} from '@engine/const/EnumMigItemParamId.js';
import { MIG_JOB_ID_ALITEA, MIG_JOB_ID_CREATOR, MIG_JOB_ID_SKY_EMPEROR } from '@engine/data/mig.job.dat.js';
import { CCharaConfIchizi } from '@engine/chara/CCharaConfIchizi.js';
import { CCharaConfNizi } from '@engine/chara/CCharaConfNizi.js';
import { CCharaConfSanzi } from '@engine/chara/CCharaConfSanzi.js';
import { CCharaConfYozi } from '@engine/chara/CCharaConfYozi.js';
import { CCharaConfDebuff } from '@engine/chara/CCharaConfDebuff.js';
import * as S from '@engine/skill/skill.dat.js';

// ステータス加算の自己支援スキルが、表示だけでなく計算に使う値にも入ることを固定する（Issue #1639）。

const BASE = 50;
const STATS = ['str', 'agi', 'vit', 'int', 'dex', 'luk'] as const;
type Stat = typeof STATS[number];

function run(buffs: [number, number][], jobId: number = MIG_JOB_ID_ALITEA) {
    const job = (g_constDataManager as any).GetDataObject(CONST_DATA_KIND_JOB, jobId);
    const passiveIds: number[] = job.GetPassiveSkillIdArray();
    const model: any = createEmptyModel();
    model.status.jobId = jobId;
    model.status.baseLv = 250;
    model.status.jobLv = 50;
    for (const k of STATS) model.status[k] = BASE;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    for (const k of ['type', 'zokusei', 'atkPlus', 'transcendence', 'weapon2Type', 'weapon2AtkPlus', 'weapon2Transcendence']) {
        model.weapon[k] = 0;
    }
    model.attackMethod.skillId = S.SKILL_ID_TUZYO_KOGEKI_CALC_RIGHT;
    model.attackMethod.sourceType = 0;
    model.attackMethod.skillLv = 1;
    model.attackMethod.optionValueArray = [];
    model.passiveSkill = new Array(passiveIds.length).fill(0);
    for (const [skillId, lv] of buffs) {
        const idx = passiveIds.indexOf(skillId);
        expect(idx, '職固有自己支援の配列に含まれていること').toBeGreaterThanOrEqual(0);
        model.passiveSkill[idx] = lv;
    }
    const { charaData } = calcCoreFromModel(model);
    const used: Record<Stat, number> = { str: n_A_STR, agi: n_A_AGI, vit: n_A_VIT, int: n_A_INT, dex: n_A_DEX, luk: n_A_LUK };
    const bonus: Record<Stat, number> = {
        str: GetBasicStatusBonus(MIG_PARAM_ID_STR), agi: GetBasicStatusBonus(MIG_PARAM_ID_AGI),
        vit: GetBasicStatusBonus(MIG_PARAM_ID_VIT), int: GetBasicStatusBonus(MIG_PARAM_ID_INT),
        dex: GetBasicStatusBonus(MIG_PARAM_ID_DEX), luk: GetBasicStatusBonus(MIG_PARAM_ID_LUK),
    };
    return { used, bonus, castParam: (charaData as any)[CHARA_DATA_INDEX_CAST_PARAM] as number };
}

beforeAll(() => {
    setN_Skill1SW(true);
    // 支援設定・状態異常設定の設定IDはUI構築で採番されるため、ヘッドレス実行ではここで採番する
    for (const Conf of [CCharaConfIchizi, CCharaConfNizi, CCharaConfSanzi, CCharaConfYozi, CCharaConfDebuff]) {
        new (Conf as any)(Array(100).fill(0));
    }
});

describe('ステータス加算の自己支援スキル', () => {
    const all = (v: number) => ({ str: v, agi: v, vit: v, int: v, dex: v, luk: v });
    // [スキル名, 職, スキルID, 設定Lv, 期待する加算値]
    const cases: [string, number, () => number, number, Partial<Record<Stat, number>>][] = [
        ['ネイチャーシールド', MIG_JOB_ID_ALITEA, () => S.SKILL_ID_NATURE_SHIELD, 5, { vit: 5, int: 5 }],
        ['プリーニング', MIG_JOB_ID_ALITEA, () => S.SKILL_ID_PREENING, 5, { agi: 10, dex: 10 }],
        ['ブラッドハウリング', MIG_JOB_ID_ALITEA, () => S.SKILL_ID_BLOOD_HOWLING, 5, { str: 10, luk: 10 }],
        ['宇宙の構え', MIG_JOB_ID_SKY_EMPEROR, () => S.SKILL_ID_UCHUNO_KAMAE, 1, all(5)],
        ['ディフェンス', MIG_JOB_ID_CREATOR, () => S.SKILL_ID_DEFENCE, 5, { vit: 25 }],
    ];

    it.each(cases)('%s の加算が、計算に使うステータスにも表示の補正にも入る', (_name, jobId, skillId, lv, expected) => {
        const base = run([], jobId);
        const buffed = run([[skillId(), lv]], jobId);
        for (const k of STATS) {
            expect(buffed.used[k] - base.used[k], `計算 ${k}`).toBe(expected[k] ?? 0);
            expect(buffed.used[k], `計算と表示の一致 ${k}`).toBe(BASE + buffed.bonus[k]);
        }
    });

    it('ネイチャーシールドの INT で変動詠唱のパラメータ（DEX+INT/2）が増える', () => {
        const base = run([]).castParam;
        const buffed = run([[S.SKILL_ID_NATURE_SHIELD, 10]]).castParam;
        expect(buffed - base).toBe(5);
    });
});
