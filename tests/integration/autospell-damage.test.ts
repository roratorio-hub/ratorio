/**
 * オートスペル発動時のダメージ計算が、主撃の攻撃手段オプションを誤読しないことの回帰テスト。
 *
 * オートスペルの計算は主撃の attackMethodConfArray をそのまま渡すため（battlecalc.js の
 * オートスペルループ）、計算式がスキル固有のオプションを読むと別スキルの設定値を誤用する
 * （エイムドボルト・號砲で実際に倍率欠落が発生した：エイムドボルトは常に「主撃のオプション0
 * （通常攻撃には無いので0）」を読んでサイズ倍率が乗らず、號砲は閃光連撃経由だと倍率初期値の
 * ままになっていた）。
 *
 * 実在のフィクスチャ（STR/DEX/武器ATK等が揃った状態）から `extractModelFromDom()` で
 * モデルを取得し、attackMethod / autoSpell 欄だけを差し替えて `calcFromModel()` を呼ぶ
 * （calc-headless.test.ts と同じ API）。calcFromModel() の連続呼び出しはモジュールグローバルの
 * 干渉が起こりうる（calc-headless.js のJSDoc参照）ため、比較する2パターンは別ページロードで
 * 1回ずつ計測する。
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { type Browser } from 'playwright';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer, closeServer, loadSaveDataEntries } from '../helpers/objid-snapshot.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '../..');
const FIXTURES_PATH = join(__dirname, 'fixtures/sample-savedata-new.md');

// キャラクターのステータス（STR/DEX/武器ATK等）が揃っていれば職業は問わない
// （エイムドボルト・號砲とも n_A_ActiveSkillLV/attackMethodConfArray から直接計算し、
// 職業チェックを経由しないため。先頭のフィクスチャを1件使う）。
const entries = loadSaveDataEntries(FIXTURES_PATH, 'sample');

let server: Awaited<ReturnType<typeof startStaticServer>>['server'];
let baseUrl: string;
let browser: Browser;

beforeAll(async () => {
    ({ server, baseUrl } = await startStaticServer(PROJECT_ROOT));
    browser = await launchBrowser();
});

afterAll(async () => {
    await browser?.close();
    await closeServer(server);
});

async function gotoFixture(query: string) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const qi = query.indexOf('?');
    const q = qi >= 0 ? query.slice(qi) : `?${query}`;
    await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html${q}`);
    return { context, page };
}

/**
 * フィクスチャのキャラクターに attackMethod / autoSpell を上書きしたモデルで計算し、
 * 指定した結果配列（'active' | 'append'）から pickSkillId のスキル（省略時は [0] 番目）の
 * 平均ダメージ（非クリティカル）を返す。
 */
async function calcAveDamage(query: string, patch: {
    attackMethod: { skillId: number; skillLv: number; optionValueArray: number[] };
    autoSpellSlot0?: { asId: number; probIndex: number };
    resultKind: 'active' | 'append';
    /** 結果配列から拾うスキルID（省略時は [0] 番目）。 */
    pickSkillId?: number;
}) {
    const { context, page } = await gotoFixture(query);
    try {
        return await page.evaluate((p) => {
            const reg = (globalThis as any)._ratorioReg;
            const model = reg.extractModelFromDom();
            model.attackMethod.sourceType = 0;
            model.attackMethod.skillId = p.attackMethod.skillId;
            model.attackMethod.skillLv = p.attackMethod.skillLv;
            model.attackMethod.optionValueArray = p.attackMethod.optionValueArray;
            if (p.autoSpellSlot0) {
                // OBJID_OFFSET_AS_SKILL_ID = 100 / OBJID_OFFSET_AS_SKILL_LV = 200 /
                // OBJID_OFFSET_AS_SKILL_PROB = 300（calcautospell.js）。
                // Lv は null のままにして AutoSpellSkill テーブルの既定Lvを使わせる。
                model.autoSpell[100 + 0] = p.autoSpellSlot0.asId;
                model.autoSpell[200 + 0] = null;
                model.autoSpell[300 + 0] = p.autoSpellSlot0.probIndex;
            } else {
                model.autoSpell[100 + 0] = null;
                model.autoSpell[200 + 0] = null;
                model.autoSpell[300 + 0] = null;
            }
            const result = reg.calcFromModel(model);
            const count = p.resultKind === 'active' ? result.GetActiveResultCount() : result.GetAppendResultCount();
            const at = (i: number) => (p.resultKind === 'active' ? result.GetActiveResult(i) : result.GetAppendResult(i));
            let r = null;
            if (p.pickSkillId !== undefined) {
                for (let i = 0; i < count; i++) {
                    if (at(i).skillId === p.pickSkillId) { r = at(i); break; }
                }
            } else if (count > 0) {
                r = at(0);
            }
            // dmgUnitArray[0] = [非クリ最小, 非クリ平均, 非クリ最大]（CBattleCalcResult.js）
            return { skillId: r?.skillId, skillLv: r?.skillLv, ave: r ? r.dmgUnitArray[0][1] : null };
        }, patch);
    } finally {
        await context.close();
    }
}

