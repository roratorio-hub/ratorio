import { vi, describe, it, expect, beforeAll } from 'vitest';
import { CCustomSelectMapCategory } from '@engine/monster/CCustomSelectMapCategory.js';

const mockCategoryRefs = vi.hoisted(() => ({ categoryArr: [] as any[] }));

vi.mock('@engine/monster/monstermap.dat.js', async (importActual) => {
    const actual = await importActual<any>();
    return { ...actual, get g_MonsterMapCategoryDataArray() { return mockCategoryRefs.categoryArr; } };
});

beforeAll(() => {
    (globalThis as any).TranslateAlias = () => '';
});

describe('CCustomSelectMapCategory.js', () => {
    describe('インスタンスメソッド確認', () => {
        let obj: any;
        beforeAll(() => {
            obj = new CCustomSelectMapCategory('TEST_CATEGORY');
        });

        it('Initialize 後に instanceIdName が設定されている', () => {
            expect(obj.instanceIdName).toBe('TEST_CATEGORY');
        });
        it('RebuildSelectDataSubGetDataArray は g_MonsterMapCategoryDataArray を複製して返す', () => {
            const prevSortId = obj.selectedSortId;
            obj.selectedSortId = -1; // ソートをスキップ（SortByNameがmonstermap.h.jsに依存するため）
            mockCategoryRefs.categoryArr = [{ id: 1 }, { id: 2 }];
            const result = obj.RebuildSelectDataSubGetDataArray();
            expect(Array.isArray(result)).toBe(true);
            expect(result).toHaveLength(2);
            mockCategoryRefs.categoryArr = [];
            obj.selectedSortId = prevSortId;
        });
        it('RebuildSelectDataSubDataFilter はデフォルトで true を返す', () => {
            expect(obj.RebuildSelectDataSubDataFilter({})).toBe(true);
        });
    });
});
