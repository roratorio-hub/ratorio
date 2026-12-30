// 公式に新しい使用名が増えたとき、未分類のまま見落とさないための一覧。
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../../engine/monster/monster-skill.dat.js";
import { monsterSkillModel, calculationGroup, automaticGroup, registeredStats } from "../../engine/battle/monster-skill-defaults.js";
import { reviewLevels, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { summaryPlan, limitPlan } from "../../engine/battle/monster-skill-summary.js";
import { otherExamples, listedExamples, referenceRates } from "../../engine/battle/monster-skill-examples.js";
import { auditBosses } from "./bosses.mjs";
import { nonDamageFor, nonDamageSkills, effectLabels } from "../../engine/battle/monster-non-damage.js";
import { attackRecord } from "../../engine/battle/monster-attack-records.js";

// HPの直接被害を試算しない技にも、保留理由を割り当てる。
// 効果変更や新しい被弾報告が判明したらここから外して、計算式または被弾記録に移す。
const excluded = new Map();
function mark(reason, names) {
    for (const skill of names.trim().split(/\s+/)) {
        assert.ok(!excluded.has(skill), skill + " の分類が重複");
        excluded.set(skill, reason);
    }
}
mark("移動・位置・召喚・変身など", `
    テレポート サモンスレイブ コールスレイブ エモーション バックステップ 残影 逃走
    クローキング メタモルファシス ハイディング リバース モードチェンジ インビジブル
    自決 スキッドトラップ サモンモンスター モンスタートーク デスハンド ワイドデスハンド ポジションチェンジ`);
mark("回復・支援・防御など", `
    ヒール サンクチュアリ バリアー オートガード セイフティウォール 速度増加 キーピング
    Mディフェンダー ツーハンドクイッケン ランドプロテクター ラッシュアタック マキシマイズパワー
    インデュア アスムプティオ スモーキング アジリティアップ サイト ポーションピッチャー
    アドレナリンラッシュ リカバリー スピードアップ ニューマ ストーンスキン カウンターヒール
    ディフェンダー(傭兵) 無敵化 Mミレニアムシールド アンチマジック Mコルセオヒール
    ダメージヒール イミューンプロパティ Mハルシネーションウォーク`);
mark("属性変更", `
    アトリビュートチェンジ チェンジファイアー チェンジテレキネシス チェンジウォーター
    チェンジウィンド チェンジホーリー チェンジグラウンド チェンジダークネス チェンジポイズン チェンジアンデッド`);
mark("SP減少など", "ショックウェーブトラップ リック ワイドソウルドレイン M自分勝手なダンス Mハウリングオブマンドラゴラ");
for (const [name, info] of nonDamageSkills) mark(effectLabels[info.group], name);
mark("能力低下など", "オールステータスダウン Mウィークネス");
mark("妨害・状態付与など。直接被害は未確認", `
    ディスペル スパイダーウェブ リバースオーキッシュ レックスディビーナ ハンマーフォール
    ワイドサイレンス プロボケイション ホールドウェブ アンクルスネア 速度減少 プロボック
    サンドマン ハルシネーション レックスエーテルナ ワイドフリーズ フラッシャー ガンバンテイン
    クローズコンファイン ワイドカース スローキャスト ワイドスリープ ワイドスタン ヘルの権能
    ワイドヘルパワー ワイドコンフューズ Mレックスエーテルナ ワイドウェブ Mベナムインプレス
    M呪縛陣 ワイドデッドリーカース ワイドディスペル スロースキル ターゲットマーカー
    Mアルージョ Mステイシス デッドリーカース`);

const listed = new Set(), listedIds = new Set(), listedNames = new Set(), assumptions = new Set();
const examples = new Set(), exampleIds = new Set(), exampleSkills = new Set(), exampleLimits = new Set();
// 同じ組に複数の未確認事項があれば、先に確かめる条件を1つだけ集計する。
function nextCheck(catalog, skill, model, plan) {
    if (model.hold) return "既存の被弾値との不一致を再測定";
    if (model.contactComparison) return "ワイドクリティカルウーンズ・ダークピアーシングの直接被害の有無";
    if (model.kind === "corrupt") return "不死鎧以外の被害と個体別の最大HP比";
    if (["status", "armor"].includes(calculationGroup(model)) || ["petrification", "poisonTicks"].includes(model.kind))
        return "状態異常の成立・解除条件と継続被害";
    if (model.initial?.sample.spirit) return "上位精霊での推定をプレイヤーの被弾で検証";
    if (reviewLevels[catalog.key]?.skills[skill]) return "公式の使用欄と行動に差がある個体の掲載Lv";
    if (withheldLevels[catalog.key]?.skills.includes(skill)) return "保留した掲載Lvや発動条件の再確認";
    if (catalog.status !== "名前・能力値一致") return "個体の別名・形態・能力値の照合";
    if (model.kind === "selfDestruct") return "自爆時の敵の残りHP";
    if (model.chooseKind || model.choosePulse) return "物理・魔法の区別と属性・倍率";
    if (!plan) return "致死条件から逆算中の基礎値・倍率";
    return "使用Lv・倍率・命中数などの個体別の実測";
}
const rows = new Map();
const summarized = new Set(), reference = new Set(), summaries = new Set(), thresholds = new Set();
const undeadOnly = new Set();
const multi = new Set(), distances = new Set(), elements = new Set(), physical = new Set(), damageCases = new Set(), spells = new Set(), special = new Set();
const thresholdSkills = new Set(), thresholdMobs = new Set(), coveredSkills = new Set();
for (const [id] of MonsterObjNew) {
    const base = getMonsterSkillCatalog(id);
    for (const catalog of [base, ...getMonsterSkillVariants(id)]) {
        for (const skill of catalog.skills) {
            if (catalog !== base && base.skills.includes(skill)) continue;
            const row = rows.get(skill) ?? { skill, ids: new Set(), models: new Set(), auto: new Set(), pending: new Map() };
            rows.set(skill, row);
            row.ids.add(id);
            const model = monsterSkillModel(id, catalog, skill);
            if (model) {
                row.models.add(id);
                const plan = summaryPlan(skill, model, registeredStats(id).level);
                const key = id + "/" + skill;
                const reports = otherExamples(id, skill, model);
                if (listedExamples(id, skill, model, reports).length) {
                    listed.add(key);
                    listedIds.add(id);
                    listedNames.add(skill);
                }
                if ((!plan || model.retainLimit) && referenceRates({ name: skill, model, limit: limitPlan(model) }).length) {
                    assumptions.add(key);
                    if (model.kind === "corrupt") undeadOnly.add(key);
                }
                if (reports.length) {
                    examples.add(key);
                    exampleIds.add(id);
                    exampleSkills.add(skill);
                    if (!plan && limitPlan(model)) exampleLimits.add(key);
                }
                if (plan) {
                    coveredSkills.add(skill);
                    summarized.add(id);
                    summaries.add(key);
                    if (plan.reference) reference.add(key);
                } else if (limitPlan(model)) {
                    thresholds.add(key);
                    coveredSkills.add(skill);
                    thresholdSkills.add(skill);
                    thresholdMobs.add(id);
                }
                if (automaticGroup(calculationGroup(model))) row.auto.add(id);
                else if (!row.pending.has(id)) row.pending.set(id, nextCheck(catalog, skill, model, plan));
                if (model.stoneLoss || model.poisonLoss || model.vitEstimate || model.damageCases && ["selfDestruct", "frostField"].includes(model.kind) || model.hitRange && model.kind === "grandCross" || model.rateCases && ["venom", "darkBreath", "pressure", "reflect"].includes(model.kind)) special.add(key);
                else if (model.hitRange) multi.add(id + "/" + skill);
                else if (model.distanceEstimate) distances.add(key);
                else if (model.damageCases) damageCases.add(key);
                else if (model.rateCases && ["spell", "tetra"].includes(model.kind)) spells.add(key);
                else if (model.rateCases) (model.kind === "element" ? elements : physical).add(key);
            } else {
                const info = nonDamageFor(catalog, skill);
                if (info && !excluded.has(skill)) mark(effectLabels[info.group], skill);
                const record = attackRecord(catalog, skill);
                assert.ok(record || excluded.has(skill), "新しい使用名を分類してください #" + id + " " + skill);
                if (record) row.record = record;
            }
        }
    }
}
for (const skill of excluded.keys()) {
    assert.ok(rows.has(skill) && !rows.get(skill).models.size && !rows.get(skill).record, skill + " の分類を更新してください");
}
const ordered = [...rows.values()].sort((a, b) => b.ids.size - a.ids.size);
const supported = ordered.filter(row => row.models.size);
const recorded = ordered.filter(row => row.record);
// 使用数の多い技ほど、1体対応しただけの「対応済み」で残りを見落としやすい。
const bosses = new Map(auditBosses().map(r => [r.id, r]));
const categories = [
    ["ボス属性", id => bosses.has(id)],
    ["うちMVP", id => bosses.get(id)?.mvp],
    ["一般", id => !bosses.has(id)],
];
const limits = supported.map(row => {
    const counts = categories.map(([, includes]) => ({
        total: [...row.models].filter(includes).length,
        auto: [...row.auto].filter(includes).length,
    }));
    assert.equal(counts[0].total + counts[2].total, row.models.size);
    assert.equal(counts[0].auto + counts[2].auto, row.auto.size);
    return { ...row, counts };
});
const format = ({ auto, total }) => total ? auto + "/" + total : "―";
const totals = categories.map(([name], i) => {
    const counts = limits.map(row => row.counts[i]);
    const total = counts.reduce((a, c) => a + c.total, 0);
    const auto = counts.reduce((a, c) => a + c.auto, 0);
    return "| " + [name, total, auto, total - auto].join(" | ") + " |";
});
// 個体・技ごとに数える。仮Lv表が複数あっても、同じ個体の同名技は1組。
const pendingBySkill = limits.map(({ skill, counts }) => {
    const [boss, mvp, normal] = counts.map(c => c.total - c.auto);
    assert.ok(boss >= mvp && mvp >= 0 && normal >= 0);
    return { skill, boss, mvp, normal };
}).filter(r => r.boss > 0).sort((a, b) => b.boss - a.boss || b.mvp - a.mvp);
const checks = new Map(), targets = new Map();
for (const row of supported) for (const [id, check] of row.pending) {
    if (row.auto.has(id)) continue;
    if (!checks.has(check)) checks.set(check, categories.map(() => 0));
    categories.forEach(([, includes], i) => { if (includes(id)) checks.get(check)[i]++; });
    if (!bosses.has(id)) continue;
    if (!targets.has(check)) targets.set(check, new Map());
    const skills = targets.get(check);
    if (!skills.has(row.skill)) skills.set(row.skill, { mvp: [], other: [] });
    skills.get(row.skill)[bosses.get(id).mvp ? "mvp" : "other"].push(id);
}
categories.forEach(([, includes], i) => {
    const pending = supported.reduce((sum, row) => sum + [...row.models].filter(id => includes(id) && !row.auto.has(id)).length, 0);
    assert.equal([...checks.values()].reduce((sum, counts) => sum + counts[i], 0), pending);
});
const byPriority = [...checks].sort((a, b) => b[1][0] - a[1][0]);
const idsText = ids => ids.length ? ids.map(id => "#" + id).join("、") : "―";
function detail([check, [count, mvp]]) {
    if (!count) return [];
    const skills = [...targets.get(check)].sort(([, a], [, b]) =>
        b.mvp.length - a.mvp.length || b.other.length - a.other.length);
    assert.equal(skills.reduce((sum, [, ids]) => sum + ids.mvp.length, 0), mvp);
    assert.equal(skills.reduce((sum, [, ids]) => sum + ids.other.length, 0), count - mvp);
    return ["<details><summary>" + check + "（" + count + "組）</summary>", "",
        "| 技名 | MVP | MVP以外のボス属性 |", "|---|---|---|",
        ...skills.map(([name, ids]) => "| " + [name, idsText(ids.mvp), idsText(ids.other)].join(" | ") + " |"),
        "", "</details>", ""];
}
// 記録のみの組も分母に残す。MVPはここでは独立させ、ボス属性との二重計上を避ける。
function coverageLine(label, includes) {
    const count = (rows, key) => rows.reduce((n, row) => n + [...row[key]].filter(includes).length, 0);
    const formulas = count(supported, "models");
    const automatic = count(supported, "auto");
    const records = count(recorded, "ids");
    const total = formulas + records;
    const percent = n => total ? (100 * n / total).toFixed(2) + "%" : "―";
    return "| " + [label, total, automatic, formulas - automatic, records, percent(automatic), percent(formulas)].join(" | ") + " |";
}

const lines = [
    "# 敵の使用スキルとHP被害の確認状況", "",
    "公式の使用名" + rows.size + "種を形態別の技まで確認。試算式があるのは" + supported.length +
        "種、被弾値を入力して比較するものは" + recorded.length + "種、HP被害を直接試算しないものは" + excluded.size + "種です。",
    "技数には状態異常によるHP減少や反射も含みます。攻撃かどうか未確認の技を、ダメージなしとは判定していません。", "",
    "## 攻撃候補の網羅率", "",
    "公式使用欄の個体と技名の組を数え、記録のみの組も分母に含めます。自動試算には仮の倍率や命中数を含みます。式ありには条件指定や致死条件の逆算も含みます。いずれも実測の確定率ではありません。", "",
    "| 区分 | 対象 | 自動 | 条件指定・逆算 | 記録のみ | 自動試算率 | 式ありの割合 |", "|---|---:|---:|---:|---:|---:|---:|",
    coverageLine("MVP", id => bosses.get(id)?.mvp),
    coverageLine("その他のボス属性", id => bosses.has(id) && !bosses.get(id).mvp),
    coverageLine("一般Mob", id => !bosses.has(id)),
    coverageLine("全体", () => true), "",
    "範囲石化・範囲出血・ドラゴンフィアーとプレイヤーの不死属性付与は攻撃から除外します。[状態異常が成立した後のHP減少と後続攻撃](./status-loss.md)は使用スキル欄で比較できます。", "",
    "## 試算式のある技と個体の組み合わせ", "",
    "MVPはボス属性の内数です。反射や状態異常のHP減少も含めます。下の技別一覧で未対応の個体数を確認できます。", "",
    "| 対象 | 試算式あり | 自動 | 数値入力などが必要 |", "|---|---:|---:|---:|", ...totals, "",
    "自動のうち命中数の幅を仮定した連続魔法は" + multi.size + "組、距離別の倍率を仮定した攻撃は" + distances.size +
        "組、[他個体の属性攻撃やブレス](./mvp-7.md)は" + elements.size + "組、[同名の物理・複合技](./mvp-45-observations.md)は" + physical.size + "組、[HP割合・毒沼・十字攻撃](./mvp-1.md)と反射・固定値・自爆・設置技・石化・Vit依存技は" + special.size + "組、[同名の魔法](./mvp-45-observations.md)は" + spells.size + "組、[EQとキリングオーラ](./mvp-120.md)は" + damageCases.size + "組です。個体の使用Lvや実際の倍率は未確認です。[Vitと石化・物理4技の比較条件](./mvp-50.md)、[人数割りと5技の追加条件](./mvp-51.md)、[9技の追加条件](./mvp-57.md)と[20技の比較条件](./mvp-75.md)も確認してください。別枠で[コラプトアンデッドの不死鎧での最大HP比の試算](./status-loss.md)が" + undeadOnly.size + "組あります。[属性フードの照合と8技の追加比較](./mvp-45-rates.md)、[照合条件と対象外の事例](./mvp-20.md)を参照してください。", "",
    "装備別の一覧では" + summarized.size + "登録・" + summaries.size + "組を試算できます。うち仮の条件や参考値による比較は" +
        reference.size + "組です。別枠の致死条件の逆算は" + thresholdMobs.size + "登録・" + thresholdSkills.size +
        "種・" + thresholds.size + "組です。比較・逆算は自動の件数に加えません。", "",
    "一覧と逆算を合わせて" + new Set([...summarized, ...thresholdMobs]).size + "登録・" + coveredSkills.size + "種・" +
        new Set([...summaries, ...thresholds]).size + "組です。実測や使用Lvが確定した件数ではありません。仮定が異なる場合は個別画面で指定してください。", "",
    "本人の自動試算とは別に、他個体の同名技の報告から" + exampleIds.size + "登録・" + exampleSkills.size +
        "種・" + examples.size + "組の参考値を計算します。うち" + exampleLimits.size + "組は、致死条件だけを逆算していた技です。上記の件数に重複して含まれます。", "",
    "同名の被弾報告が使えない場合は、他個体の掲載Lvから" + listedIds.size + "登録・" + listedNames.size +
        "種・" + listed.size + "組を比較できます。逆算表のうち" + assumptions.size +
        "組は不死鎧や掲載倍率の仮定、別の戦闘での被弾例でも試算します。自動試算と重複する比較・逆算の行は件数に重ねて加えません。", "",
    "## 自動試算に進むために先に確認すること", "",
    "試算式のある組のうち、自動試算に含めていない組を1件ずつ分類します。複数の確認事項があっても重複計上しません。ボス属性の内数がMVPです。被弾値の記録のみの技は別表です。", "",
    "| 最初の確認事項 | ボス属性 | うちMVP | 一般 |", "|---|---:|---:|---:|",
    ...byPriority.map(([check, counts]) => "| " + [check, ...counts].join(" | ") + " |"), "",
    "自動試算には初撃や成立後のHP減少だけを計算する技も含みます。[通常毒・出血の計算範囲と実測の条件](./status-loss.md)を参照してください。自動試算率は実測済みの割合ではありません。", "",
    "## ボス属性で自動試算に必要な条件が残る技（上位10種）", "",
    "試算式のある組から自動試算できる組を引き、ボス属性で残りが多い順に表示します。MVPはボス属性に含みます。一般は同じ技の参考件数です。個体ごとの使用Lvや属性、状態異常の発生条件などを確認する必要があります。", "",
    "| 技名 | ボス属性 | うちMVP | 一般 |", "|---|---:|---:|---:|",
    ...pendingBySkill.slice(0, 10).map(r => "| " + [r.skill, r.boss, r.mvp, r.normal].join(" | ") + " |"), "",
    "同じ技で複数の仮説を比較しても件数は増えません。[ワイドブラッドの2案と検証方法](./drain.md)も参照してください。", "",
    "## 被弾値から合計・残りHPを確認", "",
    "倍率は未確認です。装備補正を二重に適用しないよう、軽減後のダメージを使います。", "",
    "| 使用名 | 登録数 | ボス属性 | うちMVP | 一般 | 注意点 |", "|---|---:|---:|---:|---:|---|",
    ...recorded.map(({ skill, ids, record }) => "| " + [skill, ids.size, ...categories.map(([, includes]) => [...ids].filter(includes).length)].join(" | ") + " | " + record.note +
        (record.source ? " [資料](" + record.source + ")" : "") + " |"), "",
    "## 試算式あり", "",
    "登録IDと使用名の組を数え、同じIDの複数形態にある同名技は1組とします。自動は実測推定、報告Lv、共通の初撃、未検証の掲載Lvなどを含みます。同名のプレイヤー技や掲載倍率から1発だけを参考表示するものは自動に含めません。", "",
    "右の3列は自動で試算できる登録数／試算式がある登録数です。「―」は該当する登録なしを示します。", "",
    "| 使用名 | 公式使用欄 | 試算式あり | うち自動 | ボス属性 | うちMVP | 一般 |", "|---|---:|---:|---:|---:|---:|---:|",
    ...limits.map(r => "| " + [r.skill, r.ids.size, r.models.size, r.auto.size, ...r.counts.map(format)].join(" | ") + " |"), "",
    "## 確認事項ごとのボス属性の対象ID", "",
    "確認事項を開くと、技ごとの計算機IDを表示します。ボス検索にIDを入力して個体を選べます。MVP以外の列にはMVPを重複して掲載しません。", "",
    ...byPriority.flatMap(detail),
    "## HP被害を直接試算しない技", "",
    ...[...new Set(excluded.values())].flatMap(reason => ["### " + reason, "",
        ordered.filter(row => excluded.get(row.skill) === reason).map(r => r.skill).join("、"), ""]),
    "分類・根拠の確認は[調査メモ](./mvp-evidence.md)を参照してください。更新時は `node util/monster-skills/attack-audit.mjs --check` で未分類や差分を検出し、確認後に `--write` で再生成します。", "",
];
const file = new URL("./attack-audit.md", import.meta.url);
const content = lines.join("\n");
const mode = process.argv[2];
assert.ok(process.argv.length <= 3 && [undefined, "--write", "--check"].includes(mode));
if (mode === "--write") await writeFile(file, content, "utf8");
else if (mode === "--check") assert.ok((await readFile(file, "utf8")).replaceAll("\r\n", "\n") === content, "攻撃スキル一覧を更新してください");
else process.stdout.write(content);
