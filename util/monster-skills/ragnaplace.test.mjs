import { test } from "node:test";
import assert from "node:assert/strict";
import { compareRecords, decide } from "./ragnaplace.mjs";
import { checkDatabaseLevels } from "./verify-measurements.mjs";
import { getMonsterSkillCatalog as lookup } from "../../engine/monster/monster-skill.dat.js";
import { databaseLevels, reviewLevels } from "../../engine/monster/monster-skill-levels.dat.js";
import { equippedSkillHit, manualSkillModel } from "../../engine/battle/monster-skill-damage.js";
import {
    calculationGroup, canUseDatabase, monsterSkillModel, registeredStats, reportedSkillModel, reviewSkillModel,
} from "../../engine/battle/monster-skill-defaults.js";
import { ragnaPlaceUrl } from "../../engine/battle/monster-skill-level-reports.js";

const spiral = { skill: "スパイラルピアース", skillId: 397, ref: "LK_SPIRALPIERCE", level: 1 };
const fire = { skill: "ファイアーアタック", skillId: 186, ref: "NPC_FIREATTACK", level: 2 };
function judge(id, first, ...rest) {
    const catalog = lookup(id);
    const rows = [first, ...rest].map(row => ({ state: "Attacking", condition: "Anytime", ...row }));
    return decide({ calculatorId: id, key: catalog.key, rows }, catalog, first.skill);
}

test("掲載Lvの一致・不一致を問わず、プレイヤーの実測を優先する", () => {
    assert.equal(judge(364, { ...spiral, level: 5 }).status, "実測範囲内");
    assert.equal(judge(1189, fire).status, "実測不一致");
    assert.equal(judge(1189, { ...fire, level: 3 }).status, "実測範囲内");
    const catalog = lookup(1189);
    const model = monsterSkillModel(1189, catalog, fire.skill);
    assert.equal(calculationGroup(model), "player");
    assert.deepEqual(model.initial.interval, [300, 305]);
    assert.equal(model.initial.rate, 300);
    const sample = model.initial.sample;
    const observation = sample.observations[0];
    const hit = rate => equippedSkillHit(model.kind, sample.stats, { ...observation.defense, armorRate: 100 }, { rate });
    assert.deepEqual(observation.value, [5348, 7672]);
    assert.deepEqual(hit(200), [3436, 5067]);
    assert.deepEqual(hit(300), [5241, 7688]);
    // 実測の再検査が失敗し、手入力に戻った場合も埋め合わせない。
    assert.equal(canUseDatabase(manualSkillModel(catalog, fire.skill), catalog, fire.skill), false);
});

test("ダミーは除外し、発動条件ごとにLvが異なる場合や技の同定が曖昧な場合は保留", () => {
    const active = { ...spiral, state: "Chasing", condition: "When HP drops below 50%" };
    const allowed = judge(480, active, { ...spiral, level: 5, state: "Any" });
    assert.equal(allowed.entry.level, 1);
    assert.match(allowed.entry.condition, /追跡中（敵HP50%未満）/);
    for (const other of [
        { ...active, level: 2 }, { ...active, skillId: 396 }, { ...active, ref: "WRONG" },
        { ...active, condition: "Unknown" }, { ...active, state: "Unknown" }, { ...active, skill: "公式記載外" },
    ]) assert.equal(judge(480, spiral, other).status, "保留");
    for (const level of [0, 1.5, 6]) assert.equal(judge(480, { ...spiral, level }).status, "保留");
    assert.equal(judge(553, { skill: "リフレクトシールド", skillId: 252, ref: "CR_REFLECTSHIELD", level: 3 }).status, "保留");
    assert.equal(judge(468, { skill: "リフレクトシールド", skillId: 252, ref: "CR_REFLECTSHIELD", level: 1 }).status, "報告Lv一致");
});

test("追従・怒り状態や人数・被使用スキルの条件を残し、倍率や発数には転用しない", () => {
    const result = judge(480, { ...spiral, state: "Following" }, { ...spiral, state: "Angry" },
        { ...spiral, condition: "When attacked by 2 or more players" },
        { ...spiral, condition: "When skill [ファイアーウォール] is used on it" });
    assert.equal(result.entry.level, 1);
    assert.match(result.reason, /150% × 5発/);
    assert.match(result.entry.condition, /追従中.*Angry.*2人以上.*ファイアーウォール/);
    assert.equal(judge(480, { ...spiral, condition: "When attacked by ? players" }).status, "保留");
    assert.equal(judge(480, { ...spiral, state: "Angry", level: 5 }, spiral).status, "保留");
});

