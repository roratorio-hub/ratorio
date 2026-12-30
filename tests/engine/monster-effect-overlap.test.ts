import { expect, it } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { CARD_REGION_ID_COUNT } from '@engine/runtime/common.js';
import * as R from '@engine/const/EnumEquipRegionId.js';
import { MIG_JOB_ID_ARCHER } from '@engine/data/mig.job.dat.js';
import { GetEquippedTotalSPEquip } from '@engine/status/equipped-sp.js';
import { getMonsterPhysicalBonus, getMonsterResistance } from '@engine/battle/monster-specific-bonus.js';
import { getResistanceOfEnvironment } from '@engine/battle/received-damage.js';
import * as S from '@engine/skill/skill.dat.js';

it('別モンスターの耐性を物理特化に、スキル強化をモンスター耐性に混入させない', () => {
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
    Object.assign(model.weapon, {
        type: 0, zokusei: 0, atkPlus: 0, transcendence: 0,
        weapon2Type: 0, weapon2AtkPlus: 0, weapon2Transcendence: 0,
    });
    Object.assign(model.attackMethod, {
        skillId: S.SKILL_ID_TUZYO_KOGEKI_CALC_RIGHT, sourceType: 0, skillLv: 1, optionValueArray: [],
    });
    model.card = new Array(CARD_REGION_ID_COUNT).fill(0);
    model.equip[R.EQUIP_REGION_ID_SHOES] = 323;  // 足鎖
    model.equip[R.EQUIP_REGION_ID_SHIELD] = 832; // クロスシールド
    model.equip[R.EQUIP_REGION_ID_ARMS] = 121;   // 少女の日記
    calcCoreFromModel(model);
    expect(GetEquippedTotalSPEquip(3147)).toBe(20);
    expect(GetEquippedTotalSPEquip(5324)).toBe(30);
    expect(getMonsterPhysicalBonus(275)).toBe(150);  // ボンゴン
    expect(getMonsterPhysicalBonus(2147)).toBe(0);   // 足鎖のスケルプリズナー耐性とは無関係
    expect(getMonsterResistance(2324)).toBe(0);
    expect(getResistanceOfEnvironment(147)).toBe(20);  // スケルプリズナー
    expect(getResistanceOfEnvironment(2324)).toBe(0); // 無限のムカー
});
