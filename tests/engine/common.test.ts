import { describe, it, expect } from 'vitest';
import {
    GetConstDataKindText,
    GetParamText,
    GetRaceText,
    GetElementText,
    GetMonsterElementText,
    GetSizeText,
    GetStateText,
    GetFriendlityText,
} from '@engine/runtime/common.js';
import { CONST_DATA_KIND_ITEM } from '@engine/const/EnumConstDataKind.js';

describe('common.js', () => {

    describe('コアロジック確認', () => {
        it('GetConstDataKindText(1) が "アイテム"', () => {
            expect(GetConstDataKindText(CONST_DATA_KIND_ITEM)).toBe('アイテム');
        });
        it('GetParamText(0) が "STR"', () => {
            expect(GetParamText(0)).toBe('STR');
        });
        it('GetRaceText(0) が "無形"', () => {
            expect(GetRaceText(0)).toBe('無形');
        });
        it('GetElementText(0) が "無"', () => {
            expect(GetElementText(0)).toBe('無');
        });
        it('GetMonsterElementText(11) が "水1"', () => {
            expect(GetMonsterElementText(11)).toBe('水1');
        });
        it('GetSizeText(0) が "小型"', () => {
            expect(GetSizeText(0)).toBe('小型');
        });
        it('GetStateText(0) が "毒"', () => {
            expect(GetStateText(0)).toBe('毒');
        });
        it('GetFriendlityText(0) が "未設定(親しい扱い)"', () => {
            expect(GetFriendlityText(0)).toBe('未設定(親しい扱い)');
        });
        it('不明な値は "エラー" を返す', () => {
            expect(GetParamText(999)).toBe('エラー');
            expect(GetRaceText(999)).toBe('エラー');
        });
    });
});
