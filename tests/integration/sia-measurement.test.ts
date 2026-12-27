/**
 * SIA氏がゲーム内で実測したダメージ表（fixtures/sia-measurements.json）を、計算機の計算結果と全行照合する。
 *
 * 各行で「基準値（通常攻撃またはボルトLv1）」と「ステータス合計」を先に確認し、そのうえで
 * スキルダメージが実測と一致することを検証する。基準値が合わない行はキャラ設定の再現ミスなので、
 * スキルの係数の誤りと区別できる。
 *
 * 新しい実測表を足すときは fixtures/sia-measurements.json に表を追加する（形式は同ファイルの既存表を参照）。
 * 計算機が実測と合わない行は、原因を調べるまでは row.knownDeviation（計算機−実測の差）として明示する。
 * 差が消えたのに残っている場合もテストが落ちるので、必ず外すこと。
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { type Browser, type Page } from 'playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '../..');
const CORPUS_PATH = join(__dirname, 'fixtures/generated-job-corpus.md');
const MEASUREMENTS_PATH = join(__dirname, 'fixtures/sia-measurements.json');

type Row = {
    n: number;
    skill?: string | number;
    lv: number;
    dmg: number;
    ref: number;
    refSkill?: string | null;
    pow?: number;
    spl?: number;
    con?: number;
    patk?: number;
    smatk?: number;
    plus12?: number[];
    /** 特性ステータス6種（Pow〜Crt）へのその行だけの加算値。 */
    plusSpec?: number[];
    passive?: Record<string, number>;
    learned?: Record<string, number>;
    option?: number[];
    race?: number;
    knownDeviation?: number;
};

type Table = {
    id: string;
    source: string;
    job: string;
    baseLv: number;
    jobLv: number;
    status: number[];
    pure: number[];
    weapon: 'rod' | 'knife' | 'pike' | 'mace' | 'katana' | 'gisarme' | 'nekojarashi';
    /** 武器の精錬値。省略時は未精錬。 */
    refine?: number;
    customPlus?: number;
    fit?: { basic: number[]; spec: number[] };
    atkPlus?: number;
    /** 敵のモンスターID。省略時はサンドバッグマン[一般][無形][小型]（1886）。 */
    mob?: number;
    skill?: string | number;
    refSkill: string;
    /** 画面が合計値を分割表示するスキルの分割数。合計は「分割1回分×分割数」に切り捨てる。 */
    split?: number;
    hits: number | 'calc';
    rows: Row[];
};

const tables: Table[] = JSON.parse(readFileSync(MEASUREMENTS_PATH, 'utf-8')).tables;

/** generated-job-corpus.md の「# 職業名」見出しの直後のURLから、職業の初期状態を開くクエリを引く。 */
function jobQuery(job: string): string {
    const lines = readFileSync(CORPUS_PATH, 'utf-8').split('\n').map((l) => l.trim());
    const i = lines.indexOf(`# ${job}`);
    const url = i >= 0 ? lines[i + 1] : '';
    const qi = url.indexOf('?');
    if (qi < 0) throw new Error(`generated-job-corpus.md に職業「${job}」のURLがありません`);
    return url.slice(qi);
}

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

type RowResult = {
    n: number;
    lv: number;
    got: number;
    unit: number;
    hits: number;
    refGot: number | null;
    pow: number;
    spl: number;
    con: number;
    patk: number;
    smatk: number;
};

