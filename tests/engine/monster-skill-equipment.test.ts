import { beforeEach, describe, expect, it } from 'vitest';
import {
    cloudResistance, criticalSlashResistance, hasGoldenThiefBug, tetraResistance, reflectionResistance,
} from '@engine/battle/monster-skill-equipment.js';
import {
    EQUIP_REGION_ID_ARMS, EQUIP_REGION_ID_ARMS_LEFT,
    EQUIP_REGION_ID_BODY, EQUIP_REGION_ID_HEAD_MID, EQUIP_REGION_ID_HEAD_TOP, EQUIP_REGION_ID_HEAD_UNDER,
    EQUIP_REGION_ID_SHIELD, EQUIP_REGION_ID_SHOES, EQUIP_REGION_ID_SHOULDER,
} from '@engine/const/EnumEquipRegionId.js';
import { EQUIP_REGION_ID_COUNT } from '@engine/const/EnumMigItemParamId.js';
import {
    JOB_ID_BIOLO, JOB_ID_GENETIC, JOB_ID_MECHANIC, JOB_ID_MEISTER, JOB_ID_NOVICE,
    JOB_ID_SPIRIT_HANDLER, JOB_ID_SUMMONER,
} from '@engine/const/EnumJobId.js';
import {
    CARD_ID_EFREET, CARD_ID_ENCHANT_ARCANA, CARD_ID_ENCHANT_KIGENNO_O, CARD_ID_ENCHANT_TENCHI_HOKAI,
    CARD_ID_FUINSARETA_EFREET, CARD_ID_FUINSARETA_ORC_HERO, CARD_ID_OGONCHU,
    CARD_ID_ORC_HERO, CARD_ID_OZYO_MARE, CARD_ID_THANATOSNO_KIOKU_FUNNU,
} from '@engine/equip/card.dat.js';
import {
    ITEM_ID_ANSONINO_FUKU, ITEM_ID_ARABIAN_MANT, ITEM_ID_GAMBLER_SEAL, ITEM_ID_KINGYUKYUNO_MAIL,
    ITEM_ID_KUWAETA_HEARTNO_ACE, ITEM_ID_KYOKAIKYUNO_MAIL, ITEM_ID_MAD_HATTER,
} from '@engine/equip/item.dat.js';
import { CheckAndApplyItemSetEquipping } from '@engine/equip/itemset.h.js';
import { PET_ID_OSENSARETA_SAMAYOUMONO } from '@engine/equip/pet.dat.js';
import {
    CARD_REGION_ID_ACCESSORY_1, CARD_REGION_ID_ACCESSORY_2, CARD_REGION_ID_COUNT,
    CARD_REGION_ID_ENCHANT_HEAD_TOP_1, CARD_REGION_ID_HEAD_MID, CARD_REGION_ID_HEAD_TOP,
    CARD_REGION_ID_SHIELD, CARD_REGION_ID_SHOULDER,
} from '@engine/runtime/common.js';
import { set_n_A_BaseLV } from '@engine/runtime/ro4-state.js';
import {
    n_A_Equip, n_A_card, set_n_A_BODY_DEF_PLUS, set_n_A_Equip, set_n_A_HEAD_DEF_PLUS, set_n_A_JOB, set_n_A_card,
    set_n_A_SHIELD_DEF_PLUS, set_n_A_SHIELD_DEF_Transcendence, set_n_A_SHOES_DEF_PLUS, set_n_A_SHOULDER_DEF_PLUS,
    set_n_A_Weapon_ATKplus, set_n_A_Weapon_Transcendence, set_n_A_Weapon2_ATKplus, set_n_A_Weapon2_Transcendence,
} from '@engine/runtime/roro-state.js';
import { n_A_PassSkill8 } from '@engine/skill/skillstate.js';

beforeEach(() => {
    set_n_A_Equip(Array(EQUIP_REGION_ID_COUNT).fill(0));
    set_n_A_card(Array(CARD_REGION_ID_COUNT).fill(0));
    set_n_A_BaseLV(1);
    set_n_A_JOB(JOB_ID_NOVICE);
    set_n_A_BODY_DEF_PLUS(0);
    set_n_A_HEAD_DEF_PLUS(0);
    set_n_A_SHOULDER_DEF_PLUS(0);
    set_n_A_SHOES_DEF_PLUS(0);
    set_n_A_SHIELD_DEF_PLUS(0);
    set_n_A_SHIELD_DEF_Transcendence(0);
    set_n_A_Weapon_ATKplus(0);
    set_n_A_Weapon_Transcendence(0);
    set_n_A_Weapon2_ATKplus(0);
    set_n_A_Weapon2_Transcendence(0);
    n_A_PassSkill8[0] = 0;
});

