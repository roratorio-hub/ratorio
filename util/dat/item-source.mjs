/**
 * JS を評価せず、JSON 形式の「装備({...})」と従来の1行配列を相互変換する。
 * 既存の生成・検査ツール向け。計算機からは読み込まない。
 */
import * as codes from "../../engine/equip/item-codes.js";
import { 装備, 頭装備, 条件, スキル効果 } from "../../engine/equip/item-record.js";

import * as records from "../../engine/equip/item-record.js";

export const tablesByFile = {
    item:     ["ItemObjNew",       "装備",     11],
    card:     ["CardObjNew",       "カード",    5],
    timeitem: ["ITEM_SP_TIME_OBJ", "時限効果",  4],
    pet:      ["PET_OBJ",          "ペット",    4],
    arrow:    ["ArrowOBJNew",      "矢弾",      5],
};

function details(row, kind) {
    if (kind === "item") return describe(row);
    const [, label, offset] = tablesByFile[kind];
    const [ID, a, b, c, d] = row;
    const data = { ID };
    if (kind === "card") {
        data.部位 = name(codes.カード部位, a);
        if (b !== undefined) data.名前 = b;
        if (row.length < offset) data.欠番 = true;
        if (c !== undefined) data.読み = c;
        if (d !== undefined && d !== "") data.説明 = d;
    } else {
        data.名前 = a;
        if (kind === "timeitem") {
            data.発動元 = c.map(([type, value]) => ({ [name(records.発動元, type)]: value }));
            if (b !== "") data.説明 = b;
        } else {
            data.読み = b;
            if (kind === "arrow") {
                data.種類 = name(records.弾種, c);
                if (d !== "") data.説明 = d;
            } else if (c !== "") data.説明 = c;
        }
    }
    if (row.length > offset + 1) {
        data.能力 = [];
        for (let i = offset; i < row.length - 1; i += 2) data.能力.push(effectInfo(row[i], row[i + 1]));
    }
    const generated = records[label](data);
    if (arrayText(generated) !== arrayText(row)) throw new Error(label + " の変換不一致 ID " + ID);
    return data;
}

const tables = new Map();
function name(table, value) {
    if (!tables.has(table)) {
        tables.set(table, new Map(Object.entries(table).map(([k, v]) => [v, k])));
    }
    return tables.get(table).get(value) ?? value;
}

function effectInfo(code, value) {
    const raw = BigInt(code);
    const id = Number(raw % 100000n);
    const base = スキル効果.find(n => n <= id && id < n + 2000);
    const effect = {};
    if (base !== undefined) {
        effect.効果 = name(codes.効果, base);
        effect.スキル = name(codes.スキル, id - base);
    } else if (id >= 1000 && id < 5000) {
        const offset = id < 3000 ? 1000 : 3000;
        effect.効果 = name(codes.効果, offset);
        effect.モンスターID = id - offset;
    } else {
        effect.効果 = name(codes.効果, id);
    }
    for (const [key, [offset, width, table]] of Object.entries(条件)) {
        const part = Number(raw / (10n ** BigInt(offset)) % (10n ** BigInt(width)));
        if (part) effect[key] = table ? name(table, part) : part;
    }
    effect.値 = value;
    return effect;
}

export function describe(row) {
    const [id, kind, job, power, packed, slots, weight, level, title, kana, detail] = row;
    if (row.length < 12 || row.length % 2 || row.at(-1) !== 0) throw new Error("不正な装備配列 " + id);
    const data = { ID: id };
    if (title !== 0) data.名前 = title;
    if (kana !== 0) data.読み = kana;
    data.部位 = name(codes.部位, kind);
    if (kind !== 100 || job) data.装備可能 = name(codes.職業, job);
    if (kind === 999) {
        if (power) data.旧性能値 = power;
        if (packed % 10) data.旧区分 = packed % 10;
    } else if (kind < 50 || kind === 93 || kind === 94) {
        data.攻撃力 = power;
        data.武器Lv = packed % 10;
    } else {
        if (power || (kind >= 50 && kind < 90)) data.防御力 = power;
        if (packed % 10) data.複数部位 = name(頭装備, packed % 10);
    }
    if (Math.floor(packed / 10) % 10000) data.エンチャントID = Math.floor(packed / 10) % 10000;
    if (packed >= 100000) data.ランダムオプションID = Math.floor(packed / 100000);
    if (kind !== 100 || slots) data.スロット = slots >= 10 ? [slots % 10, Math.floor(slots / 10)] : slots;
    if (kind !== 100 || weight) data.重量 = weight;
    if (kind !== 100 || level) data.要求Lv = level;
    if (detail !== "") data.説明 = detail;
    if (row.length > 12) {
        data.能力 = [];
        for (let i = 11; i < row.length - 1; i += 2) data.能力.push(effectInfo(row[i], row[i + 1]));
    }
    const result = 装備(data);
    if (result.length !== row.length || result.some((v, i) => v !== row[i])) {
        throw new Error("変換後の値または型が異なります " + id);
    }
    return data;
}

function objectLine(obj) {
    return "{ " + fields(obj) + " }";
}
function fields(obj) {
    return Object.entries(obj).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(", ");
}

