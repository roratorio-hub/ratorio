// モンスター名の「MVP」や経験値ではなく、計算機のボス属性とMVPマップで集計する。
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { MONSTER_DATA_INDEX_BOSS_TYPE, MONSTER_DATA_INDEX_ID } from "../../engine/const/EnumMonsterDataIndex.js";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { g_MonsterMapDataArray, MONSTER_MAP_ID_MVP_MONSTER } from "../../engine/monster/monstermap.dat.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../../engine/monster/monster-skill.dat.js";
import { monsterSkillModel, calculationGroup, automaticGroup } from "../../engine/battle/monster-skill-defaults.js";

// 一部の形態にしかない技は、複数の候補に現れても同じ登録では1組に数える。
function countPairs(id, catalogs, exclude = []) {
    const skills = new Set(), supported = new Set(), automatic = new Set(), database = new Set();
    for (const catalog of catalogs) {
        for (const skill of catalog.skills) {
            if (exclude.includes(skill)) continue;
            skills.add(skill);
            const model = monsterSkillModel(id, catalog, skill);
            if (!model) continue;
            supported.add(skill);
            const group = calculationGroup(model);
            if (automaticGroup(group)) automatic.add(skill);
            if (group === "database") database.add(skill);
        }
    }
    return { skills: [...skills], supported: supported.size, automatic: automatic.size, database: database.size };
}

export function auditBosses({
    mvpIds = g_MonsterMapDataArray[MONSTER_MAP_ID_MVP_MONSTER][3],
    lookup = getMonsterSkillCatalog, variants = getMonsterSkillVariants,
} = {}) {
    const mvp = new Set(mvpIds);
    assert.ok(mvp.size && mvp.size === mvpIds.length, "MVPマップが空、または登録が重複");
    for (const id of mvp) assert.equal(MonsterObjNew[id]?.[MONSTER_DATA_INDEX_BOSS_TYPE], 1, "#" + id + " MVPのボス属性を確認");
    const rows = [];
    for (const mob of MonsterObjNew) {
        if (mob[MONSTER_DATA_INDEX_BOSS_TYPE] !== 1) continue;
        const id = mob[MONSTER_DATA_INDEX_ID];
        const catalog = lookup(id);
        assert.ok(catalog, "#" + id + " 使用スキルの判定なし");
        const forms = variants(id);
        if (catalog.status === "複数個体") {
            assert.ok(forms.length >= 2 && new Set(forms.map(f => f.key)).size === forms.length, "#" + id + " 形態候補を確認");
            const common = forms[0].skills.filter(skill => forms.every(f => f.skills.includes(skill)));
            assert.deepEqual(new Set(common), new Set(catalog.skills), "#" + id + " 共通の使用名が不一致");
        } else assert.equal(forms.length, 0, "#" + id + " 公式候補の判定が不一致");
        const base = countPairs(id, [catalog]);
        const extra = countPairs(id, forms, catalog.skills);
        if (mvp.has(id)) assert.ok(base.supported || extra.supported, "#" + id + " " + catalog.name + " MVPの試算対象なし");
        rows.push({ id, name: catalog.name, status: catalog.status, archive: catalog.archive, mvp: mvp.has(id), forms, base, extra,
            matched: !!catalog.key || forms.length > 0 });
    }
    return rows;
}

const list = rows => rows.map(r => "#" + r.id + " " + r.name).join("、") || "なし";
const total = (rows, value) => rows.reduce((sum, r) => sum + value(r), 0);
const columns = cells => "| " + cells.join(" | ") + " |";
const hasSkills = r => r.base.skills.length || r.extra.skills.length;
const canCalculate = r => r.base.supported || r.extra.supported;

