import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import type { Page } from 'playwright';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { closeServer, startStaticServer } from '../helpers/objid-snapshot.js';

interface Sample {
    url: string;
    damage: number;
    // 実測の最大値は、通常は真の上限の下限にしかならない。
    mode: 'ceiling' | 'observed';
}
interface Search {
    min: number;
    max: number;
    kind?: 'physical' | 'magical';
    element?: string;
    samples: Sample[];
}
type Range = { kind: string; element: string; min: number; max: number };

function validate(input: Search) {
    if (!Number.isInteger(input.min) || !Number.isInteger(input.max) ||
        input.min < 100 || input.max > 60000 || input.min > input.max) throw Error('倍率範囲が不正です');
    if (!Array.isArray(input.samples) || !input.samples.length) throw Error('実測条件がありません');
    if (input.kind !== undefined && !['physical', 'magical'].includes(input.kind)) throw Error('種類が不正です');
    for (const row of input.samples) {
        if (!Number.isSafeInteger(row.damage) || row.damage < 1 ||
            !['ceiling', 'observed'].includes(row.mode)) throw Error('ダメージまたは測定区分が不正です');
        const url = new URL(row.url);
        if (!url.pathname.endsWith('/calcx.html') || !url.search) throw Error('URL出力したセーブを指定してください');
    }
}

// 画面と同じchangeハンドラーに入力する。耐性や端数処理の式を別実装しない。
async function narrow(page: Page, search: Search, row: Sample, prior: Range[] | null) {
    const { min, max, kind, element } = search;
    return page.evaluate(async args => {
        const result: Range[] = [];
        let pairs = 0;
        for (const type of ['physical', 'magical']) {
            if (args.kind && args.kind !== type) continue;
            const prefix = type === 'physical' ? 'OBJID_ENEMY_SKILL_' : 'OBJID_ENEMY_MAGIC_SKILL_';
            const ratio = document.getElementById(prefix + 'RATIO') as HTMLInputElement;
            const select = document.getElementById(prefix + 'ELEMENT') as HTMLSelectElement;
            const cell = document.getElementById('OBJID_RECEIVED_DAMAGE_' + type.toUpperCase())!;
            for (const option of Array.from(select.options)) {
                const name = option.text;
                if (args.element && name !== args.element) continue;
                pairs++;
                select.value = option.value;
                const ranges = args.prior === null ? [{ min: args.min, max: args.max }] :
                    args.prior.filter(r => r.kind === type && r.element === name);
                for (const range of ranges) {
                    for (let value = range.min; value <= range.max; value++) {
                        ratio.value = String(value);
                        cell.textContent = '';
                        ratio.dispatchEvent(new Event('change'));
                        const text = cell.textContent.replace(/,/g, '').trim();
                        if (!/^\d+$/.test(text)) throw Error('通常の被ダメージ計算を利用できません');
                        const damage = Number(text);
                        if (args.mode === 'ceiling' ? damage === args.damage : damage >= args.damage) {
                            const last = result[result.length - 1];
                            if (last && last.kind === type && last.element === name && last.max === value - 1) {
                                last.max = value;
                            } else {
                                result.push({ kind: type, element: name, min: value, max: value });
                            }
                        }
                        if (value % 512 === 0) await new Promise(resolve => setTimeout(resolve, 0));
                    }
                }
            }
        }
        if (!pairs) throw Error('該当する属性がありません');
        return result;
    }, { min, max, kind, element, prior, mode: row.mode, damage: row.damage });
}

it('敵スキルの倍率候補を物理・魔法と属性別に実測条件で絞り込む', async () => {
    const file = process.env.RATORIO_MONSTER_PROBE;
    const input: Search | undefined = file ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
    if (input) validate(input);
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    const local = baseUrl + '/ro4/m/calcx.html';
    try {
        if (input) {
            let ranges: Range[] | null = null;
            for (const row of input.samples) {
                const page = await browser.newPage();
                // 外部サイトは開かず、計算機のセーブ部分だけを使う。
                const source = new URL(row.url);
                await gotoCalcx(page, local + source.search + source.hash);
                ranges = await narrow(page, input, row, ranges);
                await page.close();
            }
            const output = { sampleCount: input.samples.length,
                ceilingCount: input.samples.filter(s => s.mode === 'ceiling').length, ranges };
            writeFileSync(file + '.result.json', JSON.stringify(output, null, 2), { flag: 'wx' });
            console.log('被ダメージ候補の区間数', ranges?.length);
            return;
        }
        const page = await browser.newPage();
        await gotoCalcx(page, local);
        for (const kind of ['physical', 'magical'] as const) {
            const prefix = kind === 'physical' ? '#OBJID_ENEMY_SKILL_' : '#OBJID_ENEMY_MAGIC_SKILL_';
            await page.selectOption(prefix + 'ELEMENT', { label: '火属性' });
            const field = page.locator(prefix + 'RATIO');
            await field.fill('325');
            await field.dispatchEvent('change');
            const text = await page.locator('#OBJID_RECEIVED_DAMAGE_' + kind.toUpperCase()).innerText();
            const damage = Number(text.replace(/,/g, ''));
            expect(damage).toBeGreaterThan(0);
            const search = { min: 200, max: 450, kind, element: '火属性', samples: [] };
            const row: Sample = { url: '', damage, mode: 'ceiling' };
            const initial = await narrow(page, search, { ...row, mode: 'observed' }, null);
            const found = await narrow(page, search, row, initial);
            expect(found.some(r => r.min <= 325 && r.max >= 325)).toBe(true);
            expect(found).toEqual(await narrow(page, search, row, null));
            expect(await narrow(page, search, { ...row, damage: damage + 1 }, found)).toEqual([]);
        }
        expect(() => validate({ min: 99, max: 120, samples: [] })).toThrow('倍率範囲');
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, process.env.RATORIO_MONSTER_PROBE ? 600000 : 90000);
