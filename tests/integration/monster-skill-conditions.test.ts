import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('テトラ・Mサイキック・Mレイジェネの実測照合と装備変更をブラウザで再計算する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const panel = page.locator('#OBJID_MONSTER_SKILL_DAMAGE');
        const field = (suffix: string) => panel.locator('#OBJID_MOB_SKILL_' + suffix);
        const result = field('RESULT').locator('strong');
        const skill = field('NAME');
        const rate = field('RATE');
        const check = panel.locator('.mob-skill-check');
        const defense = panel.locator('.mob-skill-applied');
        const change = async (selector: string, id: number) => {
            await page.selectOption(selector, String(id), { force: true });
            await waitForCalcxIdle(page);
            await page.click('#OBJID_BUTTON_CALC');
            await waitForCalcxIdle(page);
        };
        const select = (id: number) => change('select.OBJID_MONSTER_MAP_MONSTER', id);
        const armor = (id: number) => change('#OBJID_BODY_CARD_1', id);
        const garment = (id: number) => change('#OBJID_SHOULDER_CARD_1', id);
        const upper = async () => Number((await result.innerText()).split('～').pop()!.replace(/,/g, ''));
        const tetra = 'テトラボルテックス', psychic = 'Mサイキックウェーブ', ray = 'Mレイオブジェネシス';
        await page.selectOption('#OBJID_SELECT_JOB', '68');
        await waitForCalcxIdle(page);
        await page.uncheck('#OBJID_CHECK_AUTO_BASE_LEVEL', { force: true });
        for (const selector of ['#OBJID_SELECT_BASE_LEVEL', '#OBJID_SELECT_JOB_LEVEL']) {
            const input = page.locator(selector);
            await input.fill((await input.getAttribute('max'))!);
            await input.blur();
            await waitForCalcxIdle(page);
        }
        await waitForCalcxIdle(page);
        await change('#OBJID_BODY', 283);
        await change('#OBJID_SHOULDER', 312);
        await select(1559);
        await panel.locator(':scope > summary').click();
        await skill.selectOption(tetra);
        expect(await result.count()).toBe(1);
        expect(await panel.locator('.mob-skill-initial').innerText()).toContain('9,910 ～ 10,695%');
        expect(await rate.inputValue()).toBe('10000');
        const full = await upper();
        await armor(136); // ゴーストリング
        const ghost = await upper();
        expect(ghost).toBeLessThan(full);
        expect(await panel.locator('.mob-skill-hits tbody td:first-of-type').allInnerTexts()).toEqual(['25%', '100%', '100%', '100%']);
        const maxima = await panel.locator('.mob-skill-hits tbody td:last-child').allInnerTexts();
        expect(maxima.reduce((n, text) => n + Number(text.replace(/,/g, '')), 0)).toBe(ghost);
        await garment(82); // 火属性耐性では軽減しない
        expect(await upper()).toBe(ghost);
        await garment(77); // レイドリック
        expect(await upper()).toBeLessThan(ghost);
        expect(await defense.innerText()).toContain('無属性耐性 20%');
        const before = await upper();
        await field('FOG').check();
        expect(await upper()).toBeLessThan(before);
        await check.locator('summary').click();
        await field('PART').selectOption('4');
        await field('MIN').fill(String(await upper()));
        expect(await check.innerText()).toContain('入力倍率は範囲内');
        await field('SPREAD').selectOption('20');
        expect(await check.innerText()).toContain('入力倍率は範囲外');

        await select(1331); // スウィーティ
        await skill.selectOption(psychic);
        await armor(0);
        await garment(0);
        expect(await result.count()).toBe(1);
        expect(await rate.inputValue()).toBe('551');
        expect(await field('HITS').inputValue()).toBe('7');
        expect(await defense.innerText()).toContain('鎧相性 25%');
        const seven = await upper();
        await field('HITS').fill('8');
        expect(await result.count()).toBe(0);
        await field('HITS').fill('1');
        expect(await upper() * 7).toBe(seven);
        await garment(84); // マリオネット
        const reduced = await upper();
        expect(reduced * 7).toBeLessThan(seven);
        expect(await defense.innerText()).toContain('念属性耐性 30%');
        await change('#OBJID_HEAD_MID', 2639); // ジェミニ-S58の目（青）
        expect(await upper()).toBeLessThan(reduced);
        expect(await defense.innerText()).toContain('専用耐性 30%');
        expect(await field('HITS').inputValue()).toBe('1');

        await select(1321); // レッドペッパーカッパ
        await skill.selectOption(ray);
        expect(await result.count()).toBe(1);
        expect(await rate.inputValue()).toBe('10752');
        expect(await field('HITS').count()).toBe(0);
        expect(await defense.innerText()).toContain('専用耐性 30%');
        expect(await field('RESULT').innerText()).toContain('7分割表示');
        const total = await upper();
        expect(total).toBeLessThan(451000);
        await check.locator('summary').click();
        await field('PART').selectOption('single');
        await field('MIN').fill(String(Math.floor(total / 7)));
        expect(await check.innerText()).toContain('入力倍率は範囲内');
        await armor(134); // 聖鎧
        expect(await upper()).toBe(0);
        expect(await check.innerText()).toContain('実測に合う整数倍率がありません');
        await armor(0);
        expect(await upper()).toBe(total);

        await select(1673); // マーガレッタ=ソリン（MD）
        expect(await skill.locator('optgroup[label="プレイヤー報告のみ"] option').allInnerTexts()).toEqual([psychic, ray]);
        await skill.selectOption(ray);
        expect(await rate.inputValue()).toBe('2072');
        expect(await panel.innerText()).toContain('公式の使用欄に記載なし');
        await skill.selectOption(psychic);
        expect(await rate.inputValue()).toBe('494');
        await select(1688);
        await skill.selectOption('ダークブレス');
        await field('HP').fill('333');
        expect(await field('LEVEL').inputValue()).toBe('5');
        expect(await upper()).toBe(166);
        await field('LEVEL').selectOption('3');
        expect(await upper()).toBe(99);
        await armor(135);
        expect(await upper()).toBe(0);
        await select(468);
        await skill.selectOption('ファイアーブレス');
        await field('LEVEL').selectOption('10');
        expect(await rate.inputValue()).toBe('1000');
        expect(await upper()).toBeGreaterThan(0);
        await skill.selectOption('メテオストーム');
        await field('LEVEL').selectOption('125');
        expect(await rate.inputValue()).toBe('125');
        expect(await panel.innerText()).toContain('比較用');
        // 未実測の掲載倍率表は手入力を上書きしない。表示7分割を7発として足さない。
        await armor(0);
        await select(1871);
        await skill.selectOption(tetra);
        const limits = field('RESULT').locator('.mob-skill-scenarios');
        await limits.locator('summary').click();
        expect(await limits.locator('tbody tr').count()).toBe(5);
        expect(await limits.innerText()).toContain('4段合計');
        expect(await panel.innerText()).toContain('途中回復');
        const tetraTable = field('RESULT').locator('.mob-skill-element-cases');
        const totalAt100 = await tetraTable.locator('tbody tr').nth(1).locator('td').first().innerText();
        await tetraTable.getByRole('button', { name: '10000%' }).click();
        expect(await result.innerText()).toBe(totalAt100);
        expect(await limits.count()).toBe(0);
        expect(await field('RESULT').locator('.mob-skill-hits tbody tr').count()).toBe(4);
        await select(1775);
        await skill.selectOption(ray);
        const table = field('RESULT').locator('.mob-skill-scenarios');
        await table.locator('summary').click();
        expect(await table.locator('tbody tr').count()).toBe(10);
        expect(await panel.innerText()).toContain('HP約12万');
        expect(await rate.inputValue()).toBe('');
        const row = table.locator('tbody tr').last();
        expect(await row.innerText()).toContain('2,000%');
        expect(await row.locator('td').last().innerText()).toMatch(/致死|残りHP/);
        const damage = await row.locator('td').nth(1).innerText();
        await rate.fill('2000');
        expect(await result.innerText()).toBe(damage);
        await skill.selectOption('Mクラウドキル');
        expect(await table.locator('tbody tr').count()).toBe(5);
        await select(2122);
        await skill.selectOption('Mストームガスト');
        const gust = field('RESULT').locator('.mob-skill-element-cases');
        expect(await gust.locator('button').allTextContents()).toEqual(['300%', '470%', '500%', '520%', '570%', '700%']);
        expect(await gust.innerText()).toContain('精霊から推定');
        expect(await table.locator('tbody tr').count()).toBe(3);
        await select(2343);
        await skill.selectOption(ray);
        expect(await panel.innerText()).not.toContain('HP約12万');
        await select(1337);
        await skill.selectOption('ホーリーアタック');
        const examples = field('RESULT').locator('.mob-skill-element-cases');
        expect(await rate.inputValue()).toBe('');
        expect(await examples.locator('button').allTextContents()).toEqual(['600%', '700%', '1000%']);
        expect(await examples.locator('a').count()).toBeGreaterThanOrEqual(3);
        const exampleBounds = await result.innerText();
        const at1000 = await examples.locator('tbody tr').last().locator('td').first().innerText();
        await examples.getByRole('button', { name: '1000%' }).click();
        expect(await rate.inputValue()).toBe('1000');
        expect(await result.innerText()).toBe(at1000);
        await rate.fill('');
        expect(await result.innerText()).toBe(exampleBounds);
        await field('LEVEL').selectOption('1');
        const at100 = (await result.innerText()).split('～')[0].replace(/,/g, '').trim();
        if (!(await field('MIN').isVisible())) await check.locator('summary').click();
        await field('MIN').fill(at100);
        expect(await check.innerText()).toContain('他個体の候補に一致なし');
        await field('MIN').fill(at1000.split('～')[0].replace(/,/g, '').trim());
        expect(await check.innerText()).toContain('他個体の候補で一致する倍率');
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