test("日本版の個体・公式の使用名・能力値が変わった場合に検査を止める", () => {
    const { key, skills } = lookup(468);
    const report = { official: { [key]: { skills, ids: [1833] } } };
    const row = {
        calculatorId: 468, gameId: 1833, key, stats: registeredStats(468), source: ragnaPlaceUrl(1833),
        rows: [{ ...spiral, state: "Attacking", condition: "Anytime" }],
    };
    const actual = compareRecords([row], report).data[key];
    const expected = databaseLevels[key];
    assert.deepEqual(actual, { ...expected, skills: { [spiral.skill]: expected.skills[spiral.skill] } });
    for (const patch of [
        { key: "KASA_" }, { stats: { ...row.stats, hp: 1 } },
        { source: row.source.replace("/jp/", "/kr/") }, { gameId: 1834, source: ragnaPlaceUrl(1834) },
    ]) assert.throws(() => compareRecords([{ ...row, ...patch }], report));
    assert.throws(() => compareRecords([row, row], report));
    assert.throws(() => compareRecords([row], { official: { [key]: { skills: [], ids: [1833] } } }));
});

test("掲載Lvを使う組はすべて、従来手入力だった技に限定する", () => {
    assert.ok(Object.keys(databaseLevels).length >= 184);
    assert.ok(checkDatabaseLevels(lookup) >= 454);
    for (const { id, skills } of Object.values(databaseLevels)) {
        const catalog = lookup(id);
        for (const skill of Object.keys(skills)) {
            assert.equal(calculationGroup(reportedSkillModel(id, catalog, skill)), "manual");
            assert.equal(calculationGroup(monsterSkillModel(id, catalog, skill)), "database");
        }
    }
});

test("同名技のLv表は中心・分割・1発を区別し、敵専用の上限外のLvに外挿しない", () => {
    const entry = (skill, ref, skillId, level) => ({ skill, ref, skillId, level });
    const magnum = entry("マグナムブレイク", "SM_MAGNUM", 7, 5);
    assert.match(judge(36, magnum).reason, /200%.*中心/);
    for (const level of [11, 20, 24, 26]) assert.equal(judge(36, { ...magnum, level }).status, "保留");
    assert.match(judge(38, { ...magnum, level: 25 }).reason, /600%.*中心/);
    const vampire = entry("ヴァンパイアギフト", "NPC_VAMPIRE_GIFT", 679, 9);
    assert.match(judge(495, vampire).reason, /500%.*掲載表/);
    for (const level of [6, 8, 10]) assert.equal(judge(495, { ...vampire, level }).status, "保留");
    const raydric = monsterSkillModel(1340, lookup(1340), magnum.skill);
    assert.deepEqual(raydric.initial.interval, [591, 715]);
    assert.equal(raydric.initial.rate, 641);
    assert.match(judge(468, entry("ファイアーピラー", "WZ_FIREPILLAR", 80, 5)).reason, /140%（7分割）/);
    assert.match(judge(22, entry("ヘヴンズドライブ", "WZ_HEAVENDRIVE", 91, 5)).reason, /125% × 5発/);
    assert.match(judge(186, entry("メテオストーム", "WZ_METEOR", 83, 3)).reason, /125% × 2発.*隕石1個分/);
    assert.equal(judge(1701, entry("ウォーターアタック", "NPC_WATERATTACK", 184, 10)).status, "保留");
    assert.equal(judge(1610, entry("メテオストーム", "WZ_METEOR", 83, 10)).status, "保留");
    const grim = monsterSkillModel(365, lookup(365), "グリムトゥース");
    assert.equal(grim.ranged, true);
    assert.deepEqual(grim.proposals.map(p => p.ranged), [false, false, true, true, true]);
});

test("攻撃・追跡の2行は順不同。HPによる分岐や片方が範囲外の場合は分離しない", () => {
    const attack = { skill: "ウォーターボール", ref: "WZ_WATERBALL", skillId: 86, level: 5 };
    const chase = { ...attack, state: "Chasing", level: 3 };
    const result = judge(399, chase, attack);
    assert.deepEqual(result, judge(399, attack, chase));
    assert.equal(result.entry.level, 5);
    assert.equal(result.entry.chasing.level, 3);
    for (const extra of [{ level: 11 }, { condition: "When HP drops below 50%" }, { state: "Attacking" }]) {
        assert.equal(judge(399, attack, { ...chase, ...extra }).status, "保留");
    }
    assert.equal(judge(399, chase, attack, attack).status, "保留");
    assert.equal(judge(399, chase, attack, { skill: "公式記載外" }).status, "保留");
});

