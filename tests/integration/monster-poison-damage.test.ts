import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx, waitForCalcxIdle } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

it('毒耐性だけでは毒沼を防げない。Mクラウドキルは毒耐性で軽減する', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const change = async (selector: string, value: string) => {
            await page.selectOption(selector, value, { force: true });
            await waitForCalcxIdle(page);
            await page.click('#OBJID_BUTTON_CALC');
            await waitForCalcxIdle(page);
        };
        const monster = 'select.OBJID_MONSTER_MAP_MONSTER';
        const panel = page.locator('#OBJID_MONSTER_SKILL_DAMAGE');
        const skill = panel.locator('#OBJID_MOB_SKILL_NAME');
        const rate = panel.locator('#OBJID_MOB_SKILL_RATE');
        const result = panel.locator('#OBJID_MOB_SKILL_RESULT strong');
        const armor = '#OBJID_BODY_CARD_1';
        await change(monster, '1078'); // マッターキメラ。両方を所持し使用倍率は不明。
        await change('#OBJID_BODY', '283'); // アドベンチャースーツ
        await change('#OBJID_SHOULDER', '312'); // フード
        await change(armor, '133'); // アルギオペ
        await panel.locator('summary').click();
        await skill.selectOption('ベナムフォグ');
        expect(await result.innerText()).toBe('0');
        expect(await rate.count()).toBe(0);
        expect(await panel.innerText()).toContain('毒鎧で毒沼を100%無効化');

        await change(armor, '0');
        expect(await rate.inputValue()).toBe('');
        expect(await result.innerText()).toContain('743 ～');
        expect(await panel.locator('.mob-skill-element-cases tbody button').allTextContents()).toEqual(['200%', '500%']);
        await rate.fill('200');
        const fog = await result.innerText();
        expect(fog).toBe('743');
        await skill.selectOption('Mクラウドキル');
        expect(await panel.locator('.mob-skill-element-cases tbody button').count()).toBe(7);
        const cloud = await result.innerText();
        await change(armor, '133');
        expect(await result.innerText()).toBe('0');
        await change(armor, '0');
        expect(await result.innerText()).toBe(cloud);
        await panel.locator('#OBJID_MOB_SKILL_MODE').selectOption('customCloud');
        expect(await rate.inputValue()).toBe('');
        await rate.fill('200');
        expect(await result.innerText()).toBe('4,203 ～ 4,509');
        await change('#OBJID_SHOULDER_CARD_1', '87'); // ミスト。毒属性耐性30%
        expect(await result.innerText()).toBe('2,942 ～ 3,156');
        expect(await panel.innerText()).toContain('毒属性耐性 30%');
        await skill.selectOption('ベナムフォグ');
        expect(await result.innerText()).toBe(fog);
        await change(armor, '75'); // イビルドルイド
        expect(await result.innerText()).toBe('0');
        expect(await rate.count()).toBe(0);
        expect(await panel.innerText()).toContain('不死鎧で毒沼を100%無効化');
        await change(armor, '0');
        expect(await result.innerText()).toBe(fog);
        await change(armor, '133');
        expect(await result.innerText()).toBe('0');
        await change(monster, '880'); // 実測倍率のあるグレイヴアクラウス
        await skill.selectOption('ベナムフォグ');
        expect(await result.innerText()).toBe('0');
        await change(armor, '75');
        expect(await result.innerText()).toBe('0');
        expect(await panel.innerText()).toContain('不死鎧で毒沼を100%無効化');
        await change(armor, '0');
        expect(await rate.inputValue()).toBe('200');
        expect(await result.innerText()).not.toBe('0');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 90000);
