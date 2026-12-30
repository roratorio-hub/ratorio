// ブラウザの選択肢と同じ関数で集計する。公式記載分と報告由来の追加分は別に数える。
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../../engine/monster/monster-skill.dat.js";
import { reportedSkills } from "../../engine/battle/monster-skill-conditions.js";
import { monsterSkillModel, calculationGroup, automaticGroup } from "../../engine/battle/monster-skill-defaults.js";

const rows = new Map();
const supported = new Set();
const automatic = new Set();
const requested = process.argv.slice(2);
for (const [id] of MonsterObjNew) {
    const catalog = getMonsterSkillCatalog(id);
    for (const skill of [...catalog.skills, ...reportedSkills(catalog)]) {
        const row = rows.get(skill) ?? { skill, listed: 0, supported: 0, reports: 0, proposals: 0, auto: 0, player: 0, levels: 0, gravity: 0, database: 0, compared: 0, spirit: 0, armor: 0, status: 0, reportAuto: 0, common: 0, multi: 0, single: 0 };
        rows.set(skill, row);
        const model = monsterSkillModel(id, catalog, skill);
        if (catalog.skills.includes(skill)) {
            row.listed++;
            if (model) {
                row.supported++;
                supported.add(id);
                const group = calculationGroup(model);
                if (automaticGroup(group)) {
                    row.auto++;
                    automatic.add(id);
                }
                if (["player", "levels", "gravity", "database", "compared", "spirit", "armor", "status", "common", "multi", "single"].includes(group)) row[group]++;
            }
        } else if (model?.report) {
            row.reports++;
            if (automaticGroup(calculationGroup(model))) row.reportAuto++;
        }
        if (model?.proposals?.length && !model.playerReference) row.proposals++;
    }
}
// 一部の形態だけが使う技を共通の集計と混ぜず、同じ登録・同じ技は1回だけ数える。
const variantPairs = new Set(), variantAuto = new Set();
const allIds = new Set(supported), autoIds = new Set(automatic);
for (const [id] of MonsterObjNew) {
    const common = getMonsterSkillCatalog(id);
    for (const form of getMonsterSkillVariants(id)) {
        for (const skill of form.skills) {
            if (common.skills.includes(skill)) continue;
            const model = monsterSkillModel(id, form, skill);
            if (!model) continue;
            const key = id + "/" + skill;
            variantPairs.add(key);
            allIds.add(id);
            if (automaticGroup(calculationGroup(model))) {
                variantAuto.add(key);
                autoIds.add(id);
            }
        }
    }
}
const sorted = [...rows.values()].sort((a, b) => b.listed - a.listed);
const sum = key => sorted.reduce((total, row) => total + row[key], 0);
console.log("公式一覧の使用名", sorted.filter(row => row.listed).length, "うち試算対象", sorted.filter(row => row.supported).length);
console.log("形態指定込み", allIds.size, "登録", sum("supported") + variantPairs.size, "組、追加の数値なし",
    autoIds.size, "登録", sum("auto") + variantAuto.size, "組");
console.log("うち形態限定の試算", variantPairs.size, "組、追加の数値なし", variantAuto.size, "組");
console.log("単独候補・共通技の対象登録", supported.size, "試算対象の組数", sum("supported"), "別途プレイヤー報告のみ", sum("reports"));
console.log("追加の数値なしで試算可能", sum("auto"), "組（現在の攻撃からの反射を含む）", automatic.size, "登録", sorted.filter(r => r.auto).length, "種");
console.log("うち個体別の実測から自動試算", sum("player"), "組、精霊と被弾報告を照合した条件付き", sum("compared"), "組");
console.log("うち使用Lvの報告から試算", sum("levels"), "組、攻略報告のHP割合", sum("gravity"), "組、RagnaPlaceの掲載Lvから未実測の試算", sum("database"), "組");
console.log("うち共通の初撃", sum("common"), "組、命中数の幅", sum("multi"), "組、別枠の1発参考", sum("single"), "組");
console.log("別枠の状態異常成立後・解除時", sum("status"), "組、不死鎧限定", sum("armor"), "組、上位精霊の参考試算", sum("spirit"), "組、報告のみの自動試算", sum("reportAuto"), "組");
console.log("使用名\t公式一覧\t試算対象\t報告のみ\t自動試算\tうち掲載Lv（未実測）\tうち条件付き\t精霊参考\t参考倍率あり（共通名のプレイヤー技を除く）");
for (const row of sorted) {
    if (requested.length && !requested.includes(row.skill)) continue;
    console.log([row.skill, row.listed, row.supported, row.reports, row.auto, row.database, row.compared, row.spirit, row.proposals].join("\t"));
}
