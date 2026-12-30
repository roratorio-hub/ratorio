/**
 * EnumMonsterDataIndex の定数定義.
 *
 * このファイルが値の一次情報。直接編集してよい（旧・自動生成方式は廃止）。
 *
 * **既存の定数値を変えるとセーブデータとアイテムデータの解釈が壊れる。**
 * 追加は末尾に足すこと（途中への挿入は後続の値をずらす）。
 * 区切りコメント（列挙定数 / 疑似定数）は検証が種別判定に使うため残すこと。
 * コンテナ併設ファイルでは createEnum の引数にも同じ定数名を追加する。
 *
 * 変更したら node util/enum/verify-enum-values.mjs を通すこと。
 */
import { createEnum } from "./createEnum.js";

// ---- 列挙定数 ----
export const MONSTER_DATA_INDEX_ID                   = 0;
export const MONSTER_DATA_INDEX_NAME                 = 1;
export const MONSTER_DATA_INDEX_LEVEL                = 2;
export const MONSTER_DATA_INDEX_HP                   = 3;
export const MONSTER_DATA_INDEX_STR                  = 4;
export const MONSTER_DATA_INDEX_INT                  = 5;
export const MONSTER_DATA_INDEX_VIT                  = 6;
export const MONSTER_DATA_INDEX_DEX                  = 7;
export const MONSTER_DATA_INDEX_AGI                  = 8;
export const MONSTER_DATA_INDEX_LUK                  = 9;
export const MONSTER_DATA_INDEX_ATK                  = 10;
export const MONSTER_DATA_INDEX_MATK                 = 11;
export const MONSTER_DATA_INDEX_RANGE                = 12;
export const MONSTER_DATA_INDEX_DEF_DIV              = 13;
export const MONSTER_DATA_INDEX_MDEF_DIV             = 14;
export const MONSTER_DATA_INDEX_BASE_EXP             = 15;
export const MONSTER_DATA_INDEX_JOB_EXP              = 16;
export const MONSTER_DATA_INDEX_SIZE                 = 17;
export const MONSTER_DATA_INDEX_ELEMENT              = 18;
export const MONSTER_DATA_INDEX_RACE                 = 19;
export const MONSTER_DATA_INDEX_BOSS_TYPE            = 20;
export const MONSTER_DATA_INDEX_GRASS_TYPE           = 21;
export const MONSTER_DATA_INDEX_QUALIFIED            = 22;
export const MONSTER_DATA_INDEX_KANA                 = 23;
export const MONSTER_DATA_INDEX_RES                  = 24;
export const MONSTER_DATA_INDEX_MRES                 = 25;
export const MONSTER_DATA_INDEX_COUNT                = 26;
export const MONSTER_DATA_EXTRA_INDEX_HIT            = 26;
export const MONSTER_DATA_EXTRA_INDEX_FLEE           = 27;
export const MONSTER_DATA_EXTRA_INDEX_ATK_MIN        = 30;
export const MONSTER_DATA_EXTRA_INDEX_ATK_MAX        = 31;
export const MONSTER_DATA_EXTRA_INDEX_100HIT         = 32;
export const MONSTER_DATA_EXTRA_INDEX_95FLEE         = 33;
export const MONSTER_DATA_EXTRA_INDEX_DEF_MINUS_MIN  = 34;
export const MONSTER_DATA_EXTRA_INDEX_DEF_MINUS_MAX  = 35;
export const MONSTER_DATA_EXTRA_INDEX_MDEF_MINUS     = 36;
export const MONSTER_DATA_EXTRA_INDEX_MATK_MIN       = 37;
export const MONSTER_DATA_EXTRA_INDEX_MATK_MAX       = 38;
export const MONSTER_DATA_INDEX_DEF_DIV_IGNORE_BUFF  = 39;
export const MONSTER_DATA_INDEX_MDEF_DIV_IGNORE_BUFF = 40;
export const MONSTER_DATA_EXTRA_INDEX_100CRI         = 41;
export const MONSTER_DATA_EXTRA_INDEX_TOTAL_DEF      = 42;
export const MONSTER_DATA_EXTRA_INDEX_TOTAL_MDEF     = 43;

/** 列挙型コンテナ（Count / For / GetDefinedName / GetDefinedValue）。 */
export const EnumMonsterDataIndex = createEnum('EnumMonsterDataIndex', {
    MONSTER_DATA_INDEX_ID,
    MONSTER_DATA_INDEX_NAME,
    MONSTER_DATA_INDEX_LEVEL,
    MONSTER_DATA_INDEX_HP,
    MONSTER_DATA_INDEX_STR,
    MONSTER_DATA_INDEX_INT,
    MONSTER_DATA_INDEX_VIT,
    MONSTER_DATA_INDEX_DEX,
    MONSTER_DATA_INDEX_AGI,
    MONSTER_DATA_INDEX_LUK,
    MONSTER_DATA_INDEX_ATK,
    MONSTER_DATA_INDEX_MATK,
    MONSTER_DATA_INDEX_RANGE,
    MONSTER_DATA_INDEX_DEF_DIV,
    MONSTER_DATA_INDEX_MDEF_DIV,
    MONSTER_DATA_INDEX_BASE_EXP,
    MONSTER_DATA_INDEX_JOB_EXP,
    MONSTER_DATA_INDEX_SIZE,
    MONSTER_DATA_INDEX_ELEMENT,
    MONSTER_DATA_INDEX_RACE,
    MONSTER_DATA_INDEX_BOSS_TYPE,
    MONSTER_DATA_INDEX_GRASS_TYPE,
    MONSTER_DATA_INDEX_QUALIFIED,
    MONSTER_DATA_INDEX_KANA,
    MONSTER_DATA_INDEX_RES,
    MONSTER_DATA_INDEX_MRES,
    MONSTER_DATA_INDEX_COUNT,
    MONSTER_DATA_EXTRA_INDEX_HIT,
    MONSTER_DATA_EXTRA_INDEX_FLEE,
    MONSTER_DATA_EXTRA_INDEX_ATK_MIN,
    MONSTER_DATA_EXTRA_INDEX_ATK_MAX,
    MONSTER_DATA_EXTRA_INDEX_100HIT,
    MONSTER_DATA_EXTRA_INDEX_95FLEE,
    MONSTER_DATA_EXTRA_INDEX_DEF_MINUS_MIN,
    MONSTER_DATA_EXTRA_INDEX_DEF_MINUS_MAX,
    MONSTER_DATA_EXTRA_INDEX_MDEF_MINUS,
    MONSTER_DATA_EXTRA_INDEX_MATK_MIN,
    MONSTER_DATA_EXTRA_INDEX_MATK_MAX,
    MONSTER_DATA_INDEX_DEF_DIV_IGNORE_BUFF,
    MONSTER_DATA_INDEX_MDEF_DIV_IGNORE_BUFF,
    MONSTER_DATA_EXTRA_INDEX_100CRI,
    MONSTER_DATA_EXTRA_INDEX_TOTAL_DEF,
    MONSTER_DATA_EXTRA_INDEX_TOTAL_MDEF,
}, {
});