test("条件が同じ掲載Lvはすべて表示。重複・上限外・発動条件不明の行が混ざれば保留", () => {
    const low = { skill: "ウォーターアタック", ref: "NPC_WATERATTACK", skillId: 184, level: 2 };
    const high = { ...low, level: 4 };
    const result = judge(454, low, high);
    assert.deepEqual(result, judge(454, high, low));
    assert.equal(result.entry.level, 4);
    assert.deepEqual(result.entry.others.map(r => r.level), [2]);
    for (const patch of [{ level: 12 }, { level: 4 }, { condition: "Unknown" }, { state: "Unknown" }]) {
        assert.equal(judge(454, low, high, { ...high, ...patch }).status, "保留");
    }
    const water = monsterSkillModel(176, lookup(176), "ウォーターボール");
    assert.equal(water.levelReport.level, 5);
    assert.equal(water.chasing.levelReport.level, 10);
    assert.match(water.chasing.levelReport.note, /ファイアーウォール/);
});

test("EQの掲載Lvと実測は3発合計で比較し、単独の公式個体に別の報告を流用しない", () => {
    const quake = { skill: "アースクエイク", ref: "NPC_EARTHQUAKE", skillId: 653, level: 5 };
    assert.equal(judge(1694, quake).status, "実測範囲内");
    assert.equal(judge(1694, { ...quake, level: 1 }).status, "実測範囲内");
    assert.equal(judge(1694, { ...quake, level: 10 }).status, "実測不一致");
    assert.equal(judge(1694, { ...quake, level: 11 }).status, "保留");
    assert.equal(judge(56, quake).status, "未実測");
});

test("生体3階の転生MVPは召喚・回復だけが違う。攻撃名と召喚条件が変われば保留", () => {
    const id = 374;
    const catalog = lookup(id);
    const attack = { skill: "ヘヴンズドライブ", skillId: 91, ref: "WZ_HEAVENDRIVE", level: 5 };
    const summon = { skill: "サモンモンスター", skillId: 209, ref: "NPC_SUMMONMONSTER", level: 5, condition: "When HP drops below 30%" };
    const rest = catalog.skills.filter(s => s !== attack.skill && s !== "カウンターヒール").map(skill => ({ skill }));
    assert.match(judge(id, attack, ...rest, summon).entry.condition, /召喚・回復/);
    assert.equal(judge(id, attack, ...rest, { ...summon, condition: "Anytime" }).status, "保留");
    assert.equal(judge(id, attack, ...rest, summon, { skill: "アースクエイク" }).status, "保留");
    assert.equal(judge(id, attack, ...rest.filter(r => r.skill !== "ウォーターボール"), summon).status, "保留");
    assert.equal(monsterSkillModel(id, catalog, "ナパームバルカン").levelReport.hits, 5);
    assert.equal(monsterSkillModel(id, catalog, "メテオストーム").levelReport.hits, 15);
});

test("非攻撃技だけが余分な行動表は全技の一致と追加分のID・内部名が必要", () => {
    const id = 228;
    const extra = { skill: "カウンターヒール", skillId: 687, ref: "NPC_ALLHEAL", level: 1 };
    const catalog = lookup(id);
    const attack = { skill: "ヘルジャッジメント", skillId: 662, ref: "NPC_HELLJUDGEMENT", level: 5 };
    const rows = catalog.skills.filter(s => s !== attack.skill).map(skill => ({ skill }));
    assert.match(judge(id, attack, ...rows, extra).entry.condition, /カウンターヒール/);
    for (const invalid of [{ skillId: 1 }, { ref: "NPC_RUN" }, { skill: "バッシュ" }]) {
        assert.equal(judge(id, attack, ...rows, { ...extra, ...invalid }).status, "保留");
    }
    assert.equal(judge(id, attack, ...rows.slice(1), extra).status, "保留");
});

test("公式と行動表が異なる技の掲載Lvは選択時だけ利用し、実測や自動設定と混ぜない", () => {
    for (const [key, row] of Object.entries(reviewLevels)) {
        const catalog = lookup(row.id);
        assert.equal(catalog.key, key);
        for (const [skill, { level }] of Object.entries(row.skills)) {
            assert.equal(databaseLevels[key]?.skills[skill], undefined);
            const base = monsterSkillModel(row.id, catalog, skill);
            assert.ok(!base.initial && !base.levelReport);
            const m = reviewSkillModel(row.id, catalog, skill);
            assert.equal(m.levelReport.level, level);
            assert.equal(m.levelReport.preview, true);
            assert.equal(calculationGroup(m), "manual");
            assert.match(m.levelReport.note, /公式使用欄にない行動/);
        }
    }
    assert.equal(reviewSkillModel(592, lookup(592), "アースクエイク").levelReport.level, 2);
    assert.equal(reviewSkillModel(592, { ...lookup(592), skills: [] }, "アースクエイク"), null);
    assert.equal(reviewSkillModel(228, lookup(592), "アースクエイク"), null);
    assert.equal(reviewSkillModel(228, lookup(228), "アースクエイク"), null);
});

