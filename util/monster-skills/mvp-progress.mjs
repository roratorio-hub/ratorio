// 追加するたびに母集団が縮まないよう、調査開始時の未対応MVPを計算機のIDで固定する。
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { g_MonsterMapDataArray, MONSTER_MAP_ID_MVP_MONSTER } from "../../engine/monster/monstermap.dat.js";
import { getMonsterSkillCatalog } from "../../engine/monster/monster-skill.dat.js";
import { automaticGroup, calculationGroup, monsterSkillModel, reviewSkillModel, isRangeEstimate } from "../../engine/battle/monster-skill-defaults.js";

const baseline = [
    38, 228, 256, 281, 294, 374, 399, 422, 456, 490, 569, 574, 592, 619,
    624, 665, 995, 1029, 1030, 1031, 1032, 1033, 1035, 1036, 1038, 1039, 1040, 1041,
    1060, 1079, 1159, 1165, 1174, 1180, 1197, 1204, 1226, 1237, 1242, 1257, 1266, 1267,
    1275, 1298, 1337, 1347, 1413, 1414, 1416, 1441, 1469, 1470, 1498, 1528, 1593, 1775,
    1856, 1858, 1860, 1862, 1863, 1864, 1865, 1866, 1867, 1868, 1869, 1870, 1879, 1884,
    1893, 1910, 2010, 2015, 2024, 2029, 2041, 2050, 2052, 2061, 2063, 2065, 2067, 2073,
    2086, 2090, 2100, 2108, 2116, 2122, 2127, 2146, 2147, 2149, 2150, 2152, 2153, 2154,
    2155, 2156, 2157, 2222, 2223, 2224, 2275, 2276, 2277, 2279, 2280, 2291, 2307, 2322,
    2333, 2334, 2335, 2336, 2337, 2338, 2340, 2341, 2342, 2343, 2345, 2346, 2347, 2348,
    2349, 2350, 2369, 2382, 2529,
];
// 176/268体に対応した段階で残っていた92体。後から対応数が変わっても分母を維持する。
const followUp = new Set([
    228, 374, 574, 592, 619, 624, 1029, 1031, 1032, 1033, 1035, 1038, 1039, 1040,
    1041, 1180, 1257, 1266, 1267, 1275, 1298, 1337, 1413, 1414, 1416, 1469, 1470, 1775,
    1858, 1860, 1862, 1863, 1864, 1865, 1867, 1868, 1869, 1870, 1879, 1884, 1893, 1910,
    2010, 2015, 2024, 2041, 2050, 2052, 2061, 2063, 2073, 2086, 2090, 2100, 2108, 2116,
    2122, 2127, 2146, 2147, 2149, 2150, 2152, 2153, 2154, 2155, 2156, 2157, 2222, 2223,
    2224, 2275, 2277, 2279, 2280, 2291, 2307, 2322, 2333, 2336, 2338, 2340, 2341, 2343,
    2345, 2347, 2348, 2349, 2350, 2369, 2382, 2529,
]);
assert.equal(followUp.size, 92);
for (const id of followUp) assert.ok(baseline.includes(id));
const added = [];
let addedPairs = 0, followUpPairs = 0;
const mvp = new Set(g_MonsterMapDataArray[MONSTER_MAP_ID_MVP_MONSTER][3]);
assert.equal(baseline.length, 131);
assert.equal(new Set(baseline).size, baseline.length);
const link = (text, url) => url ? `[${text}](${url})` : text;
const counts = new Map(), addedCounts = new Map();

