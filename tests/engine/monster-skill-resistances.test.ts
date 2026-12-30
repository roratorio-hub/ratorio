import { beforeEach, describe, expect, it } from 'vitest';
import { specificResistance } from '@engine/battle/monster-skill-resistances.js';
import {
    EQUIP_REGION_ID_BODY, EQUIP_REGION_ID_HEAD_MID, EQUIP_REGION_ID_SHIELD, EQUIP_REGION_ID_SHOES,
} from '@engine/const/EnumEquipRegionId.js';
import { EQUIP_REGION_ID_COUNT } from '@engine/const/EnumMigItemParamId.js';
import {
    CARD_ID_CATHERINE_GAEBOLG, CARD_ID_CATHERINE_GAEBOLG_SIGNED, CARD_ID_ENCHANT_IKYONO_TOKATSUSHA,
    CARD_ID_ENCHANT_YAKUSAINO_MASHO, CARD_ID_FUINSARETA_GROOM_UNDERNIGHT, CARD_ID_GROOM_UNDERNIGHT,
    CARD_ID_MORS_NECROMANCER, CARD_ID_RED_PEPPER_KAPPA, CARD_ID_SHINIGAMI_ANKOU,
} from '@engine/equip/card.dat.js';
import {
    ITEM_ID_GEMINIS58NO_ME, ITEM_ID_GEMINIS58NO_ME_AKA, ITEM_ID_KAKUSE_SHINPOSHANO_ROBE,
    ITEM_ID_SHINPOSHANO_ROBE, ITEM_ID_SPUNTA_ARLMATI,
} from '@engine/equip/item.dat.js';
import { CheckAndApplyItemSetEquipping } from '@engine/equip/itemset.h.js';
import {
    CARD_REGION_ID_ACCESSORY_1, CARD_REGION_ID_ACCESSORY_2, CARD_REGION_ID_BODY, CARD_REGION_ID_COUNT,
    CARD_REGION_ID_ENCHANT_HEAD_TOP_1, CARD_REGION_ID_ENCHANT_SHIELD_1, CARD_REGION_ID_HEAD_MID,
    CARD_REGION_ID_HEAD_TOP, CARD_REGION_ID_SHOES, CARD_REGION_ID_SHOULDER,
} from '@engine/runtime/common.js';
import { set_n_A_BaseLV } from '@engine/runtime/ro4-state.js';
import {
    n_A_Equip, n_A_card, set_n_A_Equip, set_n_A_card,
    set_n_A_BODY_DEF_PLUS, set_n_A_BODY_DEF_Transcendence,
    set_n_A_SHIELD_DEF_PLUS, set_n_A_SHIELD_DEF_Transcendence,
    set_n_A_SHOES_DEF_PLUS, set_n_A_SHOES_DEF_Transcendence,
} from '@engine/runtime/roro-state.js';
import { n_A_PassSkill8 } from '@engine/skill/skillstate.js';

const psychic = 'Mサイキックウェーブ';
const ray = 'Mレイオブジェネシス';
const comet = 'Mコメット';
const jack = 'Mジャックフロスト';

beforeEach(() => {
    set_n_A_Equip(Array(EQUIP_REGION_ID_COUNT).fill(0));
    set_n_A_card(Array(CARD_REGION_ID_COUNT).fill(0));
    set_n_A_BaseLV(100);
    n_A_PassSkill8[0] = 0;
    set_n_A_BODY_DEF_PLUS(0);
    set_n_A_SHIELD_DEF_PLUS(0);
    set_n_A_SHOES_DEF_PLUS(0);
    set_n_A_BODY_DEF_Transcendence(0);
    set_n_A_SHIELD_DEF_Transcendence(0);
    set_n_A_SHOES_DEF_Transcendence(0);
});

describe('敵スキル専用の耐性', () => {
    it('ジェミニ-S58の目は青だけで2種類を軽減し、Mなしの名称や他スキルには適用しない', () => {
        n_A_Equip[EQUIP_REGION_ID_HEAD_MID] = ITEM_ID_GEMINIS58NO_ME_AKA;
        expect(specificResistance(ray)).toBe(0);
        n_A_Equip[EQUIP_REGION_ID_HEAD_MID] = ITEM_ID_GEMINIS58NO_ME;
        expect(specificResistance(psychic)).toBe(30);
        expect(specificResistance(ray)).toBe(30);
        expect(specificResistance('レイオブジェネシス')).toBe(0);
        expect(specificResistance('サイキックウェーブ')).toBe(0);
        expect(specificResistance(jack)).toBe(0);
    });

    it.each([
        [CARD_ID_RED_PEPPER_KAPPA, ray], [3121, ray], // 教皇の夏休み
        [CARD_ID_SHINIGAMI_ANKOU, comet], [4529, comet], // マラムの夏休み
        [CARD_ID_MORS_NECROMANCER, jack],
    ] as const)('兜カード %i で %s だけ50%%ずつ軽減する', (card, skill) => {
        n_A_card[CARD_REGION_ID_BODY] = card;
        expect(specificResistance(skill)).toBe(0);
        n_A_card[CARD_REGION_ID_HEAD_TOP] = card;
        expect(specificResistance(skill)).toBe(50);
        n_A_card[CARD_REGION_ID_HEAD_MID] = card;
        expect(specificResistance(skill)).toBe(100);
        for (const other of [psychic, ray, comet, jack]) {
            if (skill !== other) expect(specificResistance(other)).toBe(0);
        }
    });

    it('キャサリンはサイン入りだけ両アクセサリーから加算し、他の効果と合わせて100%を上限とする', () => {
        n_A_card[CARD_REGION_ID_ACCESSORY_1] = CARD_ID_CATHERINE_GAEBOLG;
        n_A_card[CARD_REGION_ID_ACCESSORY_2] = CARD_ID_CATHERINE_GAEBOLG_SIGNED;
        n_A_Equip[EQUIP_REGION_ID_HEAD_MID] = ITEM_ID_GEMINIS58NO_ME;
        expect(specificResistance(ray)).toBe(80);
        n_A_card[CARD_REGION_ID_ACCESSORY_1] = CARD_ID_CATHERINE_GAEBOLG_SIGNED;
        expect(specificResistance(ray)).toBe(100);
    });

    it.each([[106, ray], [115, comet]] as const)('ペット %i はBaseLv100から %s を軽減する', (pet, skill) => {
        n_A_PassSkill8[0] = pet;
        set_n_A_BaseLV(99);
        expect(specificResistance(skill)).toBe(0);
        set_n_A_BaseLV(100);
        expect(specificResistance(skill)).toBe(50);
        expect(specificResistance(skill === ray ? comet : ray)).toBe(0);
    });

    it('最悪の番犬は通常版とデモニック版の両方を軽減する', () => {
        n_A_card[CARD_REGION_ID_ENCHANT_SHIELD_1] = 4651;
        expect(specificResistance('ヘルジャッジメント')).toBe(50);
        expect(specificResistance('デモニックヘルジャッジメント')).toBe(50);
        expect(specificResistance('ライトニングジャッジメント')).toBe(0);
    });
});