test("MクラウドキルLv3の矛盾を記録し、実測と未実測と別個体を区別する", () => {
    const skill = "Mクラウドキル";
    const row = { skill, ref: "NPC_CLOUD_KILL", skillId: 739, level: 3 };
    assert.equal(judge(1307, row).status, "実測不一致");
    assert.equal(monsterSkillModel(1307, lookup(1307), skill).initial.rate, 201);
    assert.equal(judge(1534, row).status, "保留");
    assert.equal(monsterSkillModel(1534, lookup(1534), skill).levelReport, undefined);
    for (const id of [1507, 1537]) {
        const m = monsterSkillModel(id, lookup(id), skill);
        assert.equal(m.originalCloud, true);
        assert.equal(m.kind, "spell");
        assert.equal(m.levelReport.rate, 250);
        assert.equal(m.levelReport.level, 5);
    }
    assert.equal(reviewSkillModel(1370, lookup(1370), skill).levelReport.rate, 250);
    assert.equal(reviewSkillModel(949, lookup(949), "Mレイオブジェネシス").divisions, 7);
    assert.equal(reviewSkillModel(936, lookup(936), "Mレイオブジェネシス"), null);
    assert.equal(reviewSkillModel(937, lookup(937), "Mサイキックウェーブ"), null);
    assert.equal(monsterSkillModel(32, lookup(32), "スタンアタック").levelReport.rate, 100);
});

test("闇十字の2分割とLoVの4回×10分割を分け、Lv21や公式未掲載の技を除外", () => {
    const dark = monsterSkillModel(415, lookup(415), "ダーククロス");
    assert.equal(dark.divisions, 2);
    assert.equal(dark.levelReport.rate, 205);
    const lov = "ロードオブヴァーミリオン";
    const example = reviewSkillModel(1558, lookup(1558), lov);
    assert.equal(example.divisions, 10);
    assert.equal(example.hits, 4);
    assert.equal(example.levelReport.rate, 115);
    assert.equal(reviewSkillModel(1190, lookup(1190), lov), null);
    assert.equal(reviewSkillModel(1160, lookup(1160), lov), null);
    assert.equal(monsterSkillModel(1160, lookup(1160), lov).levelReport, undefined);
});

test("生体4セリアのオーラ個体は実測優先。MVPは3個体の8魔法が揃う場合に限り単発2技を仮定", () => {
    const samples = [
        ["ファイアーボール", "MG_FIREBALL", 17, 43],
        ["フロストダイバー", "MG_FROSTDIVER", 15, 40],
        ["コールドボルト", "MG_COLDBOLT", 14, 10],
        ["ファイアーボルト", "MG_FIREBOLT", 19, 10],
        ["ライトニングボルト", "MG_LIGHTNINGBOLT", 20, 10],
        ["アーススパイク", "WZ_EARTHSPIKE", 90, 5],
        ["サンダーストーム", "MG_THUNDERSTORM", 21, 20],
        ["ヘヴンズドライブ", "WZ_HEAVENDRIVE", 91, 5],
        ["スパイダーウェブ", "PF_SPIDERWEB", 405, 1],
    ];
    const official = {};
    const records = [[610, 2223], [617, 2230], [624, 2237]].map(([calculatorId, gameId]) => {
        const { key, skills } = lookup(calculatorId);
        official[key] = { ids: [gameId], skills };
        const rows = samples.flatMap(([skill, ref, skillId, level]) =>
            ["Attacking", "Chasing", "Idle"].map(state => ({ skill, ref, skillId, level, state, condition: "Anytime" })));
        return { calculatorId, key, gameId, rows, stats: registeredStats(calculatorId), source: ragnaPlaceUrl(gameId) };
    });
    const { data, previews, comparisons } = compareRecords(records, { official });
    assert.deepEqual(Object.keys(data.B_CELIA.skills).sort(), ["ファイアーボール", "フロストダイバー"]);
    assert.equal(data.G_CELIA, undefined);
    assert.equal(previews.B_CELIA.skills["コールドボルト"].level, 10);
    assert.equal(previews.B_CELIA.skills["ファイアーボール"], undefined);
    const different = comparisons.filter(r => r.id === 617 && r.status === "実測不一致");
    assert.deepEqual(different.map(r => r.skill).sort(), ["ファイアーボルト", "ライトニングボルト"]);
    assert.equal(monsterSkillModel(617, lookup(617), "ファイアーボール").initial.rate, 1000);
    assert.equal(monsterSkillModel(624, lookup(624), "フロストダイバー").levelReport.rate, 500);
    assert.equal(compareRecords(records.slice(1), { official }).data.B_CELIA, undefined);
    records[0].rows.find(r => r.skill === "サンダーストーム").level = 10;
    assert.equal(compareRecords(records, { official }).data.B_CELIA, undefined);
    assert.equal(judge(1413, { skill: "ファイアーボール", ref: "MG_FIREBALL", skillId: 17, level: 93 }).status, "保留");
});


