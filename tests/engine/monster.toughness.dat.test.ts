import { vi, describe, it, expect } from 'vitest';
import { MonsterToughness } from '@engine/monster/monster.toughness.dat.js';

vi.mock('@engine/monster/monster.dat.js', () => {
    const arr: any[] = [];
    arr[1] = [1, 'テストモンスター'];
    return { MonsterObjNew: arr };
});

describe('monster.toughness.dat.js', () => {
    describe('getToughnessCode の動作', () => {
        it('ToughnessList にある名前のコードを返す', () => {
            const name = MonsterToughness.ToughnessList.keys().next().value;
            const expected = MonsterToughness.ToughnessList.get(name);
            expect(MonsterToughness.getToughnessCode(name)).toBe(expected);
        });

        it('存在しない名前には DAMPING_NONE を返す', () => {
            expect(MonsterToughness.getToughnessCode('存在しないモンスター')).toBe(MonsterToughness.DAMPING_NONE);
        });
    });

    describe('getMobName の動作', () => {
        it('定義済みIDのモンスター名を返す', () => {
            expect(MonsterToughness.getMobName(1)).toBe('テストモンスター');
        });

        it('未定義IDは空文字列を返す', () => {
            expect(MonsterToughness.getMobName(9999)).toBe('');
        });
    });

    describe('getNotification の動作', () => {
        it('存在しないコードは空文字列を返す', () => {
            expect(MonsterToughness.getNotification(999)).toBe('');
        });
    });
});
