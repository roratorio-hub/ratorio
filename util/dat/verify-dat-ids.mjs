/**
 * dat ファイルの ID が動いていないかを検証する。
 *
 * ID（`export const X_ID_Y = N;` と、行の先頭の値）は、セーブデータのURL・アイテム/カードの
 * 参照・時限効果の元データなど、あらゆる場所へ数値のまま埋め込まれる。途中に行を挿入して
 * 後続の ID をずらす、定数の値を書き換える、といった事故は、見た目では分からず計算結果も
 * ほぼ変わらないまま、既存のセーブデータの解釈だけを壊す。ベース（git）と突き合わせて検出する。
 *
 * 対象: engine/ 以下の *.dat.js と engine/runtime/common.js
 *
 * 検証する内容:
 *   1. 定数の不変性   ベースにある整数定数の値が変わっていない・消えていないか
 *   2. 行の整合       `Name[N] = [M, ...]` の形の追記行で N と M が一致しているか
 *   3. 行IDの不変性   ベースにある行IDが消えていない・ID付き表で行IDと位置の対応が崩れていないか
 *   4. 重複           ベースに無かった重複IDが増えていないか
 *   5. 追加の報告     新しく増えた定数と行
 *
 * 追記行の検証2は、行の先頭の値が ID である表（「export const Name = [」で本体を持つ表）だけが対象。
 * `zokusei[1] = [0, ...]` のように、先頭の値が ID でない追記だけの表は対象外にする。
 *
 * 「ID付き表」= ベース時点で、行の先頭の値がその行の位置（配列リテラルの何番目か）に一致していた表、
 * または追記行 `Name[N] = [N, ...]` がすべて整合していた表。w_SE のように先頭の値が ID でない表は、
 * 自動的に検証3・4の対象外になる（セット定義は編集で先頭の値が変わるのが正常）。
 *
 * 定数の改名（値が同じで名前だけ変わった）は失敗にせず、報告にとどめる。
 *
 * 実行: node util/dat/verify-dat-ids.mjs [--base <ref>]
 *   --base 省略時は dev（解決できなければ HEAD）と比較する。
 *
 * 終了コード: 問題なしで 0、要修正の差異があれば 1
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENGINE_REL = 'engine';
const ENGINE_DIR = join(REPO, ENGINE_REL);
const EXTRA_FILES = ['runtime/common.js'];

// ---- git ヘルパ ----

function git(args) {
    return execFileSync('git', ['-C', REPO, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
}

/** ベースに存在しないファイルは null（= 新規ファイル）。 */
function gitShow(ref, relPath) {
    try {
        return execFileSync('git', ['-C', REPO, 'show', `${ref}:${relPath}`], {
            encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch {
        return null;
    }
}

function resolves(ref) {
    try { git(['rev-parse', '--verify', '--quiet', ref]); return true; } catch { return false; }
}

// ---- パーサ ----

const RE_CONST = /^export const\s+([A-Za-z_$][\w$]*)\s*=\s*(-?\d+)\s*;/;
const RE_TABLE_OPEN = /^export const\s+([A-Za-z_$][\w$]*)\s*=\s*\[\s*$/;
const RE_TABLE_CLOSE = /^\]\s*;?\s*$/;
const RE_ROW = /^\s*\[\s*(-?\d+)\s*,/;
const RE_HOLE = /^\s*,\s*(?:\/\/.*)?$/;
const RE_ASSIGN = /^\s*([A-Za-z_$][\w$]*)\[(\d+)\]\s*=\s*\[\s*(-?\d+)\s*,/;

/**
 * dat ファイルを読み、定数・表ごとの行ID・追記行の不整合を集める。
 * 表の本体は「export const Name = [」から「];」までで、1行に1行（レコード）を書く形式を前提にする。
 */
function parseDat(src) {
    const consts = new Map();
    const tables = new Map(); // name → { ids: number[], positional: boolean, literal: boolean, mismatch: string[] }
    let current = null;
    let position = 0;

    const table = (name) => {
        if (!tables.has(name)) tables.set(name, { ids: [], positional: true, literal: false, mismatch: [], assigns: 0 });
        return tables.get(name);
    };

    for (const line of src.split('\n')) {
        if (current) {
            if (RE_TABLE_CLOSE.test(line)) { current = null; continue; }
            if (RE_HOLE.test(line)) { current.positional = false; position++; continue; }
            const r = RE_ROW.exec(line);
            if (r) {
                const id = Number(r[1]);
                current.literal = true;
                current.ids.push(id);
                if (id !== position) current.positional = false;
                position++;
            }
            continue;
        }
        const open = RE_TABLE_OPEN.exec(line);
        if (open) { current = table(open[1]); position = 0; continue; }
        const c = RE_CONST.exec(line);
        if (c) { consts.set(c[1], c[2]); continue; }
        const a = RE_ASSIGN.exec(line);
        if (a) {
            const [, name, idx, id] = a;
            const t = table(name);
            t.assigns++;
            if (idx !== id) t.mismatch.push(`${name}[${idx}] の先頭の値が ${id}`);
            t.ids.push(Number(id));
        }
    }
    return { consts, tables };
}

/** 先頭の値が ID として使われている表か（位置と一致、または追記行がすべて整合）。 */
function isIdTable(t) {
    if (t.ids.length === 0) return false;
    return (t.literal && t.positional) || (t.assigns > 0 && t.mismatch.length === 0);
}

function duplicates(ids) {
    const seen = new Set();
    const dup = new Set();
    for (const id of ids) (seen.has(id) ? dup : seen).add(id);
    return dup;
}

// ---- ベース断面の決定 ----

const baseArg = process.argv.indexOf('--base');
let base = baseArg >= 0 ? process.argv[baseArg + 1] : null;
if (!base) base = resolves('dev') ? 'dev' : 'HEAD';
if (!resolves(base)) {
    console.error(`✗ ベース '${base}' を解決できない。--base <ref> で指定すること。`);
    process.exit(1);
}

// ---- 収集 ----

const files = [
    ...readdirSync(ENGINE_DIR, { recursive: true }).filter((f) => f.endsWith('.dat.js')),
    ...EXTRA_FILES,
].map((f) => f.split('\\').join('/')).sort();

const fail = { changed: [], removed: [], assign: [], idRemoved: [], idMoved: [], dup: [] };
const info = { added: [], renamed: [], newRows: 0, newFiles: [] };
let nConsts = 0;
let nRows = 0;
let nIdTables = 0;

for (const f of files) {
    const rel = `${ENGINE_REL}/${f}`;
    const cur = parseDat(readFileSync(join(ENGINE_DIR, f), 'utf8'));
    nConsts += cur.consts.size;
    for (const t of cur.tables.values()) nRows += t.ids.length;
    for (const t of cur.tables.values()) {
        if (t.literal) for (const m of t.mismatch) fail.assign.push(`${f}: ${m}`);
    }

    const baseSrc = gitShow(base, rel);
    if (baseSrc === null) { info.newFiles.push(f); continue; }
    const old = parseDat(baseSrc);

    // 検証1: 定数
    const renamedTo = new Set();
    for (const [name, value] of old.consts) {
        if (cur.consts.has(name)) {
            if (cur.consts.get(name) !== value) fail.changed.push(`${f}: ${name}  ${value} → ${cur.consts.get(name)}`);
            continue;
        }
        const to = [...cur.consts].find(([n, v]) => v === value && !old.consts.has(n) && !renamedTo.has(n));
        if (to) { renamedTo.add(to[0]); info.renamed.push(`${f}: ${name} → ${to[0]}（値 ${value}）`); }
        else fail.removed.push(`${f}: ${name}（値 ${value}）が消えた`);
    }
    for (const [name, value] of cur.consts) {
        if (!old.consts.has(name) && !renamedTo.has(name)) info.added.push(`${f}: ${name} = ${value}`);
    }

    // 検証3・4: 行ID
    for (const [name, oldTable] of old.tables) {
        const curTable = cur.tables.get(name);
        const oldIds = new Set(oldTable.ids);
        if (!isIdTable(oldTable)) continue;
        if (!curTable) { fail.idRemoved.push(`${f}: 表 ${name} が消えた`); continue; }
        const curIds = new Set(curTable.ids);
        const gone = [...oldIds].filter((id) => !curIds.has(id));
        if (gone.length) fail.idRemoved.push(`${f}: ${name} の行ID ${gone.slice(0, 8).join(', ')}${gone.length > 8 ? ` ほか${gone.length - 8}件` : ''} が消えた`);
        if (oldTable.literal && oldTable.positional && !curTable.positional) {
            fail.idMoved.push(`${f}: ${name} は行の先頭の値と位置が一致する表だったが、ずれた（途中への挿入・削除・欠番の追加）`);
        }
        const oldDup = duplicates(oldTable.ids);
        const newDup = [...duplicates(curTable.ids)].filter((id) => !oldDup.has(id));
        if (newDup.length) fail.dup.push(`${f}: ${name} に重複した行ID ${newDup.slice(0, 8).join(', ')}`);
        info.newRows += [...curIds].filter((id) => !oldIds.has(id)).length;
        nIdTables++;
    }
}

// ---- 報告 ----

console.log(`ベース: ${base}`);
console.log(`対象  : ${files.length} ファイル / 整数定数 ${nConsts} 件・表の行 ${nRows} 件（ID付きの表 ${nIdTables} 本）`);

function report(label, list, limit = 40) {
    if (!list.length) return;
    console.log(`\n${label} ${list.length} 件:`);
    for (const x of list.slice(0, limit)) console.log(`    ${x}`);
    if (list.length > limit) console.log(`    ... 他 ${list.length - limit} 件`);
}

let ng = false;
for (const [label, list] of [
    ['✗ 値が変わった定数（既存データの解釈が壊れる恐れ・要修正）', fail.changed],
    ['✗ 消えた定数（要修正）', fail.removed],
    ['✗ `Name[N] = [M, ...]` の N と先頭の値が食い違う行（要修正）', fail.assign],
    ['✗ 消えた行ID（要修正）', fail.idRemoved],
    ['✗ 位置とIDの対応が崩れた表（途中への挿入などでIDがずれた恐れ・要修正）', fail.idMoved],
    ['✗ 新しく増えた重複ID（要修正）', fail.dup],
]) {
    if (list.length) { ng = true; report(label, list); }
}

report('△ 追加された定数（末尾追加かを確認すること）', info.added);
report('△ 改名された定数（値は同じ。参照側が追随しているかを確認すること）', info.renamed);
report('△ ベースに無い新規ファイル', info.newFiles);
if (info.newRows) console.log(`\n△ 追加された行ID ${info.newRows} 件`);

if (ng) {
    console.error('\n✗ 要修正の差異がある。');
    process.exit(1);
}
console.log('\n✓ 既存の定数・行IDは動いていない。');
