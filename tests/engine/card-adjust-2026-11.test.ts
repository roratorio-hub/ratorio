import { describe, it, expect } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { n_tok, set_n_A_ActiveSkill } from '@engine/runtime/ro4-state.js';
import { GetPhysicalSkillDamageRatioChange } from '@engine/battle/skill-ratio-physical.js';
import { CARD_ID_KORYU_ZIRANT, CARD_ID_PRIDE_RUNAWAY_THANATOS, CARD_ID_SHOGUN_DAEHYON } from '@engine/equip/card.dat.js';
import {
    CARD_REGION_ID_ACCESSORY_1, CARD_REGION_ID_ACCESSORY_2, CARD_REGION_ID_ARMS_RIGHT_1, CARD_REGION_ID_BODY,
    CARD_REGION_ID_COUNT, CARD_REGION_ID_ENCHANT_ACCESSORY_2_1, CARD_REGION_ID_ENCHANT_SHOULDER_1,
} from '@engine/runtime/common.js';
import { EQUIP_REGION_ID_ACCESSORY_1, EQUIP_REGION_ID_ACCESSORY_2, EQUIP_REGION_ID_SHOULDER } from '@engine/const/EnumEquipRegionId.js';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { CardObjNew } from '@engine/equip/card.dat.js';
import { ITEM_KIND_KNIFE, ITEM_KIND_SWORD } from '@engine/const/EnumItemKind.js';
import {
    ITEM_SP_ATK_PLUS, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_PSYCO, ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_VANITY,
    ITEM_SP_MATK_PLUS_TYPE_NOT_WEAPON, ITEM_SP_MAXHP_UP, ITEM_SP_MAXSP_UP, ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_PSYCO,
    ITEM_SP_RESIST_ELM_VANITY,
    ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_VANITY,
} from '@engine/const/EnumItemSpId.js';
import * as S from '@engine/skill/skill.dat.js';

// 2026-11-24 のパッチで、コード側（chara.js / stallcalc-*.js / skill-ratio-physical.js）に実装されていたカード効果が変わった分と、
// データ側のセット効果の撤去・無効化を固定する。

const BASE_LV = 250;

function buildModel(opts: { weapon?: number; cards?: Record<number, number>; equip?: Record<number, number> } = {}): any {
    const model: any = createEmptyModel();
    model.status.jobId = 0;
    model.status.baseLv = BASE_LV;
    model.status.jobLv = 50;
    for (const k of ['str', 'agi', 'vit', 'dex', 'int', 'luk']) model.status[k] = 50;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    model.weapon.type = opts.weapon ?? ITEM_KIND_KNIFE;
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
    for (const [region, cardId] of Object.entries(opts.cards ?? {})) model.card[Number(region)] = cardId;
    for (const [region, itemId] of Object.entries(opts.equip ?? {})) model.equip[Number(region)] = itemId;
    return model;
}

const tok = (id: number) => (n_tok as number[])[id];

/** 同じ入力の計算を繰り返さない（1回が数百msかかるため） */
const memo = new Map<string, any>();
function memoized<T>(key: unknown, compute: () => T): T {
    const k = JSON.stringify(key);
    if (!memo.has(k)) memo.set(k, compute());
    return memo.get(k);
}

function stat(opts: Parameters<typeof buildModel>[0]) {
    return memoized(['stat', opts], () => {
        calcCoreFromModel(buildModel(opts));
        return {
            atkPlus: tok(ITEM_SP_ATK_PLUS), matkPlus: tok(ITEM_SP_MATK_PLUS_TYPE_NOT_WEAPON),
            physPsyco: tok(ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_PSYCO), physVanity: tok(ITEM_SP_PHYSICAL_DAMAGE_UP_MONSTER_ELM_VANITY),
            magPsyco: tok(ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_PSYCO), magVanity: tok(ITEM_SP_MAGICAL_DAMAGE_UP_MONSTER_ELM_VANITY),
            maxHp: tok(ITEM_SP_MAXHP_UP), maxSp: tok(ITEM_SP_MAXSP_UP), resistVanity: tok(ITEM_SP_RESIST_ELM_VANITY),
        };
    });
}

