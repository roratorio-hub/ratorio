import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('反射の攻撃種別、精錬耐性と上限を検算し、固定ダメージ・コーマと区別する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const errors: string[] = [];
        page.on('pageerror', e => errors.push(e.message));
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const panel = page.locator('#OBJID_MONSTER_SKILL_DAMAGE');
        const field = (name: string) => panel.locator('#OBJID_MOB_SKILL_' + name);
        const result = field('RESULT').locator('strong');
        const set = async (selector: string, value: string) => {
            await page.selectOption(selector, value, { force: true });
            await waitForCalcxIdle(page);
        };
        const calc = async () => {
            await page.click('#OBJID_BUTTON_CALC');
            await waitForCalcxIdle(page);
        };
        const select = async (id: string) => {
            await set('select.OBJID_MONSTER_MAP_MONSTER', id);
            await calc();
        };

        await select('543');
        await panel.locator(':scope > summary').click();
        await field('NAME').selectOption('マジックミラー');
        expect(await result.count()).toBe(0);
        expect(await field('RESULT').innerText()).toContain('魔法ではありません');
        await field('DEALT').fill('500000');
        expect(await result.innerText()).toBe('213,836');
        await select('45');
        await field('NAME').selectOption('リフレクトシールド');
        await field('DEALT').fill('10000');
        expect(await field('LEVEL').inputValue()).toBe('40');
        expect(await result.innerText()).toBe('4,000');
        await field('RATE').fill('25');
        expect(await field('LEVEL').inputValue()).toBe('');
        expect(await result.innerText()).toBe('2,500');
        await panel.getByRole('button', { name: '報告のLvに戻す' }).click();
        expect(await result.innerText()).toBe('4,000');
        await select('553'); // ボイタタはLv3とLv10の報告が食い違う
        await field('NAME').selectOption('リフレクトシールド');
        await field('DEALT').fill('10000');
        expect(await result.count()).toBe(0);
        await field('LEVEL').selectOption('19');
        expect(await result.innerText()).toBe('1,900');
        await select('768');
        await field('NAME').selectOption('プレッシャー');
        expect(await result.innerText()).toBe('800');

        await select('1713');
        await field('NAME').selectOption('ダークブレッシング');
        await field('HP').fill('17');
        expect(await result.innerText()).toBe('16');
        expect(await field('RESULT').innerText()).toContain('被弾後のHP 1');
        await field('HP').fill('1');
        expect(await result.innerText()).toBe('0');
        await field('NAME').selectOption('プレッシャー');
        expect(await result.innerText()).toBe('800 ～ 2,000');
        expect(await field('LEVEL').inputValue()).toBe('');
        await field('RESULT').getByRole('button', { name: /Lv4/ }).click();
        expect(await result.innerText()).toBe('1,700');
        await select('1298');
        await field('NAME').selectOption('リフレクトシールド');
        await field('DEALT').fill('10000');
        expect(await field('RESULT').locator('tbody tr').count()).toBe(10);
        await field('RESULT').getByRole('button', { name: /Lv5（反射 25%/ }).click();
        expect(await field('LEVEL').inputValue()).toBe('25');
        expect(await result.innerText()).toBe('2,500');
        await select('2152');
        await field('NAME').selectOption('Mリフレクトダメージ');
        await field('DEALT').fill('10000');
        expect(await field('RATE').inputValue()).toBe('');
        expect(await result.innerText()).toBe('1,000 ～ 10,000');
        await field('RESULT').getByRole('button', { name: '反射 10%', exact: true }).click();
        expect(await result.innerText()).toBe('1,000');
        await field('RATE').fill('40');
        expect(await result.innerText()).toBe('4,000');
        await select('103');
        await field('NAME').selectOption('石投げ');
        expect(await result.innerText()).toBe('50');
        await field('FIXED').fill('30');
        expect(await result.innerText()).toBe('30');
        await panel.getByRole('button', { name: '同名スキルの50で比較' }).click();
        expect(await result.innerText()).toBe('50');

        await select('2154');
        await field('NAME').selectOption('石投げ');
        expect(await panel.innerText()).toContain('共通固定値の仮定');
        expect(await result.innerText()).toBe('50');
        await field('FIXED').fill('65');
        expect(await result.innerText()).toBe('65');
        await panel.getByRole('button', { name: '初期条件に戻す' }).click();
        expect(await result.innerText()).toBe('50');

        await set('#OBJID_SELECT_JOB', '57');
        await page.fill('#OBJID_SELECT_BASE_LEVEL', '185');
        await page.locator('#OBJID_SELECT_BASE_LEVEL').blur();
        await waitForCalcxIdle(page);
        await set('#OBJID_ARMS_TYPE_RIGHT', '12');
        await set('#OBJID_ARMS_RIGHT', '4313');
        await set('#OBJID_ARMS_RIGHT_REFINE', '4');
        await set('#OBJID_TD_ATTACK_METHOD_ROOT select >> nth=0', '51');
        await select('544');
        await field('NAME').selectOption('マジックミラー');
        expect(await panel.innerText()).toContain('現在の魔法攻撃');
        expect(await panel.innerText()).toContain('反射耐性 40%');
        const initial = await result.innerText();
        await field('DEALT').fill('19324');
        expect(await result.innerText()).toBe('11,595');
        await field('DEALT').fill('');
        expect(await result.innerText()).toBe(initial);
        await field('DEALT').fill('19324');
        await set('#OBJID_ARMS_RIGHT_REFINE', '10');
        await calc();
        expect(await field('DEALT').inputValue()).toBe('19324');
        expect(await result.innerText()).toBe('0');
        // 強化欄でONにした場合は「発動中」。既存欄の与ダメージを二重に半減しない。
        await page.check('#OBJID_INPUT_MOB_CONF_BUF_SWITCH');
        await page.check('#OBJID_INPUT_MOB_CONF_BUF_13');
        await calc();
        expect(await field('NAME').inputValue()).toBe('マックスペイン');
        expect(await field('STAGE').inputValue()).toBe('active');
        expect(await field('STAGE').isDisabled()).toBe(true);
        expect(await panel.innerText()).toContain('この個体が使用するかは未確認');
        const average = await page.locator('#OBJID_RECEIVED_DAMAGE_PHYSICAL').innerText();
        expect(Number(average.replace(/,/g, ''))).toBeGreaterThan(0);
        expect(await field('RESULT').innerText()).toContain('平均与ダメージからの反射 ' + average);
        expect(await panel.innerText()).toContain('現在の攻撃 ' + await result.innerText() + '（半減済み）');
        // 反射耐性100%でもマックスペインには無効。発動前を手入力したときだけ半減する。
        await field('DEALT').fill('100000');
        expect(await result.innerText()).toBe('50,000');
        await field('STAGE').selectOption('active');
        expect(await result.innerText()).toBe('100,000');
        await panel.locator('.mob-skill-elements summary').click();
        await field('ARMOR').selectOption('8');
        expect(await result.innerText()).toBe('25,000');
        await field('STAGE').selectOption('before');
        expect(await result.innerText()).toBe('12,500');
        await panel.getByRole('button', { name: '現在の攻撃に戻す' }).click();
        expect(await field('STAGE').inputValue()).toBe('active');
        expect(await field('DEALT').inputValue()).toBe('');
        await page.uncheck('#OBJID_INPUT_MOB_CONF_BUF_13');
        await calc();
        expect(await field('NAME').locator('option[value="マックスペイン"]').count()).toBe(0);
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