describe('マックスペインを除く反射耐性', () => {
    it('ロイヤルセージブックの精錬値と兜カード・ペットの条件を反映し、100%で止める', () => {
        n_A_Equip[EQUIP_REGION_ID_ARMS] = 4313;
        set_n_A_Weapon_ATKplus(4);
        expect(reflectionResistance()).toBe(40);
        n_A_card[CARD_REGION_ID_HEAD_MID] = 1936;
        n_A_PassSkill8[0] = 81;
        set_n_A_BaseLV(99);
        expect(reflectionResistance()).toBe(90);
        set_n_A_BaseLV(100);
        expect(reflectionResistance()).toBe(100);
        n_A_card[CARD_REGION_ID_HEAD_TOP] = 4026;
        expect(reflectionResistance()).toBe(100);
    });

    it('二刀・増幅された怨望のセットは該当武器の精錬値だけを使う', () => {
        n_A_Equip[EQUIP_REGION_ID_ARMS] = 1;
        set_n_A_Weapon_ATKplus(8);
        n_A_Equip[EQUIP_REGION_ID_ARMS_LEFT] = 4307;
        set_n_A_Weapon2_ATKplus(3);
        expect(reflectionResistance()).toBe(30);
        n_A_Equip[EQUIP_REGION_ID_ARMS_LEFT] = 3707;
        expect(reflectionResistance()).toBe(0);
        n_A_card.push(2659);
        expect(reflectionResistance()).toBe(30);
    });
});

describe('クリティカルスラッシュ専用耐性', () => {
    it('マッドハッターの基本値と精錬ボーナスを合計する', () => {
        expect(criticalSlashResistance([])).toBe(0);
        n_A_Equip[EQUIP_REGION_ID_HEAD_TOP] = ITEM_ID_MAD_HATTER;
        for (const [refine, rate] of [[0, 20], [4, 20], [5, 50], [6, 50], [7, 100]]) {
            set_n_A_HEAD_DEF_PLUS(refine);
            expect(criticalSlashResistance([])).toBe(rate);
        }
    });

    it('アンソニの服は精錬値9から有効', () => {
        n_A_Equip[EQUIP_REGION_ID_BODY] = ITEM_ID_ANSONINO_FUKU;
        set_n_A_BODY_DEF_PLUS(8);
        expect(criticalSlashResistance([])).toBe(0);
        set_n_A_BODY_DEF_PLUS(9);
        expect(criticalSlashResistance([])).toBe(100);
    });

    it.each([
        [ITEM_ID_KYOKAIKYUNO_MAIL, JOB_ID_MECHANIC, JOB_ID_MEISTER, JOB_ID_GENETIC],
        [ITEM_ID_KINGYUKYUNO_MAIL, JOB_ID_GENETIC, JOB_ID_BIOLO, JOB_ID_MECHANIC],
    ])('鎧ID %i は精錬値8以上かつ対象職と上位職だけ有効', (armor, third, fourth, other) => {
        n_A_Equip[EQUIP_REGION_ID_BODY] = armor;
        set_n_A_JOB(third);
        set_n_A_BODY_DEF_PLUS(7);
        expect(criticalSlashResistance([])).toBe(0);
        set_n_A_BODY_DEF_PLUS(8);
        expect(criticalSlashResistance([])).toBe(100);
        set_n_A_JOB(fourth);
        expect(criticalSlashResistance([])).toBe(100);
        set_n_A_JOB(other);
        expect(criticalSlashResistance([])).toBe(0);
    });

    it('ギャンブラーシールとくわえたハートのエースは両方装備時だけ有効', () => {
        n_A_Equip[EQUIP_REGION_ID_HEAD_MID] = ITEM_ID_GAMBLER_SEAL;
        n_A_Equip[EQUIP_REGION_ID_HEAD_UNDER] = ITEM_ID_KUWAETA_HEARTNO_ACE;
        CheckAndApplyItemSetEquipping();
        expect(criticalSlashResistance([])).toBe(100);
        n_A_Equip[EQUIP_REGION_ID_HEAD_MID] = 0;
        CheckAndApplyItemSetEquipping();
        expect(criticalSlashResistance([])).toBe(0);
    });

    it('アラビアンマントとイフリートカードのセットは封印版と通常版で値が異なる', () => {
        n_A_Equip[EQUIP_REGION_ID_SHOULDER] = ITEM_ID_ARABIAN_MANT;
        n_A_card[CARD_REGION_ID_ACCESSORY_1] = CARD_ID_FUINSARETA_EFREET;
        CheckAndApplyItemSetEquipping();
        expect(criticalSlashResistance([])).toBe(30);
        n_A_card[CARD_REGION_ID_ACCESSORY_1] = CARD_ID_EFREET;
        CheckAndApplyItemSetEquipping();
        expect(criticalSlashResistance([])).toBe(100);
    });

    it.each([
        [CARD_ID_ORC_HERO, CARD_REGION_ID_HEAD_TOP, CARD_ID_ENCHANT_KIGENNO_O, 100],
        [CARD_ID_FUINSARETA_ORC_HERO, CARD_REGION_ID_HEAD_TOP, CARD_ID_ENCHANT_KIGENNO_O, 30],
        [CARD_ID_THANATOSNO_KIOKU_FUNNU, CARD_REGION_ID_SHOULDER, CARD_ID_ENCHANT_TENCHI_HOKAI, 100],
    ])('カードID %i は対応エンチャントと同時に装着した場合だけ有効', (card, slot, enchant, rate) => {
        n_A_card[slot] = card;
        CheckAndApplyItemSetEquipping();
        expect(criticalSlashResistance([])).toBe(0);
        n_A_card[CARD_REGION_ID_ENCHANT_HEAD_TOP_1] = enchant;
        CheckAndApplyItemSetEquipping();
        expect(criticalSlashResistance([])).toBe(rate);
    });

    it('サイン入りコトネスは両アクセサリーを数え、ペットはBaseLv100から加算し100%で止める', () => {
        n_A_card[CARD_REGION_ID_ACCESSORY_1] = 3431; // サインなし
        n_A_PassSkill8[0] = PET_ID_OSENSARETA_SAMAYOUMONO;
        set_n_A_BaseLV(99);
        expect(criticalSlashResistance([])).toBe(0);
        n_A_card[CARD_REGION_ID_ACCESSORY_2] = 3425;
        expect(criticalSlashResistance([])).toBe(50);
        n_A_card[CARD_REGION_ID_ACCESSORY_1] = 3425;
        expect(criticalSlashResistance([])).toBe(100);
        set_n_A_BaseLV(100);
        expect(criticalSlashResistance([])).toBe(100);
        n_A_card[CARD_REGION_ID_ACCESSORY_1] = n_A_card[CARD_REGION_ID_ACCESSORY_2] = 0;
        expect(criticalSlashResistance([])).toBe(50);
    });
});

