import { describe, it, expect, beforeAll } from 'vitest';
import { calcCoreFromModel, calcFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { g_constDataManager, g_skillManager } from '@engine/runtime/global.js';
import { set_n_A_ActiveSkill } from '@engine/runtime/ro4-state.js';
import { CARD_REGION_ID_ENCHANT_SHOULDER_1 } from '@engine/runtime/common.js';
import { GetPhysicalSkillDamageRatioChange } from '@engine/battle/skill-ratio-physical.js';
import { GetMagicalSkillDamageRatioChange } from '@engine/battle/skill-ratio-magical.js';
import { CSkillData } from '@engine/skill/CSkillData.js';
import * as AS from '@engine/skill/calcautospell.js';
import { setN_Skill1SW } from '@engine/ui/BuffJobSpecificSelf.js';
import { CONST_DATA_KIND_JOB } from '@engine/const/EnumConstDataKind.js';
import { ApplySpecModify, GetPAtk, GetSMatk } from '@engine/chara/hmjob.js';
import {
    ITEM_SP_CRITICAL_DAMAGE_UP, ITEM_SP_HIT_PLUS, ITEM_SP_DAMAGE_UP_EXCLUDING_CRITICAL,
    ITEM_SP_LONGRANGE_DAMAGE_UP, ITEM_SP_SHORTRANGE_DAMAGE_UP,
} from '@engine/const/EnumItemSpId.js';
import { MIG_JOB_ID_ELEMENTAL_MASTER, MIG_JOB_ID_IMPERIAL_GUARD, MIG_JOB_ID_SHADOW_CROSS, MIG_JOB_ID_SHINKIROU, MIG_JOB_ID_SHIRANUI, MIG_JOB_ID_SPIRIT_HANDLER } from '@engine/data/mig.job.dat.js';
import { CCharaConfIchizi } from '@engine/chara/CCharaConfIchizi.js';
import { CCharaConfNizi } from '@engine/chara/CCharaConfNizi.js';
import { CCharaConfSanzi } from '@engine/chara/CCharaConfSanzi.js';
import { CCharaConfYozi } from '@engine/chara/CCharaConfYozi.js';
import { CCharaConfDebuff } from '@engine/chara/CCharaConfDebuff.js';
import * as S from '@engine/skill/skill.dat.js';
import { ITEM_ID_NOEQUIP_SHIELD } from '@engine/equip/item.dat.js';
import { EQUIP_REGION_ID_SHIELD } from '@engine/const/EnumEquipRegionId.js';

// 自己支援スキル（ベナムイグニッション・影満ち）が計算の中間値（HIT・特性値）へ与える効果を固定する。
// 職固有自己支援欄の Lv は model.passiveSkill[配列上の位置] で渡す。

const passiveIdx = (jobId: number, skillId: number): number =>
    (g_constDataManager as any).GetDataObject(CONST_DATA_KIND_JOB, jobId).GetPassiveSkillIdArray().indexOf(skillId);

function buildModel(jobId: number, skillId: number, lv: number): any {
    const model: any = createEmptyModel();
    model.status.jobId = jobId;
    model.status.baseLv = 250;
    model.status.jobLv = 50;
    for (const k of ['str', 'agi', 'vit', 'dex', 'int', 'luk']) model.status[k] = 50;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    model.weapon.type = 0;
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
    const len = (g_constDataManager as any).GetDataObject(CONST_DATA_KIND_JOB, jobId).GetPassiveSkillIdArray().length;
    model.passiveSkill = new Array(len).fill(0);
    const idx = passiveIdx(jobId, skillId);
    expect(idx, '職固有自己支援の配列に含まれていること').toBeGreaterThanOrEqual(0);
    model.passiveSkill[idx] = lv;
    return model;
}

// 通常攻撃トリガーの追撃が発動するべき攻撃方法 [表示名, スキルID, オプション値]
// （スペルフィストのオプションは [使用ボルト, ボルトLv]）
const ATTACK_METHODS_NORMAL_ATTACK: [string, number, number[]][] = [
    ['通常攻撃', S.SKILL_ID_TUZYO_KOGEKI, []],
    ['スペルフィスト', S.SKILL_ID_SPELL_FIST, [0, 10]],
];

function run(jobId: number, skillId: number, lv: number) {
    const model = buildModel(jobId, skillId, lv);
    const { specData } = calcCoreFromModel(model);
    // specData は次の計算で書き換わる共有配列のため、この時点の値を複製して返す
    const snapshot = Array.from(specData as ArrayLike<number>);
    // Hit は素ステータス等の未設定項目で NaN になりやすいため、補正値（＋○○）の加算部分だけを取り出す
    const hitPlus = ApplySpecModify(ITEM_SP_HIT_PLUS, 0) as number;
    return { hitPlus, sp: (i: number) => snapshot[i] };
}

beforeAll(() => {
    setN_Skill1SW(true);
    // 支援設定・状態異常設定の設定IDはUI構築（stallcalc-shell.js の Init）で採番されるため、
    // ヘッドレス実行では未採番（undefined）になり、補正値の計算が NaN になる。ここで採番だけ行う。
    for (const Conf of [CCharaConfIchizi, CCharaConfNizi, CCharaConfSanzi, CCharaConfYozi, CCharaConfDebuff]) {
        new (Conf as any)(Array(100).fill(0));
    }
});

describe('ベナムイグニッション（シャドウクロス）', () => {
    const J = MIG_JOB_ID_SHADOW_CROSS;
    const id = () => S.SKILL_ID_VENOM_IGNITION;

    it('Lv1〜5 で Hit が +50×Lv される', () => {
        const base = run(J, id(), 0).hitPlus;
        for (let lv = 1; lv <= 5; lv++) {
            expect(run(J, id(), lv).hitPlus - base, `Lv${lv}`).toBe(50 * lv);
        }
    });
    it('Lv1〜5 で命中物理攻撃で与えるダメージが +10×Lv% される', () => {
        const base = run(J, id(), 0).sp(ITEM_SP_DAMAGE_UP_EXCLUDING_CRITICAL);
        for (let lv = 1; lv <= 5; lv++) {
            expect(run(J, id(), lv).sp(ITEM_SP_DAMAGE_UP_EXCLUDING_CRITICAL) - base, `Lv${lv}`).toBe(10 * lv);
        }
    });
});

describe('アタックスタンス（インペリアルガード）', () => {
    const J = MIG_JOB_ID_IMPERIAL_GUARD;
    const patkSmatk = (lv: number): number[] => {
        const model = buildModel(J, S.SKILL_ID_ATTACK_STANCE, lv);
        model.equip[EQUIP_REGION_ID_SHIELD] = ITEM_ID_NOEQUIP_SHIELD;
        calcCoreFromModel(model);
        return [GetPAtk() as number, GetSMatk() as number];
    };

    // 公式の効果詳細と実測（siarodiary blog-entry-1008: 盾なしで P.Atk 38 / S.Matk 11）に合わせる
    it('盾を装備していなくても P.Atk と S.Matk が増える', () => {
        const [basePatk, baseSmatk] = patkSmatk(0);
        [1, 3, 5, 10, 15].forEach((plus, i) => {
            expect(patkSmatk(i + 1), `Lv${i + 1}`).toEqual([basePatk + plus, baseSmatk + plus]);
        });
    });
});

describe('ベナムイグニッションのクリティカル不発（通常攻撃）', () => {
    it('状態ではないとき通常攻撃はクリティカルが発生し、Lv1以上ではクリティカル率が 0 になる', () => {
        const criRate = (lv: number) =>
            calcFromModel(buildModel(MIG_JOB_ID_SHADOW_CROSS, S.SKILL_ID_VENOM_IGNITION, lv)).GetActiveResult(0).criRate as number;
        expect(criRate(0)).toBeGreaterThan(0);
        expect(criRate(1)).toBe(0);
        expect(criRate(5)).toBe(0);
    });
});

describe('エレメンタルインテグレーション（エレメンタルマスター）のオートスペル', () => {
    const J = MIG_JOB_ID_ELEMENTAL_MASTER;
    const ORDER = [
        S.SKILL_ID_BURNING_FLAME, S.SKILL_ID_FROZEN_HAIL, S.SKILL_ID_STORM_RISE, S.SKILL_ID_TERRA_BURST, S.SKILL_ID_VENOM_BOMBARD,
    ];
    // スペルフィストは「ボルト効果が乗った通常攻撃」なので、通常攻撃と同じく発動する
    for (const [label, attackSkillId, optionValueArray] of ATTACK_METHODS_NORMAL_ATTACK) {
        describe(`攻撃方法「${label}」`, () => {
            // n_AS_SKILL は [スキルID, スキルLv, 発動率（千分率）] の配列。次の計算で作り直されるためコピーして返す
            const autoSpells = (lv: number) => {
                const model = buildModel(J, S.SKILL_ID_ELEMENTAL_INTEGRATION, lv);
                model.attackMethod.skillId = attackSkillId;
                model.attackMethod.optionValueArray = optionValueArray;
                calcFromModel(model);
                return (AS.n_AS_SKILL as number[][]).map((a) => [...a]);
            };

            it('未使用のときは発動しない', () => {
                expect(autoSpells(0).filter((a) => ORDER.includes(a[0]))).toEqual([]);
            });
            for (let lv = 1; lv <= 5; lv++) {
                it(`Lv${lv}: ${lv}番目のスキルが Lv${lv}・発動率25% で発動する`, () => {
                    expect(autoSpells(lv).filter((a) => ORDER.includes(a[0]))).toEqual([[ORDER[lv - 1], lv, 250]]);
                });
            }
        });
    }
});

describe('四次精霊パッシブ（エレメンタルマスター）の属性ボルト追撃', () => {
    const J = MIG_JOB_ID_ELEMENTAL_MASTER;
    const SUPPORT_TO_BOLT: [string, number, number][] = [
        ['フレイムテクニック', S.SERE_SUPPORT_SKILL_ID_FLAME_TECHNIQUE, S.SKILL_ID_FIRE_BOLT],
        ['コールドフォース', S.SERE_SUPPORT_SKILL_ID_COLD_FORCE, S.SKILL_ID_COLD_BOLT],
        ['グレイスブリーズ', S.SERE_SUPPORT_SKILL_ID_GRACE_BREEZE, S.SKILL_ID_LIGHTNING_BOLT],
        ['アースケア', S.SERE_SUPPORT_SKILL_ID_EARTH_CARE, S.SKILL_ID_EARTH_SPIKE],
        ['ディープポイズニング', S.SERE_SUPPORT_SKILL_ID_DEEP_POISONING, S.SKILL_ID_POISON_BUSTER],
    ];
    const BOLTS = SUPPORT_TO_BOLT.map(([, , boltId]) => boltId);

    for (const [label, attackSkillId, optionValueArray] of ATTACK_METHODS_NORMAL_ATTACK) {
        describe(`攻撃方法「${label}」`, () => {
            const autoSpells = (supportSkillId: number) => {
                const model = buildModel(J, S.SKILL_ID_SERE_SUPPORT_SKILL, supportSkillId);
                model.attackMethod.skillId = attackSkillId;
                model.attackMethod.optionValueArray = optionValueArray;
                calcFromModel(model);
                return (AS.n_AS_SKILL as number[][]).map((a) => [...a]);
            };

            it('精霊補助スキル未設定のときは発動しない', () => {
                expect(autoSpells(0).filter((a) => BOLTS.includes(a[0]))).toEqual([]);
            });
            for (const [name, supportSkillId, boltId] of SUPPORT_TO_BOLT) {
                // ボルト未習得のモデルなので、発動Lvは最低保障の Lv1
                it(`${name}: 対応するボルトが Lv1・発動率25% で発動する`, () => {
                    expect(autoSpells(supportSkillId).filter((a) => BOLTS.includes(a[0]))).toEqual([[boltId, 1, 250]]);
                });
            }
        });
    }
});

describe('影満ち（蜃気楼・不知火）', () => {
    for (const J of [MIG_JOB_ID_SHINKIROU, MIG_JOB_ID_SHIRANUI]) {
        it(`職ID ${J}: 近接・遠距離物理攻撃ダメージが +20%、クリティカルダメージが +20×Lv%`, () => {
            const id = S.SKILL_ID_KAGE_MICHI;
            const base = run(J, id, 0);
            for (let lv = 1; lv <= 5; lv++) {
                const r = run(J, id, lv);
                expect(r.sp(ITEM_SP_SHORTRANGE_DAMAGE_UP) - base.sp(ITEM_SP_SHORTRANGE_DAMAGE_UP), `近接 Lv${lv}`).toBe(20);
                expect(r.sp(ITEM_SP_LONGRANGE_DAMAGE_UP) - base.sp(ITEM_SP_LONGRANGE_DAMAGE_UP), `遠距離 Lv${lv}`).toBe(20);
                expect(r.sp(ITEM_SP_CRITICAL_DAMAGE_UP) - base.sp(ITEM_SP_CRITICAL_DAMAGE_UP), `クリダメ Lv${lv}`).toBe(20 * lv);
            }
        });
    }
});

describe('ディアーハーモニー・タイガーハーモニー（スピリットハンドラー）', () => {
    const J = MIG_JOB_ID_SPIRIT_HANDLER;
    // 氷華の魔力（スピリットハンドラーI: タイガー系 / II: ディアー系）。どちらも対象スキル +25%
    const ENCHANT_TIGER = 3170;
    const ENCHANT_DEER = 3171;

    /** 装備の「スキル強化」%と、特性0・BaseLv250 のスキル倍率を返す */
    function evaluate(skill: number, harmony: number, enchant = 0) {
        const model = buildModel(J, S.SKILL_ID_DEER_HARMONY, 0);
        if (harmony) model.passiveSkill[passiveIdx(J, harmony)] = 1;
        if (enchant) model.card[CARD_REGION_ID_ENCHANT_SHOULDER_1] = enchant;
        const { charaData, specData, mobData } = calcCoreFromModel(model) as any;
        set_n_A_ActiveSkill(skill);
        const ratioFunc = (g_skillManager.GetSkillType(skill) & CSkillData.TYPE_PHYSICAL)
            ? GetPhysicalSkillDamageRatioChange : GetMagicalSkillDamageRatioChange;
        return {
            boost: ratioFunc({ dmgAmpRate: 0 } as any, charaData, specData, mobData) as number,
            power: g_skillManager.GetPower(skill, 7, charaData, { GetOptionValue: () => 0 }, [], 0) as number,
        };
    }

    const CASES: [string, number, number, number, number][] = [
        ['ディアーキャノン', S.SKILL_ID_DEER_CANON, S.SKILL_ID_DEER_HARMONY, S.SKILL_ID_TIGER_HARMONY, ENCHANT_DEER],
        ['ディアースピリットパワー', S.SKILL_ID_HYUN_ROK_SPIRIT_POWER, S.SKILL_ID_DEER_HARMONY, S.SKILL_ID_TIGER_HARMONY, ENCHANT_DEER],
        ['タイガースラッシュ', S.SKILL_ID_TIGER_SLASH, S.SKILL_ID_TIGER_HARMONY, S.SKILL_ID_DEER_HARMONY, ENCHANT_TIGER],
        ['タイガーバトリング', S.SKILL_ID_CHUL_HO_BATTERING, S.SKILL_ID_TIGER_HARMONY, S.SKILL_ID_DEER_HARMONY, ENCHANT_TIGER],
    ];
    for (const [name, skill, harmony, other, enchant] of CASES) {
        it(`${name}: 対応するハーモニーは装備のスキル強化と加算で +50% になり、スキル倍率は変えない`, () => {
            const none = evaluate(skill, 0);
            const withHarmony = evaluate(skill, harmony);
            expect(withHarmony.boost - none.boost).toBe(50);
            expect(withHarmony.power).toBe(none.power);
            expect(evaluate(skill, harmony, enchant).boost - none.boost).toBe(25 + 50);
        });

        it(`${name}: 対応しないハーモニーは影響しない`, () => {
            const none = evaluate(skill, 0);
            const withOther = evaluate(skill, other);
            expect(withOther.boost).toBe(none.boost);
            expect(withOther.power).toBe(none.power);
        });
    }
});

describe('スペルフィスト主撃時の追撃ダメージ', () => {
    // 追撃（オートスペル）は主撃の attackMethodConfArray をそのまま渡されるため、
    // 計算式が主撃のオプション（スペルフィストの使用ボルト・ボルトLv）を誤読すると値が変わる
    const appendAve = (boltLv: number, appendSkillId: number) => {
        const model = buildModel(MIG_JOB_ID_ELEMENTAL_MASTER, S.SKILL_ID_ELEMENTAL_INTEGRATION, 3);
        model.attackMethod.skillId = S.SKILL_ID_SPELL_FIST;
        model.attackMethod.optionValueArray = [0, boltLv];
        const result = calcFromModel(model);
        for (let i = 0; i < result.GetAppendResultCount(); i++) {
            const r = result.GetAppendResult(i);
            if (r.skillId === appendSkillId) return r.dmgUnitArray[0][1] as number;
        }
        return null;
    };

    it('エレメンタルインテグレーションの追撃ダメージが、主撃のボルトLvに依存しない', () => {
        const lv1 = appendAve(1, S.SKILL_ID_STORM_RISE);
        const lv10 = appendAve(10, S.SKILL_ID_STORM_RISE);
        expect(lv1).toBeGreaterThan(0);
        expect(lv10).toBe(lv1);
    });
});
