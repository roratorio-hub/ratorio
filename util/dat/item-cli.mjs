/** 定義ファイルの変換。入力された .dat.js はデータとしてだけ読み取る。 */
import { readFileSync, writeFileSync } from "node:fs";
import { parseDat } from "./parse-dat.mjs";
import { compact, expand, header, publish, tablesByFile } from "./item-source.mjs";

function patch(kind, { source, before, after }) {
    // 既存ツールが変更した行だけを展開。他の装備の改行・キー順などは維持する。
    const oldRows = before.split("\n"), newRows = after.split("\n");
    if (compact(source) !== before || oldRows.length !== newRows.length) {
        throw new Error("データの再読み込みが必要です");
    }
    const changes = new Map();
    for (let i = 0; i < oldRows.length; ++i) {
        if (oldRows[i] === newRows[i]) continue;
        const match = /^(\s*(?:\w+\[\d+\] *= *)?)(\[\d+,.*\])[,;]/.exec(oldRows[i]);
        if (!match || changes.has(match[2])) throw new Error("変更元を特定できません");
        const [table] = tablesByFile[kind];
        const lines = expand("export const " + table + " = [\n" + newRows[i], kind);
        const next = lines.slice(lines.indexOf("\n") + 1 + match[1].length);
        const definition = next.slice(0, next.lastIndexOf("})") + 2);
        changes.set(match[2], oldRows[i].endsWith("\r") ? definition.replaceAll("\n", "\r\n") : definition);
    }
    const result = compact(source, (raw, packed) => changes.get(packed) ?? raw);
    if (compact(result) !== after) throw new Error("変更内容が一致しません");
    return result;
}

function build(mode, kind) {
    const file = new URL("../../engine/equip/" + kind + ".dat.js", import.meta.url);
    const original = readFileSync(file, "utf8");
    const source = mode === "migrate" && !original.includes(header(kind))
        ? header(kind) + "\n" + expand(original, kind) : original;
    const packed = publish(source, kind);
    if (compact(expand(packed, kind)) !== packed) throw new Error(kind + " の往復変換に失敗しました");
    const table = parseDat(packed).tables.get(tablesByFile[kind][0]);
    if (!table?.ids.length) throw new Error(kind + " の定義が見つかりません");
    const seen = new Set();
    for (const [i, id] of table.ids.entries()) {
        if (id !== table.keys[i]) throw new Error(kind + " の位置 " + table.keys[i] + " とID " + id + " が異なります");
        if (seen.has(id)) throw new Error(kind + " のIDが重複しています " + id);
        seen.add(id);
    }
    console.log(kind + ".dat.js", seen.size, "件", Buffer.byteLength(source), "→", Buffer.byteLength(packed), "bytes");
    return { file, source, packed };
}

const [, , mode, kind = "item"] = process.argv;
if (mode === "compact" || mode === "expand") {
    const input = readFileSync(0, "utf8");
    const preamble = "export const " + tablesByFile[kind][0] + " = [\n";
    process.stdout.write(mode === "compact" ? compact(input) : expand(preamble + input, kind).slice(preamble.length));
} else if (mode === "patch") {
    process.stdout.write(patch(kind, JSON.parse(readFileSync(0, "utf8"))));
} else if (["check", "publish", "migrate"].includes(mode)) {
    const files = Object.keys(tablesByFile).map(key => build(mode, key));
    // 全ファイルの検査が成功したときだけ書き込む。publish は公開用コピーでのみ実行。
    for (const { file, source, packed } of files) {
        if (mode === "publish") writeFileSync(file, packed);
        if (mode === "migrate") writeFileSync(file, source);
    }
} else {
    throw new Error("check / migrate / publish / compact / expand / patch を指定してください");
}