export function renderBosses(rows) {
    const multiple = rows.filter(r => r.forms.length);
    const unmatched = rows.filter(r => !r.matched);
    const empty = rows.filter(r => r.matched && !hasSkills(r));
    const namesOnly = rows.filter(r => hasSkills(r) && !canCalculate(r));
    const summary = (title, entries) => columns([
        title, entries.length, entries.filter(r => r.matched).length, entries.filter(hasSkills).length,
        entries.filter(canCalculate).length, entries.filter(r => r.base.automatic || r.extra.automatic).length,
    ]);
    const pairs = (title, group) => columns([title, total(rows, r => r[group].skills.length),
        ...["supported", "automatic", "database"].map(field => total(rows, r => r[group][field]))]);
    const lines = [
        "# ボス属性の使用スキルと被ダメージ試算", "",
        "計算機のボス属性を持つ全登録が対象です。MVPは「MVPモンスター」マップの登録で、ボス属性の合計に含みます。", "",
        "| 対象 | 登録数 | 公式候補あり | 使用名あり | 試算可能 | 自動試算可能 |",
        "|---|---:|---:|---:|---:|---:|",
        summary("ボス属性", rows), summary("うちMVP", rows.filter(r => r.mvp)), "",
        "形態指定を含め、該当する技が1つでもあれば1登録と数えます。自動試算には[未実測の掲載Lv](./ragnaplace.md)、[命中数や距離の仮定](./mvp-20.md)、[他個体の属性攻撃・ブレスの仮定](./mvp-7.md)、[物理・複合技の比較](./mvp-4.md)、[同名の魔法の比較](./spell-cases.md)、[旧資料の初撃・条件付き推定](./mvp-evidence.md)も含みます。公式使用欄にない報告、同名技の1発参考、記録値の合計は自動に含めません。[MVPの進捗](./mvp-progress.md)と[攻撃技の確認状況](./attack-audit.md)も参照できます。", "",
        "| 登録IDと使用名の組 | 使用名あり | 試算可能 | 自動試算可能 | うち未実測の掲載Lv |",
        "|---|---:|---:|---:|---:|",
        pairs("単独候補と全形態の共通技", "base"), pairs("形態限定の技", "extra"), "",
        "## 複数の公式候補がある登録（" + multiple.length + "件）", "",
        "形態名のリンク先は公式の個体ページです。限定技は共通技を除き、同じ登録で重複する使用名を1組にまとめます。", "",
        "| 登録 | 公式候補 | 全形態共通の使用名 | 形態限定の使用名 |",
        "|---|---|---|---|",
    ];
    for (const r of multiple) {
        const links = r.forms.map(f => {
            const name = r.forms.some(other => other !== f && other.name === f.name) ? f.name + " " + f.key : f.name;
            return "[" + name + "](https://rotool.gungho.jp/monster/" + f.key + ")";
        });
        lines.push(columns([list([r]), links.join("、"), r.base.skills.join("、") || "なし", r.extra.skills.join("、") || "なし"]));
    }
    const archived = unmatched.filter(row => row.archive);
    lines.push("", "## 公式の個体を特定できない登録（現行ツールで" + unmatched.length + "件）", "",
        "このうち" + archived.length + "件は過去の資料に個体の記録があります。能力差のある候補や攻略資料のみの例も含め、上の公式集計からは除外しています。", "");
    for (const { id, name, archive } of archived) {
        const extra = archive.official && archive.source ? " [当時の記録](" + archive.source + ")" : "";
        lines.push("- [#" + id + " " + name + "](" + (archive.official ?? archive.source) + ")　" + archive.note + extra);
    }
    lines.push("");
    const noSource = unmatched.filter(r => !r.archive);
    for (const status of new Set(noSource.map(r => r.status))) {
        lines.push("- " + status + "　" + list(noSource.filter(r => r.status === status)));
    }
    lines.push("", "## 公式の使用スキル欄に技がない登録（" + empty.length + "件）", "",
        list(empty), "", "## 使用名はあるが専用の被ダメージ試算がない登録（" + namesOnly.length + "件）", "",
        "回復や移動、状態異常など、ダメージを与えない技も使用名に含めます。", "", list(namesOnly), "",
        "## 更新", "",
        "リポジトリのルートで `node util/monster-skills/bosses.mjs --check` を実行します。差分を確認してから `--write` で再生成します。", "");
    return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const option = process.argv[2];
    assert.ok(process.argv.length <= 3 && [undefined, "--check", "--write"].includes(option),
        "node util/monster-skills/bosses.mjs [--check | --write]");
    const file = new URL("./bosses.md", import.meta.url);
    const markdown = renderBosses(auditBosses());
    if (option === "--write") await writeFile(file, markdown, "utf8");
    else if (option === "--check") {
        const saved = (await readFile(file, "utf8")).replaceAll("\r\n", "\n");
        assert.ok(saved === markdown, "ボス属性の収録状況が変わりました。差分を確認して --write で更新してください");
        console.log("ボス属性とMVPの収録状況は一覧と一致しました");
    } else process.stdout.write(markdown);
}