describe('精錬・超越と成立済みセット', () => {
    it.each([
        [3749, CARD_REGION_ID_HEAD_TOP, CARD_ID_ENCHANT_IKYONO_TOKATSUSHA, jack, 100],
        [2428, CARD_REGION_ID_SHOULDER, 2417, 'ソニックブロー', 100],
        [4484, CARD_REGION_ID_SHOULDER, 2417, 'スパイラルピアース', 100],
        [4290, CARD_REGION_ID_HEAD_TOP, CARD_ID_ENCHANT_IKYONO_TOKATSUSHA, jack, 30],
        [4179, CARD_REGION_ID_HEAD_TOP, CARD_ID_ENCHANT_YAKUSAINO_MASHO, comet, 100],
        [4310, CARD_REGION_ID_HEAD_TOP, CARD_ID_ENCHANT_YAKUSAINO_MASHO, comet, 30],
        [2984, CARD_REGION_ID_SHOULDER, 3838, comet, 50],
        [3895, CARD_REGION_ID_SHOULDER, 3838, ray, 50],
        [3928, CARD_REGION_ID_SHOULDER, 3838, psychic, 50],
        [3509, CARD_REGION_ID_SHOES, 3609, ray, 50],
    ] as const)('カード %i とエンチャントのセットを外すと耐性が消える', (card, slot, enchant, skill, rate) => {
        n_A_card[slot] = card;
        n_A_card[CARD_REGION_ID_ENCHANT_HEAD_TOP_1] = enchant;
        CheckAndApplyItemSetEquipping();
        expect(specificResistance(skill)).toBe(rate);
        n_A_card[CARD_REGION_ID_ENCHANT_HEAD_TOP_1] = 0;
        CheckAndApplyItemSetEquipping();
        expect(specificResistance(skill)).toBe(0);
    });

    it.each([
        [ITEM_ID_SHINPOSHANO_ROBE, CARD_ID_GROOM_UNDERNIGHT, 5],
        [ITEM_ID_SHINPOSHANO_ROBE, CARD_ID_FUINSARETA_GROOM_UNDERNIGHT, 2],
        [ITEM_ID_KAKUSE_SHINPOSHANO_ROBE, CARD_ID_GROOM_UNDERNIGHT, 10],
        [ITEM_ID_KAKUSE_SHINPOSHANO_ROBE, CARD_ID_FUINSARETA_GROOM_UNDERNIGHT, 5],
    ])('ローブ %i とグルーム %i は鎧の精錬値ごとに %i%% 加算する', (item, card, rate) => {
        n_A_Equip[EQUIP_REGION_ID_BODY] = item;
        set_n_A_BODY_DEF_PLUS(7);
        CheckAndApplyItemSetEquipping();
        expect(specificResistance(ray)).toBe(0);
        n_A_card[CARD_REGION_ID_BODY] = card;
        CheckAndApplyItemSetEquipping();
        expect(specificResistance(ray)).toBe(7 * rate);
        set_n_A_BODY_DEF_PLUS(10);
        expect(specificResistance(ray)).toBe(10 * rate);
    });

    it.each([
        [5215, EQUIP_REGION_ID_BODY, set_n_A_BODY_DEF_PLUS, set_n_A_BODY_DEF_Transcendence],
        [ITEM_ID_SPUNTA_ARLMATI, EQUIP_REGION_ID_SHIELD, set_n_A_SHIELD_DEF_PLUS, set_n_A_SHIELD_DEF_Transcendence],
        [5366, EQUIP_REGION_ID_SHOES, set_n_A_SHOES_DEF_PLUS, set_n_A_SHOES_DEF_Transcendence],
    ] as const)('装備 %i は超越1以上かつ精錬10だけで有効', (item, slot, refine, transcend) => {
        n_A_Equip[slot] = item;
        refine(10);
        expect(specificResistance(ray)).toBe(0);
        transcend(1);
        expect(specificResistance(ray)).toBe(50);
        refine(9);
        expect(specificResistance(ray)).toBe(0);
        refine(10);
        n_A_Equip[slot] = 0;
        expect(specificResistance(ray)).toBe(0);
    });
});
