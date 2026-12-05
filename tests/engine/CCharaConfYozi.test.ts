import { describe, it, expect } from 'vitest';
import { CCharaConfYozi } from '@engine/chara/CCharaConfYozi.js';

describe('CCharaConfYozi.js', () => {
    describe('CCharaConfYozi インスタンス生成', () => {
        const inst = new CCharaConfYozi(new Array(30).fill(0));

        describe('GetHeaderIdString の動作確認', () => {
            it('インスタンス番号を含む文字列を返す', () => {
                expect(inst.GetHeaderIdString(6)).toBe('OBJID_CONTROL_CONF_6_HEADER');
            });
        });
    });
});
