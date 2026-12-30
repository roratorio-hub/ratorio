// 個体ごとに参照した jRO の公開ページと公式使用名・実測を照合する。通信は行わない。
import assert from "node:assert/strict";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { databaseLevels, reviewLevels, explosionTriggers, withheldLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { getMonsterSkillCatalog } from "../../engine/monster/monster-skill.dat.js";
import { canUseDatabase, registeredStats, reportedSkillModel } from "../../engine/battle/monster-skill-defaults.js";
import { manualSkillModel, skillPreset } from "../../engine/battle/monster-skill-damage.js";
import { repeatedSpells } from "../../engine/battle/monster-spell-ranges.js";
import { ragnaPlaceUrl, sharedLevelSkills, singleLevelAttacks, commonStatusStrikes, statusStrikes, withReportedLevel } from "../../engine/battle/monster-skill-level-reports.js";

// 日本語名・内部名・スキルIDを照合。プレイヤー版にLv表があるだけでは採用しない。
const skills = new Map([
    ...statusStrikes,
    ...Array.from(sharedLevelSkills, ([name, { id, ref }]) => [name, [id, ref]]),
    ["ダーククロス", [338, "NPC_DARKCROSS"]],
    ...commonStatusStrikes,
    ["インベナム", [52, "TF_POISON"]],
    ["アースストレイン", [2216, "WL_EARTHSTRAIN"]],
    ["マジカルアタック", [192, "NPC_MAGICALATTACK"]],
    ["ランドマイン", [116, "HT_LANDMINE"]],
    ["クレイモアトラップ", [123, "HT_CLAYMORETRAP"]],
    ["Mクラウドキル", [739, "NPC_CLOUD_KILL"]],
    ["Mポイズンバスター", [742, "NPC_POISON_BUSTER"]],
    ["Mレイオブジェネシス", [737, "NPC_RAYOFGENESIS"]],
    ["エナジードレイン", [200, "NPC_ENERGYDRAIN"]],
    ["ソウルストライク", [13, "MG_SOULSTRIKE"]],
    ["アースクエイク", [653, "NPC_EARTHQUAKE"]],
    ["ヘヴンズドライブ", [91, "WZ_HEAVENDRIVE"]],
    ["メテオストーム", [83, "WZ_METEOR"]],
    ["ファイアーウォール", [18, "MG_FIREWALL"]],
    ["ピアーシングアタック", [158, "NPC_PIERCINGATT"]],
    ["スプラッシュアタック", [174, "NPC_SPLASHATTACK"]],
    ["ウォーターアタック", [184, "NPC_WATERATTACK"]],
    ["グラウンドアタック", [185, "NPC_GROUNDATTACK"]],
    ["ファイアーアタック", [186, "NPC_FIREATTACK"]],
    ["ウィンドアタック", [187, "NPC_WINDATTACK"]],
    ["ポイズンアタック", [188, "NPC_POISONATTACK"]],
    ["ホーリーアタック", [189, "NPC_HOLYATTACK"]],
    ["ダークネスアタック", [190, "NPC_DARKNESSATTACK"]],
    ["テレキネシスアタック", [191, "NPC_TELEKINESISATTACK"]],
    ["アンデッドアタック", [347, "NPC_UNDEADATTACK"]],
    ["ファイアーブレス", [654, "NPC_FIREBREATH"]],
    ["アイスブレス", [655, "NPC_ICEBREATH"]],
    ["サンダーブレス", [656, "NPC_THUNDERBREATH"]],
    ["アシッドブレス", [657, "NPC_ACIDBREATH"]],
    ["ダークネスブレス", [658, "NPC_DARKNESSBREATH"]],
    ["ダークストライク", [340, "NPC_DARKSTRIKE"]],
    ["ダークサンダー", [341, "NPC_DARKTHUNDER"]],
    ["ダークブレス", [202, "NPC_DARKBREATH"]],
    ["ヘルジャッジメント", [662, "NPC_HELLJUDGEMENT"]],
    ["パルスストライク", [661, "NPC_PULSESTRIKE"]],
    ["ヴァンパイアギフト", [679, "NPC_VAMPIRE_GIFT"]],
    ["スパイラルピアース", [397, "LK_SPIRALPIERCE"]],
    ["ウォーターボール", [86, "WZ_WATERBALL"]],
    ["石投げ", [152, "TF_THROWSTONE"]],
    ["プレッシャー", [367, "PA_PRESSURE"]],
    ["リフレクトシールド", [252, "CR_REFLECTSHIELD"]],
    ["グランドクロス", [254, "CR_GRANDCROSS"]],
    ["グランドダークネス", [339, "NPC_GRANDDARKNESS"]],
    ["コンボアタック", [171, "NPC_COMBOATTACK"]],
    ["致命的な傷", [673, "NPC_CRITICALWOUND"]],
    ["ソニックブロー", [136, "AS_SONICBLOW"]],
    ["ファイアーボルト", [19, "MG_FIREBOLT"]],
    ["コールドボルト", [14, "MG_COLDBOLT"]],
    ["ライトニングボルト", [20, "MG_LIGHTNINGBOLT"]],
    ["フロストダイバー", [15, "MG_FROSTDIVER"]],
    ["アーススパイク", [90, "WZ_EARTHSPIKE"]],
    ["サンダーストーム", [21, "MG_THUNDERSTORM"]],
    ["ユピテルサンダー", [84, "WZ_JUPITEL"]],
]);

// 既存の国内報告との衝突。別個体や発動条件による違いを解消するまで自動設定しない。
const conflicts = new Map([
    ["BOITATA/リフレクトシールド", 10],
    ["FALLINGBISHOP/ダークネスアタック", 5],
    ["S_NYDHOG/ヘルジャッジメント", 10], ["S_NYDHOG/ダークネスブレス", 5],
    ["LEAK/ヘルジャッジメント", 10], ["LEAK/スパイラルピアース", 5],
    ["MD_GIANT_OCTOPUS/ウォーターボール", 11], ["MD_GIANT_OCTOPUS/フロストダイバー", 10],
    ["MD_GIANT_OCTOPUS/パルスストライク", 2], ["MD_GIANT_OCTOPUS/ヘルジャッジメント", 5],
    ["XM_CELINE_KIMI/パルスストライク", 5], ["G_XM_CELINE_KIMI/パルスストライク", 5],
]);
// 攻略記事の使用Lvを採用すると同記事の被弾を説明できない。以降の取得でも再調査まで保留。
const unresolved = new Set([
    "JP_MAZEMOB_128/ウォーターアタック", "JP_MAZEMOB_128/パルスストライク",
    "JP_MAZEMOB_126/スパイラルピアース", "JP_MAZEMOB_59/メテオストーム",
]);
const states = new Map([
    ["Attacking", "攻撃中"], ["Chasing", "追跡中"], ["Idle", "待機中"], ["Walking", "移動中"],
    ["Following", "追従中"], ["Angry", "怒り状態（Angry）"],
]);

function trigger(rows) {
    const labels = new Set();
    for (const { state, condition } of rows) {
        const action = states.get(state);
        const threshold = /^When HP drops below ([1-9]\d?)%$/.exec(condition);
        const players = /^When attacked by ([2-9]|[1-9]\d) or more players$/.exec(condition);
        const incoming = /^When skill \[([ァ-ヿー一-龯ぁ-ゞA-Za-z0-9]{1,40})\] is used on it$/.exec(condition);
        if (!action) return null;
        if (threshold) labels.add(action + "（敵HP" + threshold[1] + "%未満）");
        else if (players) labels.add(action + "（" + players[1] + "人以上から攻撃を受けた時）");
        else if (incoming) labels.add(action + "（「" + incoming[1] + "」を受けた時）");
        else if (condition === "When target is in cast range") labels.add(action + "（対象が射程内）");
        else if (condition === "When attacked by rude attack") labels.add(action + "（反撃できない位置から被弾）");
        else if (condition === "When attacked by ranged attack") labels.add(action + "（遠距離攻撃を受けた時）");
        else if (condition === "When has status Hiding") labels.add(action + "（ハイディング中）");
        else if (condition === "Anytime") labels.add(action);
        else return null;
    }
    return "掲載条件は" + [...labels].join("・") + "。";
}

// 公式使用欄の全技に行動があり、追加が下記の非攻撃技に限られる場合のみ。
// 物理・魔法の有無が未確定な技や反射、発動すると攻撃技が変わるものは対象外。
const support = new Map([
    ["カウンターヒール", [687, "NPC_ALLHEAL"]], ["クァグマイア", [92, "WZ_QUAGMIRE"]],
    ["エモーション", [197, "NPC_EMOTION"]], ["テレポート", [26, "AL_TELEPORT"]],
    ["サモンスレイブ", [196, "NPC_SUMMONSLAVE"]], ["オートガード", [249, "CR_AUTOGUARD"]],
    ["残影", [264, "MO_BODYRELOCATION"]], ["ランドプロテクター", [288, "SA_LANDPROTECTOR"]],
    ["逃走", [354, "NPC_RUN"]], ["ホールドウェブ", [342, "NPC_STOP"]],
    ["スパイダーウェブ", [405, "PF_SPIDERWEB"]],
    ["ストリップシールド", [216, "RG_STRIPSHIELD"]], ["ストーンスキン", [675, "NPC_STONESKIN"]],
    ["ポーションピッチャー", [231, "AM_POTIONPITCHER"]], ["Mコルセオヒール", [729, "NPC_CHEAL"]],
]);

const callSlave = state => ["コールスレイブ", 352, "NPC_CALLSLAVE", 1, state];
const towerMagic = new Map([
    ["MIN_EDDGA", {
        gameId: 3426, total: 11, skill: "ファイアーボール", level: 43, state: "Chasing",
        absent: ["ツーハンドクイッケン", "ファイアーアタック", "Mドラゴンブレス"],
        extra: [callSlave("Attacking"), callSlave("Idle")],
    }],
    ["MIN_ORK_HERO", {
        gameId: 3429, total: 12, skill: "サンダーストーム", level: 20, state: "Attacking",
        absent: ["ディスペル", "ワイドブリーディング", "カウンターヒール"],
        extra: [callSlave("Attacking"), callSlave("Idle"), ["ヒール", 28, "AL_HEAL", 11, "Idle", "When HP drops below 50%"],
            ["ガイデッドアタック", 172, "NPC_GUIDEDATTACK", 5, "Attacking"]],
    }],
]);

// HP攻撃の使用名は一致し、差が補助・状態変化だけだった個体。
// 技名を置換せず、掲載側の技ID・Lv・発動条件まで一致する場合だけ採用。
const auxiliaryDifferences = new Map([
    ["ILL_MUNAK", [3760, ["モンスタートーク"], [["サモンスレイブ", 196, "NPC_SUMMONSLAVE", 1, ["Attacking"], "When skill [ヒール] is used on it"]]]],
    ["ILL_BON_GUN", [3761, ["モンスタートーク"], [["サモンスレイブ", 196, "NPC_SUMMONSLAVE", 1, ["Attacking"], "When skill [ヒール] is used on it"]]]],
    ["ILL_PERMETER", [3800, ["ハルシネーション"], [["エモーション", 197, "NPC_EMOTION", 1, ["Chasing"]]]]],
    ["NG_EVIL_DRUID", [2480, ["ワイドカース"], [["エモーション", 197, "NPC_EMOTION", 1, ["Idle"]]]]],
    ["ANTLER_SCARABA", [2085, ["エモーション"], [["スパイダーウェブ", 405, "PF_SPIDERWEB", 1, ["Chasing"]]]]],
    ["RAKE_SCARABA", [2086, ["エモーション"], [["スパイダーウェブ", 405, "PF_SPIDERWEB", 1, ["Chasing"]]]]],
    ["POM_SPIDER", [2132, ["テレポート", "エモーション"], [["クァグマイア", 92, "WZ_QUAGMIRE", 5, ["Chasing"]]]]],
    ["GEFFEN_MAGE_3_1", [2551, ["ハイディング"], [["ストーンカース", 16, "MG_STONECURSE", 5, ["Attacking"]]]]],
    ["L_YGNIZEM", [2421, ["Mディフェンダー"], [
        ["ディフェンダー", 257, "CR_DEFENDER", 3, ["Attacking", "Chasing", "Idle"], "When attacked by ranged attack"],
    ]]],
    ["ILL_MAYA", [21395, ["ワイドサイレンス"], [
        ["デモニックマスサイレンス", 757, "NPC_WIDESILENCE2", 5, ["Attacking", "Chasing"], "When HP drops below 80%"],
    ]]],
    ["L_KAVAC", [2424, ["スローキャスト"], [
        ["寒いジョーク", 318, "BA_FROSTJOKE", 3, ["Chasing", "Following", "Idle"]], ["逃走", 354, "NPC_RUN", 1, ["Following"]],
    ]]],
    ["L_DANCER", [2425, ["スローキャスト"], [
        ["スクリーム", 326, "DC_SCREAM", 3, ["Chasing", "Following", "Idle"]], ["逃走", 354, "NPC_RUN", 1, ["Following"]],
    ]]],
]);

function matchesAuxiliaryDifference(key, gameId, absent, extra) {
    const entry = auxiliaryDifferences.get(key);
    if (!entry || entry[0] !== gameId) return false;
    const [, missing, added] = entry;
    if (missing.length !== absent.length || !missing.every(name => absent.includes(name))) return false;
    if (added.reduce((sum, row) => sum + row[4].length, 0) !== extra.length) return false;
    return added.every(([name, id, ref, level, states, condition = "Anytime"]) =>
        states.every(state => extra.some(r => r.skill === name && r.skillId === id && r.ref === ref &&
            r.level === level && r.state === state && r.condition === condition)));
}

// 公式使用欄の全技が一致したうえで、掲載側だけにある1行を切り離せる個体。
// Random Attack 自体は攻撃名も倍率も推定せず、他の攻撃に置き換えない。
const extraRandomAction = new Map([
    ["MINERAL", [1614, 4, 2]], ["ARCHDAM", [1668, 4, 5]],
    ["VENATU_3", [1678, 5, 3]], ["DIMIK_3", [1672, 4, 2]],
    ["HYDRO", [1720, 10, 5]], ["KTULLANUX", [1779, 14, 8]],
    ["COBALT_MINERAL", [1976, 5, 2]], ["ILL_NINE_TAIL", [3759, 6, 3]],
]);

function actionDifference(catalog, rows, skill, gameId) {
    const actions = rows.filter(r => r.state !== "Any");
    const extra = actions.filter(r => !catalog.skills.includes(r.skill));
    if (!extra.length) return "";
    const absent = catalog.skills.filter(s => !actions.some(r => r.skill === s));
    const row = extra[0];
    const names = [...new Set(extra.map(r => r.skill))];
    const random = extraRandomAction.get(catalog.key);
    if (random && !absent.length && extra.length === 1 && gameId === random[0] && catalog.skills.length === random[1] &&
        row.skill === "Random Attack" && row.skillId === 183 && row.ref === "NPC_RANDOMATTACK" &&
        row.level === random[2] && row.state === "Attacking" && row.condition === "Anytime") {
        return "公式使用欄の全" + catalog.skills.length + "技が一致。掲載表にのみあるRandom Attackは対象外。";
    }
    if (catalog.key === "ILL_STONE_SHOOTER" && gameId === 20274 && !absent.length && catalog.skills.length === 3 &&
        extra.length === 9 && names.length === 3 && extra.every(r =>
            ["テレポート", "ポーションピッチャー", "Mコルセオヒール"].includes(r.skill) &&
            r.skillId === support.get(r.skill)[0] && r.ref === support.get(r.skill)[1])) {
        return "公式3技が一致し、掲載側にだけ移動・回復の3技があります。";
    }
    if (matchesAuxiliaryDifference(catalog.key, gameId, absent, extra)) {
        return "公式のみ「" + absent.join("・") + "」、掲載表のみ「" + names.join("・") +
            "」。両方にある攻撃名だけに適用し、状態変化や召喚は含めません。";
    }
    if (!absent.length && catalog.skills.length >= 2 && names.length <= 2 && extra.every(r => {
        const identity = support.get(r.skill);
        return identity && r.skillId === identity[0] && r.ref === identity[1];
    })) {
        return "掲載表にのみ「" + names.join("・") + "」あり。公式欄の全技との一致を確認した参考値です。";
    }
    // インプは鎧への干渉だけが異なる。両方に載る攻撃に鎧破壊・脱衣後の補正は加えない。
    if (catalog.key === "IMP" && gameId === 1837 && catalog.skills.length === 9 &&
        absent.length === 1 && absent[0] === "ブレイクアーマー" && extra.length === 1 &&
        row.skill === "ストリップアーマー" && row.skillId === 217 && row.ref === "RG_STRIPARMOR" &&
        row.level === 1 && row.state === "Attacking" && row.condition === "Anytime") {
        return "鎧破壊と脱衣の違いを除く8技が一致。鎧の変化を含まない参考値です。";
    }
    // 無限の空間の通常個体。通常行動とFWへの反応で同じLvの魔法だけに限る。
    const tower = towerMagic.get(catalog.key);
    if (tower && tower.gameId === gameId && tower.skill === skill && tower.total === catalog.skills.length &&
        absent.join() === tower.absent.join() && extra.length === tower.extra.length &&
        tower.extra.every(([name, id, ref, level, state, condition = "Anytime"]) => extra.some(r =>
            r.skill === name && r.skillId === id && r.ref === ref && r.level === level &&
            r.state === state && r.condition === condition))) {
        const spells = actions.filter(r => r.skill === skill);
        if (spells.length === 2 && spells.every(r => r.level === tower.level) &&
            spells.some(r => r.state === tower.state && r.condition === "Anytime") &&
            spells.some(r => r.state === "Chasing" && r.condition === "When skill [ファイアーウォール] is used on it")) {
            return "他の行動に差があります。通常時とFW反応時で一致した掲載Lvの仮定です。ハードには適用しません。";
        }
    }
    // 不吉なタートルGは、出血技の違いを残したまま攻撃時とFW反応時で一致するWBだけを採用。
    // 幻影の個体からは転記しない。単一条件のSB、スタン、地属性攻撃は手動比較を維持する。
    if (skill === "ウォーターボール" && catalog.key === "ILL_TURTLE_GENERAL" && gameId === 3804 &&
        catalog.skills.length === 12 && absent.length === 1 && absent[0] === "ブリーディングアタック" &&
        extra.length === 1 && row.skill === "デモニックブリーディング" && row.skillId === 764 &&
        row.ref === "NPC_BLEEDING2" && row.state === "Attacking" && row.level === 2 && row.condition === "Anytime") {
        const water = actions.filter(r => r.skill === skill);
        if (water.length === 2 && water.every(r => r.level === 10) &&
            water.some(r => r.state === "Attacking" && r.condition === "Anytime") &&
            water.some(r => r.state === "Chasing" && r.condition === "When skill [ファイアーウォール] is used on it")) {
            return "公式欄と掲載表で出血技が異なります。ほかの11技の名前が一致し、攻撃中・FW反応時ともLv10のため比較に使用します。";
        }
    }
    // 転生二次職MVP6体は非攻撃の差がこの2件だけの時に限る。召喚と回復は同一視しない。
    if (["B_SEYREN", "B_EREMES", "B_MAGALETA", "B_SHECIL", "B_KATRINN", "B_HARWORD"].includes(catalog.key) &&
        absent.length === 1 && absent[0] === "カウンターヒール" && extra.length === 1 &&
        row.skill === "サモンモンスター" && row.skillId === 209 && row.ref === "NPC_SUMMONMONSTER" &&
        row.state === "Attacking" && row.level === 5 && row.condition === "When HP drops below 30%") {
        return "公式と掲載表で召喚・回復が異なります。両表で一致する攻撃名に限った参考値です。";
    }
    return null;
}

// 生体4の通常・オーラ・MVPで攻撃群の技ID・内部名・Lvを全て照合する。
// 発動条件も照合し、実測のある群ではオーラ個体の被弾も確認する。パルスは2職の一致と防御報告に基づく仮説。
const attacking = ["Attacking", "Chasing"];
const celiaStates = [...attacking, "Idle"];
const laboratory = [
    {
        name: "アルフォシオ・トレンティーニ",
        variants: [["ALPHOCCIO", 2226], ["G_ALPHOCCIO", 2233], ["B_ALPHOCCIO", 2240],
            ["TRENTINI", 2227], ["G_TRENTINI", 2234], ["B_TRENTINI", 2241]],
        levels: { パルスストライク: 5, スタンアタック: 5, ウィンドアタック: 5, ダブルストレイフィング: 10, アローシャワー: 10 },
        verified: { パルスストライク: ["Attacking"] },
        note: "他の行動に差があります。生体4の2職6個体で5技の掲載Lvが共通。MVP攻略記録から物理版を仮定し、倍率は未実測です。",
    },
    {
        name: "セリア", measured: "G_CELIA",
        variants: [["CELIA", 2223], ["G_CELIA", 2230], ["B_CELIA", 2237]],
        levels: { ファイアーボール: 43, フロストダイバー: 40, コールドボルト: 10, ファイアーボルト: 10,
            ライトニングボルト: 10, アーススパイク: 5, サンダーストーム: 20, ヘヴンズドライブ: 5 },
        verified: { ファイアーボール: celiaStates, フロストダイバー: celiaStates },
    },
    {
        name: "ランデル", measured: "G_RANDEL",
        variants: [["RANDEL", 2221], ["G_RANDEL", 2228], ["B_RANDEL", 2235]],
        levels: { スタンアタック: 5, ホーリーアタック: 5, シールドチャージ: 5, リフレクトシールド: 10,
            ホーリークロス: 10, グランドクロス: 10, プレッシャー: 5 },
        verified: { グランドクロス: attacking },
    },
];

function matchesLaboratory(records, { variants, levels, verified, measured }) {
    for (const [key, gameId] of variants) {
        const record = records.find(d => d.key === key && d.gameId === gameId);
        if (!record) return false;
        const catalog = getMonsterSkillCatalog(record.calculatorId);
        if (catalog?.key !== key || catalog.status !== "名前・能力値一致") return false;
        for (const [skill, level] of Object.entries(levels)) {
            if (!catalog.skills.includes(skill)) return false;
            const [id, ref] = skills.get(skill);
            const rows = record.rows.filter(r => r.state !== "Any" && r.skill === skill);
            if (!rows.length || !rows.every(r => r.level === level && r.ref === ref && r.skillId === id)) return false;
            const expected = verified[skill];
            if (!expected) continue;
            if (expected.length !== rows.length || !expected.every(state => rows.some(r => r.state === state)) ||
                !rows.every(r => r.condition === "Anytime")) return false;
            if (key === measured && decide(record, catalog, skill).status !== "実測範囲内") return false;
        }
    }
    return true;
}

// 実測値がある場合、掲載Lvを実測時の防御条件で許される倍率区間に照らす。
// 実測がある組を未実測の初期値として出力することはない。
export function decide(record, catalog, skill, verifiedGroup) {
    const { calculatorId: id, rows, key } = record;
    const held = reason => ({ status: "保留", reason });
    if (!catalog || catalog.status !== "名前・能力値一致" || catalog.key !== key ||
        !catalog.skills.includes(skill)) return held("公式個体または使用名が不一致");
    const active = rows.filter(r => r.skill === skill && r.state !== "Any");
    const ident = skills.get(skill);
    if (!active.length || !ident || !active.every(r => r.skillId === ident[0] && r.ref === ident[1])) {
        return held("行動または技の識別情報が不一致");
    }
    const levels = [...new Set(active.map(r => r.level))];
    if (levels.length !== 1) {
        // 攻撃中と追跡中の二択だけを分離。HPなどの条件が重なる場合は引き続き保留する。
        const attack = active.find(r => r.state === "Attacking");
        const chase = active.find(r => r.state === "Chasing");
        const sameTrigger = attack && chase && attack.condition === chase.condition &&
            (attack.condition === "Anytime" || attack.condition.endsWith(" or more players"));
        const counter = attack?.condition === "Anytime" && chase?.condition.startsWith("When skill [");
        if (active.length === 2 && (sameTrigger || counter)) {
            const check = row => decide({ ...record, rows: rows.filter(r => r.skill !== skill || r === row) }, catalog, skill);
            const a = check(attack), b = check(chase);
            if (a.entry && b.entry) return {
                status: "未実測", reason: a.reason + "／" + b.reason,
                entry: { ...a.entry, chasing: b.entry },
            };
        }
        // 同じ行動で複数のLvが出る技。確率や現在のLvは推定せず、全候補を再検査して残す。
        const multi = ["ダブルストレイフィング", "アーススパイク", "ソウルストライク", "ライトニングボルト",
            "ウォーターアタック", "グラウンドアタック", "ウィンドアタック", "ファイアーアタック"];
        const signatures = new Set(active.map(r => r.state + "/" + r.level));
        // 誘いの魔眼は待機状態の反応が複数。条件が重なっても優先順位を推測せず各Lvを選択可能にする。
        const eye = key === "MG_CORRUPTION_ROOT" && record.gameId === 2475 &&
            ["アースクエイク", "ヘルジャッジメント"].includes(skill) &&
            active.every(r => r.state === "Idle") && trigger(active) &&
            new Set(active.map(r => r.condition)).size === active.length;
        const sameState = (multi.includes(skill) || statusStrikes.has(skill)) && signatures.size === active.length &&
            active.every(r => r.condition === "Anytime" && states.has(r.state));
        // アムダライスの追跡と反撃は別条件。双角スカラバは同じ行動に2つのLvが載る。
        const counterStrike = key === "MG_AMDARAIS" && record.gameId === 2476 && skill === "ダークストライク" &&
            active.length === 2 && active.some(r => r.state === "Chasing" && r.condition === "Anytime" && r.level === 5) &&
            active.some(r => r.state === "Idle" && r.condition === "When attacked by rude attack" && r.level === 10);
        const combo = key === "HORN_SCARABA2" && record.gameId === 2084 && skill === "コンボアタック" &&
            active.length === 2 && active.every(r => r.state === "Attacking" && r.condition === "Anytime" && [1, 2].includes(r.level));
        const meteor = skill === "メテオストーム" && active.length === 2 &&
            active.some(r => r.state === "Attacking" && r.condition === "When HP drops below 90%" && r.level === 11) &&
            active.some(r => r.state === "Idle" && r.level === 9 && (
                (key === "IFRIT" && record.gameId === 1832 && r.condition === "Anytime") ||
                (key === "R001_BESTIA" && record.gameId === 20934 && r.condition === "When attacked by ranged attack")));
        if (levels.length >= 2 && (sameState || eye || counterStrike || combo || meteor)) {
            const variants = levels.sort((a, b) => b - a).map(lv => decide({
                ...record, rows: rows.filter(r => r.skill !== skill || r.level === lv),
            }, catalog, skill));
            if (variants.every(v => v.entry)) {
                const [first, ...others] = variants.map(v => v.entry);
                return {
                    status: "未実測", entry: { ...first, others },
                    reason: variants.map(v => "Lv" + v.entry.level + " " + v.reason).join("／"),
                };
            }
        }
        return held("条件でLvが変動");
    }
    const [level] = levels;
    const model = reportedSkillModel(id, catalog, skill);
    const raw = skill === "アースクエイク" ? skillPreset(catalog, skill) : manualSkillModel(catalog, skill);
    if (!model || !raw) return held("対応式なし・実測保留");
    const candidate = withReportedLevel(raw, skill, { level, database: true }, registeredStats(id).level);
    const proposal = candidate.levelReport;
    if (!proposal) return held("試算できるLvの範囲外");
    const { rate } = proposal;
    const interval = model.initial?.interval;
    const measured = model.rates;
    if (proposal.quake && model.initial?.quakeTotals) {
        const total = 500 * (level + 1);
        const { quakeTotals, quakeRange } = model.initial;
        const fits = [total, 3 * total].some(n => quakeRange
            ? quakeTotals[0] <= n && n <= quakeTotals[1] : quakeTotals.includes(n));
        return { status: fits ? "実測範囲内" : "実測不一致", evidence: model.source,
            reason: "3発合計 " + total + "% または " + (3 * total) + "% / 実測から " + quakeTotals.join(quakeRange ? "～" : "・") + "%" };
    }
    if (interval || measured) {
        if (!rate || model.initial?.sample.spirit) return held("別の観測条件あり");
        const fits = interval ? interval[0] <= rate && rate <= interval[1] : measured.includes(rate);
        const valid = interval ? [...new Set(interval)].join("～") : measured.join("・");
        return { status: fits ? "実測範囲内" : "実測不一致", evidence: model.initial?.sample.source ?? model.source, reason: rate + "% / 実測から " + valid + "%" };
    }
    if (model.levelReport) {
        return { status: model.levelReport.level === level ? "報告Lv一致" : "報告Lv不一致",
            evidence: model.levelReport.source, reason: "既存の報告Lv" + model.levelReport.level };
    }
    if (unresolved.has(key + "/" + skill)) return held("プレイヤーの被弾報告と不整合");
    const prior = conflicts.get(key + "/" + skill);
    if (prior != null) return held("別の攻略記録にLv" + prior);
    if (!canUseDatabase(model, catalog, skill)) return held("個別条件を優先");
    // 同じ掲載Lv3の下水ヴェネヌムは150%では実測範囲に入らない。
    // Lv5だけ別の国内報告で250%に整合する例がある。他のLvに外挿しない。
    if (skill === "Mクラウドキル" && level !== 5) return held("Lv5以外の掲載倍率は要検証。Lv3で他個体の被弾と不一致");
    const difference = verifiedGroup?.verified[skill]
        ? verifiedGroup.note ?? "公式欄とは他の行動に差があります。生体4の" + verifiedGroup.name + "3個体で" +
          Object.keys(verifiedGroup.levels).length + "技の掲載Lvが共通。オーラ個体の被弾と整合した技に限定した仮説です。"
        : actionDifference(catalog, rows, skill, record.gameId);
    const triggerText = trigger(active);
    if (difference == null) {
        // 初期値とは別の欄に隔離する。ここまでで技ID・内部名・式・個別の実測・矛盾を確認済み。
        if (!triggerText) return held("公式欄にない行動あり・発動条件不明");
        return { ...held("公式欄にない行動あり。手動比較のみ。" + triggerText), preview: { level, condition: triggerText } };
    }
    if (!triggerText) return held("未対応の発動条件");
    if (skill === "Mレイオブジェネシス") return held("7分割の倍率は国内の実測で要検証");
    const condition = triggerText + difference;
    const split = candidate.divisions ?? candidate.proposals?.find(p => p.rate === rate)?.divisions;
    const count = candidate.hits ?? 1;
    const amount = proposal.shieldRate ? "反射率" + proposal.shieldRate + "%"
        : candidate.kind === "darkBreath" ? "現在HPの" + 10 * level + "%"
        : proposal.quake ? "3発合計 " + 500 * (level + 1) + "% または " + 1500 * (level + 1) + "%"
        : proposal.fixedDamage ? "固定" + proposal.fixedDamage
        : ["landMine", "claymore"].includes(candidate.kind) ? "罠Lv" + level
        : !rate ? "Lv別の固定値" : split ? "総倍率" + rate + "%（" + split + "分割）" + (count > 1 ? " × " + count + "回" : "")
        : rate + "%" + (count > 1 ? " × " + count + "発" : candidate.variableHits ? "（1発）" : "");
    return { status: "未実測", reason: amount + "。" + (proposal.note ?? "") + condition, entry: { level, condition } };
}

// 発動条件から比較用の残りHPを求める。連鎖自爆、人数、別の閾値が混在する場合は除外。
function explosionThreshold(catalog, rows) {
    const name = "Mセルフディストラクション";
    if (catalog.status !== "名前・能力値一致" || !catalog.skills.includes(name)) return;
    const actions = rows.filter(r => r.skill === name && r.state !== "Any");
    if (!actions.length || !actions.every(r => r.skillId === 173 && r.ref === "NPC_SELFDESTRUCTION" &&
        r.level === 1 && r.state === "Attacking" && r.condition === actions[0].condition)) return;
    const match = /^When HP drops below ([1-9]\d?)%$/.exec(actions[0].condition);
    if (match) return Number(match[1]);
}

export function compareRecords(records, report) {
    const data = {}, comparisons = [], previews = {}, explosions = {}, withheld = {};
    const matched = new Map();
    for (const group of laboratory) {
        if (!matchesLaboratory(records, group)) continue;
        for (const [key] of group.variants) if (key !== group.measured) matched.set(key, group);
    }
    const seen = new Set();
    for (const record of records) {
        const { key, calculatorId: id, gameId, stats, source, rows } = record;
        const catalog = getMonsterSkillCatalog(id);
        const label = "#" + id + " " + key;
        assert.ok(!seen.has(key), label + " 同じ個体を二重に取得");
        seen.add(key);
        assert.ok(Number.isSafeInteger(id) && Number.isSafeInteger(gameId) && gameId > 0, label);
        assert.equal(catalog?.key, key, label);
        assert.equal(source, ragnaPlaceUrl(gameId), label + " 日本版の出典と不一致");
        assert.deepEqual(report.official[key]?.ids, [gameId], label + " ゲーム内IDの対応が変化");
        assert.deepEqual(report.official[key]?.skills, catalog.skills, label + " 使用スキルの変更");
        assert.deepEqual(stats, registeredStats(id), label + " 能力値の変更");
        for (const r of rows) {
            const spell = repeatedSpells.get(r.skill);
            if (spell && r.state !== "Any") {
                assert.ok(r.skillId === spell.id && r.ref === spell.ref && Number.isInteger(r.level) &&
                    r.level > 0 && (r.level <= spell.maxLevel || r.level === spell.extraLevel ||
                        (r.level === 20 && spell.exclude?.includes(key))),
                    label + " " + r.skill + " の命中数と掲載Lvを要再検証");
            }
            if (r.skill === "ガイデッドアタック" && r.state !== "Any") {
                assert.ok(Number.isInteger(r.level) && r.level >= 1 && r.level <= 10 &&
                    r.skillId === 172 && r.ref === "NPC_GUIDEDATTACK", label + " ガイデッドアタックの共通初撃仮説を要再検証");
            }
            if (r.skill === "エナジードレイン" && r.state !== "Any") {
                assert.ok(r.skillId === 200 && r.ref === "NPC_ENERGYDRAIN" && r.level === 1,
                    label + " エナジードレインの共通Lv1仮説を要再検証");
            }
            if (r.skill === "Mジャックフロスト" && r.state !== "Any") {
                assert.ok(r.skillId === 720 && r.ref === "NPC_JACKFROST" && r.level === 5,
                    label + " Mジャックフロストの共通倍率の仮定を要再検証");
            }
            const strike = commonStatusStrikes.get(r.skill);
            if (strike && r.state !== "Any") {
                assert.ok(Number.isInteger(r.level) && r.level >= 1 && r.level <= 5 && r.skillId === strike[0] && r.ref === strike[1],
                    label + " " + r.skill + " の共通初撃仮説を要再検証");
            }
            const fixed = singleLevelAttacks.get(r.skill);
            if (!fixed || r.state === "Any") continue;
            assert.ok(r.level === 1 && r.skillId === fixed.id && r.ref === fixed.ref,
                label + " " + r.skill + " の共通Lv1仮説を要再検証");
        }
        const below = explosionThreshold(catalog, rows);
        if (below) explosions[key] = { id, gameId, hp: stats.hp, below };
        const choices = {}, held = {};
        for (const skill of catalog.skills) {
            if (!skills.has(skill)) continue;
            const active = rows.filter(r => r.skill === skill && r.state !== "Any");
            const levels = [...new Set(active.map(r => r.level))].sort((a, b) => a - b);
            const decision = active.length ? decide(record, catalog, skill, matched.get(key)) : { status: "行動記録なし", reason: "" };
            if (["ランドマイン", "クレイモアトラップ"].includes(skill) && (decision.entry || decision.preview)) {
                // 罠に必要なDexは行動表ではなく公式の能力値を固定する。
                const dex = report.official[key].stats[5];
                assert.ok(Number.isInteger(dex) && dex > 0, label + " 罠のDexが未取得");
                (decision.entry ?? decision.preview).dex = dex;
            }
            if (decision.entry) choices[skill] = decision.entry;
            if (decision.preview) held[skill] = decision.preview;
            else if (decision.status === "保留") (withheld[key] ??= { id, skills: [] }).skills.push(skill);
            comparisons.push({ id, name: catalog.name, source, skill, levels, ...decision });
        }
        if (Object.keys(choices).length) data[key] = { id, gameId, stats, skills: choices };
        if (Object.keys(held).length) {
            const extra = new Set(rows.filter(r => r.state !== "Any" && !catalog.skills.includes(r.skill)).map(r => r.skill));
            assert.ok(extra.size > 0 && Object.keys(held).every(skill => !choices[skill]));
            previews[key] = { id, gameId, stats, extraCount: extra.size, skills: held };
        }
    }
    return { data, comparisons, previews, explosions, withheld };
}

function renderData(data, previews, explosions, withheld) {
    // 1個体ずつ差分で見られるように保存。ページ全文や全行動は含めない。
    const lines = Object.entries(data).map(([key, record]) => "    " + JSON.stringify(key) + ": " + JSON.stringify(record) + ",");
    return [
        "// util/monster-skills/ragnaplace.mjs で生成。RagnaPlace（jRO）掲載Lvによる未実測の参考値。",
        "// https://ragnaplace.com/en/ro/jp/  個別の出典は gameId から表示する。",
        "export const databaseLevels = {", ...lines, "};", "",
        "// 使用欄に差がある技。自動設定はせず、選択時の比較だけに使う。",
        "export const reviewLevels = {",
        ...Object.entries(previews).map(([key, record]) => "    " + JSON.stringify(key) + ": " + JSON.stringify(record) + ","),
        "};", "",
        "// 個別記録の食い違い・対応範囲外など。比較用の掲載Lvも採用できなかった技。",
        "export const withheldLevels = {",
        ...Object.entries(withheld).map(([key, record]) => "    " + JSON.stringify(key) + ": " + JSON.stringify(record) + ","),
        "};", "",
        "// 自爆の発動条件（HPがbelow%未満）。実際の残りHPや倍率には使わない。",
        "export const explosionTriggers = {",
        ...Object.entries(explosions).map(([key, record]) => "    " + JSON.stringify(key) + ": " + JSON.stringify(record) + ","),
        "};", "",
    ].join("\n");
}

function renderComparison(records, { data, comparisons, previews }) {
    const count = status => comparisons.filter(r => r.status === status).length;
    const lines = [
        "# RagnaPlace日本版と被弾報告の照合",
        "",
        "取得日 " + [...new Set(records.map(r => r.date))].join("、") + "。個別に選んだ" + records.length +
            "体のうち" + Object.keys(data).length + "体・" + comparisons.filter(r => r.entry).length + "組に未実測の初期値を設定しました。",
        "公式欄にない行動がある" + Object.keys(previews).length + "体・" + comparisons.filter(r => r.preview).length +
            "組は、明示的に保留中の掲載Lvを選択した場合だけ試算します。上記の初期値には含めません。",
        "対象はLvと既存の被ダメージ式を対応付けられる技です。発動情報のないダミー行は除外しています。",
        "実測範囲内は" + count("実測範囲内") + "組、実測不一致は" + count("実測不一致") + "組です。別途、使用Lvの報告と一致したものが" + count("報告Lv一致") + "組あります。",
        "実測との照合結果は、既存の装備条件で報告値を含むかを示します。該当する組では常に実測側の設定を使います。",
        "[採用条件と再検査手順](./ragnaplace.md)を参照してください。",
        "",
        "| 計算機ID・個体と出典 | 技 | 掲載Lv | 判定 | 条件・理由 |",
        "|---|---|---|---|---|",
    ];
    for (const r of comparisons) {
        lines.push("| [#" + r.id + " " + r.name + "](" + r.source + ") | " + r.skill + " | " +
            (r.levels.join("・") || "—") + " | " + r.status + " | " + r.reason +
            (r.evidence ? " [根拠](" + r.evidence + ")" : "") + " |");
    }
    return lines.join("\n") + "\n";
}

async function main([reportPath, ...folders]) {
    const mode = folders.at(-1)?.startsWith("--") ? folders.pop() : undefined;
    assert.ok(reportPath && folders.length && folders.every(f => !f.startsWith("--")) && [undefined, "--check", "--write"].includes(mode),
        "node util/monster-skills/ragnaplace.mjs <report.json> <個体別JSONのフォルダー>... [--check|--write]");
    const report = JSON.parse(await readFile(reportPath, "utf8"));
    const records = [];
    for (const folder of folders) for (const name of await readdir(folder)) {
        if (!/^\d+\.json$/.test(name)) continue;
        const record = JSON.parse(await readFile(join(folder, name), "utf8"));
        assert.equal(record.calculatorId + ".json", name);
        records.push(record);
    }
    assert.ok(records.length > 0, "個別の参照記録がありません");
    records.sort((a, b) => a.calculatorId - b.calculatorId);
    const results = compareRecords(records, report);
    const { data, comparisons } = results;
    console.log("個体", records.length, "うち未実測の初期値あり", Object.keys(data).length);
    for (const group of new Set(comparisons.map(r => r.status))) {
        console.log(group, comparisons.filter(r => r.status === group).length);
    }
    for (const r of comparisons.filter(r => /不一致|実測範囲内/.test(r.status))) {
        console.log("#" + r.id, r.skill, r.status, r.reason);
    }
    if (mode === "--write") {
        const ids = new Set(records.map(r => r.calculatorId));
        const missing = [...Object.values(databaseLevels), ...Object.values(reviewLevels), ...Object.values(explosionTriggers), ...Object.values(withheldLevels)].filter(row => !ids.has(row.id));
        assert.ok(!missing.length, "既存の掲載Lvを個別調査の結果で上書きできません。不足ID " + missing.map(row => row.id).join(","));
    }
    const files = [
        [new URL("../../engine/monster/monster-skill-levels.dat.js", import.meta.url), renderData(data, results.previews, results.explosions, results.withheld)],
        [new URL("./ragna-comparison.md", import.meta.url), renderComparison(records, results)],
    ];
    for (const [file, content] of files) {
        if (mode === "--write") await writeFile(file, content, "utf8");
        if (mode === "--check") assert.ok((await readFile(file, "utf8")).replaceAll("\r\n", "\n") === content,
            file.pathname + " に参照結果との差があります");
    }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main(process.argv.slice(2));
