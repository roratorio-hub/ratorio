import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { mvpAttacks, attackExamples, examplePlan, referenceRates } from "../../engine/battle/monster-mvp-attacks.js";
import { listedExamples } from "../../engine/battle/monster-skill-examples.js";
import { isRangeEstimate } from "../../engine/battle/monster-skill-defaults.js";
import { findBosses } from "../../engine/battle/monster-boss-search.js";

const rows = mvpAttacks();
const members = findBosses("", "mvp");
const count = (list, field = "id") => new Set(list.map(r => r[field])).size;
const groups = Object.groupBy(rows, r => r.id);
const official = rows.filter(r => !r.reportOnly);
const formulas = official.filter(r => !r.recorded);
const automatic = formulas.filter(r => r.automatic);
const ranges = automatic.filter(r => isRangeEstimate(r.model));
const others = automatic.filter(r => !ranges.includes(r));
const onlyRange = members.filter(m => ranges.some(r => r.id === m.id) && !others.some(r => r.id === m.id));
const pending = formulas.filter(r => !r.automatic);
const records = official.filter(r => r.recorded);
const reference = pending.filter(r => r.plan);
const limits = pending.filter(r => r.limit);
const examples = new Set(pending.filter(row =>
    attackExamples(row.name).some(s => s.id !== row.id && examplePlan(row, s))));
const listed = new Set(pending.filter(row => listedExamples(row.id, row.name, row.model).length));
const none = new Set(members.map(r => r.id));
for (const row of automatic) none.delete(row.id);
assert.equal(count(official), members.length);
assert.equal(official.length, automatic.length + records.length + reference.length + limits.length);
assert.equal(new Set(rows.map(r => r.id + "/" + r.name)).size, rows.length);
for (const row of rows) assert.equal([row.plan, row.limit, row.recorded].filter(Boolean).length, 1, row.id + row.name);

// 他個体の比較などは重複し得るので、未解決数は個体×技ごとに一度だけ数える。
const unresolved = pending.filter(row => row.limit && !examples.has(row) && !listed.has(row) &&
    !row.review && !referenceRates(row).length);
