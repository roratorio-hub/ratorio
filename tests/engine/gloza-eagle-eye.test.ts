import { describe, it, expect, beforeAll } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { n_tok } from '@engine/runtime/ro4-state.js';
import { n_A_STR } from '@engine/runtime/roro-state.js';
import {
    CARD_REGION_ID_COUNT, CARD_REGION_ID_ENCHANT_BODY_1, CARD_REGION_ID_ENCHANT_SHOULDER_1, CARD_REGION_ID_SHOES,
} from '@engine/runtime/common.js';
import { EQUIP_REGION_ID_ACCESSORY_1 } from '@engine/const/EnumEquipRegionId.js';
import { ITEM_SP_MAXSP_UP, ITEM_SP_PHYSICAL_DAMAGE_UP } from '@engine/const/EnumItemSpId.js';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { CardObjNew } from '@engine/equip/card.dat.js';
import { CCharaConfIchizi } from '@engine/chara/CCharaConfIchizi.js';
import { CCharaConfNizi } from '@engine/chara/CCharaConfNizi.js';
import { CCharaConfSanzi } from '@engine/chara/CCharaConfSanzi.js';
import { CCharaConfYozi } from '@engine/chara/CCharaConfYozi.js';
import { CCharaConfDebuff } from '@engine/chara/CCharaConfDebuff.js';
import * as S from '@engine/skill/skill.dat.js';

// 古王グローザカードと大鷲の眼光を同時に装備しても、グローザのカード効果・セット効果は打ち消されない。
// 大鷲の眼光そのものは常時の能力を持たないので、足しても計算結果は変わらない。

const itemId = (name: string) => (ItemObjNew as any[]).findIndex((r) => r && r[8] === name && r[1] !== 100);
const cardId = (name: string) => (CardObjNew as any[]).findIndex((r) => r && r[2] === name && r[1] !== 100);

const GLOZA = cardId('古王グローザ');
const EAGLE_EYE = cardId('大鷲の眼光');
const SHINSOU = cardId('シンソウの王');
const RING = itemId('覚醒深淵の王の指輪');
const SHOES_PLUS = 5;

function stat(opts: { gloza?: boolean; eagle?: boolean; shinsou?: boolean; ring?: boolean }) {
    const model: any = createEmptyModel();
    model.status.jobId = 0;
    model.status.baseLv = 250;
    model.status.jobLv = 50;
    for (const k of ['str', 'agi', 'vit', 'dex', 'int', 'luk']) model.status[k] = 50;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    model.defPlus.shoes = SHOES_PLUS;
    model.weapon.type = 1;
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
    if (opts.gloza) model.card[CARD_REGION_ID_SHOES] = GLOZA;
    if (opts.eagle) model.card[CARD_REGION_ID_ENCHANT_SHOULDER_1] = EAGLE_EYE;
    if (opts.shinsou) model.card[CARD_REGION_ID_ENCHANT_BODY_1] = SHINSOU;
    if (opts.ring) model.equip[EQUIP_REGION_ID_ACCESSORY_1] = RING;
    calcCoreFromModel(model);
    const result = {
        physical: (n_tok as number[])[ITEM_SP_PHYSICAL_DAMAGE_UP],
        maxSpUp: (n_tok as number[])[ITEM_SP_MAXSP_UP],
        str: n_A_STR,
    };
    // NaN 同士の比較は一致扱いになるため、数値であることを先に確かめる
    expect(Object.values(result).every(Number.isFinite), JSON.stringify(result)).toBe(true);
    return result;
}

beforeAll(() => {
    // 支援設定・状態異常設定の設定IDは UI 構築時に採番されるため、ここで採番しないと一部のステータスが NaN になる
    for (const Conf of [CCharaConfIchizi, CCharaConfNizi, CCharaConfSanzi, CCharaConfYozi, CCharaConfDebuff]) {
        new (Conf as any)(Array(100).fill(0));
    }
});

describe('古王グローザカード × 大鷲の眼光', () => {
    it('カード本体の効果（物理ダメージ+10%・MaxSP-50%）は大鷲の眼光があっても発動する', () => {
        const none = stat({ eagle: true });
        const both = stat({ gloza: true, eagle: true });
        expect(both.physical - none.physical).toBe(10);
        expect(both.maxSpUp - none.maxSpUp).toBe(-50);
    });

    it('シンソウの王とのセット効果（物理ダメージ+10%）も発動する', () => {
        const without = stat({ gloza: true, shinsou: true });
        const both = stat({ gloza: true, shinsou: true, eagle: true });
        expect(both).toEqual(without);
        expect(without.physical - stat({ gloza: true }).physical).toBe(10);
    });

    it('覚醒深淵の王の指輪とのセット効果（靴の精錬+1毎に Str+10）も発動する', () => {
        const without = stat({ gloza: true, ring: true });
        const both = stat({ gloza: true, ring: true, eagle: true });
        expect(both).toEqual(without);
        expect(without.str - stat({ ring: true }).str).toBe(10 * SHOES_PLUS);
    });
});