// page.evaluate に渡す関数は Vitest の変換を通ってから文字列化されるため、構文上の import(...) は
// 書けず、外側の変数も参照できない（calc-headless.test.ts と同じ理由で new Function を使う）。
async function measureTable(page: Page, table: Table): Promise<RowResult[]> {
    return page.evaluate(async (t: Table) => {
        const dynamicImport = new Function('specifier', 'return import(specifier);') as
            (specifier: string) => Promise<Record<string, any>>;
        const reg = (globalThis as any)._ratorioReg;
        const S = await dynamicImport('/engine/skill/skill.dat.js');
        const G = await dynamicImport('/engine/runtime/global.js');
        const CS = (await dynamicImport('/engine/chara/CCharaConfCustomStatus.js')).CCharaConfCustomStatus;
        const C3 = (await dynamicImport('/engine/chara/CCharaConfSanzi.js')).CCharaConfSanzi;
        const CA = (await dynamicImport('/engine/chara/CCharaConfCustomAtk.js')).CCharaConfCustomAtk;
        const BS = await dynamicImport('/engine/ui/BuffJobSpecificSelf.js');
        const MD = await dynamicImport('/engine/monster/monster.dat.js');
        const HM = await dynamicImport('/engine/chara/hmjob.js');
        const RS = await dynamicImport('/engine/runtime/roro-state.js');

        // 敵: サンドバッグマン[一般][無形][小型]（モンスターID 1886）。表ごとに t.mob で差し替える
        const TARGET_MOB_ID = t.mob ?? 1886;
        const RACE_INDEX = 19;
        const sel = [...document.querySelectorAll('select')].find((s) =>
            [...s.options].some((o) => o.value === String(TARGET_MOB_ID) && /サンドバッグマン\[一般\]\[無形\]/.test(o.text)));
        if (!sel) throw new Error(`サンドバッグマン[一般][無形]（モンスターID ${TARGET_MOB_ID}）が見つかりません`);
        sel.value = String(TARGET_MOB_ID);
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 1500));
        const originalRace = MD.MonsterObjNew[TARGET_MOB_ID][RACE_INDEX];

        const jobObj = G.g_constDataManager.GetDataObject(31, reg.extractModelFromDom().status.jobId);
        const passiveIds: number[] = jobObj.GetPassiveSkillIdArray();
        const learnIds: number[] = jobObj.GetLearnSkillIdArray();
        BS.setN_Skill1SW(true);

        const skillId = (v: string | number): number => {
            const id = typeof v === 'number' ? v : S[v];
            if (typeof id !== 'number') throw new Error(`スキルIDを解決できません: ${v}`);
            return id;
        };
        const KEYS = ['STR', 'AGI', 'VIT', 'INT', 'DEX', 'LUK'];
        const totals = () => ({
            basic: [RS.n_A_STR, RS.n_A_AGI, RS.n_A_VIT, RS.n_A_INT, RS.n_A_DEX, RS.n_A_LUK],
            spec: [6, 7, 8, 9, 10, 11].map((i) => HM.GetTotalSpecStatus(i)),
        });
        // 前の行の支援・習得Lvが残らないよう、毎回ゼロから組み直す
        const rawModel = () => {
            const m = reg.extractModelFromDom();
            m.passiveSkill = passiveIds.map(() => 0);
            m.learnedSkill = m.learnedSkill.map(() => 0);
            const [str, agi, vit, int, dex, luk] = t.status;
            Object.assign(m.status, { baseLv: t.baseLv, jobLv: t.jobLv, str, agi, vit, int, dex, luk });
            t.pure.forEach((v, i) => { m.pureStatus[6 + i] = v; });
            // 武器 [アイテムID, 武器種]
            const [itemId, kind] = {
                rod: [85, 9], knife: [1, 1], pike: [50, 4], mace: [72, 8], katana: [37, 3], gisarme: [53, 5], nekojarashi: [3327, 9],
            }[t.weapon];
            m.equip[0] = itemId;
            m.weapon.type = kind;
            m.weapon.atkPlus = t.refine ?? 0;
            for (const k of KEYS) m.confCustomStatus[CS[`CONF_ID_${k}_PLUS`]] = t.customPlus ?? 0;
            m.confSanzi[C3.CONF_ID_EXPIATIO] = 5;
            return m;
        };
        const unitOf = (r: any): number =>
            r.activeResultArray?.[0]?.dmgUnitArray?.[0]?.[0] ?? r.passiveResultArray?.[0]?.dmgUnitArray?.[0]?.[0];
        const calcAttack = (m: any, id: number, lv: number, opt: number[] = []) => {
            m.attackMethod = { skillId: id, sourceType: 0, skillLv: lv, optionValueArray: opt };
            return reg.calcFromModel(m);
        };

        // 合計値で与えられている表は、自動で加算される分を測り、不足分を性能カスタマイズ・特性ステータスで補う
        let fix: { basic: number[]; spec: number[] } | null = null;
        if (t.fit) {
            const m0 = rawModel();
            calcAttack(m0, 0, 1);
            const t0 = totals();
            fix = { basic: t.fit.basic.map((v, i) => v - t0.basic[i]), spec: t.fit.spec.map((v, i) => v - t0.spec[i]) };
        }
        const baseModel = () => {
            const m = rawModel();
            if (fix) {
                m.confCustomAtk[CA.CONF_ID_ATK_PLUS] = t.atkPlus ?? 0;
                KEYS.forEach((k, i) => { m.confCustomStatus[CS[`CONF_ID_${k}_PLUS`]] = fix!.basic[i]; });
                fix!.spec.forEach((v, i) => { m.pureStatus[6 + i] = v; });
            }
            return m;
        };

        const results: any[] = [];
        try {
            for (const row of t.rows as any[]) {
                const m = baseModel();
                for (const [sid, v] of Object.entries(row.passive ?? {})) {
                    const i = passiveIds.indexOf(skillId(sid));
                    if (i < 0) throw new Error(`自己支援に ${sid} がありません`);
                    m.passiveSkill[i] = v;
                }
                for (const [sid, v] of Object.entries(row.learned ?? {})) {
                    const i = learnIds.indexOf(skillId(sid));
                    if (i < 0) throw new Error(`習得スキルに ${sid} がありません`);
                    m.learnedSkill[i] = v;
                }
                for (const idx of row.plus12 ?? []) m.pureStatus[idx] += 12;
                (row.plusSpec ?? []).forEach((v: number, i: number) => { m.pureStatus[6 + i] += v; });
                MD.MonsterObjNew[TARGET_MOB_ID][RACE_INDEX] = row.race ?? originalRace;

                // 基準値（通常攻撃またはボルトLv1）とステータス合計
                const refSkill = 'refSkill' in row ? row.refSkill : t.refSkill;
                const refResult = calcAttack(m, refSkill === null || refSkill === 'normal' ? 0 : skillId(refSkill), 1);
                const refGot = refSkill === null ? null : unitOf(refResult);
                const pow = HM.GetTotalSpecStatus(6);
                const spl = HM.GetTotalSpecStatus(9);
                const con = HM.GetTotalSpecStatus(10);
                const patk = HM.GetPAtk();
                const smatk = HM.GetSMatk();

                const r = calcAttack(m, skillId(row.skill ?? t.skill!), row.lv, row.option ?? []);
                const unit = unitOf(r);
                const hits = t.hits === 'calc' ? (r.activeResultArray?.[0]?.hitCountArray?.[0]?.[0] ?? 1) : t.hits;
                const got = t.split ? Math.floor(unit / t.split) * t.split : unit * hits;
                results.push({ n: row.n, lv: row.lv, got, unit, hits, refGot, pow, spl, con, patk, smatk });
            }
        } finally {
            MD.MonsterObjNew[TARGET_MOB_ID][RACE_INDEX] = originalRace;
        }
        return results;
    }, table);
}

