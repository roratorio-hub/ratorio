// 同名スキルの説明をまとめた比較用JSONを検査する。
// 一致が示すのは同名のプレイヤー技の説明まで。敵が使う倍率の証明には使えない。
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog } from "../../engine/monster/monster-skill.dat.js";
import { monsterSkillModel } from "../../engine/battle/monster-skill-defaults.js";
import { comparisonTables } from "../../engine/battle/monster-rate-cases.js";
import { pressureDamage, pressureSpPercent } from "../../engine/battle/monster-special-damage.js";
import { stormGustRate } from "../../engine/battle/monster-skill-conditions.js";
import { physicalReferences } from "../../engine/battle/monster-physical-references.js";
import { monsterPhysicalSkill } from "../../engine/battle/monster-physical-skills.js";
import { shieldRate, sharedLevelSkills } from "../../engine/battle/monster-skill-level-reports.js";

export function checkLevelTables(skills) {
    const differences = [];
    const pending = new Map();
    for (const name of comparisonTables.keys()) {
        const table = sharedLevelSkills.get(name) ?? comparisonTables.get(name);
        if (table.ref) pending.set(name, table);
    }
    const extra = [
        ["プレッシャー", "PA_PRESSURE", 367, 5], ["ストームガスト", "WZ_STORMGUST", 89, 10],
        ["リフレクトシールド", "CR_REFLECTSHIELD", 252, 10], ["インベナム", "TF_POISON", 52, 10],
    ];
    extra.push(["アシッドデモンストレーション", "CR_ACIDDEMONSTRATION", 490, 10]);
    for (const [name, table] of physicalReferences) {
        extra.push([name.slice(1), table.ref, table.id, table.max]);
        const npc = skills?.[table.npc];
        if (npc?.id_num !== table.npcId || npc.info?.SkillName !== name) {
            differences.push(name + " (" + table.npc + ") 敵版のID・名称を要確認");
        } else if (Object.keys(npc.description?.levels ?? {}).length || Object.keys(npc.description?.percent_lines ?? {}).length) {
            differences.push(name + " 敵版の説明に数値あり。同名技の仮定を再確認");
        }
    }
    const count = pending.size + extra.length;
    let levels = 0;
    // 敵専用表と混ぜず、比較に使った同名の説明だけを確認する。
    for (const [name, ref, id, max] of extra) {
        const source = skills?.[ref];
        if (source?.id_num !== id || source.info?.SkillName !== name || source.info?.MaxLv !== max) {
            differences.push(name + " (" + ref + ") ID・名称・最大Lvを要確認");
            continue;
        }
        for (let level = 1; level <= max; level++) {
            const row = source.description?.levels?.[level];
            const physical = physicalReferences.get("M" + name);
            if (physical) {
                if (row?.label !== "攻撃力" || row.value !== physical.rate(level)) {
                    differences.push(name + " Lv" + level + "　攻撃力 " + physical.rate(level) + "% を要確認");
                }
            } else if (ref === "CR_ACIDDEMONSTRATION") {
                const text = (level === 1 ? "" : "連続") + "攻撃回数 " + level + "回";
                if (!source.description?.percent_lines?.[level]?.some(s => s.split("/")[0].trim() === text)) {
                    differences.push(name + " Lv" + level + "　" + text + " を要確認");
                }
            } else if (ref === "TF_POISON" || ref === "CR_REFLECTSHIELD") {
                const text = ref === "TF_POISON" ? "追加ダメージ + " + monsterPhysicalSkill(name).bonusPerLevel * level
                    : "反射ダメージ " + shieldRate(level) + "%";
                const lines = source.description?.percent_lines?.[level] ?? [];
                if (!lines.some(line => line.split("/")[0].trim() === text)) differences.push(name + " Lv" + level + "　" + text + " を要確認");
            } else if (ref === "PA_PRESSURE") {
                const line = "ダメージ " + pressureDamage(level) + " / 現在SP - " + pressureSpPercent(level) + "%";
                if (!source.description?.percent_lines?.[level]?.includes(line)) differences.push(name + " Lv" + level + "　" + line + " を要確認");
            } else if (row?.label !== "攻撃力" || row.value !== stormGustRate(level)) {
                differences.push(name + " Lv" + level + "　攻撃力 " + stormGustRate(level) + "% を要確認");
            }
            levels++;
        }
    }
    for (const [id] of MonsterObjNew) {
        if (!pending.size) break;
        const catalog = getMonsterSkillCatalog(id);
        for (const name of catalog?.skills ?? []) {
            if (!pending.has(name)) continue;
            const model = monsterSkillModel(id, catalog, name);
            if (!model?.levelTable) continue;
            const { ref, maxLevel, id: skillId } = pending.get(name);
            pending.delete(name);
            const source = skills?.[ref];
            if (source?.id_num !== skillId || source.info?.SkillName !== name || source.info?.MaxLv !== maxLevel) {
                differences.push(name + " (" + ref + ") ID・名称・最大Lvを要確認");
                continue;
            }
            const rows = model.rateCases ?? model.commonHit.cases;
            for (let level = 1; level <= maxLevel; level++) {
                const row = rows[level - 1];
                const data = source.description?.levels?.[level];
                const rate = model.proposals?.[level - 1]?.baseRate ?? row.rate;
                if (row.level !== level || data?.label !== "攻撃力" || data.value !== rate) {
                    differences.push(name + " Lv" + level + "　計算機 " + rate + "%　比較値 " +
                        (data ? data.label + " " + data.value + "%" : "記載なし"));
                }
                levels++;
            }
        }
    }
    for (const name of pending.keys()) differences.push(name + "　比較対象の個体なし");
    return { count, levels, differences };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    if (!process.argv[2]) throw Error("比較用のスキル説明JSONを指定してください");
    const snapshot = JSON.parse(await readFile(process.argv[2], "utf8"));
    const { count, levels, differences } = checkLevelTables(snapshot.skills);
    console.log("同名技の説明 " + count + "技・" + levels + "行、差異 " + differences.length + "件");
    if (differences.length) {
        console.error(differences.join("\n"));
        process.exitCode = 1;
    }
}