describe('将軍デヒョンカード: Atk+100・Matk+100（武器種を問わない）', () => {
    const none = stat({ weapon: ITEM_KIND_KNIFE });

    it('短剣など剣以外の武器でも Atk+100・Matk+100 が付く', () => {
        const withCard = stat({ weapon: ITEM_KIND_KNIFE, cards: { [CARD_REGION_ID_ARMS_RIGHT_1]: CARD_ID_SHOGUN_DAEHYON } });
        expect(withCard.atkPlus - none.atkPlus).toBe(100);
        expect(withCard.matkPlus - none.matkPlus).toBe(100);
    });

    it('剣でも二重に付かない（Atk+100・Matk+100のまま）', () => {
        const sword = stat({ weapon: ITEM_KIND_SWORD });
        const withCard = stat({ weapon: ITEM_KIND_SWORD, cards: { [CARD_REGION_ID_ARMS_RIGHT_1]: CARD_ID_SHOGUN_DAEHYON } });
        expect(withCard.atkPlus - sword.atkPlus).toBe(100);
        expect(withCard.matkPlus - sword.matkPlus).toBe(100);
    });
});

describe('古龍ジラントカード: アクセサリー(1)/(2)のドラゴンブレスはBaseLv1毎+1%', () => {
    function ratio(skillId: number, cards: Record<number, number>) {
        return memoized(['ratio', skillId, cards], () => {
            const { charaData, specData, mobData } = calcCoreFromModel(buildModel({ cards })) as any;
            set_n_A_ActiveSkill(skillId);
            return GetPhysicalSkillDamageRatioChange({ dmgAmpRate: 0 } as any, charaData, specData, mobData) as number;
        });
    }

    it('アクセサリー(1)のカードは、ウォータードラゴンブレスをBaseLv分（%）強化する', () => {
        const base = ratio(S.SKILL_ID_WATER_DRAGON_BREATH, {});
        const withCard = ratio(S.SKILL_ID_WATER_DRAGON_BREATH, { [CARD_REGION_ID_ACCESSORY_1]: CARD_ID_KORYU_ZIRANT });
        expect(withCard - base).toBe(BASE_LV);
        expect(ratio(S.SKILL_ID_FIRE_DRAGON_BREATH, { [CARD_REGION_ID_ACCESSORY_1]: CARD_ID_KORYU_ZIRANT })
            - ratio(S.SKILL_ID_FIRE_DRAGON_BREATH, {})).toBe(0);
    });

    it('アクセサリー(2)のカードは、ファイアードラゴンブレスをBaseLv分（%）強化する', () => {
        const base = ratio(S.SKILL_ID_FIRE_DRAGON_BREATH, {});
        const withCard = ratio(S.SKILL_ID_FIRE_DRAGON_BREATH, { [CARD_REGION_ID_ACCESSORY_2]: CARD_ID_KORYU_ZIRANT });
        expect(withCard - base).toBe(BASE_LV);
        expect(ratio(S.SKILL_ID_WATER_DRAGON_BREATH, { [CARD_REGION_ID_ACCESSORY_2]: CARD_ID_KORYU_ZIRANT })
            - ratio(S.SKILL_ID_WATER_DRAGON_BREATH, {})).toBe(0);
    });
});

describe('傲慢な暴走したタナトスカード: 念・無属性モンスターへのダメージ（物理・魔法）', () => {
    it('純粋なStr・Int・Dexの合計10毎に、念属性と無属性の両方へ+3%（物理・魔法とも）', () => {
        const none = stat({});
        const withCard = stat({ cards: { [CARD_REGION_ID_BODY]: CARD_ID_PRIDE_RUNAWAY_THANATOS } });
        const expected = 3 * Math.floor((50 + 50 + 50) / 10);
        expect(withCard.physPsyco - none.physPsyco).toBe(expected);
        expect(withCard.physVanity - none.physVanity).toBe(expected);
        expect(withCard.magPsyco - none.magPsyco).toBe(expected);
        expect(withCard.magVanity - none.magVanity).toBe(expected);
    });
});

const itemId = (name: string) => (ItemObjNew as any[]).findIndex((r) => r && r[8] === name && r[1] !== 100);
const cardId = (name: string) => (CardObjNew as any[]).findIndex((r) => r && r[2] === name && r[1] !== 100);

