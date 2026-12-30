// 標本環境56体のみ。公式照合帳のID・名前・属性と更新前の行を確認して数値列を更新する。
// https://ragnarokonline.gungho.jp/cms/news/biosphere-renewal2606
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const [file, mode] = process.argv.slice(2);
assert.ok(file && ["--check", "--write"].includes(mode), "node util/monster-skills/biosphere.mjs <report.json> --check|--write");
const report = JSON.parse(await readFile(file, "utf8"));
const path = new URL("../../engine/monster/monster.dat.js", import.meta.url);
const original = await readFile(path, "utf8");
if (mode === "--write") {
    assert.equal(createHash("sha256").update(original).digest("hex"), report.source.calculatorHash,
        "照合後に表が変わっています。照合帳を作り直してください");
}
const seen = new Set();
let changed = 0;
const updated = original.replace(/^([ \t]*\[)(20\d\d),"([^"]+)",([^\]\r\n]+)(\],?)/gm,
    (line, prefix, number, name, data, suffix) => {
        const id = Number(number);
        if (id < 2004 || id > 2059) return line;
        const mob = report.mobs[id];
        const [key] = mob.keys;
        const official = report.official[key];
        const label = "#" + id + " " + name;
        assert.ok(!seen.has(id) && mob.id === id && mob.keys.length === 1 && key.startsWith("ECO_"), label);
        assert.ok(["change", "exact"].includes(mob.state) && official.key === key && official.ids.length === 1, label);
        assert.ok(official.name === name && mob.name === name && !official.conflict.length, label);
        assert.equal(official.property, mob.property, label);
        assert.equal(official.kind, "BOSS", label);
        assert.equal(official.verifiedFields.length, 13, label);
        const fields = [number, '"' + name + '"', ...data.split(",")];
        for (const i of [0, 8, 9, 10]) assert.equal(mob.stats[i], official.stats[i], label + " Lv・Atk・Matk・射程の変更は要再検証");
        const values = [...official.stats, ...official.res];
        assert.ok(values.length === 15 && values.every(v => Number.isSafeInteger(v) && v >= 0), label);
        const cols = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 24, 25];
        const hit = () => 200 + Number(fields[2]) + Number(fields[8]);
        const flee = () => 145 + Number(fields[2]) + Number(fields[7]);
        assert.equal(Number(fields[32]), hit(), label);
        assert.equal(Number(fields[33]), flee(), label);
        cols.forEach((col, i) => { fields[col] = String(values[i]); });
        fields[32] = String(hit());
        fields[33] = String(flee());
        seen.add(id);
        const next = prefix + fields.join(",") + suffix;
        if (line !== next) changed++;
        return next;
    });
assert.equal(seen.size, 56);
console.log("標本環境", seen.size, "体、差分", changed, "体");
if (mode === "--check") assert.equal(changed, 0);
else if (changed) await writeFile(path, updated, "utf8");
