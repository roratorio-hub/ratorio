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
 *   6. 習得スキル     職別の既存保存枠が同じスキルIDを指し、200枠以内か
 *
 * 「ID付き表」= ベース時点で、行の先頭の値がその行の位置（配列リテラルの何番目か）に一致していた表、
 * または追記行 `Name[N] = [N, ...]` がすべて整合していた表。検証2〜4はこの表が対象。
 * `zokusei[1] = [0, ...]` や w_SE のように先頭の値が ID でない表は対象外になる
 * （セット定義は編集で先頭の値が変わるのが正常）。ただし w_SE は添字がセットIDなので、
 * 添字の重複（後の定義が前を消す）は検証4で見る。
 *
 * 定数の改名（値が同じで名前だけ変わった）は失敗にせず、報告にとどめる。
 *
 * 検出できないもの: 途中に行を挿入して後続の番号を振り直した場合（IDの集合は末尾が増えるだけになる）。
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
import { parseDat, parseLearnedSkillSlots, compareLearnedSkillSlots } from './parse-dat.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENGINE_REL = 'engine';
const ENGINE_DIR = join(REPO, ENGINE_REL);
const EXTRA_FILES = ['runtime/common.js'];

/** 添字が ID だが、行の先頭の値は ID でない表。 */
const INDEX_KEYED_TABLES = new Set(['w_SE']);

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

/** ベースには無かった重複。 */
function addedDuplicates(oldIds, curIds) {
    const oldDup = duplicates(oldIds);
    return [...duplicates(curIds)].filter((id) => !oldDup.has(id));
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

const fail = { unread: [], changed: [], removed: [], assign: [], idRemoved: [], idMoved: [], dup: [], learned: [] };
const info = { added: [], renamed: [], newRows: 0, newFiles: [] };
let nConsts = 0;
let nRows = 0;
let nIdTables = 0;

for (const f of files) {
    const rel = `${ENGINE_REL}/${f}`;
    const currentSource = readFileSync(join(ENGINE_DIR, f), 'utf8');
    const cur = parseDat(currentSource);
    nConsts += cur.consts.size;
    for (const t of cur.tables.values()) nRows += t.ids.length;
    for (const m of cur.unread) fail.unread.push(`${f}: ${m}`);

    const baseSrc = gitShow(base, rel);
    if (baseSrc === null) { info.newFiles.push(f); continue; }
    const old = parseDat(baseSrc);

    if (f === 'data/mig.job.dat.js') {
        try {
            const skillFile = 'skill/skill.dat.js';
            const before = parseDat(gitShow(base, ENGINE_REL + '/' + skillFile) ?? '').consts;
            const after = parseDat(readFileSync(join(ENGINE_DIR, skillFile), 'utf8')).consts;
            fail.learned.push(...compareLearnedSkillSlots(
                parseLearnedSkillSlots(baseSrc, before),
                parseLearnedSkillSlots(currentSource, after),
            ));
        } catch (error) {
            fail.unread.push(f + ': ' + error.message);
        }
    }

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

    // 検証2〜4: 行ID
    for (const [name, oldTable] of old.tables) {
        const curTable = cur.tables.get(name);
        const oldIds = new Set(oldTable.ids);
        if (INDEX_KEYED_TABLES.has(name) && curTable) {
            const newDupKeys = addedDuplicates(oldTable.keys, curTable.keys);
            if (newDupKeys.length) fail.dup.push(`${f}: ${name} に重複した添字 ${newDupKeys.slice(0, 8).join(', ')}`);
        }
        if (!isIdTable(oldTable)) continue;
        if (!curTable) { fail.idRemoved.push(`${f}: 表 ${name} が消えた`); continue; }
        for (const m of curTable.mismatch) fail.assign.push(`${f}: ${m}`);
        const curIds = new Set(curTable.ids);
        const gone = [...oldIds].filter((id) => !curIds.has(id));
        if (gone.length) fail.idRemoved.push(`${f}: ${name} の行ID ${gone.slice(0, 8).join(', ')}${gone.length > 8 ? ` ほか${gone.length - 8}件` : ''} が消えた`);
        if (oldTable.literal && oldTable.positional && !curTable.positional) {
            fail.idMoved.push(`${f}: ${name} は行の先頭の値と位置が一致する表だったが、ずれた（途中への挿入・削除・欠番の追加）`);
        }
        const newDup = addedDuplicates(oldTable.ids, curTable.ids);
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
    ['✗ 読み取れない表（行を検査できていない。dat の書き方かこのツールを直す）', fail.unread],
    ['✗ 値が変わった定数（既存データの解釈が壊れる恐れ・要修正）', fail.changed],
    ['✗ 消えた定数（要修正）', fail.removed],
    ['✗ `Name[N] = [M, ...]` の N と先頭の値が食い違う行（要修正）', fail.assign],
    ['✗ 消えた行ID（要修正）', fail.idRemoved],
    ['✗ 位置とIDの対応が崩れた表（途中への挿入などでIDがずれた恐れ・要修正）', fail.idMoved],
    ['✗ 新しく増えた重複ID（要修正）', fail.dup],
    ['✗ 習得スキルの保存位置（末尾追加または移行処理を確認）', fail.learned],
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
