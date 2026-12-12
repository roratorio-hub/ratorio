import { describe, it, expect } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { CARD_REGION_ID_ARMS_RIGHT_1, CARD_REGION_ID_COUNT } from '@engine/runtime/common.js';
import * as R from '@engine/const/EnumEquipRegionId.js';
import { MIG_JOB_ID_ARCHER } from '@engine/data/mig.job.dat.js';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { CardObjNew } from '@engine/equip/card.dat.js';
import { GetEquippedTotalSPEquip } from '@engine/status/equipped-sp.js';
import * as S from '@engine/skill/skill.dat.js';

const SP_MAXHP_PER = 15;
const SP_VARCAST_DOWN = 73;
const SP_PHYSICAL_DAMAGE = 80;
const SP_PHYSICAL_ALL_SIZE = 260;
const SP_PHYSICAL_ALL_ELEMENT = 262;
const SP_USABLE_SKILL = 220;

const itemId = (name: string) => {
    const id = (ItemObjNew as any[]).findIndex((r) => r && r[8] === `[YE] ${name}`);
    expect(id, name).toBeGreaterThan(0);
    return id;
};
const cardId = (name: string) => (CardObjNew as any[]).findIndex((r) => r && r[2] === name);

/** 指定の部位に装備したときの、装備品・セット効果の能力の合計を返す. */
function spOf(spid: number, equips: [number, string][], weaponEnchant?: string): number {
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
    for (const [region, name] of equips) model.equip[region] = itemId(name);
    if (weaponEnchant) {
        expect(cardId(weaponEnchant), weaponEnchant).toBeGreaterThan(0);
        model.card[CARD_REGION_ID_ARMS_RIGHT_1] = cardId(weaponEnchant);
    }
    calcCoreFromModel(model);
    return GetEquippedTotalSPEquip(spid);
}

const EAR: [number, string] = [R.EQUIP_REGION_ID_HEAD_MID, '妖精の耳'];

/** 妖精の耳を足したことで増える量から、耳単体の値を除いたもの（= セット効果の値）. */
function setBonus(spid: number, partner: [number, string][], weaponEnchant?: string): number {
    return spOf(spid, [...partner, EAR], weaponEnchant)
        - spOf(spid, partner, weaponEnchant)
        - spOf(spid, [EAR]);
}

describe('[YE] 妖精の耳のセット効果', () => {
    it.each([
        ['羽のベレー', R.EQUIP_REGION_ID_HEAD_TOP, SP_PHYSICAL_ALL_ELEMENT, 15],
        ['シルクローブ', R.EQUIP_REGION_ID_BODY, SP_PHYSICAL_ALL_ELEMENT, 15],
        ['ぼろマント', R.EQUIP_REGION_ID_SHOULDER, SP_PHYSICAL_ALL_SIZE, 15],
        ['ガラスの靴', R.EQUIP_REGION_ID_SHOES, SP_PHYSICAL_ALL_SIZE, 15],
        ['スモールブックペンダント', R.EQUIP_REGION_ID_ACCESSORY_1, SP_PHYSICAL_DAMAGE, 30],
        ['クイールペンリング', R.EQUIP_REGION_ID_ACCESSORY_2, SP_PHYSICAL_DAMAGE, 30],
    ])('%s と共に装備すると効果が加わる', (name, region, spid, value) => {
        expect(setBonus(spid, [[region, name]])).toBe(value);
    });

    it('花びらと共に装備すると [気功]Lv2 が使用可能になる', () => {
        // 110 は usableskill.dat.js の「気功(気弾数) Lv2」
        expect(setBonus(SP_USABLE_SKILL, [[R.EQUIP_REGION_ID_HEAD_UNDER, '花びら']])).toBe(110);
    });

    // 変動詠唱の倍率は 100 + 値 なので、完全に無くす「-100％」の値は -100（正の値だと +100％で2倍になる）
    it.each(['[YE] セレスティアル(片手)', '[YE] セレスティアル(両手)'])(
        '%s を付けた武器と共に装備すると、変動詠唱 -100（％）と MaxHP +25（％）', (enchant) => {
            const bonus = (spid: number) => spOf(spid, [EAR], enchant) - spOf(spid, [EAR]);
            expect(bonus(SP_VARCAST_DOWN)).toBe(-100);
            expect(bonus(SP_MAXHP_PER)).toBe(25);
        });
});