test("ランデルのグランドクロスはオーラ実測優先。通常とMVPのプレッシャーは自動に含めない", () => {
    const skill = "グランドクロス";
    assert.deepEqual(monsterSkillModel(612, lookup(612), skill).initial.interval, [474, 508]);
    for (const id of [605, 619]) {
        const catalog = lookup(id);
        const gx = monsterSkillModel(id, catalog, skill);
        assert.equal(gx.levelReport.level, 10);
        assert.equal(gx.levelReport.rate, 500);
        assert.equal(calculationGroup(gx), "database");
        assert.match(gx.levelReport.otherSource, /701\.html/);
        assert.equal(reviewSkillModel(id, catalog, skill), null);
        assert.equal(calculationGroup(monsterSkillModel(id, catalog, "プレッシャー")), "manual");
        assert.equal(reviewSkillModel(id, catalog, "プレッシャー").levelReport.level, 5);
    }
});


test("自爆の掲載条件はHP未満の境界だけを参考表示し、連鎖や人数条件を適用しない", () => {
    const skill = "Mセルフディストラクション";
    const id = 9, gameId = 1365;
    const catalog = lookup(id), key = catalog.key;
    const action = { skill, skillId: 173, ref: "NPC_SELFDESTRUCTION", state: "Attacking", level: 1, condition: "When HP drops below 10%" };
    const record = { key, gameId, calculatorId: id, source: ragnaPlaceUrl(gameId), stats: registeredStats(id) };
    const report = { official: { [key]: { ids: [gameId], skills: catalog.skills } } };
    const check = (...rows) => compareRecords([{ ...record, rows }], report).explosions[key];
    assert.deepEqual(check(action), { id, gameId, hp: 196110, below: 10 });
    for (const condition of ["When attacked by 3 or more players", "When HP drops below 25%", "When skill [Mセルフディストラクション] is used on it"]) {
        assert.equal(check(action, { ...action, condition }), undefined);
    }
    assert.equal(check({ ...action, skillId: 174 }), undefined);
    for (const [mob, limit] of [[9, 19610], [233, 6055], [617, 50628], [1436, 2654463]]) {
        const model = monsterSkillModel(mob, lookup(mob), skill);
        assert.equal(model.trigger.limit, limit);
        assert.deepEqual(model.damageCases.map(row => row.options.enemyHp), [1, limit]);
        assert.equal(model.levelReport, undefined);
    }
    for (const mob of [348, 355, 1015]) assert.equal(monsterSkillModel(mob, lookup(mob), skill).trigger, undefined);
});

test("不吉なタートルGのWBは別条件の2行が一致した場合だけ。出血技や他個体とは混同しない", () => {
    const id = 1180, catalog = lookup(id), skill = "ウォーターボール";
    const rows = catalog.skills.filter(name => name !== "ブリーディングアタック" && name !== skill)
        .map(skill => ({ skill, state: "Attacking" }));
    const water = { skill, skillId: 86, ref: "WZ_WATERBALL", level: 10, state: "Attacking", condition: "Anytime" };
    const response = { ...water, state: "Chasing", condition: "When skill [ファイアーウォール] is used on it" };
    const bleeding = { skill: "デモニックブリーディング", skillId: 764, ref: "NPC_BLEEDING2", level: 2, state: "Attacking", condition: "Anytime" };
    const check = (actions, gameId = 3804) => decide({ calculatorId: id, key: catalog.key, gameId, rows: actions }, catalog, skill);
    assert.equal(check([...rows, water, response, bleeding]).entry.level, 10);
    assert.equal(check([...rows, water, response, bleeding], 3805).entry, undefined);
    assert.equal(check([...rows, water, bleeding]).entry, undefined);
    assert.equal(check([...rows, water, { ...response, level: 5 }, bleeding]).entry, undefined);
    assert.equal(check([...rows.slice(1), water, response, bleeding]).entry, undefined);
    assert.equal(check([...rows, water, response, { ...bleeding, skillId: 765 }]).entry, undefined);
    for (const other of ["ソニックブロー", "グラウンドアタック", "スタンアタック"]) {
        assert.equal(monsterSkillModel(id, catalog, other).levelReport, undefined);
        assert.ok(reviewSkillModel(id, catalog, other).levelReport.preview);
    }
});