function evidence({ skill, model, group }, inFollowUp) {
    const sample = model.initial?.sample;
    const report = model.levelReport ?? model.gravityReport ?? model.commonHit ?? sample;
    const label = {
        player: sample?.conditional ? "条件付き実測" : "実測推定",
        compared: "精霊と被弾報告を照合・条件付き",
        levels: "報告Lv", gravity: "HP割合の報告", database: "掲載Lv・未実測",
        common: model.poisonLoss ? "毒状態耐性・初回HP減少" : model.stoneLoss ? "石化耐性・HP減少" : model.vitEstimate ? "Vit比例の仮定" : model.playerTableTrial ? "同名技の基本倍率の仮定" : model.bonusPerLevel ? "同名技の追加ダメージ" : model.kind === "frostField" ? "別戦闘の被弾例" : model.kind === "selfDestruct" ? "自爆の発動条件" : model.shield ? "同名技の反射率" : model.kind === "pressure" ? "同名技の固定値" : model.kind === "reflect" ? "他個体の反射率" : model.levelTable ? "同名技のLv表" : model.damageCases ? "他個体のEQ・固定値" : model.kind === "darkBreath" ? "他個体のHP割合" : model.rateCases ? "他個体の倍率" : model.distanceEstimate ? "他個体の距離別倍率" : "共通初撃", multi: "命中数の幅・使用Lv未確認", preset: "既定式",
    }[group];
    assert.ok(label, skill + " の根拠区分を確認してください");
    counts.set(label, (counts.get(label) ?? 0) + 1);
    if (inFollowUp) addedCounts.set(label, (addedCounts.get(label) ?? 0) + 1);
    const level = model.chasing ? " 攻撃中Lv" + model.levelReport.level + "／追跡中Lv" + model.chasing.levelReport.level : model.levelReport?.lower ? " 推定Lv" + model.levelReport.lower.level + "～" + model.levelReport.level : model.levelReport ? " Lv" + model.levelReport.level : "";
    const sources = [link(model.damageCases || model.rateCases || model.kind === "grandCross" && model.hitRange ? model.label : label, report?.source ?? model.source)];
    if (model.comparison?.source) sources.push(link("被弾報告", model.comparison.source));
    if (report?.otherSource) sources.push(link("補足", report.otherSource));
    return skill + level + (model.hitRange ? " " + model.hitRange.join("～") + "発" : "") + "（" + sources.join("・") + "）";
}

function pending(catalog, skills) {
    if (catalog.status !== "名前・能力値一致") return catalog.status + "。個体を再確認";
    // 旧攻略の単一Lvや概算ダメージだけでは条件を確定できない例。
    if (catalog.key === "KRAKEN" && catalog.skills.includes("アースクエイク")) {
        return "アースクエイクは[血枝で約5万×3発](https://blog.livedoor.jp/hurantyan495/archives/3233437.html)。" +
            "軽減条件が不明で[掲載Lv2](https://ragnaplace.com/en/ro/jp/mob/2202/2202)と照合できず";
    }
    const reasons = { status: "状態異常成立後・解除時だけの試算", spirit: "精霊のみ", armor: "不死鎧限定", single: "1発分の参考のみ" };
    const hits = skills.filter(s => s.model.hitReport);
    if (hits.length) return hits.map(s => link(s.skill + " " + s.model.hits + "発", s.model.hitReport)).join("、") + "。倍率未確認";
    const corrupt = skills.find(s => s.skill === "コラプトアンデッド" && s.model.proposals?.length);
    if (corrupt) return link("不死鎧で最大HPの150%の攻略報告", corrupt.model.proposals[0].source) + "。他の鎧では未確認";
    const partial = skills.filter(s => reasons[s.group]);
    if (partial.length) return partial.map(s => s.skill + "（" + reasons[s.group] + "）").join("、");
    if (!skills.length) return "対応式なし";
    return "使用Lv・倍率などを要確認（" + skills.slice(0, 2).map(s => s.skill).join("、") +
        (skills.length > 2 ? " ほか" : "") + "）";
}

