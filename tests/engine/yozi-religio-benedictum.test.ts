import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { calcCoreFromModel } from '@engine/runtime/calc-headless.js';
import { createEmptyModel } from '@engine/runtime/calc-model.js';
import { CCharaConfIchizi } from '@engine/chara/CCharaConfIchizi.js';
import { CCharaConfNizi } from '@engine/chara/CCharaConfNizi.js';
import { CCharaConfSanzi } from '@engine/chara/CCharaConfSanzi.js';
import { CCharaConfYozi } from '@engine/chara/CCharaConfYozi.js';
import { CCharaConfDebuff } from '@engine/chara/CCharaConfDebuff.js';
import { GetTotalSpecStatus } from '@engine/chara/hmjob.js';
import {
    MIG_PARAM_ID_CON, MIG_PARAM_ID_CRT, MIG_PARAM_ID_POW, MIG_PARAM_ID_SPL, MIG_PARAM_ID_STA, MIG_PARAM_ID_WIS,
} from '@engine/const/EnumMigItemParamId.js';
import { MIG_JOB_ID_DRAGON_KNIGHT } from '@engine/data/mig.job.dat.js';
import { CSaveDataConst } from '@engine/savedata/CSaveDataConst.js';
import { CSaveDataUnitSkillBuff4th } from '@engine/savedata/CSaveDataUnitSkillBuff4th.js';
import { SKILL_ID_TUZYO_KOGEKI_CALC_RIGHT } from '@engine/skill/skill.dat.js';
import { CConfBase } from '@engine/ui/CConfBase.js';

// レリギオ／ベネディクトゥムの効果は「特性ステータス +2×Lv、術者の H.Plus 100 ごとにさらに +2」。
// 支援設定の値 6/7 は Lv5 に H.Plus 100/200 分を加えた状態を表す。

let conf: any;

beforeAll(() => {
    // 支援設定・状態異常設定の設定IDはインスタンス生成で採番される
    for (const Conf of [CCharaConfIchizi, CCharaConfNizi, CCharaConfSanzi, CCharaConfDebuff]) {
        new (Conf as any)(Array(100).fill(0));
    }
    conf = new (CCharaConfYozi as any)(Array(30).fill(0));
    (CConfBase as any).targetArray ??= [];
});

afterEach(() => {
    document.body.innerHTML = '';
});

/** 四次職支援欄を展開して、指定項目のドロップダウンの [値, 表示名] を返す */
function options(confId: number): [number, string][] {
    const root = document.createElement('div');
    document.body.appendChild(root);
    conf.BuildUpSelectArea(root, true);
    const select = document.getElementById(conf.GetControlIdString(conf.instanceNo, confId)) as HTMLSelectElement;
    return Array.from(select.options).map((o) => [Number(o.value), o.textContent ?? '']);
}

const TARGETS: [string, () => number, number[]][] = [
    ['レリギオ', () => (CCharaConfYozi as any).CONF_ID_RERIGIO, [MIG_PARAM_ID_STA, MIG_PARAM_ID_WIS, MIG_PARAM_ID_SPL]],
    ['ベネディクトゥム', () => (CCharaConfYozi as any).CONF_ID_BENEDICTUM, [MIG_PARAM_ID_POW, MIG_PARAM_ID_CON, MIG_PARAM_ID_CRT]],
];

/** 指定の支援設定値で計算し、特性ステータスの合計値を返す */
function specStatus(confId: number, value: number, paramIds: number[]): number[] {
    const model: any = createEmptyModel();
    model.status.jobId = MIG_JOB_ID_DRAGON_KNIGHT;
    model.status.baseLv = 250;
    model.status.jobLv = 50;
    for (const k of ['str', 'agi', 'vit', 'dex', 'int', 'luk']) model.status[k] = 50;
    model.status.speedPot = 0;
    for (const k of ['head', 'body', 'shield', 'shoulder', 'shoes']) {
        model.defPlus[k] = 0;
        model.defTranscendence[k] = 0;
    }
    for (const k of ['type', 'zokusei', 'atkPlus', 'transcendence', 'weapon2Type', 'weapon2AtkPlus', 'weapon2Transcendence']) {
        model.weapon[k] = 0;
    }
    model.attackMethod.skillId = SKILL_ID_TUZYO_KOGEKI_CALC_RIGHT;
    model.attackMethod.sourceType = 0;
    model.attackMethod.skillLv = 1;
    model.attackMethod.optionValueArray = [];
    model.confYozi[confId] = value;
    calcCoreFromModel(model);
    return paramIds.map((id) => GetTotalSpecStatus(id) as number);
}

describe.each(TARGETS)('四次職支援「%s」', (name, confId, paramIds) => {
    it('Lv0〜5 の後に H.Plus100・200 の選択肢がある', () => {
        expect(options(confId())).toEqual([
            [0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '5 (H.Plus100)'], [7, '5 (H.Plus200)'],
        ]);
    });

    it('H.Plus100 で特性ステータス +12、H.Plus200 で +14 になる', () => {
        const base = specStatus(confId(), 0, paramIds);
        base.forEach((v) => expect(Number.isFinite(v)).toBe(true));
        for (const [value, bonus] of [[5, 10], [6, 12], [7, 14]]) {
            const diff = specStatus(confId(), value, paramIds).map((v, i) => v - base[i]);
            expect(diff, `設定値${value}`).toEqual([bonus, bonus, bonus]);
        }
    });

    it('どの選択肢もセーブ URL への書き出しと読み戻しで値が保たれる', () => {
        for (const [value] of options(confId())) {
            if (value === 0) continue; // 0 だけの欄はユニットごと省略される
            const levels = Array(30).fill(0);
            levels[confId()] = value;
            const unit: any = new CSaveDataUnitSkillBuff4th();
            unit.SetUpAsDefault();
            unit.setProp(CSaveDataConst.propNameOptCode, 0);
            unit.setProp(CSaveDataConst.propNameBuffLv, levels);
            const [text] = unit.encodeToURL('', 0);

            const loaded: any = new CSaveDataUnitSkillBuff4th();
            loaded.parse(text, 0);
            expect(Number(loaded.getProp(CSaveDataConst.propNameBuffLv)[confId()]), `設定値${value}`).toBe(value);
        }
    });
});

describe('四次職支援欄の表示名を指定していない項目', () => {
    it('数値をそのまま表示する', () => {
        expect(options((CCharaConfYozi as any).CONF_ID_COMPETENTIA)).toEqual(
            [0, 1, 2, 3, 4, 5].map((v) => [v, String(v)]),
        );
    });
});
