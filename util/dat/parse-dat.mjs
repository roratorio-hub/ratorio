/**
 * dat ファイルから、整数定数と表の行（添字と先頭の値）を読み取る。verify-dat-ids.mjs が使う。
 * アプリが読み込む表と一致することは tests/engine/dat-id-parser.test.ts で検査する。
 */

const RE_CONST = /^export const\s+([A-Za-z_$][\w$]*)\s*=\s*(-?\d+)\s*;/;
/** 表の書き出し。`export const Name = [` か `a.b.name = [` で改行するもの。 */
const RE_TABLE_OPEN = /^\s*(?:export const\s+([A-Za-z_$][\w$]*)|([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+))\s*=\s*\[\s*$/gm;
const RE_ASSIGN = /^\s*([A-Za-z_$][\w$.]*)\[(\d+)\]\s*=\s*\[\s*(-?\d+)\s*[,\]]/;
const RE_STRING_OR_COMMENT = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
/** 表の本体を区切る字句。文字列は1語として扱い、中の括弧や `,` を数えない。 */
const RE_TOKEN = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|[[\](){},]|[^\s[\](){},"'`]+/g;

/** 文字列を残してコメントを除く（改行は残す）。 */
function stripComments(src) {
    return src.replace(RE_STRING_OR_COMMENT, (m, str) => str ?? m.replace(/[^\n]/g, ''));
}

/**
 * 表の本体を from（開き括弧の直後）から読み、行の位置と先頭の値を table に足す。
 * 行の区切りは括弧の深さで判定するので、改行や字下げの仕方に依存しない。
 * 戻り値は対応する閉じ括弧の次の位置。閉じ括弧が無ければ null。
 */
function readRows(src, from, table) {
    const tokens = new RegExp(RE_TOKEN);
    tokens.lastIndex = from;
    let depth = 1;
    let position = 0;
    let hasElement = false; // 現在の位置に要素があるか（無いまま `,` が来たら欠番）
    let rowStart = false;   // 直前の字句が行の開き括弧か

    for (let m; (m = tokens.exec(src));) {
        const token = m[0];
        if (rowStart && /^-?\d+$/.test(token)) {
            const id = Number(token);
            table.literal = true;
            table.ids.push(id);
            table.keys.push(position);
            if (id !== position) table.positional = false;
        }
        rowStart = depth === 1 && token === '[';

        if (depth === 1 && token === ',') {
            if (!hasElement) table.positional = false;
            hasElement = false;
            position++;
            continue;
        }
        if (token === '[' || token === '{' || token === '(') depth++;
        else if (token === ']' || token === '}' || token === ')') depth--;
        if (depth === 0) return tokens.lastIndex;
        hasElement = true;
    }
    return null;
}

/**
 * dat ファイルを読み、定数・表ごとの行ID・追記行の不整合を集める。
 * 閉じ括弧が見つからない表は後ろを検査できないので、unread に入れる。
 */
export function parseDat(source) {
    const src = stripComments(source);
    const consts = new Map();
    const tables = new Map(); // name → { ids, keys, positional, literal, mismatch, assigns }
    const unread = [];

    const table = (name) => {
        if (!tables.has(name)) tables.set(name, { ids: [], keys: [], positional: true, literal: false, mismatch: [], assigns: 0 });
        return tables.get(name);
    };

    /** 表の外の行（定数と追記行）を読む。 */
    const readStatements = (text) => {
        for (const line of text.split('\n')) {
            const c = RE_CONST.exec(line);
            if (c) { consts.set(c[1], c[2]); continue; }
            const a = RE_ASSIGN.exec(line);
            if (a) {
                const [, name, idx, id] = a;
                const t = table(name);
                t.assigns++;
                if (idx !== id) t.mismatch.push(`${name}[${idx}] の先頭の値が ${id}`);
                t.ids.push(Number(id));
                t.keys.push(Number(idx));
            }
        }
    };

    const opens = new RegExp(RE_TABLE_OPEN);
    let done = 0;
    for (let open; (open = opens.exec(src));) {
        const name = open[1] ?? open[2];
        readStatements(src.slice(done, open.index));
        const end = readRows(src, src.indexOf('[', open.index) + 1, table(name));
        if (end === null) { unread.push(`表 ${name} の閉じ括弧が無い`); return { consts, tables, unread }; }
        done = opens.lastIndex = end;
    }
    readStatements(src.slice(done));
    return { consts, tables, unread };
}

/** 配列の直下の要素を分ける。入れ子、文字列、関数の引数中のカンマは無視する。 */
function arrayElements(text) {
    const values = [];
    if (!text?.startsWith('[')) throw new Error('配列がありません');
    let depth = 0;
    let start = 1;
    for (const { 0: token, index } of text.matchAll(RE_TOKEN)) {
        if (depth === 1 && (token === ',' || token === ']')) {
            const value = text.slice(start, index).trim();
            if (value || token === ',') values.push(value);
            if (token === ']') return values;
            start = index + 1;
        }
        if ('[({'.includes(token)) depth++;
        if ('])}'.includes(token)) depth--;
    }
    throw new Error('配列の閉じ括弧がありません');
}

/** 習得スキルはIDではなく職別の配列位置にLvを保存する（#1043）。 */
export function parseLearnedSkillSlots(jobSource, skillConsts) {
    const src = stripComments(jobSource);
    const open = /g_constDataManager\.jobDataManager\.sourceArray\s*=\s*(?=\[)/.exec(src);
    if (!open) throw new Error('職業表がありません');
    const jobs = new Map();
    for (const row of arrayElements(src.slice(open.index + open[0].length))) {
        const fields = arrayElements(row);
        if (!/^\d+$/.test(fields[0])) throw new Error('職業IDを取得できません');
        const id = Number(fields[0]);
        // MIG_JOB_DATA_INDEX_LEARN_SKILL_ID_ARRAY = 9
        const slots = arrayElements(fields[9]).map((token, index) => {
            const value = skillConsts.get(token) ?? token;
            if (!/^\d+$/.test(value)) throw new Error('職業ID ' + id + ' 習得枠 ' + index + ' を解釈できません: ' + token);
            return Number(value);
        });
        jobs.set(id, slots);
    }
    return jobs;
}

/** 既存職は末尾への追加のみ許可。途中挿入・削除・入替は最初の不一致を報告する。 */
export function compareLearnedSkillSlots(before, after) {
    const problems = [];
    for (const [id, slots] of after) {
        if (slots.length > 200) problems.push('職業ID ' + id + ': 保存上限200枠を超えています');
    }
    for (const [id, old] of before) {
        const slots = after.get(id) ?? [];
        const i = old.findIndex((value, index) => value !== slots[index]);
        if (i >= 0) problems.push('職業ID ' + id + ' 習得枠 ' + i + ': ' + old[i] + ' → ' + (slots[i] ?? 'なし'));
    }
    return problems;
}
