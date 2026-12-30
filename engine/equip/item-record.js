/**
 * item.dat.js の名前付きの定義を、従来の計算処理が読む配列に一度だけ変換する。
 * 保存される ID、数値の型、効果の順序を維持する。画面更新・ロード時の変換はない。
 */
import * as codes from "./item-codes.js";

export const 頭装備 = { 上中段: 1, 上下段: 2, 上中下段: 3, 中下段: 4 };
export const スキル効果 = [5000, 7000, 9000, 11000, 13000, 19000, 21000, 23000];

// 下5桁は効果ID。その上の各桁の意味と幅は従来の能力コードに合わせる。
// [桁位置, 桁数, 名前とIDの対応表（数値を直接指定する条件では省略）]
export const 条件 = {
    精錬値ごと: [5, 1],
    精錬値以上: [6, 2],
    能力値ごと: [8, 1, codes.基本ステータスごと],
    ステータス条件: [9, 2, codes.ステータス条件],
    職業限定: [11, 2, codes.職業限定],
    BaseLvごと: [13, 2],
    発動条件: [15, 1, codes.発動条件],
    超越段階以上: [16, 1],
    装備位置: [17, 1, codes.装備位置],
    基本ステータス30ごと: [18, 1, codes.基本ステータス],
    追加条件: [19, 1, codes.拡張BaseLv],
};

function integer(value, max, field, min = 0) {
    if (!Number.isSafeInteger(value) || value < min || value > max) {
        throw new Error(field + " の範囲外の値 " + value);
    }
    return value;
}

// 名前未登録の旧データは数値IDで保持する。未定義の名前を0に置き換えない。
function lookup(table, value, field) {
    if (typeof value === "number") return value;
    if (typeof value === "string" && Object.hasOwn(table, value)) return table[value];
    throw new Error(field + " の未定義の名前 " + value);
}

export function 効果コード(effect) {
    const base = integer(lookup(codes.効果, effect.効果, "効果"), 99999, "効果", -1);
    if (base === 0) throw new Error("効果IDの0は終端用です");
    let code = base;
    if (スキル効果.includes(base)) {
        code += integer(lookup(codes.スキル, effect.スキル, "スキル"), 1999, "スキル");
    } else if ((base === 1000 || base === 3000)) {
        code += integer(effect.モンスターID, 1999, "モンスターID");
    }
    let high = 0;
    for (const key of Object.keys(effect)) {
        if (key === "効果" || key === "値") continue;
        if (key === "スキル" && スキル効果.includes(base)) continue;
        if (key === "モンスターID" && (base === 1000 || base === 3000)) continue;
        if (!Object.hasOwn(条件, key)) throw new Error("未定義の条件 " + key);
        const [offset, width, table] = 条件[key];
        if (table && typeof effect[key] !== "string") throw new Error(key + " は名前で指定してください");
        const value = table ? lookup(table, effect[key], key) : effect[key];
        integer(value, 10 ** width - 1, key, 1);
        if (offset < 16) code += value * 10 ** offset;
        else high += value * 10 ** (offset - 16);
    }
    if (!Number.isSafeInteger(code)) throw new Error("能力コードの桁数を確認してください");
    return high ? BigInt(high) * 10000000000000000n + BigInt(code) : code;
}

const fields = new Set([
    "ID", "名前", "読み", "部位", "装備可能", "攻撃力", "防御力", "武器Lv", "複数部位",
    "旧性能値", "旧区分", "エンチャントID", "ランダムオプションID", "スロット", "重量", "要求Lv", "説明", "能力",
]);

function slot(value) {
    if (!Array.isArray(value)) return integer(value, 4, "スロット");
    if (value.length !== 2 || value[0] >= value[1]) throw new Error("スロットは小さい順で2種類まで");
    return integer(value[0], 4, "スロット") + integer(value[1], 4, "スロット") * 10;
}

