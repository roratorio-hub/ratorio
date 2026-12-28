/**
 * util/dat の ID 検査ツールが、dat の行を読み飛ばしていないことを確かめる。
 *
 * ツールはソースを文字列として読むため、書き方によっては行を黙って飛ばし、
 * 検査していないのに「問題なし」になる。実際にモジュールを読み込んだ表と突き合わせる。
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseDat, parseLearnedSkillSlots, compareLearnedSkillSlots } from '../../util/dat/parse-dat.mjs';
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

    it('全職の保存位置が実際に読み込んだ習得スキルIDと一致する（#1043）', () => {
        const skills = parseDat(readFileSync(resolve(ENGINE, 'skill/skill.dat.js'), 'utf8')).consts;
        const parsed = parseLearnedSkillSlots(readFileSync(resolve(ENGINE, 'data/mig.job.dat.js'), 'utf8'), skills);
        const jobs = g_constDataManager.jobDataManager.sourceArray;
        expect(parsed.size).toBe(jobs.length);
        for (const job of jobs) {
            expect(parsed.get(job[0]), '職業ID ' + job[0]).toEqual(job[9]);
        }
    });

    it('習得枠の末尾追加と同じIDの定数化は許可し、途中挿入・削除・入替・上限超過を検出する', () => {
        const table = (ids: string) => parseLearnedSkillSlots(
            'g_constDataManager.jobDataManager.sourceArray = [[48, [["職,名"]], 1, 2, 3, [], [], f(1,2), [], [' + ids + ']]];',
            new Map([['SKILL_ID_A', '487']]),
        );
        const base = table('1, 487, 901');
        const compare = (ids: string) => compareLearnedSkillSlots(base, table(ids));
        expect(compare('1, /* 旧枠 */ SKILL_ID_A, 901, 1033,')).toEqual([]);
        expect(compare('1, 1033, 487, 901')).toEqual(['職業ID 48 習得枠 1: 487 → 1033']);
        expect(compare('1, 487')).toHaveLength(1);
        expect(compare('487, 1, 901')).toHaveLength(1);
        expect(compare('1,487,901' + ',1'.repeat(198))).toHaveLength(1);
        expect(() => table('1, UNKNOWN, 901')).toThrow('UNKNOWN');
    });

    it('ID を持つ主な表が、突き合わせの対象になっている', () => {
        expect(checked).toEqual(expect.arrayContaining([
            'CardObjNew', 'ItemObjNew', 'w_SE', 'SkillObjNew', 'MonsterObjNew', 'ITEM_SP_TIME_OBJ',
            'g_constDataManager.enchListDataManager.sourceArray',
            'g_constDataManager.jobDataManager.sourceArray',
        ]));
    });
});
