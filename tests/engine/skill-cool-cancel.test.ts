import { describe, it, expect } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { CARD_REGION_ID_COUNT } from '@engine/runtime/common.js';
import * as R from '@engine/const/EnumEquipRegionId.js';
import { MIG_JOB_ID_MEISTER } from '@engine/data/mig.job.dat.js';
import { ITEM_ID_DEMENSION_LINKAGE_STONE, ItemObjNew } from '@engine/equip/item.dat.js';
import { GetCoolFixOfSkill } from '@engine/status/skill-cool.js';
import * as S from '@engine/skill/skill.dat.js';

const CIRCLET = (ItemObjNew as any[]).findIndex((r) => r && r[8] === '時間のサークレット(マイスター)');

/** ニュートラルバリアーの再使用待機時間の補正値（ミリ秒。短縮は負）を返す. */
function coolFix(headRefine: number, { circlet = false, stone = false }): number {
    const model: any = createEmptyModel();
    model.status.jobId = MIG_JOB_ID_MEISTER;
    model.status.baseLv = 250;
    model.status.jobLv = 50;
    for (const k of ['str', 'agi', 'vit', 'dex', 'int', 'luk']) model.status[k] = 90;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    model.defPlus.head = headRefine;
    Object.assign(model.weapon, {
        type: 0, zokusei: 0, atkPlus: 0, transcendence: 0,
        weapon2Type: 0, weapon2AtkPlus: 0, weapon2Transcendence: 0,
    });
    Object.assign(model.attackMethod, {
        skillId: S.SKILL_ID_TUZYO_KOGEKI_CALC_RIGHT, sourceType: 0, skillLv: 1, optionValueArray: [],
    });
    model.card = new Array(CARD_REGION_ID_COUNT).fill(0);
    if (circlet) model.equip[R.EQUIP_REGION_ID_HEAD_TOP] = CIRCLET;
    if (stone) model.equip[R.EQUIP_REGION_ID_ACCESSORY_2] = ITEM_ID_DEMENSION_LINKAGE_STONE;
    calcCoreFromModel(model);
    return GetCoolFixOfSkill(S.SKILL_ID_NUTRAL_BARRIER);
}

// 出典: https://rotool.gungho.jp/ の「時間のサークレット(マイスター)」の説明文。
// 「[ディメンションリンケージストーン]と共に装備時、[時間のサークレット(マイスター)]の
// [ニュートラルバリアー]の再使用待機時間減少効果が発動しない」
describe('時間のサークレット(マイスター)のニュートラルバリアー短縮', () => {
    it('単体では精錬値7以上で5秒短縮する', () => {
        expect(coolFix(6, { circlet: true })).toBe(0);
        expect(coolFix(7, { circlet: true })).toBe(-5000);
    });

    it('ディメンションリンケージストーンと共に装備すると、ストーン分の5秒だけになる', () => {
        expect(coolFix(7, { stone: true })).toBe(-5000);
        expect(coolFix(6, { circlet: true, stone: true })).toBe(-5000);
        expect(coolFix(7, { circlet: true, stone: true })).toBe(-5000);
    });
});