// 他個体からの条件だけで試算したMVPも、実測の調査と逆引きを継続する。
let tracking = 0;
const unresolved = new Map();
const manual = new Map();
const manualMobs = new Set();
const ready = [], held = [];
let pairs = 0, previewMobs = 0, previewPairs = 0;
for (const id of baseline) {
    assert.ok(mvp.has(id), "#" + id + " のMVP登録を確認してください");
    const catalog = getMonsterSkillCatalog(id);
    assert.ok(catalog?.key, "#" + id + " の公式個体を確認してください");
    const name = link("#" + id + " " + catalog.name, "https://rotool.gungho.jp/monster/" + catalog.key);
    const skills = catalog.skills.map(skill => {
        const model = monsterSkillModel(id, catalog, skill);
        return { skill, model, group: calculationGroup(model) };
    }).filter(s => s.model);
    const automatic = skills.filter(s => automaticGroup(s.group));
    pairs += automatic.length;
    if (followUp.has(id)) followUpPairs += skills.length;
    if (followUp.has(id) && automatic.length) {
        const open = skills.filter(s => !automaticGroup(s.group)).map(s => s.skill);
        added.push(`| ${name} | ${automatic.map(s => s.skill).join("、")} | ${automatic.length} / ${skills.length} | ${open.join("、") || "なし"} |`);
        addedPairs += automatic.length;
    }
    if (automatic.length) ready.push(`| ${name} | ${automatic.map(s => evidence(s, followUp.has(id))).join("<br>")} |`);
    if (automatic.every(s => isRangeEstimate(s.model))) {
        tracking++;
        for (const { skill, group } of skills) {
            if (!automaticGroup(group)) {
                manualMobs.add(id);
                if (!manual.has(skill)) manual.set(skill, []);
                manual.get(skill).push(name);
            }
            if (!unresolved.has(skill)) unresolved.set(skill, []);
            unresolved.get(skill).push("#" + id);
        }
        if (automatic.length) continue;
        const previews = skills.flatMap(({ skill }) => {
            const report = reviewSkillModel(id, catalog, skill)?.levelReport;
            return report ? [link(skill + " Lv" + report.level, report.source)] : [];
        });
        if (previews.length) {
            previewMobs++;
            previewPairs += previews.length;
        }
        const note = previews.length ? "<br>掲載Lvの手動比較のみ　" + previews.join("、") : "";
        held.push(`| ${name} | ${pending(catalog, skills)}${note} | ${skills.map(s => s.skill).join("、")} |`);
    }
}