test("生体4のパルスは2職の6個体を照合し、他の攻撃や条件の異なる記録は保留する", () => {
    const official = {};
    const samples = [
        ["パルスストライク", 661, "NPC_PULSESTRIKE", 5], ["スタンアタック", 179, "NPC_STUNATTACK", 5],
        ["ウィンドアタック", 187, "NPC_WINDATTACK", 5], ["ダブルストレイフィング", 46, "AC_DOUBLE", 10],
        ["アローシャワー", 47, "AC_SHOWER", 10], ["アローバルカン", 394, "CG_ARROWVULCAN", 10],
    ];
    const records = [[608, 2226], [609, 2227], [615, 2233], [616, 2234], [622, 2240], [623, 2241]].map(([calculatorId, gameId]) => {
        const { key, skills } = lookup(calculatorId);
        official[key] = { ids: [gameId], skills };
        const rows = samples.map(([skill, skillId, ref, level]) => ({ skill, skillId, ref, level, state: "Attacking", condition: "Anytime" }));
        return { calculatorId, key, gameId, source: ragnaPlaceUrl(gameId), stats: registeredStats(calculatorId), rows };
    });
    const { data } = compareRecords(records, { official });
    for (const { calculatorId, key } of records) {
        assert.deepEqual(Object.keys(data[key].skills), ["パルスストライク"]);
        const model = monsterSkillModel(calculatorId, lookup(calculatorId), "パルスストライク");
        assert.equal(model.variant, "physical");
        assert.equal(model.levelReport.rate, 500);
    }
    assert.equal(compareRecords(records.slice(1), { official }).data.B_TRENTINI, undefined);
    records[0].rows[0].state = "Chasing";
    assert.equal(compareRecords(records, { official }).data.B_TRENTINI, undefined);
});

test("状態異常の初撃はLv1〜5だけを対象にし、共通Lv1に反例があれば再生成を止める", () => {
    const silence = { skill: "サイレンスアタック", skillId: 178, ref: "NPC_SILENCEATTACK", level: 5 };
    assert.match(judge(294, silence).reason, /100%/);
    assert.equal(judge(294, { ...silence, level: 6 }).status, "保留");
    assert.equal(judge(294, { ...silence, skillId: 179 }).status, "保留");
    const { key, skills } = lookup(678);
    const gameId = 1;
    const rows = [{ skill: "トマホーク投げ", skillId: 337, ref: "ITM_TOMAHAWK", state: "Attacking", level: 2 }];
    const record = { calculatorId: 678, key, gameId, rows, stats: registeredStats(678), source: ragnaPlaceUrl(gameId) };
    assert.throws(() => compareRecords([record], { official: { [key]: { skills, ids: [gameId] } } }), /共通Lv1/);
});

test("スタン・カースの共通初撃は個体の使用Lvを作らず、Lv表の範囲やIDが変われば再検証", () => {
    for (const [id, name] of [[1775, "スタンアタック"], [1414, "カースアタック"]]) {
        const model = monsterSkillModel(id, lookup(id), name);
        assert.equal(calculationGroup(model), "common");
        assert.equal(model.commonHit.rate, 100);
        assert.equal(model.levelReport, undefined);
        assert.ok(model.chooseRange && model.chooseElement);
        assert.match(model.commonHit.note, /未確認.*仮定値/);
        assert.equal(monsterSkillModel(id, { ...lookup(id), status: "未対応" }, name)?.commonHit, undefined);
    }
    // 防御側の差だけの場合も物理式で使う能力値は全て照合できた個体に限る。
    for (const id of [957, 1039]) assert.equal(monsterSkillModel(id, lookup(id), "スタンアタック").commonHit.rate, 100);
    for (const id of [1049, 1208]) assert.equal(monsterSkillModel(id, lookup(id), "スタンアタック").commonHit, undefined);
    const { key, skills } = lookup(32);
    const report = { official: { [key]: { skills, ids: [1497] } } };
    const row = { skill: "スタンアタック", skillId: 179, ref: "NPC_STUNATTACK", level: 5, state: "Attacking", condition: "Anytime" };
    const check = change => compareRecords([{ calculatorId: 32, gameId: 1497, key, stats: registeredStats(32),
        source: ragnaPlaceUrl(1497), rows: [{ ...row, ...change }] }], report);
    assert.equal(check({}).data[key].skills[row.skill].level, 5);
    for (const change of [{ level: 0 }, { level: 6 }, { level: 1.5 }, { skillId: 181 }, { ref: "NPC_CURSEATTACK" }]) {
        assert.throws(() => check(change), /共通初撃仮説/);
    }
});

