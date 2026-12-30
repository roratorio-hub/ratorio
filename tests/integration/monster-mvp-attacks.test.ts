import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('MVPの攻撃を全件表示し、比較元を変えても対象個体の初期試算と敵選択を維持する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const errors: string[] = [];
        page.on('pageerror', err => errors.push(err.message));
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const panel = page.locator('#OBJID_MONSTER_SKILL_DAMAGE');
        await panel.locator(':scope > summary').click();
        const box = panel.locator('.mob-mvp-attacks');
        expect(await box.locator('table').count()).toBe(0);
        await box.locator('summary').click();
        const stats = await box.evaluate(el => {
            const field = (key: string) => el.querySelector<HTMLSelectElement>('#OBJID_MOB_SKILL_MVP_' + key)!;
            const enemy = document.querySelector<HTMLSelectElement>('select.OBJID_MONSTER_MAP_MONSTER')!;
            const previous = enemy.value;
            const change = (key: string, value: string, type = 'change') => {
                const input = field(key);
                input.value = value;
                input.dispatchEvent(new Event(type));
            };
            const failures: string[] = [];
            const ids = new Set<string>();
            const totals: Record<string, number> = {};
            const withExamples = new Set<string>();
            const allExamples = new Set<string>();
            for (const scope of ['all', 'pending', 'range', 'auto', 'unknown', 'record']) {
                change('SCOPE', scope);
                totals[scope] = 0;
                for (const option of Array.from(field('ATTACK').options)) {
                    const name = option.value;
                    change('ATTACK', name);
                    const rows = () => Array.from(el.querySelectorAll('table > tbody > tr:has(> th > button)'));
                    totals[scope] += rows().length;
                    if (scope !== 'range' && scope !== 'all') continue;
                    if (field('DEALT')) change('DEALT', '20000', 'input');
                    if (field('VALUE')) change('VALUE', '100', 'input');
                    const key = (row: Element) => row.querySelector('button')!.textContent!.split(' ')[0];
                    const before = rows().map(row => {
                        if (scope === 'all') ids.add(key(row));
                        const text = row.querySelectorAll('td')[1].textContent ?? '';
                        if (!text || /NaN|undefined|Infinity|条件を確認|を入力/.test(text)) failures.push(key(row) + name + text);
                        return text;
                    });
                    for (const example of Array.from(field('EXAMPLE')?.options ?? []).slice(1)) {
                        change('EXAMPLE', example.value);
                        if (!el.querySelector('a[href^="https://"]')) failures.push(name + ' 出典なし');
                        rows().forEach((row, i) => {
                            const cells = row.querySelectorAll('td');
                            if (cells[1].textContent !== before[i]) failures.push(name + ' 初期値変更');
                            const exampleText = cells[2].textContent ?? '';
                            if (/NaN|undefined|Infinity|条件を確認/.test(exampleText)) failures.push(name + exampleText);
                            if (cells[2].querySelector('strong')) {
                                if (scope === 'range') withExamples.add(key(row));
                                allExamples.add(name + key(row));
                            }
                        });
                    }
                }
            }
            change('SCOPE', 'all');
            change('ATTACK', 'コラプトアンデッド');
            for (const [armor, label] of [['5', '毒鎧での仮計算'], ['8', '念鎧での仮計算'], ['9', '現在の不死鎧']]) {
                change('ARMOR', armor);
                if (!el.textContent?.includes(label)) failures.push(label);
            }
            change('ARMOR', '');
            change('ORDER', 'enemy');
            let listed = 0, reviewed = 0, fromOther = 0;
            const bosses = Array.from(field('ENEMY').options);
            for (const option of bosses) {
                change('ENEMY', option.value);
                if (field('DEALT')) change('DEALT', '20000', 'input');
                const review = el.querySelector<HTMLInputElement>('#OBJID_MOB_SKILL_MVP_REVIEW');
                if (review) review.click();
                el.querySelector<HTMLInputElement>('#OBJID_MOB_SKILL_MVP_EXAMPLES')!.click();
                for (const tr of el.querySelectorAll('tr:has(> th > button)')) {
                    listed++;
                    const detail = tr.querySelectorAll('td');
                    const extra = review && detail[2];
                    if (extra?.querySelector('a')) reviewed++;
                    const shared = detail[detail.length - 1];
                    if (shared.querySelector('a')) fromOther++;
                    const text = (detail[1]?.textContent ?? '') + (extra?.textContent ?? '') + shared.textContent;
                    if (!text || /NaN|undefined|Infinity|条件を確認/.test(text)) failures.push(option.value + text);
                }
            }
            change('SCOPE', 'all');
            change('ENEMY', '1286');
            const quake = () => Array.from(el.querySelectorAll('tbody tr'))
                .find(tr => tr.querySelector('button')?.textContent === 'アースクエイク')!.querySelectorAll('td')[1].textContent;
            const original = quake();
            const targets = el.querySelector<HTMLInputElement>('#OBJID_MOB_SKILL_MVP_TARGETS')!;
            const divide = (n: number) => {
                targets.value = String(n);
                targets.dispatchEvent(new Event('input'));
                return quake();
            };
            if (divide(3) === original || divide(1) !== original) failures.push('EQ分散人数と一覧の再計算');
            if (!original || original.includes('与ダメージ')) failures.push('反射とEQの入力が干渉');
            change('ARMOR', '8');
            const ghost = quake();
            change('ARMOR', '9');
            const min = (label: string | null) => Number(label?.split(' ')[0].replace(/,/g, ''));
            if (min(ghost) !== 3 * Math.floor(min(quake()) / 12) || !el.textContent?.includes('不死属性付与後')) {
                failures.push('不死付与と念鎧の比較');
            }
            change('ARMOR', '');
            if (original !== quake()) failures.push('元の鎧属性に戻らない');
            change('ENEMY', '472');
            return { totals, failures, listed, reviewed, fromOther, bosses: bosses.length, ids: ids.size, same: enemy.value === previous,
                withExamples: withExamples.size, compared: allExamples.size };
        });
        expect(errors).toEqual([]);
        expect(stats.failures).toEqual([]);
        expect(stats.ids).toBe(268);
        expect(stats.same).toBe(true);
        expect(stats.totals.all).toBe(stats.totals.auto + stats.totals.unknown);
        // 装備破壊、SP減少、状態異常付与（石化56・出血11・ドラゴンフィアー30）、不死属性付与を除く。
        expect(stats.totals.all).toBe(1979 - 97 - 21 - 97 - 10);
        expect(stats.totals.auto).toBeGreaterThanOrEqual(1088);
        expect(stats.listed).toBe(stats.totals.all);
        expect(stats.bosses).toBe(268);
        expect(stats.reviewed).toBeGreaterThanOrEqual(110);
        expect(stats.totals.pending).toBe(0);
        expect(stats.withExamples).toBe(45);
        expect(stats.compared).toBeGreaterThanOrEqual(827);
        expect(stats.fromOther).toBeGreaterThanOrEqual(954);
        await box.getByRole('button', { name: 'メテオストーム', exact: true }).click();
        await page.waitForFunction(() => document.querySelector<HTMLSelectElement>('#OBJID_MOB_SKILL_NAME')?.value === 'メテオストーム');
        expect(await page.locator('select.OBJID_MONSTER_MAP_MONSTER').inputValue()).toBe('472');
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