describe('オートスペル発動時のダメージが、手動選択時と一致する', () => {
    if (entries.length === 0) {
        it.skip('フィクスチャなし（tests/integration/fixtures/sample-savedata-new.md）', () => {});
        return;
    }
    const query = entries[0].query;

    it('通常攻撃の最大ダメージが0のときだけ装備オートスペルを除外する（#1393）', async () => {
        // #1393 のラスガンドの幻影。報告時の減衰1/1000と、比較用の1/10000。
        const { context, page } = await gotoFixture('dxKLUv_WCUAPUIALZROiAQsx68mTd3ZmA1f0UMRP079sw9ohHYcsvxJlAAAAAA8DIAMQAvABtpVtyrerFFxWc775bfUYwgreqMKnMuP99tWZBOe3uYD5GhbF7-CO55_z4SRJkGsxEoFYva9Con3IjYcv0-eUJq-tSa7BJOlprqlptWLldcuqGWAua8W5Kf9wTXBRkxmJNwBhn06v3mbPLa5fRTUVqsUlaaU6QuJZcPOJzvpmkZnnTgXnDT7q8GPKHFB6cszR6voa7bVASRl8HwR4DIo1_vs9sjX7vvQ4f8P3zC2Pivc-DN4nTZk0wVuuKliWndmcIHHCjgRCg90JQeqAawdGRxu2QTHdhFNwYJf5sEfTH62WnaRWy9DBkVTBeWXlfhRWWr8wQ');
        try {
            const results = await page.evaluate(() => {
                const reg = (globalThis as any)._ratorioReg;
                return [9, 10, 9].map(divisorIndex => {
                    const model = reg.extractModelFromDom();
                    model.mobConfKyouka[12] = divisorIndex;
                    const all = reg.calcFromModel(model);
                    return {
                        max: all.GetPassiveResult(0).GetDamageSummaryMaxPerAtk(true)[0],
                        spells: Array.from({ length: all.GetAppendResultCount() }, (_, i) => all.GetAppendResult(i).skillId),
                    };
                });
            });
            expect(results[0].max).toBe(6);
            expect(results[0].spells).toContain(530); // 装備のチェーンライトニング
            expect(results[1].max).toBe(0);
            expect(results[1].spells).not.toContain(530);
            expect(results[1].spells).toContain(1103); // フロムジアビスの判定は変更しない
            expect(results[2]).toEqual(results[0]);

            // 比較用に武器・カードを外す。通常0、クリティカル1なら装備ASの機会は1.7%だけ。
            const rates = await page.evaluate(() => {
                const reg = (globalThis as any)._ratorioReg;
                const model = reg.extractModelFromDom();
                model.equip[0] = 0;
                model.card.fill(0);
                model.status.str = 1;
                model.mobConfKyouka[12] = 9;
                const all = reg.calcFromModel(model);
                const right = all.GetPassiveResult(0);
                const spell = (id: number) => all.appendResultArray.find((x: any) => x.skillId === id).actRate;
                return { damage: right.dmgUnitArray, crit: right.criRate, chain: spell(530), abyss: spell(1103) };
            });
            expect(rates.damage).toEqual([[0, 0, 0], [1, 1, 1]]);
            expect(rates.crit).toBeCloseTo(1.7);
            expect(rates.chain).toBeCloseTo(25 * 0.017);
            expect(rates.abyss).toBe(40);
        } finally {
            await context.close();
        }
    });

    it('エイムドボルト: オートスペル(習得Lv10)発動時のダメージが、攻撃手段で直接選んだ場合と一致する', async () => {
        // SKILL_ID_TUZYO_KOGEKI = 0（通常攻撃）。装備オートスペルは主撃が通常攻撃/スペルフィストの
        // 場合のみ発動する（calcautospell.js）。
        // AS_ID_AIMED_BOLT_10 = 229（autospell.dat.js）→ AutoSpellSkill[229] = [229,1,497,10,0,1]
        // （SKILL_ID_AIMED_BOLT=497, Lv10）。発動率indexは非0であれば良い（1 → 0.1%。
        // dmgUnitArray は発動率を掛ける前の値なので結果に影響しない）。
        const auto = await calcAveDamage(query, {
            attackMethod: { skillId: 0, skillLv: 1, optionValueArray: [] },
            autoSpellSlot0: { asId: 229, probIndex: 1 },
            resultKind: 'append',
        });
        expect(auto.skillId).toBe(497);
        expect(auto.skillLv).toBe(10);
        expect(auto.ave).toBeGreaterThan(0);

        // SKILL_ID_AIMED_BOLT = 497 を攻撃手段で直接選択（Lv10・オプション「通常計算」=1）。
        const manual = await calcAveDamage(query, {
            attackMethod: { skillId: 497, skillLv: 10, optionValueArray: [1] },
            resultKind: 'active',
        });
        expect(manual.ave).toBeGreaterThan(0);

        expect(auto.ave).toBe(manual.ave);
    });

    // 號砲は「攻撃手段で直接選択」と「閃光連撃のオートスペルとして発動」とで、
    // 修羅の「閃光連撃／閃光連撃直後のATK上昇状態」の効果（chara.js）の適用条件
    // （n_A_ActiveSkill が SENKO_RENGEKI かどうか）が異なり、ダメージが一致する
    // 保証がない（これはバグではなく仕様。閃光連撃を主攻撃手段にした状態のほうが
    // ATK補正が乗る）。そのため「manual と一致する」ではなく、閃光連撃という
    // 同一コンテキストのまま號砲Lvオプションだけを変えて、ダメージがLvに応じて
    // 変化することを見る（修正前は AS 分岐に else が無く CS.wbairitu が
    // BattleCalc999Core の初期値100に固定されるため、Lvを変えてもダメージが
    // ほぼ変化しなかった＝この不変条件が壊れる）。
    it('號砲: 閃光連撃経由のオートスペル発動時のダメージが、號砲Lvオプションに応じて変化する', async () => {
        // SKILL_ID_SENKO_RENGEKI = 799。閃光連撃のオプション[2]に號砲のLvを設定すると
        // 「閃光連撃時の連撃」としてオートスペル計算に SKILL_ID_GOHO(615) が積まれる
        // （calcautospell.js。actRate は固定1000=100%）。
        const lv1 = await calcAveDamage(query, {
            attackMethod: { skillId: 799, skillLv: 5, optionValueArray: [0, 0, 1, 0] },
            resultKind: 'append',
        });
        expect(lv1.skillId).toBe(615);
        expect(lv1.skillLv).toBe(1);
        expect(lv1.ave).toBeGreaterThan(0);

        const lv10 = await calcAveDamage(query, {
            attackMethod: { skillId: 799, skillLv: 5, optionValueArray: [0, 0, 10, 0] },
            resultKind: 'append',
        });
        expect(lv10.skillId).toBe(615);
        expect(lv10.skillLv).toBe(10);
        expect(lv10.ave).toBeGreaterThan(0);

        // 修正前は wbairitu が初期値100に固定されLvに依存しないため、この比は1に近い値になる。
        expect((lv10.ave as number) / (lv1.ave as number)).toBeGreaterThan(1.5);
    });

    // 装備オートスペルは主撃が通常攻撃/スペルフィストのときだけ発動する（calcautospell.js）。
    // スペルフィストは option[1] に「ボルトLv」を持つため、パワースイングの計算式が
    // option[1]（本来は「ABRバトルウォリアー」= 無し(0)/召喚中(1)）を未ガードで読むと、
    // 主撃のボルトLvが 1 のときだけ「召喚中」と誤認して倍率(600→950)とHit数(1→2)が跳ね上がる。
    // オートスペルのダメージが主撃のボルトLvに依存しないことを見る。
    it('パワースイング: オートスペル発動時のダメージが、主撃スペルフィストのボルトLvに依存しない', async () => {
        // SKILL_ID_SPELL_FIST = 660 / AS_ID_POWER_SWING_3 = 199 → SKILL_ID_POWER_SWING(543) Lv3。
        // スペルフィストは自身のボルトも結果配列へ積むため、スキルIDで拾う。
        const boltLv1 = await calcAveDamage(query, {
            attackMethod: { skillId: 660, skillLv: 5, optionValueArray: [0, 1] },
            autoSpellSlot0: { asId: 199, probIndex: 1 },
            resultKind: 'append',
            pickSkillId: 543,
        });
        expect(boltLv1.skillLv).toBe(3);
        expect(boltLv1.ave).toBeGreaterThan(0);

        const boltLv2 = await calcAveDamage(query, {
            attackMethod: { skillId: 660, skillLv: 5, optionValueArray: [0, 2] },
            autoSpellSlot0: { asId: 199, probIndex: 1 },
            resultKind: 'append',
            pickSkillId: 543,
        });
        expect(boltLv2.skillLv).toBe(3);

        expect(boltLv1.ave).toBe(boltLv2.ave);
    });
});