test("アースストレインは敵BaseLvを使い、実測のある個体では推定倍率を維持", () => {
    const row = { skill: "アースストレイン", skillId: 2216, ref: "WL_EARTHSTRAIN", level: 5 };
    assert.match(judge(1340, row).reason, /4625%.*3735～6659/);
    assert.equal(monsterSkillModel(1340, lookup(1340), row.skill).initial.rate, 4758);
    const tao = monsterSkillModel(1205, lookup(1205), row.skill);
    assert.equal(tao.levelReport.rate, 4475);
    assert.equal(tao.divisions, 2);
    assert.equal(judge(1205, { ...row, level: 6 }).status, "保留");
    assert.equal(calculationGroup(monsterSkillModel(786, lookup(786), row.skill)), "manual");
    assert.equal(reviewSkillModel(786, lookup(786), row.skill).levelReport.rate, 25 * registeredStats(786).level);
});

test("怨恨のムナックの支援行差は召喚の対象・条件・個体が同じときだけ許可", () => {
    const id = 1155, catalog = lookup(id);
    const rows = catalog.skills.filter(s => s !== "モンスタートーク" && s !== "バッシュ")
        .map(skill => ({ skill, state: "Attacking" }));
    const bash = { skill: "バッシュ", skillId: 5, ref: "SM_BASH", level: 5, state: "Attacking", condition: "Anytime" };
    const slave = { skill: "サモンスレイブ", skillId: 196, ref: "NPC_SUMMONSLAVE", level: 1, state: "Attacking",
        condition: "When skill [ヒール] is used on it" };
    const check = (actions, gameId = 3760) => decide({ calculatorId: id, key: catalog.key, gameId, rows: [bash, ...actions] }, catalog, bash.skill);
    assert.equal(check([...rows, slave]).entry.level, 5);
    assert.equal(check([...rows, slave], 3761).entry, undefined);
    // 公式外の技がなければ通常の照合条件に戻る。
    assert.equal(check(rows).entry.level, 5);
    assert.equal(check([...rows.slice(1), slave]).entry, undefined);
    for (const patch of [{ skillId: 197 }, { level: 2 }, { state: "Idle" }, { condition: "Anytime" }]) {
        assert.equal(check([...rows, { ...slave, ...patch }]).entry, undefined);
    }
});

test("共通初撃の根拠にした掲載範囲・技IDが変わった場合は生成を停止", () => {
    const id = 468, gameId = 1833;
    const { key, skills } = lookup(id);
    const record = { key, calculatorId: id, gameId, stats: registeredStats(id), source: ragnaPlaceUrl(gameId) };
    const check = row => compareRecords([{ ...record, rows: [{ state: "Attacking", condition: "Anytime", ...row }] }],
        { official: { [key]: { ids: [gameId], skills } } });
    for (const row of [
        { skill: "サイレンスアタック", skillId: 178, ref: "NPC_SILENCEATTACK", level: 5 },
        { skill: "ガイデッドアタック", skillId: 172, ref: "NPC_GUIDEDATTACK", level: 10 },
    ]) {
        check(row);
        assert.throws(() => check({ ...row, level: row.level + 1 }), /共通初撃仮説/);
        assert.throws(() => check({ ...row, skillId: row.skillId + 1 }), /共通初撃仮説/);
    }
});

test("クトルラナックスは全技一致かつ余分な行が確認済みのものに限る", () => {
    const catalog = lookup(456);
    const skill = "ウォーターアタック";
    const own = { skill, skillId: 184, ref: "NPC_WATERATTACK", state: "Attacking", condition: "Anytime", level: 10 };
    const random = { skill: "Random Attack", skillId: 183, ref: "NPC_RANDOMATTACK", state: "Attacking", condition: "Anytime", level: 8 };
    const rest = catalog.skills.filter(s => s !== skill).map(skill => ({ skill, state: "Attacking" }));
    const check = (extra, gameId = 1779, others = rest) =>
        decide({ calculatorId: 456, key: catalog.key, gameId, rows: [own, extra, ...others] }, catalog, skill);
    assert.equal(check(random).entry.level, 10);
    for (const change of [{ state: "Idle" }, { condition: "Unknown" }, { skillId: 184 }, { ref: "Other" }, { level: 1 }]) {
        assert.ok(!check({ ...random, ...change }).entry);
    }
    assert.ok(!check(random, 1780).entry);
    assert.ok(!check(random, 1779, rest.slice(1)).entry);
    assert.ok(!check(random, 1779, [...rest, random]).entry);
    assert.equal(monsterSkillModel(456, catalog, random.skill), null);
});

