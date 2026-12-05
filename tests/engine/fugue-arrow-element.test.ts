import { describe, it, expect } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { n_A_Weapon_zokusei } from '@engine/runtime/ro4-state.js';
import { CARD_REGION_ID_COUNT } from '@engine/runtime/common.js';
import { ITEM_KIND_MUSICAL, ITEM_KIND_WHIP } from '@engine/const/EnumItemKind.js';
import { ELM_ID_FIRE, ELM_ID_VANITY, ELM_ID_WATER } from '@engine/const/EnumElmId.js';
import { ARROW_ID_HONOONO_YA, ARROW_ID_NONE, ARROW_ID_SUISHONO_YA } from '@engine/equip/arrow.dat.js';
import { MIG_JOB_ID_TROUBADOUR } from '@engine/data/mig.job.dat.js';
import * as S from '@engine/skill/skill.dat.js';

// 楽器・鞭は通常攻撃には矢の属性が乗らないが、一部の演奏スキルには乗る。

function attackElement(opts: { skillId: number; weaponType: number; arrow: number; endow?: number }): number {
    const model: any = createEmptyModel();
    model.status.jobId = MIG_JOB_ID_TROUBADOUR;
    model.status.baseLv = 250;
    model.status.jobLv = 50;
    for (const k of ['str', 'agi', 'vit', 'dex', 'int', 'luk']) model.status[k] = 50;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    model.weapon.type = opts.weaponType;
    model.weapon.zokusei = opts.endow ?? ELM_ID_VANITY;
    model.weapon.atkPlus = 0;
    model.weapon.transcendence = 0;
    model.weapon.weapon2Type = 0;
    model.weapon.weapon2AtkPlus = 0;
    model.weapon.weapon2Transcendence = 0;
    model.arrow = opts.arrow;
    model.attackMethod.skillId = opts.skillId;
    model.attackMethod.sourceType = 0;
    model.attackMethod.skillLv = 5;
    model.attackMethod.optionValueArray = [0];
    model.card = new Array(CARD_REGION_ID_COUNT).fill(0);
    calcCoreFromModel(model);
    return n_A_Weapon_zokusei;
}

describe('フーガデフレーシュの攻撃属性', () => {
    const fugue = S.SKILL_ID_FUGUE_DES_FLECHES;

    it.each([
        ['楽器', '炎の矢', ITEM_KIND_MUSICAL, ARROW_ID_HONOONO_YA, ELM_ID_FIRE],
        ['鞭', '水晶の矢', ITEM_KIND_WHIP, ARROW_ID_SUISHONO_YA, ELM_ID_WATER],
    ])('%sでは%sの属性になる', (_w, _a, weaponType, arrow, element) => {
        expect(attackElement({ skillId: fugue, weaponType, arrow })).toBe(element);
    });

    it('矢が無ければ無属性', () => {
        expect(attackElement({ skillId: fugue, weaponType: ITEM_KIND_MUSICAL, arrow: ARROW_ID_NONE })).toBe(ELM_ID_VANITY);
    });

    it('属性付与があれば矢より優先される', () => {
        const element = attackElement({
            skillId: fugue, weaponType: ITEM_KIND_MUSICAL, arrow: ARROW_ID_HONOONO_YA, endow: ELM_ID_WATER,
        });
        expect(element).toBe(ELM_ID_WATER);
    });

    it('楽器の通常攻撃には矢の属性が乗らない', () => {
        const element = attackElement({
            skillId: S.SKILL_ID_TUZYO_KOGEKI, weaponType: ITEM_KIND_MUSICAL, arrow: ARROW_ID_HONOONO_YA,
        });
        expect(element).toBe(ELM_ID_VANITY);
    });
});