const byFrequency = [...unresolved].sort(([, a], [, b]) => b.length - a.length);
const heldPairs = byFrequency.reduce((sum, [, ids]) => sum + ids.length, 0);
const manualPairs = [...manual.values()].reduce((sum, names) => sum + names.length, 0);
const markdown = [
    "# 調査開始時に自動試算できなかったMVPの進捗", "",
    `${baseline.length}体のうち**${ready.length}体**で自動試算できます。個体と技の組は${pairs}組、保留は${held.length}体です。`, "",
    "## 前回残った92体の追跡", "",
    `このうち${added.length}体・${addedPairs}組を自動試算でき、残りは${followUp.size - added.length}体です。根拠は下の個体別の表と[検証メモ](./mvp-followup.md)にあります。`, "",
    ...Array.from(addedCounts, ([label, n]) => `- ${label}　${n}組`), "",
    `92体には試算式がある技が延べ${followUpPairs}組あり、このうち${followUpPairs - addedPairs}組は手入力や条件指定が必要です。下表は新たに自動試算できる技が増えた個体です。`, "",
    "| 追加したMVP | 自動試算できる技 | 自動 / 試算対象 | 引き続き入力が必要な技 |", "|---|---|---:|---|", ...added, "",
    ...(!held.length ? [] : [`保留中のうち${previewMobs}体・${previewPairs}組は「計算方法」から掲載Lvでの比較を選べます。公式と行動一覧が異なるため、自動の集計には加えません。`, ""]),
    "公式使用欄のうち追加の数値入力が不要な技が1つでもあれば、その個体を1体と数えます。個体名から公式ページ、根拠から資料を開けます。",
    "使用Lv・共通初撃・命中数・距離・他個体の倍率の仮定は被弾の実測と区別します。[仮定だけのMVP](./mvp-attacks.md)も調査対象です。[個体別の仮定と計算例](./mvp-evidence.md)、[ボス属性一覧](./bosses.md)、[RagnaPlace照合表](./ragna-comparison.md)を参照してください。", "",
    `## 自動試算できるMVP（${ready.length}体）`, "",
    ...Array.from(counts, ([label, n]) => `- ${label}　${n}組`), "",
    "| 計算機IDと個体 | 自動試算できる技と根拠 |", "|---|---|", ...ready, "",
    ...(!held.length ? [] : [`## 保留中のMVP（${held.length}体）`, "",
    "代表的な保留理由と調査候補を示します。精霊のみの測定、不死鎧限定、同名技の単発試算は自動試算の件数に含めません。", "",
    "| 計算機IDと個体 | 保留理由・調査候補 | 試算対象の全使用名 |", "|---|---|---|", ...held, ""]),
    "## 条件指定が残る技", "",
    "[吸血の比較](./drain.md)で、#2333 ボミのワイドブラッドを被弾値の記録から仮Lv別の試算に加えました。追跡する組数が1組増えています。", "",
    "[50組の追跡とVit・石化耐性](./mvp-50.md)では、敵版のVit依存と同名技の参照式を組み合わせ、石化は装備と1～3回の累計を比較しました。", "",
    "[51組の追跡とEQの人数割り](./mvp-51.md)では、ペスカのフロストフィールドで別戦闘の2条件を比較し、保留中の12組は装備別一覧に別表を追加しました。", "",
    "[57組の追跡と9技の検証](./mvp-57.md)では、反射率や他個体の実測を仮定して6組を追加しました。", "",
    "[75組の追跡と20技の検証](./mvp-75.md)で同名技の倍率表や他個体の掲載Lvから試算した技も、個体ごとの再測定の対象です。", "",
    "[優先3技と物理4技の検証](./mvp-95.md)で追加した不死鎧限定の比較は、他の鎧の式が未確認のため条件指定に含めます。", "",
    `要測定の${tracking}体のうち、数値の入力や条件の指定が必要な${manualMobs.size}体・${manual.size}種・${manualPairs}組です。各個体から公式の使用名と能力値を確認できます。反射や状態異常を含み、記録専用の技は除きます。`, "",
    "| 使用名 | 体数 | 個体と公式データ |", "|---|---:|---|",
    ...[...manual].sort(([, a], [, b]) => b.length - a.length)
        .map(([skill, names]) => `| ${skill} | ${names.length} | ${names.join("、")} |`), "",
    "## 要測定のMVPを技から探す", "",
    `自動試算がないか、命中数・距離・他個体の倍率の仮定のみの${tracking}体について、試算対象の${byFrequency.length}種・${heldPairs}組を使用個体の多い順に掲載します。反射や状態異常も含みます。他個体の倍率で比較できる技も、調査対象に残します。`, "",
    "実測を照合するときは個体のID、1発の表示値と分割数、発動時の敵HP・爆裂の有無、距離、鎧属性、耐性、DEF・MDEF・RES・MRES、ECの有無と残りSPを記録してください。EQは分散人数、設置型は滞在中の命中回数も必要です。", "",
    "| 使用名 | 体数 | 計算機ID |", "|---|---:|---|",
    ...byFrequency.map(([skill, ids]) => `| ${skill} | ${ids.length} | ${ids.join("、")} |`), "",
    "リポジトリのルートで `node util/monster-skills/mvp-progress.mjs --check` を実行します。変更時は `--write` で再生成してください。", "",
].join("\n");

const option = process.argv[2];
assert.ok(process.argv.length <= 3 && [undefined, "--check", "--write"].includes(option),
    "node util/monster-skills/mvp-progress.mjs [--check | --write]");
const file = new URL("./mvp-progress.md", import.meta.url);
if (option === "--write") await writeFile(file, markdown, "utf8");
else if (option === "--check") {
    const saved = (await readFile(file, "utf8")).replaceAll("\r\n", "\n");
    assert.ok(saved === markdown, "MVPの進捗が変わりました。--write で再生成してください");
    console.log("MVPの進捗は一覧と一致しました");
} else process.stdout.write(markdown);
