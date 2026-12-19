/**
 * util/dat の ID 検査ツールが、dat の行を読み飛ばしていないことを確かめる。
 *
 * ツールはソースを文字列として読むため、書き方によっては行を黙って飛ばし、
 * 検査していないのに「問題なし」になる。実際にモジュールを読み込んだ表と突き合わせる。
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseDat } from '../../util/dat/parse-dat.mjs';
import { g_constDataManager } from '@engine/runtime/global.js';

const ENGINE = resolve(__dirname, '../../engine');
const modules = import.meta.glob<Record<string, unknown>>('../../engine/**/*.dat.js', { eager: true });

/** 本体を1行で書く逆引き表。行が ID を持たないので検査の対象外。 */
const NOT_ID_ROWS = new Set(['g_constDataManager.enchListDataManager.reverseResolveArrayItemId']);

/** 表の名前（ソース上の書き方）から、読み込んだ表を引く。 */
function loadedTable(exports: Record<string, unknown>, name: string): unknown {
    if (name.startsWith('g_constDataManager.')) {
        return name.split('.').slice(1).reduce<any>((obj, key) => obj?.[key], g_constDataManager);
    }
    return exports[name];
}

/** 添字 → 行の先頭の値（整数の行だけ）。 */
function rowIds(table: object): [number, number][] {
    return Object.entries(table)
        .filter(([key, row]) => /^\d+$/.test(key) && Array.isArray(row) && Number.isInteger(row[0]))
        .map(([key, row]) => [Number(key), (row as number[])[0]]);
}

describe('dat の ID 検査の読み取り', () => {
    const checked: string[] = [];

    it.each(Object.keys(modules))('%s: 読み取った行が、読み込んだ表と一致する', (path) => {
        const file = path.replace('../../engine/', '');
        const parsed = parseDat(readFileSync(resolve(ENGINE, file), 'utf8'));
        expect(parsed.unread).toEqual([]);

        for (const [name, table] of parsed.tables) {
            const loaded = loadedTable(modules[path], name);
            if (!loaded || NOT_ID_ROWS.has(name)) continue;
            // 同じ添字への代入は、後の行が残る
            const read = new Map(table.keys.map((key: number, i: number) => [key, table.ids[i]]));
            expect([...read].sort((a, b) => a[0] - b[0]), `${file}: ${name}`).toEqual(rowIds(loaded));
            checked.push(name);
        }
    });

    it('ID を持つ主な表が、突き合わせの対象になっている', () => {
        expect(checked).toEqual(expect.arrayContaining([
            'CardObjNew', 'ItemObjNew', 'w_SE', 'SkillObjNew', 'MonsterObjNew', 'ITEM_SP_TIME_OBJ',
            'g_constDataManager.enchListDataManager.sourceArray',
            'g_constDataManager.jobDataManager.sourceArray',
        ]));
    });
});
