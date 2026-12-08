import { describe, it, expect } from 'vitest';
import '@engine/runtime/calc-headless.js';
import { g_constDataManager } from '@engine/runtime/global.js';
import { CONST_DATA_KIND_JOB } from '@engine/const/EnumConstDataKind.js';
import { ITEM_EQPFLG_4TH_SWORDMAN_THIEF_MERCHANT } from '@engine/const/EnumEquipFlag.js';
import { GetJobRestrictText } from '@engine/equip/item.h.js';
import * as J from '@engine/data/mig.job.dat.js';

const canEquip = (jobId: number) => (g_constDataManager as any)
    .GetDataObject(CONST_DATA_KIND_JOB, jobId)
    .IsEquipableEquipFlag(ITEM_EQPFLG_4TH_SWORDMAN_THIEF_MERCHANT);

describe('装備フラグ: 4次職ソードマン系・シーフ系・マーチャント系', () => {
    it('装備可能職の表示文言', () => {
        expect(GetJobRestrictText(ITEM_EQPFLG_4TH_SWORDMAN_THIEF_MERCHANT))
            .toBe('4次職ソードマン系 4次職シーフ系 4次職マーチャント系');
    });

    it('3系統の4次職は装備できる', () => {
        for (const jobId of [
            J.MIG_JOB_ID_DRAGON_KNIGHT, J.MIG_JOB_ID_IMPERIAL_GUARD,
            J.MIG_JOB_ID_SHADOW_CROSS, J.MIG_JOB_ID_ABYSS_CHASER,
            J.MIG_JOB_ID_MEISTER, J.MIG_JOB_ID_BIOLO,
        ]) {
            expect(canEquip(jobId), `jobId=${jobId}`).toBe(true);
        }
    });

    it('それ以外の系統は装備できない', () => {
        for (const jobId of [
            J.MIG_JOB_ID_ARCH_MAGE, J.MIG_JOB_ID_CARDINAL,
            J.MIG_JOB_ID_WIND_HAWK, J.MIG_JOB_ID_ALITEA,
        ]) {
            expect(canEquip(jobId), `jobId=${jobId}`).toBe(false);
        }
    });
});