test("発動状態と使用Lvの組を守り、異なる回数や分割を1本化しない", () => {
    const get = (id, skill) => monsterSkillModel(id, lookup(id), skill);
    const combos = get(566, "コンボアタック").variants;
    assert.deepEqual(combos.map(m => m.levelReport.level), [2, 1]);
    assert.deepEqual(get(680, "ダークストライク").variants.map(m => m.hits), [5, 3]);
    assert.deepEqual(get(472, "メテオストーム").variants.map(m => m.hits), [15, 5]);
    for (const id of [411, 546]) {
        const m = get(id, "メテオストーム");
        assert.equal(calculationGroup(m), "levels");
        assert.equal(m.hits, 15);
        assert.equal(m.levelReport.level, 11);
        assert.match(m.levelReport.note, /仮定/);
    }
    for (const [id, gameId, skill, skillId, ref, states] of [
        [680, 2476, "ダークストライク", 340, "NPC_DARKSTRIKE", [["Chasing", 5], ["Idle", 10, "When attacked by rude attack"]]],
        [566, 2084, "コンボアタック", 171, "NPC_COMBOATTACK", [["Attacking", 1], ["Attacking", 2]]],
        [472, 1832, "メテオストーム", 83, "WZ_METEOR", [["Attacking", 11, "When HP drops below 90%"], ["Idle", 9]]],
    ]) {
        const catalog = lookup(id);
        const rows = states.map(([state, level, condition = "Anytime"]) => ({ skill, skillId, ref, level, state, condition }));
        const check = (rows, game) => decide({ calculatorId: id, key: catalog.key, gameId: game, rows }, catalog, skill);
        assert.equal(check(rows, gameId).entry.others.length, 1);
        assert.ok(!check(rows, gameId + 1).entry);
        assert.ok(!check([rows[0], { ...rows[1], state: "Walking" }], gameId).entry);
    }
});

test("エナジードレインとMジャックフロストの共通仮説に反する行動の混入を検知する", () => {
    assert.equal(monsterSkillModel(634, lookup(634), "エナジードレイン").commonHit.rate, 200);
    assert.equal(calculationGroup(monsterSkillModel(1670, lookup(1670), "エナジードレイン")), "player");
    for (const [id, gameId, skill, skillId, ref, level] of [
        [22, 1117, "エナジードレイン", 200, "NPC_ENERGYDRAIN", 1],
        [829, 3000, "Mジャックフロスト", 720, "NPC_JACKFROST", 5],
    ]) {
        const { key, skills } = lookup(id);
        const row = { skill, skillId, ref, level, state: "Attacking", condition: "Anytime" };
        const check = change => compareRecords([{ calculatorId: id, gameId, key, stats: registeredStats(id),
            source: ragnaPlaceUrl(gameId), rows: [{ ...row, ...change }] }], { official: { [key]: { skills, ids: [gameId] } } });
        assert.doesNotThrow(() => check({}));
        for (const change of [{ level: level + 1 }, { skillId: 0 }, { ref: "OTHER" }]) {
            assert.throws(() => check(change), /要再検証/);
        }
    }
});

test("Mポイズンバスターは掲載された行動に限りLv1を採用し、毒状態での追加被害は未確定", () => {
    const skill = "Mポイズンバスター";
    for (const id of [1307, 1497, 1534]) {
        const model = monsterSkillModel(id, lookup(id), skill);
        assert.equal(model.levelReport.level, 1);
        assert.equal(model.levelReport.rate, 1500);
        assert.match(model.levelReport.note, /毒状態/);
        assert.equal(judge(id, { skill, level: 3, skillId: 742, ref: "NPC_POISON_BUSTER" }).status, "保留");
    }
    assert.equal(monsterSkillModel(1266, lookup(1266), skill).levelReport, undefined);
});

test("怨恨のAスケルトンの攻撃中の2候補を分け、矢1発の倍率と2発分の総量を区別", () => {
    const skill = "ダブルストレイフィング";
    const row = { skill, skillId: 46, ref: "AC_DOUBLE", level: 1 };
    const other = { ...row, level: 5 };
    const result = judge(1158, row, other);
    assert.equal(result.status, "未実測");
    assert.deepEqual([result.entry, ...result.entry.others].map(r => r.level), [5, 1]);
    const model = monsterSkillModel(1158, lookup(1158), skill);
    assert.deepEqual(model.variants.map(m => [m.levelReport.level, m.levelReport.rate, m.hits]), [[5, 140, 2], [1, 100, 2]]);
    assert.equal(judge(1158, row, { ...other, level: 11 }).status, "保留");
    assert.equal(judge(1158, row, { ...other, condition: "When HP drops below 50%" }).status, "保留");
});
