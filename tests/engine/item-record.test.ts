import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { ItemObjNew } from '@engine/equip/item.dat.js';
import { 装備, 効果コード } from '@engine/equip/item-record.js';
import { compact, describe, expand, publish } from '../../util/dat/item-source.mjs';

it('装備とセット効果の全件で、値・型・効果順を保ったまま相互変換できる', () => {
    for (const row of ItemObjNew) {
        if (!row?.length) continue;
        expect(装備(describe(row))).toStrictEqual(row);
    }
    const source = readFileSync(resolve(__dirname, '../../engine/equip/item.dat.js'), 'utf8');
    const packed = publish(source);
    expect(packed).not.toContain('item-record.js');
    expect(compact(expand(packed))).toBe(packed);
}, 30000);

it('スロットの候補、スキル指定、超越、精錬条件の元の数値と型を再現する', () => {
    const record = 装備({
        ID: 1, 名前: 'テスト', 読み: 'テスト', 部位: '短剣', 攻撃力: 17, 武器Lv: 1,
        スロット: [3, 4], 重量: 40, 要求Lv: 0, 説明: '0',
        能力: [
            { 効果: 'スキルダメージ増加', スキル: 'インパクトクレーター', BaseLvごと: 10, 値: 1 },
            { 効果: 'MAXHP増加', 精錬値以上: 10, 超越段階以上: 1, 値: 15 },
        ],
    });
    expect(record).toStrictEqual([1, 1, 0, 17, 1, 43, 40, 0, 'テスト', 'テスト', '0',
        100000000006022, 1, 10000000010000015n, 15, 0]);
    expect(効果コード({ 効果: 'MAXHP増加', 発動条件: 'BaseLv99以下' })).toBe(3000000000000015);
    expect(効果コード({ 効果: 'MAXHP増加', 発動条件: 'ペットが極めて親しい以上' })).toBe(9000000000000015);
});

it('未知の名前、条件の桁あふれ、キーの重複、添字の不一致は黙って無視しない', () => {
    expect(() => 効果コード({ 効果: '存在しない効果' })).toThrow('未定義');
    expect(() => 効果コード({ 効果: 'MAXHP増加', 精錬値ごと: 10 })).toThrow('範囲外');
    expect(() => 効果コード({ 効果: 'スキルダメージ増加', スキル: '存在しない' })).toThrow('スキル');
    expect(() => compact('装備({"ID":1,"部位":"セット","ID":2})')).toThrow('重複');
    expect(() => compact('ItemObjNew[3] = 装備({"ID":4,"部位":"セット"});')).toThrow('添字');
    expect(() => 装備({ ID: 16384, 部位: 'セット' })).toThrow('範囲外');
});

it('コメントや説明文に含まれる記号・数字は変換しない', () => {
    const input = 'ItemObjNew[2] = [2,100,0,0,0,0,0,0,0,0,"123n, }) ] \\"引用\\"",0]; // 説明';
    expect(compact(expand(input))).toBe(input);
});
