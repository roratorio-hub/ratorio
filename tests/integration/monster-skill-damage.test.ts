import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('敵スキルを必要時のみ取得し、同じ敵の再計算では入力を保持し、敵を替えたら切り替える', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const errors: string[] = [];
        let loads = 0;
        page.on('pageerror', e => errors.push(e.message));
        page.on('request', r => { if (r.url().endsWith('/monster-skill.dat.js')) loads++; });
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');

        const panel = page.locator('#OBJID_MONSTER_SKILL_DAMAGE');
        const field = (name: string) => panel.locator('#OBJID_MOB_SKILL_' + name);
        const result = field('RESULT').locator('strong');
        const calculate = async () => {
            await page.click('#OBJID_BUTTON_CALC');
            await waitForCalcxIdle(page);
        };
        const select = async (id: number) => {
            await page.selectOption('select.OBJID_MONSTER_MAP_MONSTER', String(id), { force: true });
            await waitForCalcxIdle(page);
            await calculate();
        };

        await select(471);
        expect(loads).toBe(0);
        await panel.locator('summary').click();
        expect(await field('NAME').inputValue()).toBe('クリティカルスラッシュ');
        expect(await result.innerText()).toBe('5,139');
        await field('LEX').check();
        await calculate();
        expect(await result.innerText()).toBe('10,278');

        // 新しい試算は従来の設定の保存先や、通常の被ダメージ欄を変更しない。
        for (const [mode, prefix, id] of [
            ['physical', 'SKILL', 'PHYSICAL'], ['magical', 'MAGIC_SKILL', 'MAGICAL'],
        ]) {
            const oldRate = page.locator('#OBJID_ENEMY_' + prefix + '_RATIO');
            await oldRate.fill('275');
            await oldRate.dispatchEvent('change');
            const oldResult = page.locator('#OBJID_RECEIVED_DAMAGE_' + id);
            const max = Number((await oldResult.innerText()).replace(/,/g, ''));
            const saved = await page.evaluate(() => localStorage.RRTRDC);
            await field('MODE').selectOption(mode);
            expect(await field('RATE').inputValue()).toBe('');
            await field('RATE').fill('275');
            expect((await result.innerText()).endsWith(max.toLocaleString('ja-JP'))).toBe(true);
            await field('HITS').fill('3');
            expect((await result.innerText()).endsWith((3 * max).toLocaleString('ja-JP'))).toBe(true);
            await field('ELEMENT').selectOption('3');
            await field('RATE').fill('99');
            expect(await result.count()).toBe(0);
            expect(await page.evaluate(() => localStorage.RRTRDC)).toBe(saved);
            expect(Number((await oldResult.innerText()).replace(/,/g, ''))).toBe(max);
        }

        await select(1340);
        await field('NAME').selectOption('グラウンドアタック');
        expect(await field('RATE').locator('option').allTextContents()).toEqual(['1,000%（推定Lv10）', '1,100%（推定Lv11）']);
        const low = await result.innerText();
        await field('RATE').selectOption('1100');
        const high = await result.innerText();
        expect(high).not.toBe(low);
        await page.selectOption('#OBJID_BODY', '283', { force: true }); // アドベンチャースーツ
        await waitForCalcxIdle(page);
        await calculate();
        expect(await field('RATE').inputValue()).toBe('1100');
        expect(await result.innerText()).not.toBe(high);
        await field('NAME').selectOption('アシッドブレス');
        expect(await field('MODE').inputValue()).toBe('model');
        expect(await field('RATE').inputValue()).toBe('');
        expect(await panel.innerText()).toContain('実測と2の差');
        expect(await result.count()).toBe(0);
        await field('RATE').fill('1000');
        expect(await result.count()).toBe(1);

        await select(1598);
        await field('NAME').selectOption('ファイアーブレス');
        expect(await field('RATE').inputValue()).toBe('');
        await field('LEVEL').selectOption('6');
        const measured = (await result.innerText()).replace(/,/g, '').match(/\d+/g)!;
        expect(measured).toHaveLength(2);
        await field('RATE').fill('');
        await panel.locator('.mob-skill-check summary').click();
        await field('MIN').fill(measured[0]);
        await field('MAX').fill(measured[1]);
        const check = panel.locator('.mob-skill-check-result');
        expect(await check.innerText()).toContain('仮Lv6が該当');
        expect(await field('RATE').inputValue()).toBe('');
        await check.getByRole('button', { name: 'Lv6で試算' }).click();
        expect(await field('LEVEL').inputValue()).toBe('6');
        expect(await field('RATE').inputValue()).toBe('600');

        await select(1686);
        await field('NAME').selectOption('ソウルブレイカー');
        expect(await field('RATE').inputValue()).toBe('');
        expect(await field('HITS').inputValue()).toBe('1');
        const single = await result.innerText();
        await field('HITS').fill('3');
        const triple = await result.innerText();
        expect(triple).not.toBe(single);
        expect(await field('RESULT').innerText()).toContain('× 3 Hit');
        await field('RATE').fill('500');
        expect(await result.innerText()).not.toBe(triple);
        await field('RATE').fill('');
        expect(await result.innerText()).toBe(triple);

        await select(1258);
        expect(await field('RESULT').innerText()).toContain('× 5 Hit');
        await select(2412);
        await field('NAME').selectOption('キリングオーラ');
        expect(await result.innerText()).toBe('400,000');
        await field('NAME').selectOption('Mリフレクトダメージ');
        expect(await panel.innerText()).toContain('現在の近接物理攻撃');
        expect(await result.innerText()).toBe('0');
        await field('DEALT').fill('12349');
        expect(await result.innerText()).toBe('1,234');

        // 試練のイフリートは実測候補から開始。手動Lvは倍率の適用方法も指定する。
        await select(1598);
        await field('NAME').selectOption('アースクエイク');
        expect(await field('LEVEL').inputValue()).toBe('measured');
        expect(await result.innerText()).toBe('273,750 ～ 469,875');
        await field('TARGETS').fill('2');
        expect(await result.innerText()).toBe('136,875 ～ 234,936');
        const eqList = panel.locator('.mob-skill-summary');
        await eqList.locator(':scope > summary').click();
        expect(await field('SUMMARY_TARGETS').inputValue()).toBe('2');
        await field('SUMMARY_TARGETS').fill('3');
        expect(await field('TARGETS').inputValue()).toBe('3');
        expect(await result.innerText()).toBe('91,248 ～ 156,624');
        const eqLine = eqList.locator(':scope > table tr').filter({ hasText: 'アースクエイク' });
        expect(await eqLine.locator('td').nth(1).innerText()).toBe(await result.innerText());
        expect(await eqList.innerText()).toContain('ホムンクルス・精霊');
        await field('TARGETS').fill('0');
        expect(await result.count()).toBe(0);
        await field('TARGETS').fill('1');
        await field('LEVEL').selectOption('1');
        expect(await result.count()).toBe(0);
        await field('DIVISOR').selectOption('1');
        expect(await result.innerText()).toBe('273,750 ～ 402,750');
        await field('LEVEL').selectOption('5');
        await field('DIVISOR').selectOption('3');
        expect(await result.innerText()).toBe('273,750 ～ 402,750');

        const change = async (selector: string, value: string) => {
            await page.selectOption(selector, value, { force: true });
            await waitForCalcxIdle(page);
            await calculate();
        };
        // 念鎧とECだけで軽減。防御や一般の耐性を上げても動かない。
        await page.check('#OBJID_CONTROL_CONF_9_SWITCH', { force: true });
        await waitForCalcxIdle(page);
        await change('#OBJID_CONTROL_CONF_9_ID_11', '100');
        await change('#OBJID_CONTROL_CONF_9_ID_12', '100');
        expect(await result.innerText()).toBe('273,750 ～ 402,750');
        await change('#OBJID_BODY_CARD_1', '136');
        expect(await result.innerText()).toBe('68,436 ～ 100,686');
        await page.check('#OBJID_CHECK_A7_SKILLSW');
        await waitForCalcxIdle(page);
        await change('[name="A7_Skill50"]', '5');
        expect(await result.innerText()).toBe('47,904 ～ 70,479');
        if (await page.locator('[name="A7_Skill53"]').count()) await change('[name="A7_Skill53"]', '2'); // ストーンスキン
        expect(await result.innerText()).toBe('47,904 ～ 70,479');
        await select(2412);
        await field('NAME').selectOption('キリングオーラ');
        expect(await result.innerText()).toBe('70,000');
        expect(await panel.locator('.mob-skill-applied').innerText()).toBe('念鎧 × 25% ・ EC 30%');
        if (await page.locator('[name="A7_Skill53"]').count()) await change('[name="A7_Skill53"]', '0');
        expect(await result.innerText()).toBe('70,000');
        await change('[name="A7_Skill50"]', '0');
        expect(await result.innerText()).toBe('100,000');
        await select(2479); // チャレンジ個体にはインフェルノの40万を適用しない
        await field('NAME').selectOption('キリングオーラ');
        expect(await field('FIXED').inputValue()).toBe('');
        expect(await result.count()).toBe(0);
        await panel.getByRole('button', { name: '緩和前の固定値 1,000,000 で試す' }).click();
        expect(await result.innerText()).toBe('250,000');
        await field('FIXED').fill('120000');
        expect(await result.innerText()).toBe('30,000');
        await change('#OBJID_BODY_CARD_1', '0');
        expect(await result.innerText()).toBe('120,000');
        await select(1598);
        await field('NAME').selectOption('アースクエイク');
        await field('LEVEL').selectOption('1');
        await field('DIVISOR').selectOption('1');
        await change('#OBJID_SHIELD', '306'); // ガード
        await change('#OBJID_SHIELD_CARD_1', '126'); // 黄金蟲
        expect(await result.innerText()).toBe('0');
        await change('#OBJID_SHIELD_CARD_1', '0');

        await select(1340);
        await field('NAME').selectOption('グラウンドアタック');
        const withRes = await result.innerText();
        expect(await panel.innerText()).toContain('RES 100');
        await change('#OBJID_CONTROL_CONF_9_ID_11', '0');
        expect(await result.innerText()).not.toBe(withRes);
        await select(1037);
        await field('NAME').selectOption('Mジャックフロスト');
        const withMres = await result.innerText();
        expect(await panel.innerText()).toContain('MRES 100');
        await change('#OBJID_CONTROL_CONF_9_ID_12', '0');
        expect(await result.innerText()).not.toBe(withMres);
        await field('MODE').selectOption('physical');
        await field('RATE').fill('200');
        const applied = await result.innerText();
        // 遠距離耐性なし・ディフェンダーLv0で射程だけを変えても5%軽減されない。
        for (const range of ['melee', 'ranged']) {
            await field('RANGE').selectOption(range);
            expect(await result.innerText()).toBe(applied);
        }
        await panel.locator('.mob-skill-ignore summary').click();
        await field('IGNOREHARD').check();
        expect(await result.innerText()).not.toBe(applied);
        await field('IGNOREHARD').uncheck();
        expect(await result.innerText()).toBe(applied);

        await select(593);
        expect(await field('NAME').inputValue()).toBe('テレポート');
        expect(await panel.innerText()).toContain('全候補に共通');
        expect(await result.count()).toBe(0);
        await select(2);
        await panel.locator('.mob-skill-title').waitFor();
        expect(await panel.innerText()).toContain('記載がありません');
        expect(await field('NAME').count()).toBe(0);

        await select(1652);
        await field('NAME').selectOption('クリティカルスラッシュ');
        expect(await result.innerText()).toBe('33,670');
        await page.selectOption('#OBJID_BODY_CARD_1', '136', { force: true }); // ゴーストリング
        await waitForCalcxIdle(page);
        await calculate();
        expect(await result.innerText()).toBe('8,417 ～ 8,418');
        expect(await panel.innerText()).toContain('念鎧 × 25%');
        await page.selectOption('#OBJID_BODY_CARD_1', '0', { force: true });
        await waitForCalcxIdle(page);
        await calculate();
        expect(await result.innerText()).toBe('33,670');
        expect(await panel.innerText()).toContain('念鎧なし');
        await page.check('#OBJID_INPUT_MOB_CONF_BUF_SWITCH');
        await page.check('#OBJID_INPUT_MOB_CONF_BUF_4'); // ラッシュアタック
        await waitForCalcxIdle(page);
        await calculate();
        expect(await result.innerText()).toBe('101,010');
        await change('#OBJID_HEAD_TOP', '2636'); // マッドハッター
        expect(await result.innerText()).toBe('80,808');
        await change('#OBJID_HEAD_TOP_REFINE', '7');
        expect(await result.innerText()).toBe('0');
        expect(await panel.innerText()).toContain('専用耐性 100%');
        expect(loads).toBe(1);
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