describe('オーバードライブランページ: 限界突破とのセット効果が本体の効果になった', () => {
    const RAMPAGE = itemId('オーバードライブランページ');
    const stat2 = (withEnchant: boolean) => {
        const r = stat({
            equip: { [EQUIP_REGION_ID_ACCESSORY_2]: RAMPAGE },
            cards: withEnchant ? { [CARD_REGION_ID_ENCHANT_ACCESSORY_2_1]: cardId('限界突破') } : {},
        });
        return { hp: r.maxHp, sp: r.maxSp };
    };
    const none = (() => { const r = stat({}); return { hp: r.maxHp, sp: r.maxSp }; })();

    it('単体で装備しただけで MaxHP+15%・MaxSP+15%', () => {
        const alone = stat2(false);
        expect(alone.hp - none.hp).toBe(15);
        expect(alone.sp - none.sp).toBe(15);
    });

    it('限界突破と一緒に装備しても、MaxHP/SPは二重に増えない', () => {
        const both = stat2(true);
        expect(both.hp - none.hp).toBe(15);
        expect(both.sp - none.sp).toBe(15);
    });
});

describe('禁断の構築 × (Sユンケア/侵食されたタン) は、英雄マント・サバイバルマントを装備すると発動しない', () => {
    // どちらのセット効果にも「無属性攻撃で受けるダメージ-30%」が含まれる（ITEM_SP_RESIST_ELM_VANITY）
    const vanityResist = (cards: Record<number, number>, equip: Record<number, number> = {}) =>
        stat({ cards, equip }).resistVanity;
    const KINDAN = cardId('禁断の構築');
    const sets = (partner: string) => ({
        [CARD_REGION_ID_BODY]: cardId(partner),
        [CARD_REGION_ID_ENCHANT_SHOULDER_1]: KINDAN,
    });
    const none = vanityResist({});

    it.each(['Sユンケア', '侵食されたタン'])('%s と禁断の構築を一緒に装備すると、無属性耐性+30%が付く', (partner) => {
        expect(vanityResist(sets(partner)) - none).toBe(30);
    });

    it.each([
        ['Sユンケア', '英雄マント'], ['Sユンケア', 'サバイバルマント'],
        ['侵食されたタン', '英雄マント'], ['侵食されたタン', 'サバイバルマント'],
    ])('%s×禁断の構築は、%s を装備するとセット効果が止まる', (partner, cape) => {
        const capeOnly = vanityResist({}, { [EQUIP_REGION_ID_SHOULDER]: itemId(cape) });
        const withCape = vanityResist(sets(partner), { [EQUIP_REGION_ID_SHOULDER]: itemId(cape) });
        expect(withCape - capeOnly).toBe(0);
    });

    it('マントを装備しても、禁断の構築と組まないカードには影響しない', () => {
        const cape = { [EQUIP_REGION_ID_SHOULDER]: itemId('英雄マント') };
        const only = { [CARD_REGION_ID_BODY]: cardId('Sユンケア') };
        expect(vanityResist(only, cape)).toBe(vanityResist({}, cape));
    });
});

describe('深層の古王グローザ × 覚醒深淵の王の指輪 は、悠遠なる天上の都も一緒だとセット効果が発動しない', () => {
    const RING = itemId('覚醒深淵の王の指輪');
    const DEEP = cardId('深層の古王グローザ');
    const YUEN = cardId('悠遠なる天上の都');
    const atk = (withRing: boolean, withYuen: boolean) => stat({
        equip: withRing ? { [EQUIP_REGION_ID_ACCESSORY_1]: RING } : {},
        cards: { [CARD_REGION_ID_BODY]: DEEP, ...(withYuen ? { [CARD_REGION_ID_ENCHANT_SHOULDER_1]: YUEN } : {}) },
    }).atkPlus;

    it('指輪とのセット効果（BaseLv毎にAtk+1）は、悠遠なる天上の都を足すと止まる', () => {
        const setEffect = (atk(true, false) - atk(false, false)) - (atk(true, true) - atk(false, true));
        expect(setEffect).toBe(BASE_LV);
    });
});