export function 装備(data) {
    try {
        for (const key of Object.keys(data)) {
            if (!fields.has(key)) throw new Error("不明な項目 " + key);
        }
        const type = integer(lookup(codes.部位, data.部位, "部位"), 999, "部位");
        const weapon = type < 50 || type === 93 || type === 94;
        const unused = type === 999;
        if (unused ? ("攻撃力" in data || "防御力" in data || "武器Lv" in data || "複数部位" in data)
            : ("旧性能値" in data || "旧区分" in data || (weapon ? ("防御力" in data || "複数部位" in data)
                : ("攻撃力" in data || "武器Lv" in data)))) {
            throw new Error("武器・防具の項目を確認してください");
        }
        if (type !== 100 && (typeof data.名前 !== "string" || typeof data.読み !== "string")) {
            throw new Error("名前と読みを指定してください");
        }
        const level = unused ? data.旧区分 ?? 0 : weapon ? data.武器Lv ?? 0 : lookup(頭装備, data.複数部位 ?? 0, "複数部位");
        const packed = integer(level, 9, "武器Lv・複数部位")
            + integer(data.エンチャントID ?? 0, 9999, "エンチャントID") * 10
            + integer(data.ランダムオプションID ?? 0, 9999, "ランダムオプションID") * 100000;
        const row = [
            integer(data.ID, 16383, "ID"), type,
            integer(lookup(codes.職業, data.装備可能 ?? 0, "装備可能"), 99999, "装備可能"),
            integer(data.攻撃力 ?? data.防御力 ?? data.旧性能値 ?? 0, 99999, "攻撃力・防御力"), packed,
            slot(data.スロット ?? 0), integer(data.重量 ?? 0, 99999, "重量"),
            integer(data.要求Lv ?? 0, 999, "要求Lv"),
            data.名前 ?? 0, data.読み ?? 0, data.説明 ?? "",
        ];
        for (const field of ["名前", "読み", "説明"]) {
            if (field in data && typeof data[field] !== "string" && data[field] !== 0) throw new Error(field + " は文字列か0");
        }
        return appendEffects(row, data.能力);
    } catch (error) {
        throw new Error("装備ID " + data.ID + " " + (data.名前 ?? "") + "　" + error.message);
    }
}

function appendEffects(row, effects = []) {
    if (!Array.isArray(effects)) throw new Error("能力は配列で指定してください");
    for (const effect of effects) {
        row.push(効果コード(effect), integer(effect.値, Number.MAX_SAFE_INTEGER, "値", -Number.MAX_SAFE_INTEGER));
    }
    row.push(0);
    return row;
}

function record(label, keys, toRow) {
    const allowed = new Set(["ID", "名前", "説明", "能力", ...keys]);
    return data => {
        try {
            integer(data.ID, 16383, "ID");
            for (const key of Object.keys(data)) {
                if (!allowed.has(key)) throw new Error("未定義の項目 " + key);
                if (["名前", "読み", "説明"].includes(key) && typeof data[key] !== "string" && data[key] !== 0) {
                    throw new Error(key + " は文字列か0");
                }
            }
            if (data.名前 === undefined && !data.欠番) throw new Error("名前がありません");
            const row = toRow(data);
            return data.欠番 ? row : appendEffects(row, data.能力);
        } catch (error) {
            throw new Error(label + "ID " + data.ID + " " + (data.名前 ?? "") + "　" + error.message);
        }
    };
}

export const カード = record("カード", ["部位", "読み", "欠番"], data => {
    const type = integer(lookup(codes.カード部位, data.部位, "部位"), 999, "部位");
    if (data.欠番) {
        if (data.欠番 !== true || data.能力 || data.説明 !== undefined || data.読み !== undefined || ![0, 999].includes(type)) {
            throw new Error("欠番には能力・読み・説明を設定できません");
        }
        return data.名前 === undefined ? [data.ID, type] : [data.ID, type, data.名前];
    }
    // 旧定義で読みを省略している行の空き要素もそのまま残す。
    const row = [data.ID, type, data.名前, , data.説明 ?? ""];
    if (data.読み !== undefined) row[3] = data.読み;
    return row;
});

export const 発動元 = { その他: 0, 装備: 1, カード: 2 };
export const 時限効果 = record("時限効果", ["発動元"], data => {
    if (!Array.isArray(data.発動元)) throw new Error("発動元は配列で指定してください");
    const sources = data.発動元.map(source => {
        const keys = Object.keys(source);
        if (keys.length !== 1 || !Object.hasOwn(発動元, keys[0])) throw new Error("不明な発動元");
        return [発動元[keys[0]], integer(source[keys[0]], 16383, "発動元ID")];
    });
    return [data.ID, data.名前, data.説明 ?? "", sources];
});

export const ペット = record("ペット", ["読み"], data =>
    [data.ID, data.名前, data.読み ?? "", data.説明 ?? ""]);

export const 弾種 = { なし: 0, 矢: 1, 弾: 2 };
export const 矢弾 = record("矢弾", ["読み", "種類"], data =>
    [data.ID, data.名前, data.読み ?? "", integer(lookup(弾種, data.種類, "種類"), 2, "種類"), data.説明 ?? ""]);
