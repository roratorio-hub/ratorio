import { describe, it, expect, beforeAll } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { g_constDataManager } from '@engine/runtime/global.js';
import { n_A_AGI, n_A_DEX, n_A_STR } from '@engine/runtime/roro-state.js';
import { CARD_REGION_ID_COUNT } from '@engine/runtime/common.js';
import { CONST_DATA_KIND_JOB } from '@engine/const/EnumConstDataKind.js';
import { EQUIP_REGION_ID_BODY } from '@engine/const/EnumEquipRegionId.js';
import { MIG_JOB_ID_ARCHER } from '@engine/data/mig.job.dat.js';
import { setN_Skill1SW } from '@engine/ui/BuffJobSpecificSelf.js';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { CCharaConfIchizi } from '@engine/chara/CCharaConfIchizi.js';
import { CCharaConfNizi } from '@engine/chara/CCharaConfNizi.js';
import { CCharaConfSanzi } from '@engine/chara/CCharaConfSanzi.js';
import { CCharaConfYozi } from '@engine/chara/CCharaConfYozi.js';
import { CCharaConfDebuff } from '@engine/chara/CCharaConfDebuff.js';
import * as S from '@engine/skill/skill.dat.js';

// 集中力向上は装備本体の無条件の AGI・DEX 補正まで含めて倍率を掛ける（セット効果の補正には掛けない）。

const SHIRT = (ItemObjNew as any[]).findIndex((r) => r && r[8] === 'ラグナロクワールドシャツ');

function stats(opts: { shirt: boolean; concentrationLv: number }) {
    const model: any = createEmptyModel();
    model.status.jobId = MIG_JOB_ID_ARCHER;
    model.status.baseLv = 99;
    model.status.jobLv = 50;
    for (const k of ['str', 'agi', 'vit', 'dex', 'int', 'luk']) model.status[k] = 90;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    model.weapon.type = 0;
    model.weapon.zokusei = 0;
    model.weapon.atkPlus = 0;
    model.weapon.transcendence = 0;
    model.weapon.weapon2Type = 0;
    model.weapon.weapon2AtkPlus = 0;
    model.weapon.weapon2Transcendence = 0;
    model.attackMethod.skillId = S.SKILL_ID_TUZYO_KOGEKI_CALC_RIGHT;
    model.attackMethod.sourceType = 0;
    model.attackMethod.skillLv = 1;
    model.attackMethod.optionValueArray = [];
    model.card = new Array(CARD_REGION_ID_COUNT).fill(0);
    if (opts.shirt) model.equip[EQUIP_REGION_ID_BODY] = SHIRT;
    const passive: number[] = (g_constDataManager as any)
        .GetDataObject(CONST_DATA_KIND_JOB, MIG_JOB_ID_ARCHER).GetPassiveSkillIdArray();
    const idx = passive.indexOf(S.SKILL_ID_SHUCHURYOKU_KOZYO);
    expect(idx, '職固有自己支援の配列に含まれていること').toBeGreaterThanOrEqual(0);
    model.passiveSkill = new Array(passive.length).fill(0);
    model.passiveSkill[idx] = opts.concentrationLv;
    calcCoreFromModel(model);
    const result = { str: n_A_STR, agi: n_A_AGI, dex: n_A_DEX };
    // NaN 同士の比較は一致扱いになるため、数値であることを先に確かめる
    expect(Object.values(result).every(Number.isFinite), JSON.stringify(result)).toBe(true);
    return result;
}

beforeAll(() => {
    // 職固有自己支援欄の入力は、欄の有効化スイッチが入っていないと計算に反映されない
    setN_Skill1SW(true);
    // 支援設定・状態異常設定の設定IDは UI 構築時に採番されるため、ここで採番しないと一部のステータスが NaN になる
    for (const Conf of [CCharaConfIchizi, CCharaConfNizi, CCharaConfSanzi, CCharaConfYozi, CCharaConfDebuff]) {
        new (Conf as any)(Array(100).fill(0));
    }
});

describe('ラグナロクワールドシャツ（全ステータス+20）', () => {
    it('集中力向上が無ければ、全ステータスが20増える', () => {
        const bare = stats({ shirt: false, concentrationLv: 0 });
        const worn = stats({ shirt: true, concentrationLv: 0 });
        expect(worn).toEqual({ str: bare.str + 20, agi: bare.agi + 20, dex: bare.dex + 20 });
    });

    it('集中力向上は装備なしでも AGI・DEX を増やす（支援が有効になっていることの確認）', () => {
        const bare = stats({ shirt: false, concentrationLv: 0 });
        const buffed = stats({ shirt: false, concentrationLv: 10 });
        expect(buffed.dex).toBe(Math.floor(bare.dex * 112 / 100));
    });

    it('集中力向上の倍率が、シャツの AGI・DEX +20 にも掛かる', () => {
        const bare = stats({ shirt: false, concentrationLv: 0 });
        const worn = stats({ shirt: true, concentrationLv: 10 });
        // 集中力向上 Lv10 は +12%
        expect(worn.agi).toBe(Math.floor((bare.agi + 20) * 112 / 100));
        expect(worn.dex).toBe(Math.floor((bare.dex + 20) * 112 / 100));
        expect(worn.str).toBe(bare.str + 20);
    });
});