describe('テトラボルテックス専用耐性', () => {
    it('傲慢なタナトスは兜のカード欄で有効', () => {
        n_A_card[CARD_REGION_ID_SHIELD] = 4471;
        expect(tetraResistance([])).toBe(0);
        n_A_card[CARD_REGION_ID_HEAD_MID] = 4471;
        expect(tetraResistance([])).toBe(100);
        expect(cloudResistance([])).toBe(0);
    });

    it('王女メアとアルカナのセットで100%軽減する', () => {
        n_A_card[CARD_REGION_ID_SHOULDER] = CARD_ID_OZYO_MARE;
        CheckAndApplyItemSetEquipping();
        expect(tetraResistance([])).toBe(0);
        n_A_card[CARD_REGION_ID_ENCHANT_HEAD_TOP_1] = CARD_ID_ENCHANT_ARCANA;
        CheckAndApplyItemSetEquipping();
        expect(tetraResistance([])).toBe(100);
    });

    it('ニクス・グラーティアは+10で25%軽減し、呪殺のヒメルメズはBaseLv100から加算する', () => {
        n_A_Equip[EQUIP_REGION_ID_SHOULDER] = 5794;
        set_n_A_JOB(JOB_ID_MEISTER);
        set_n_A_SHOULDER_DEF_PLUS(9);
        expect(tetraResistance([])).toBe(0);
        set_n_A_SHOULDER_DEF_PLUS(10);
        n_A_PassSkill8[0] = 113;
        set_n_A_BaseLV(99);
        expect(tetraResistance([])).toBe(25);
        set_n_A_BaseLV(100);
        expect(tetraResistance([])).toBe(75);
        expect(cloudResistance([])).toBe(0);
        n_A_card[CARD_REGION_ID_HEAD_TOP] = 4471;
        expect(tetraResistance([])).toBe(100);
    });

    it.each([JOB_ID_SUMMONER, JOB_ID_SPIRIT_HANDLER])('職ID %i はニクス装備時の被ダメージ増加を合算してから上限を適用', job => {
        set_n_A_JOB(job);
        expect(tetraResistance([])).toBe(0);
        n_A_Equip[EQUIP_REGION_ID_SHOULDER] = 5794;
        set_n_A_SHOULDER_DEF_PLUS(9);
        expect(tetraResistance([])).toBe(-25);
        n_A_card[CARD_REGION_ID_HEAD_TOP] = 4471;
        expect(tetraResistance([])).toBe(75);
        set_n_A_SHOULDER_DEF_PLUS(10);
        expect(tetraResistance([])).toBe(100);
        n_A_card[CARD_REGION_ID_HEAD_TOP] = 0;
        expect(tetraResistance([])).toBe(0);
    });
});

