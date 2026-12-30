import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

// 件数だけでは、Lv・倍率等の初期値が画面に渡らなくなっても検出できない。
// 実際の初期装備で全登録を走査し、形態限定の技もその形態を選んで描画する。
it('自動試算の全件と、明示的に選んだ掲載Lvの比較全件で数値が表示される', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const coverage = await page.evaluate(async () => {
            const loadModule = new Function('path', 'return import(path)') as (path: string) => Promise<Record<string, any>>;
            const { renderSkillPanel } = await loadModule('/engine/battle/monster-skill-panel.js');
            const { summaryPlan, limitPlan } = await loadModule('/engine/battle/monster-skill-summary.js');
            const { MONSTER_DATA_INDEX_LEVEL } = await loadModule('/engine/const/EnumMonsterDataIndex.js');
            const { getMonsterSkillCatalog, getMonsterSkillVariants } = await loadModule('/engine/monster/monster-skill.dat.js');
            const { automaticGroup, calculationGroup, monsterSkillModel } = await loadModule('/engine/battle/monster-skill-defaults.js');
            const { reviewLevels, explosionTriggers } = await loadModule('/engine/monster/monster-skill-levels.dat.js');
            const { MonsterObjNew } = await loadModule('/engine/monster/monster.dat.js');
            const { GetMobDataBasicAttribute, GetMobDataParameters } = await loadModule('/engine/monster/mob.js');
            const range = await loadModule('/engine/runtime/ro4-state.js');
            const { CSkillData } = await loadModule('/engine/skill/CSkillData.js');
            const reg = (globalThis as any)._ratorioReg;
            const { charaData } = reg.calcCoreFromModel(reg.extractModelFromDom());
            const { findBosses } = await loadModule('/engine/battle/monster-boss-search.js');
            const pending = new Set([...findBosses('', 'mvpPending'), ...findBosses('', 'mvpRange')].map((row: { id: number }) => row.id));
            let pendingCount = 0;
            const priority = new Map<string, number>([['パルスストライク', 5], ['Mクラウドキル', 5], ['Mレイオブジェネシス', 10], ['アースクエイク', 10]]);
            const checked: Record<string, number> = Object.fromEntries([...priority.keys()].map(skill => [skill, 0]));
            const originalRange = range.n_Enekyori;
            const body = document.createElement('div');
            const failures: string[] = [];
            const limits = new Set<string>();
            const personal = new Set<string>(), database = new Set<string>();
            const reports = new Set<string>(), listed = new Set<string>(), assumptions = new Set<string>();
            const summaryPairs = new Set<string>();
            const referencePairs = new Set<string>();
            const summaryMobs = new Set<number>();
            const modeled = new Set<number>();
            const covered = new Set<number>();
            const coveredNames = new Set<string>();
            const pairs = new Set<string>();
            const previews = new Set<string>();
            const explosions = new Set<number>();
            const checkResult = (key: string) => {
                const out = body.querySelector('#OBJID_MOB_SKILL_RESULT');
                const result = out?.querySelector('strong')?.textContent ?? '';
                if (!/\d/.test(result) || /NaN|undefined|Infinity/.test(out?.textContent ?? '')) {
                    failures.push(key + ' ' + out?.textContent?.slice(0, 80));
                }
            };
            const select = (key: string, value: string) => {
                const field = body.querySelector<HTMLSelectElement>('#OBJID_MOB_SKILL_' + key);
                if (!field || !Array.from(field.options).some(opt => opt.value === value)) throw Error(key + ' ' + value);
                field.value = value;
                field.dispatchEvent(new Event('change'));
            };
            for (const [id] of MonsterObjNew) {
                const common = getMonsterSkillCatalog(id);
                for (const catalog of [common, ...getMonsterSkillVariants(id)]) {
                    const skills = catalog.skills.filter((skill: string) =>
                        (catalog === common || !common.skills.includes(skill)) &&
                        automaticGroup(calculationGroup(monsterSkillModel(id, catalog, skill))));
                    const held = catalog === common ? Object.keys(reviewLevels[catalog.key]?.skills ?? {}) : [];
                    const trigger = catalog === common && explosionTriggers[catalog.key];
                    const pendingSkills = catalog === common && pending.has(id)
                        ? catalog.skills.filter((skill: string) => monsterSkillModel(id, catalog, skill)) : [];
                    if (!catalog.skills.length && !held.length && !trigger) continue;
                    const mob: number[] = [];
                    GetMobDataBasicAttribute(id, mob);
                    GetMobDataParameters(id, mob);
                    range.set_n_Enekyori(CSkillData.RANGE_SHORT);
                    renderSkillPanel(body, charaData, mob, [1000, 2000], 1500);
                    if (catalog !== common) select('FORM', catalog.key);
                    const summary = body.querySelector<HTMLDetailsElement>('.mob-skill-summary');
                    if (summary) {
                        summary.open = true;
                        summary.dispatchEvent(new Event('toggle'));
                    }
                    const totals = new Map<string, string>();
                    const inverse = summary?.querySelector<HTMLDetailsElement>(':scope > details');
                    summary?.querySelectorAll('.mob-skill-reports details').forEach(group => {
                        const label = group.querySelector('summary')?.textContent ?? '';
                        const name = label.split('　')[0];
                        if (!group.querySelector('a[href^="https://"]') || !/\d/.test(label) || /NaN|undefined|Infinity/.test(group.textContent ?? '')) {
                            failures.push(id + '/' + label + ' 比較元不正');
                        }
                        if (catalog.skills.includes(name)) {
                            const isListed = !!group.closest('.mob-skill-listed');
                            if (isListed && !group.textContent?.includes('掲載Lv')) failures.push(id + '/' + name + ' Lvなし');
                            (isListed ? listed : reports).add(id + '/' + name);
                        }
                    });
                    const shownLimits = new Set<string>();
                    if (inverse) {
                        inverse.open = true;
                        inverse.dispatchEvent(new Event('toggle'));
                        inverse.querySelectorAll('tbody tr').forEach(row => {
                            const name = row.querySelector('button')?.textContent ?? '';
                            if (!name || /NaN|undefined|Infinity|個別条件を確認/.test(row.textContent ?? '')) failures.push(id + '/逆算/' + name);
                            const ref = row.querySelector('.mob-skill-assumption');
                            if (ref && catalog.skills.includes(name)) {
                                if (!/被害 [0-9]/.test(ref.textContent ?? '') || !ref.querySelector('a[href^="https://"]')) failures.push(id + '/' + name + ' 参考値不正');
                                assumptions.add(id + '/' + name);
                            }
                            shownLimits.add(name);
                        });
                    }
                    for (const row of Array.from(summary?.querySelectorAll(':scope > table tbody tr') ?? [])) {
                        const skill = row.querySelector('button')?.textContent ?? '';
                        const total = row.querySelectorAll('td')[1]?.textContent ?? '';
                        if (!/\d/.test(total) || /NaN|undefined|Infinity/.test(row.textContent ?? '')) failures.push(id + '/一覧/' + skill);
                        totals.set(skill, total);
                    }
                    // 現在の攻撃種別によって反射対象は変わる。魔法の場合も再描画して照合。
                    if (catalog.skills.includes('マジックミラー')) {
                        if (totals.has('マジックミラー')) failures.push(id + ' 近接物理で魔法反射');
                        range.set_n_Enekyori(CSkillData.RANGE_MAGIC);
                        renderSkillPanel(body, charaData, mob, [1000, 2000], 1500);
                        if (catalog !== common) select('FORM', catalog.key);
                        const magic = body.querySelector<HTMLDetailsElement>('.mob-skill-summary')!;
                        magic.open = true;
                        magic.dispatchEvent(new Event('toggle'));
                        magic.querySelectorAll(':scope > table tbody tr').forEach(row => {
                            const skill = row.querySelector('button')?.textContent ?? '';
                            if (skill === 'マジックミラー') totals.set(skill, row.querySelectorAll('td')[1].textContent ?? '');
                            if (['リフレクトシールド', 'Mリフレクトダメージ'].includes(skill)) failures.push(id + ' 魔法で物理反射');
                        });
                    }
                    for (const skill of catalog.skills) {
                        if (catalog !== common && common.skills.includes(skill)) continue;
                        const model = monsterSkillModel(id, catalog, skill);
                        if (model) modeled.add(id);
                        if (totals.has(skill) || shownLimits.has(skill)) {
                            covered.add(id);
                            coveredNames.add(skill);
                        }
                        const plan = summaryPlan(skill, model, mob[MONSTER_DATA_INDEX_LEVEL]);
                        const key = id + '/' + skill;
                        if (!plan) {
                            if (shownLimits.has(skill)) limits.add(key);
                            if (model && !shownLimits.has(skill)) failures.push(key + ' 一覧と逆算から欠落');
                            if (!!limitPlan(model) !== shownLimits.has(skill)) failures.push(key + ' 逆算条件不一致');
                            continue;
                        }
                        if (!totals.has(skill)) failures.push(key + ' 一覧から欠落');
                        summaryPairs.add(key);
                        summaryMobs.add(id);
                        if (plan.reference) referencePairs.add(key);
                    }
                    for (const skill of skills) {
                        // マジックミラーは魔法を撃った時だけ自動反射する。その他は近接物理の与ダメージで確認。
                        range.set_n_Enekyori(skill === 'マジックミラー' ? CSkillData.RANGE_MAGIC : CSkillData.RANGE_SHORT);
                        select('NAME', skill);
                        const key = id + '/' + skill;
                        pairs.add(key);
                        checkResult(key);
                        const model = monsterSkillModel(id, catalog, skill);
                        if (calculationGroup(model) === 'player') personal.add(key);
                        if (calculationGroup(model) === 'database') database.add(key);
                        if (totals.has(skill) && !model.variants && !model.chasing && !model.levelReport?.lower && !model.initial?.sample.conditions && !model.commonHit?.cases) {
                            const direct = body.querySelector('#OBJID_MOB_SKILL_RESULT strong')?.textContent;
                            if (direct !== totals.get(skill)) failures.push(key + ' 個別 ' + direct + ' 一覧 ' + totals.get(skill));
                        }
                    }
                    for (const skill of pendingSkills) {
                        select('NAME', skill);
                        const out = body.querySelector('#OBJID_MOB_SKILL_RESULT');
                        if (!out || /NaN|undefined|Infinity/.test(out.textContent ?? '')) failures.push(id + '/' + skill);
                        if (priority.has(skill)) {
                            const rows = out?.querySelector('.mob-skill-scenarios')?.querySelectorAll('tbody tr');
                            if (rows?.length !== priority.get(skill) || Array.from(rows ?? []).some(row =>
                                !/残りHP|致死/.test(row.textContent ?? ''))) failures.push(id + '/' + skill + ' 条件別のHP比較');
                            checked[skill]++;
                        }
                        pendingCount++;
                    }
                    if (trigger) {
                        select('NAME', 'Mセルフディストラクション');
                        const input = body.querySelector<HTMLInputElement>('#OBJID_MOB_SKILL_ENEMY_HP');
                        if (!input || input.value !== '') throw Error(id + ' 自爆のHP初期値');
                        const button = Array.from(body.querySelectorAll('button')).find(b => b.textContent?.startsWith('掲載条件の上限'));
                        button?.click();
                        const hp = Number(input.value);
                        if (!button || hp * 100 >= trigger.hp * trigger.below || (hp + 1) * 100 < trigger.hp * trigger.below) {
                            failures.push(id + ' 自爆のHP境界');
                        }
                        checkResult(id + ' 自爆の掲載条件');
                        explosions.add(id);
                    }
                    for (const skill of held) {
                        const key = id + '/' + skill;
                        range.set_n_Enekyori(CSkillData.RANGE_SHORT);
                        select('NAME', skill);
                        // 共通の初撃を別の根拠で自動表示する技にも、任意の掲載Lv比較がある。
                        const base = monsterSkillModel(id, catalog, skill);
                        if ((pairs.has(key) && !base.commonHit) ||
                            body.querySelector<HTMLSelectElement>('#OBJID_MOB_SKILL_MODE')?.value === 'preview') {
                            failures.push(key + ' の掲載Lvが自動設定された');
                        }
                        const heldRow = Array.from(summary?.querySelectorAll('.mob-skill-review tbody tr') ?? [])
                            .find(row => row.querySelector('button')?.textContent === skill);
                        if (!heldRow || /NaN|undefined|Infinity/.test(heldRow.textContent ?? '')) failures.push(key + ' 保留中の一覧');
                        select('MODE', 'preview');
                        previews.add(key);
                        checkResult(key + ' 掲載Lv');
                    }
                }
            }
            range.set_n_Enekyori(originalRange);
            for (const id of pending) if (!summaryMobs.has(id as number)) failures.push(id + ' 比較候補なし');
            for (const id of modeled) if (!covered.has(id)) failures.push(id + ' 一覧・逆算ともになし');
            return { personal: personal.size, database: database.size, listed: listed.size, assumptions: assumptions.size, reports: reports.size, coveredNames: coveredNames.size, covered: covered.size, limits: limits.size, summaryPairs: summaryPairs.size, summaryMobs: summaryMobs.size, referencePairs: referencePairs.size,
                pendingCount, checked, count: pairs.size, previewCount: previews.size, explosions: explosions.size, triggerCount: Object.keys(explosionTriggers).length, failures };
        });
        expect(errors).toEqual([]);
        expect(coverage.failures).toEqual([]);
        expect(coverage.covered).toBeGreaterThanOrEqual(2377);
        // 装備破壊・SP減少の378組と状態異常付与3種の318組はHP被害から除く。
        expect(coverage.coveredNames).toBe(170 - 4 - 3);
        expect(coverage.summaryMobs).toBeGreaterThanOrEqual(2357);
        expect(coverage.summaryPairs).toBeGreaterThanOrEqual(9410);
        expect(coverage.limits + coverage.summaryPairs).toBe(10860 - 378 - 318);
        // 個体の被弾報告や掲載Lvが追加されると他個体との比較から外れる。
        expect(coverage.personal).toBeGreaterThanOrEqual(113);
        expect(coverage.database).toBeGreaterThanOrEqual(1681);
        expect(coverage.reports + coverage.personal + coverage.database).toBeGreaterThanOrEqual(6150);
        // ダークネスアタック等で被弾例が増えると、掲載Lvだけで比較する件数は減る。
        expect(coverage.listed + coverage.database).toBeGreaterThanOrEqual(2399);
        expect(coverage.reports + coverage.listed + coverage.personal + coverage.database).toBeGreaterThanOrEqual(7009);
        expect(coverage.assumptions).toBeGreaterThanOrEqual(227);
        expect(coverage.explosions).toBeGreaterThanOrEqual(14);
        expect(coverage.explosions).toBe(coverage.triggerCount);
        // ボス属性の集計にMVPは含まれる。一般とボスを足して公開用の監査表と突き合わせる。
        const audit = await readFile(new URL('../../util/monster-skills/attack-audit.md', import.meta.url), 'utf8');
        expect(audit).toContain(`一覧では${coverage.summaryMobs}登録・${coverage.summaryPairs}組`);
        expect(audit).toContain(`仮の条件や参考値による比較は${coverage.referencePairs}組`);
        expect(audit).toContain(`種・${coverage.limits}組です。比較・逆算`);
        expect(audit).toContain(`種・${coverage.reports}組の参考値`);
        expect(audit).toContain(`種・${coverage.listed}組を比較できます。逆算表のうち${coverage.assumptions}組`);
        const rows = [...audit.matchAll(/^\| (?:一般|ボス属性) \| \d+ \| (\d+) \|/gm)];
        expect(rows).toHaveLength(2);
        expect(coverage.count).toBe(rows.reduce((total, row) => total + Number(row[1]), 0));
        const progress = await readFile(new URL('../../util/monster-skills/mvp-progress.md', import.meta.url), 'utf8');
        expect(coverage.pendingCount).toBeGreaterThan(0);
        expect(coverage.pendingCount).toBe(Number(progress.match(/試算対象の\d+種・(\d+)組/)?.[1]));
        for (const [name, count] of Object.entries(coverage.checked)) {
            const line = progress.split('## 要測定のMVPを技から探す')[1].split('\n').find(row => row.startsWith('| ' + name + ' |'));
            expect(count).toBe(line ? Number(line.split('|')[2]) : 0);
        }
        const comparison = await readFile(new URL('../../util/monster-skills/ragna-comparison.md', import.meta.url), 'utf8');
        const previews = comparison.match(/^\| .*\| 保留 \| .*手動比較のみ。/gm);
        expect(coverage.previewCount).toBe(previews?.length);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 150000);