export function format(data, indent = "", label = "装備") {
    const { ID, 名前, 読み, 説明, 能力, ...stats } = data;
    const title = { ID };
    if (名前 !== undefined) title.名前 = 名前;
    if (読み !== undefined) title.読み = 読み;
    const lines = [fields(title)];
    if (Object.keys(stats).length) lines.push(fields(stats));
    if (説明 !== undefined) lines.push(fields({ 説明 }));
    if (能力) {
        const values = 能力.map(e => indent + "        " + objectLine(e)).join(",\n");
        lines.push('"能力": [\n' + values + "\n" + indent + "    ]");
    }
    return label + "({\n" + indent + "    " + lines.join(",\n" + indent + "    ") + "\n" + indent + "})";
}

export function arrayText(row) {
    return "[" + row.map(v => typeof v === "bigint" ? String(v) + "n" : JSON.stringify(v)).join(",") + "]";
}

// 既存の文字列（説明文中の「123n」等を含む）は保持し、配列直下の BigInt だけを識別する。
function parseArray(text) {
    const json = text.replace(/,\s*\]$/, "]").replace(/"(?:\\.|[^"\\])*"|,(?=,)/g, m => m === "," ? ',{"hole":true}' : m)
        .replace(/"(?:\\.|[^"\\])*"|(\d+)n/g, (m, n) => n ? '{"big":"' + n + '"}' : m);
    return JSON.parse(json, (k, v) => v?.hole === true ? undefined : typeof v?.big === "string" ? BigInt(v.big) : v);
}

// 表本体と末尾の追記だけを対象とし、並び順の補助配列・コメント・空き枠はそのまま残す。
export function expand(source, kind = "item") {
    const [table, label] = tablesByFile[kind];
    const declaration = "export const " + table + " = [";
    const assignment = new RegExp("^" + table + "\\[(\\d+)\\] *= *");
    let inside = false;
    return source.split("\n").map(line => {
        const content = line.trimStart();
        if (content.trimEnd() === declaration) inside = true;
        else if (content.startsWith("];")) inside = false;
        const match = assignment.exec(content);
        if (!inside && !match) return line;
        const start = content.slice(match?.[0].length ?? 0);
        if (!/^\[\d+,/.test(start)) return line;
        const raw = /^(\[(?:"(?:\\.|[^"\\])*"|[^"\n])*?\])(?=[,;]?\s*(?:\/\/|$))/.exec(start);
        if (!raw) throw new Error("配列の終端が不明 " + start.slice(0, 40));
        const data = details(parseArray(raw[1]), kind);
        if (match && data.ID !== Number(match[1])) throw new Error("添字不一致 " + data.ID);
        const space = line.slice(0, line.length - content.length);
        return space + (match?.[0] ?? "") + format(data, space, label) + start.slice(raw[1].length);
    }).join("\n");
}

export const header = kind => 'import { ' + tablesByFile[kind][1] + ' } from "./item-record.js";';

export function publish(source, kind = "item") {
    const declaration = header(kind);
    if (!source.includes(declaration)) throw new Error("定義の import がありません " + kind);
    const packed = compact(source).replace(declaration, "");
    if (/^(?:\s*\w+\[\d+\]\s*=\s*)?\s*(?:装備|カード|ペット|矢弾|時限効果)\s*\(/m.test(packed) || !packed.includes("export const " + tablesByFile[kind][0] + " = [")) {
        throw new Error("未変換の定義があります " + kind);
    }
    return packed;
}

// JSON.parse はキーの重複を最後の値で上書きするため、編集ミスを別途検査する。
function parseRecord(json) {
    const data = JSON.parse(json);
    const objects = [];
    for (const [token] of json.matchAll(/"(?:\\.|[^"\\])*"\s*:?|[{}]/g)) {
        if (token === "{") objects.push(new Set());
        if (token === "}") objects.pop();
        if (!token.endsWith(":")) continue;
        const key = JSON.parse(token.slice(0, -1));
        if (objects.at(-1).has(key)) throw new Error("装備ID " + data.ID + "　項目の重複 " + key);
        objects.at(-1).add(key);
    }
    return data;
}

// 1件ずつ括弧の深さを追う。文字列内のカンマ、括弧やエスケープを区別する。
export function compact(source, replaceRecord = (_, packed) => packed) {
    const start = /^[ \t]*(?:(\w+)\[(\d+)\]\s*=\s*)?(装備|カード|時限効果|ペット|矢弾)\(\s*(?=\{)/gm;
    const result = [];
    let pos = 0;
    for (let m; (m = start.exec(source));) {
        const tokens = /"(?:\\.|[^"\\])*"|[{}]/g;
        tokens.lastIndex = start.lastIndex;
        let level = 0;
        for (let token; (token = tokens.exec(source));) {
            if (token[0] === "{") level++;
            if (token[0] === "}" && --level === 0) break;
        }
        const end = tokens.lastIndex;
        const close = /^\s*\)/.exec(source.slice(end));
        if (!close || !end) throw new Error("装備の閉じ括弧を確認してください");
        const data = parseRecord(source.slice(start.lastIndex, end));
        const row = records[m[3]](data);
        if (m[2] && row[0] !== Number(m[2])) throw new Error("装備の添字不一致 " + m[2]);
        const open = source.indexOf(m[3] + "(", m.index);
        const next = end + close[0].length;
        result.push(source.slice(pos, open), replaceRecord(source.slice(open, next), arrayText(row)));
        start.lastIndex = pos = next;
    }
    return result.join("") + source.slice(pos);
}