describe('Mクラウドキル専用耐性', () => {
    it('グラトニーは封印版と通常版を区別し、ヴェルゼブブはBaseLv100から加算する', () => {
        n_A_PassSkill8[0] = 112;
        set_n_A_BaseLV(99);
        expect(cloudResistance([])).toBe(0);
        n_A_card[CARD_REGION_ID_HEAD_TOP] = 4300;
        expect(cloudResistance([])).toBe(15);
        n_A_card[CARD_REGION_ID_HEAD_MID] = 4181;
        expect(cloudResistance([])).toBe(65);
        set_n_A_BaseLV(100);
        expect(cloudResistance([])).toBe(100);
        n_A_card[CARD_REGION_ID_HEAD_MID] = 0;
        expect(cloudResistance([])).toBe(65);
        expect(tetraResistance([])).toBe(0);
    });

    it('究極のラスガンドと禁断の構築のセットで50%軽減する', () => {
        n_A_card[CARD_REGION_ID_SHOULDER] = 3224;
        CheckAndApplyItemSetEquipping();
        expect(cloudResistance([])).toBe(0);
        n_A_card[CARD_REGION_ID_ENCHANT_HEAD_TOP_1] = 4564;
        CheckAndApplyItemSetEquipping();
        expect(cloudResistance([])).toBe(50);
    });

    it('ディメンションクリミナルアークとレイディアントアビスグリーブは各部位が+10で有効', () => {
        n_A_Equip[EQUIP_REGION_ID_SHOULDER] = 5792;
        n_A_Equip[EQUIP_REGION_ID_SHOES] = 5910;
        set_n_A_SHOULDER_DEF_PLUS(9);
        set_n_A_SHOES_DEF_PLUS(9);
        expect(cloudResistance([])).toBe(0);
        set_n_A_SHOULDER_DEF_PLUS(10);
        expect(cloudResistance([])).toBe(50);
        set_n_A_SHOES_DEF_PLUS(10);
        expect(cloudResistance([])).toBe(100);
    });

    it('カースドプリンスガードは超越1以上かつ+10で有効', () => {
        n_A_Equip[EQUIP_REGION_ID_SHIELD] = 5365;
        set_n_A_SHIELD_DEF_PLUS(10);
        expect(cloudResistance([])).toBe(0);
        set_n_A_SHIELD_DEF_Transcendence(1);
        expect(cloudResistance([])).toBe(50);
        set_n_A_SHIELD_DEF_PLUS(9);
        expect(cloudResistance([])).toBe(0);
    });

    it('ディムグレイシア武器の超越2以上かつ+10を左右別々に判定する', () => {
        n_A_Equip[EQUIP_REGION_ID_ARMS] = 5310;
        n_A_Equip[EQUIP_REGION_ID_ARMS_LEFT] = 5310;
        set_n_A_Weapon_ATKplus(10);
        set_n_A_Weapon_Transcendence(1);
        set_n_A_Weapon2_ATKplus(9);
        set_n_A_Weapon2_Transcendence(2);
        expect(cloudResistance([])).toBe(0);
        set_n_A_Weapon2_ATKplus(10);
        expect(cloudResistance([])).toBe(50);
        set_n_A_Weapon_Transcendence(2);
        expect(cloudResistance([])).toBe(100);
        n_A_Equip[EQUIP_REGION_ID_ARMS_LEFT] = 0;
        for (const [id, rate] of [[5295, 0], [5296, 50], [5320, 50], [5321, 0]]) {
            n_A_Equip[EQUIP_REGION_ID_ARMS] = id;
            expect(cloudResistance([])).toBe(rate);
        }
    });
});

it('黄金蟲は盾のカード欄だけを見て、強欲な時計師ブルケとは区別する', () => {
    n_A_card[CARD_REGION_ID_HEAD_TOP] = CARD_ID_OGONCHU;
    expect(hasGoldenThiefBug([])).toBe(false);
    n_A_card[CARD_REGION_ID_SHIELD] = CARD_ID_OGONCHU;
    expect(hasGoldenThiefBug([])).toBe(true);
    expect(criticalSlashResistance([])).toBe(0);
    n_A_card[CARD_REGION_ID_SHIELD] = 4584;
    expect(hasGoldenThiefBug([])).toBe(false);
    expect(criticalSlashResistance([])).toBe(100);
});
