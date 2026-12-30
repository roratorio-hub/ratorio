import { describe, it, expect, beforeAll, vi } from 'vitest';
import { calcFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { g_constDataManager } from '@engine/runtime/global.js';
import { CONST_DATA_KIND_JOB } from '@engine/const/EnumConstDataKind.js';
import { CCharaConfIchizi } from '@engine/chara/CCharaConfIchizi.js';
import { CCharaConfNizi } from '@engine/chara/CCharaConfNizi.js';
import { CCharaConfSanzi } from '@engine/chara/CCharaConfSanzi.js';
import { CCharaConfYozi } from '@engine/chara/CCharaConfYozi.js';
import { CCharaConfDebuff } from '@engine/chara/CCharaConfDebuff.js';
import { CMonsterMapAreaComponentManager } from '@engine/monster/CMonsterMapAreaComponentManager.js';
import { MonsterObjNew } from '@engine/monster/monster.dat.js';
import * as I from '@engine/const/EnumMonsterDataIndex.js';
import { MONSTER_ELM_VANITY_1 } from '@engine/const/EnumMonsterElement.js';
import { RACE_ID_SOLID } from '@engine/const/EnumRaceId.js';
import { SIZE_ID_SMALL } from '@engine/const/EnumSizeId.js';
import { ITEM_KIND_WHIP } from '@engine/const/EnumItemKind.js';
import { EQUIP_REGION_ID_ARMS } from '@engine/const/EnumEquipRegionId.js';
import { MIG_JOB_ID_TROUVERE } from '@engine/data/mig.job.dat.js';
import { MIG_PARAM_ID_SPL } from '@engine/const/EnumMigItemParamId.js';
import { setN_Skill1SW } from '@engine/ui/BuffJobSpecificSelf.js';
import * as S from '@engine/skill/skill.dat.js';

// 分割ヒットの魔法は、分割数の倍数へ切り捨てたダメージになる。
// 期待値は SIA さんの実測（https://siarodiary.blog.fc2.com/blog-entry-978.html）のリズミカルウェーブ（2分割）。
// キャラクターは記事のスクリーンショットの構成（BaseLv202 / JobLv31、ワイヤー + エルフの矢）。
// 敵は「[無形][無1][小]」で MDEF 無視 100%。

const ITEM_ID_WIRE = 137;
const ARROW_ID_ELF = 6;
const SANDBAG_ID = 1886;

beforeAll(() => {
    setN_Skill1SW(true);
    for (const Conf of [CCharaConfIchizi, CCharaConfNizi, CCharaConfSanzi, CCharaConfYozi, CCharaConfDebuff]) {
        new (Conf as any)(Array(100).fill(0));
    }
    const mob: any = (MonsterObjNew as any)[SANDBAG_ID];
    mob[I.MONSTER_DATA_INDEX_RACE] = RACE_ID_SOLID;
    mob[I.MONSTER_DATA_INDEX_ELEMENT] = MONSTER_ELM_VANITY_1;
    mob[I.MONSTER_DATA_INDEX_SIZE] = SIZE_ID_SMALL;
    for (const i of [I.MONSTER_DATA_INDEX_DEF_DIV, I.MONSTER_DATA_INDEX_MDEF_DIV, I.MONSTER_DATA_INDEX_VIT, I.MONSTER_DATA_INDEX_INT]) {
        mob[i] = 0;
    }
    vi.spyOn(CMonsterMapAreaComponentManager as any, 'GetMonsterId').mockReturnValue(SANDBAG_ID);
});

// ステージマナー Lv1・Spl 15
function damage(skillId: number, skillLv: number, mysticSymphony: number): number[] {
    const job: any = (g_constDataManager as any).GetDataObject(CONST_DATA_KIND_JOB, MIG_JOB_ID_TROUVERE);
    const passive: number[] = job.GetPassiveSkillIdArray();
    const model: any = createEmptyModel();
    Object.assign(model.status, { jobId: MIG_JOB_ID_TROUVERE, baseLv: 202, jobLv: 31, str: 70, agi: 120, vit: 90, int: 100, dex: 120, luk: 1, speedPot: 0 });
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    Object.assign(model.weapon, { type: ITEM_KIND_WHIP, zokusei: 0, atkPlus: 0, transcendence: 0, weapon2Type: 0, weapon2AtkPlus: 0, weapon2Transcendence: 0 });
    model.equip[EQUIP_REGION_ID_ARMS] = ITEM_ID_WIRE;
    model.arrow = ARROW_ID_ELF;
    model.pureStatus[MIG_PARAM_ID_SPL] = 12;
    Object.assign(model.attackMethod, { skillId, sourceType: 0, skillLv, optionValueArray: [mysticSymphony] });
    model.passiveSkill = new Array(passive.length).fill(0);
    model.passiveSkill[passive.indexOf(S.SKILL_ID_FUKURONO_ME)] = 10;
    model.passiveSkill[passive.indexOf(S.SKILL_ID_STAGE_MANNER)] = 1;
    const result: any = calcFromModel(model);
    const entry = result.activeResultArray[0] ?? result.passiveResultArray[0];
    return entry.dmgUnitArray[0];
}

describe('分割ヒットの魔法ダメージ', () => {
    it('土台: コールドボルト Lv1 が実測の 291 になる', () => {
        expect(damage(S.SKILL_ID_COLD_BOLT, 1, 0)[0]).toBe(291);
    });

    it.each([
        [1, 0, 29916],
        [2, 0, 35794],
        [1, 1, 38998],
    ])('リズミカルウェーブ Lv%i（ミスティックシンフォニー %i）は %i', (lv, mystic, expected) => {
        expect(damage(S.SKILL_ID_RHYTHMICAL_WAVE, lv, mystic)).toEqual([expected, expected, expected]);
    });
});