describe('SIA氏の実測表と計算機のダメージが一致する', () => {
    it.each(tables.map((t) => [t.id, t] as const))('表 %s', async (_id, table) => {
        const context = await browser.newContext();
        try {
            const page = await context.newPage();
            await gotoCalcx(page, `${baseUrl}/ro4/m/calcx.html${jobQuery(table.job)}`);
            const results = await measureTable(page, table);
            expect(results).toHaveLength(table.rows.length);

            const failures: string[] = [];
            results.forEach((res, i) => {
                const row = table.rows[i];
                const where = `#${row.n} Lv${row.lv}`;
                const stat = `Pow ${res.pow} Spl ${res.spl} Con ${res.con} P.Atk ${res.patk} S.Matk ${res.smatk}`;
                if (row.ref !== undefined && res.refGot !== null && res.refGot !== row.ref) {
                    failures.push(`${where} 基準値: 計算機 ${res.refGot} / 実測 ${row.ref}（${stat}）`);
                }
                if (row.pow !== undefined && res.pow !== row.pow) failures.push(`${where} Pow: 計算機 ${res.pow} / 実測 ${row.pow}`);
                if (row.spl !== undefined && res.spl !== row.spl) failures.push(`${where} Spl: 計算機 ${res.spl} / 実測 ${row.spl}`);
                if (row.con !== undefined && res.con !== row.con) failures.push(`${where} Con: 計算機 ${res.con} / 実測 ${row.con}`);
                if (row.patk !== undefined && res.patk !== row.patk) failures.push(`${where} P.Atk: 計算機 ${res.patk} / 実測 ${row.patk}`);
                if (row.smatk !== undefined && res.smatk !== row.smatk) failures.push(`${where} S.Matk: 計算機 ${res.smatk} / 実測 ${row.smatk}`);
                const deviation = res.got - row.dmg;
                if (deviation !== (row.knownDeviation ?? 0)) {
                    const known = row.knownDeviation === undefined ? '' : `（既知の差 ${row.knownDeviation} と不一致）`;
                    failures.push(`${where} ダメージ: 計算機 ${res.got}（1発 ${res.unit} × ${res.hits}） / 実測 ${row.dmg}、差 ${deviation}${known}`);
                }
            });
            expect(failures, `表${table.id}（${table.source}）`).toEqual([]);
        } finally {
            await context.close();
        }
    }, 120000);
});
