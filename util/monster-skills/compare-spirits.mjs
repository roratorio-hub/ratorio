// ブラウザと同じ個体判定・装備式から、精霊由来の組をすべて一覧にする。
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog } from "../../engine/monster/monster-skill.dat.js";
import { monsterSkillModel, calculationGroup } from "../../engine/battle/monster-skill-defaults.js";

const venom = "ベナムフォグ", ray = "Mレイオブジェネシス", cloud = "Mクラウドキル";
const n = value => value.toLocaleString("ja-JP");
const range = values => values.map(n).join("～");
const sections = new Map([[venom, []], [ray, []], [cloud, []]]);
const pending = new Map();
function note(skill, ids, source, reason) {
    for (const id of ids) pending.set(id + "/" + skill, "[" + reason + "](" + source + ")");
}

// 同じ狩場でも発動元を特定できない報告や、鎧で無効にした例を倍率に使わない。
note(venom, [1552], "https://www.kopeya.jp/korokororo/category61/entry782.html", "毒鎧で無効。倍率を判定できない");
note(venom, [1740], "https://ro-eagle.hatenablog.com/entry/2025/08/19/110159", "毒鎧以外での被弾が未確認");
note(venom, [1742, 1753, 1759, 1770], "https://yutenchou.blog.fc2.com/blog-entry-218.html", "イスガルドの概数8～10万に複数個体が該当");
note(ray, [1555, 1556], "https://signion.blog.fc2.com/blog-entry-1898.html", "聖鎧での対策。倍率を判定できない");
note(ray, [1770], "https://blog.sig-fairy.work/entry/2023/09/08/001505", "1,519の連続表示。発動元と耐性が不明");
note(ray, [1767], "https://note.com/great_swan8765/n/n30e7bdca6a88", "聖耐性88%で約2,000。発動元を特定できない");
note(cloud, [1877], "https://darayuku.exblog.jp/245268789", "毒耐性95%で2,200→1,500。発動元を特定できない");
note(cloud, [1902], "https://magicrag.blog.fc2.com/blog-entry-1232.html", "1発約14,000はアースクエイクの値");

function details(check) {
    const link = "[" + (check.kind === "cloudRange" && check.compatible ? "プレイヤー報告のみで自動試算" : check.conditional ? "条件付き自動試算" : "参考試算") + "](" + check.source + ") ";
    if (check.kind === "exactVenom") {
        return link + "[被弾" + n(check.observed) + "](" + check.image + ")。鎧相性100%・ECなしで必要なDEF合計"
            + n(check.requiredDef) + "は未報告";
    }
    if (check.kind === "approximateVenom") return link + "約" + range(check.observed) + "。ECなしで必要なDEF合計は無属性鎧"
        + range(check.neutralDef) + "、闇鎧" + range(check.darkDef);
    if (check.kind === "cloudRange") return link + "約" + range(check.observed) + "。精霊推定で" + range(check.predicted)
        + "。報告両端に合う倍率" + (check.compatible ? range(check.compatible) + "%" : "なし")
        + (check.shared ? "。精霊との共通範囲" + range(check.shared) + "%" : "。精霊との共通範囲なし");
    if (check.kind === "holyResistance") return link + "聖耐性50→95%で" + n(check.observed.before) + "→約"
        + range(check.observed.after) + "。未報告の防御を含む倍率の共通範囲"
        + (check.shared ? range(check.shared) + "%" : "なし") + "。[別キャラ](" + check.otherSource + ")は約" + n(check.observed.other) + "×7";
    throw new Error("照合方法を確認してください");
}

let matches = 0, conditional = 0;
for (const [id] of MonsterObjNew) {
    const catalog = getMonsterSkillCatalog(id);
    for (const [skill, rows] of sections) {
        if (!catalog.skills.includes(skill)) continue;
        const model = monsterSkillModel(id, catalog, skill);
        if (!model?.initial?.sample.spirit) continue;
        const { rate, sample } = model.initial;
        const key = id + "/" + skill;
        const status = model.comparison ? details(model.comparison) : pending.get(key) ?? "個体と技を特定できる数値なし";
        if (model.comparison) matches++;
        if (calculationGroup(model) === "compared") conditional++;
        pending.delete(key);
        rows.push("| #" + id + " " + catalog.name + " | " + n(sample.stats.atk ?? sample.stats.matk)
            + " | [" + n(sample.observations[0].value) + "](" + (sample.otherSource ?? sample.source) + ") | " + n(rate) + "% | " + status + " |");
    }
}
assert.equal(pending.size, 0, "参考資料の個体・使用名を再確認 " + [...pending.keys()].join(", "));
const total = [...sections.values()].reduce((sum, rows) => sum + rows.length, 0);
const lines = [
    "# 上位精霊の測定とプレイヤーの被ダメージ",
    "",
    total + "組のうち、個体と技を特定して数値を照合できたのは" + matches + "組です。うち" + conditional
        + "組を条件付きで自動試算し、残る" + (total - conditional) + "組は参考試算にしています。",
    "",
    "精霊の被ダメージは毒沼が単発、魔法が平均です。Mレイは分割前の合計、Mクラウドキルは1発の倍率です。"
        + "「数値なし」は今回確認した公開資料の範囲です。[計算条件と採否の理由](./measurements.md#上位精霊からの参考試算)を参照してください。",
    "",
];
for (const [skill, rows] of sections) {
    lines.push("## " + skill + "（" + rows.length + "組）", "",
        "| 登録 | " + (skill === venom ? "Atk" : "Matk") + " | 精霊の実測 | 推定倍率 | プレイヤーの報告と判定 |",
        "|---|---:|---:|---:|---|", ...rows, "");
}
lines.push("更新にはリポジトリのルートで `node util/monster-skills/compare-spirits.mjs --write` を実行します。", "");
const markdown = lines.join("\n");
const file = new URL("spirit-comparison.md", import.meta.url);
const option = process.argv[2];
if (option === "--write") await writeFile(file, markdown, "utf8");
else if (option === "--check") {
    const saved = (await readFile(file, "utf8")).replaceAll("\r\n", "\n");
    assert.ok(saved === markdown, "照合一覧に変更があります。根拠を確認して --write で更新してください");
    console.log("精霊由来", total, "組、被弾報告と照合", matches, "組、条件付き自動試算", conditional, "組");
} else process.stdout.write(markdown);