const tracking = new Set([...none, ...onlyRange.map(m => m.id)]);
const priority = unresolved.filter(row => tracking.has(row.id));
const unmodeled = records.filter(row => tracking.has(row.id));
const targets = pending.filter(row => tracking.has(row.id));
const lines = [
    "# MVPの攻撃とHP減少の全件一覧", "",
    "計算機のMVPマップ全" + members.length + "体を対象に、個体と技名の組を数えます。反射や状態異常を含みます。",
    "公式の使用欄にある攻撃候補は" + count(official, "name") + "種・" + official.length + "組。これに使用欄にないプレイヤー報告" +
        (rows.length - official.length) + "組を加え、画面で確認できるのは" + rows.length + "組です。", "",
    "[吸血とイービルランド2種の検証](./drain.md)では最大HP割合と固定値の仮説を比較できます。", "",
    "| 試算方法 | 体数 | 技数 | 組数 |", "|---|---:|---:|---:|",
    ...[["自動試算", automatic], ["条件や仮のLvで比較", reference], ["致死条件から逆算", limits],
        ["被弾値を記録", records], ["公式使用欄外の報告", rows.filter(r => r.reportOnly)]]
        .map(([label, v]) => "| " + [label, count(v), count(v, "name"), v.length].join(" | ") + " |"),
    "",
    "体数と技数には重複があります。自動には未実測の掲載Lv、共通初撃、命中数・距離や他個体の倍率を仮定した幅も含みます。記録のみの技の中には現在の仕様でHP被害があるか不明な候補もあります。",
    "全" + members.length + "体中" + count(automatic) + "体で1技以上を自動試算できます。全技の自動試算や実測の完了を示す値ではありません。",
    "自動以外の試算対象" + pending.length + "組のうち、同名技の報告例があるのは" + examples.size +
        "組、保留中の掲載Lvがあるのは" + pending.filter(r => r.review).length + "組です。両方ある組もあります。",
    "命中数・距離・他個体の倍率による試算は" + ranges.length + "組です。この幅を除くと自動試算は" + count(others) + "体・" + others.length + "組です。", "",
    "## 命中数・距離・他個体の倍率の仮定のみのMVP", "",
    "自動試算がこの仮定に限られる" + onlyRange.length + "体です。ボス検索で「MVP・命中数・距離・他個体の倍率の仮定のみ」を選択できます。", "",
    "| 計算機ID・MVP | 要測定の攻撃 |", "|---|---|",
    ...onlyRange.map(m => "| #" + m.id + " " + m.name + " | " + ranges.filter(r => r.id === m.id).map(r => r.name).join("、") + " |"), "",
    "操作と採用根拠は[Vit・石化耐性と物理4技](./mvp-50.md)、[45体の被弾照合と比較](./mvp-45-observations.md)、[同名の魔法](./spell-cases.md)、[HP割合・毒沼・十字攻撃](./mvp-1.md)、[物理・複合技](./mvp-4.md)、[属性攻撃・ブレス](./mvp-7.md)と[連続魔法・距離](./mvp-20.md)、攻撃候補以外の分類は[使用名の監査](./attack-audit.md)を参照してください。", "",
    "## 優先調査中のMVPで比較元も見つかっていない技", "",
    "仮定のみのMVPと自動試算のないMVPの計" + tracking.size + "体では、数値入力などが必要な試算式が" + targets.length + "組あります。うち" + (targets.length - priority.length) +
        "組は仮のLv・報告・掲載値などを使って比較できます。残り" + priority.length + "組は致死条件の逆算までです。" +
        (unmodeled.length ? "ほかに" + unmodeled.length + "組が被弾値の記録だけです。" : "") + "比較できる組も実測による裏付けが必要です。", "",
    "| 計算機ID・MVP | 使用名 | 確認する値 |", "|---|---|---|",
    ...[...priority, ...unmodeled].sort((a, b) => a.id - b.id).map(r =>
        "| #" + r.id + " " + r.enemy + " | " + r.name + " | " + (r.limit?.alternatives?.map(a => a.unit).join(" ／ ") ?? r.limit?.unit ?? "HP被害の有無と被弾値") + " |"),
    "", "## 個体別", "",
    "同名技の被弾例とは別に、他の敵で掲載されたLvを使った比較は" + count([...listed]) + "体・" + listed.size +
        "組です。優先調査中のMVPのうち" + count([...listed].filter(row => tracking.has(row.id))) + "体で利用できます。", "",
    "技名の後の「例」は同名技の比較元、「他Lv」は他の敵の掲載Lv、「保」は使用欄と差のある掲載表、「参」は不死鎧や掲載倍率などの参考値あり。立証済みの倍率を表す印ではありません。", "",
    "| 計算機ID・MVP | 自動 | 条件比較 | 逆算 | 記録のみ | 使用欄外 |", "|---|---|---|---|---|---|",
];
for (const { id, name } of members) {
    const names = predicate => groups[id].filter(predicate).map(r => {
        const flags = [examples.has(r) && "例", listed.has(r) && "他Lv", r.review && "保", referenceRates(r).length && "参"].filter(Boolean);
        return r.name + (flags.length ? "〔" + flags.join("・") + "〕" : "");
    }).join("、") || "―";
    lines.push("| " + ["#" + id + " " + name, names(r => r.automatic && !r.reportOnly),
        names(r => r.plan && !r.automatic && !r.reportOnly), names(r => r.limit && !r.reportOnly),
        names(r => r.recorded && !r.reportOnly), names(r => r.reportOnly)].join(" | ") + " |");
}
lines.push("", "## 技別", "", "| 使用名 | 自動 | 条件比較 | 逆算 | 記録のみ | 使用欄外 | 計 |", "|---|---:|---:|---:|---:|---:|---:|");
for (const [name, v] of Object.entries(Object.groupBy(rows, r => r.name)).sort(([a], [b]) => a.localeCompare(b, "ja"))) {
    const n = pred => v.filter(r => !r.reportOnly && pred(r)).length;
    lines.push("| " + [name, n(r => r.automatic), n(r => r.plan && !r.automatic), n(r => r.limit), n(r => r.recorded),
        v.filter(r => r.reportOnly).length, v.length].join(" | ") + " |");
}
const file = new URL("./mvp-attacks.md", import.meta.url);
const markdown = lines.join("\n") + "\n";
const option = process.argv[2];
assert.ok(process.argv.length <= 3 && [undefined, "--check", "--write"].includes(option));
if (option === "--write") await writeFile(file, markdown, "utf8");
else if (option === "--check") {
    assert.ok((await readFile(file, "utf8")).replaceAll("\r\n", "\n") === markdown, "MVPの攻撃一覧を --write で更新してください");
    console.log("MVPの攻撃一覧は計算条件と一致しました");
} else process.stdout.write(markdown);
