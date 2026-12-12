import { describe, it, expect, vi } from 'vitest';
import { CConfBase, CTargetData } from '@engine/ui/CConfBase.js';

describe('CConfBase.js', () => {
    describe('インスタンス生成', () => {
        const inst = new CConfBase([]);

        describe('GetHeaderIdString の動作確認', () => {
            it('インスタンス番号を含む文字列を返す', () => {
                expect(inst.GetHeaderIdString(3)).toBe('OBJID_CONTROL_CONF_3_HEADER');
            });
        });

        describe('GetSwitchIdString の動作確認', () => {
            it('インスタンス番号を含む文字列を返す', () => {
                expect(inst.GetSwitchIdString(0)).toBe('OBJID_CONTROL_CONF_0_SWITCH');
            });
        });
    });

    // 3f-3: インライン文字列ハンドラ → addEventListener 化に伴い、
    // window 登録のリグレッションテストをリスナー配線の behavior テストに置換
    describe('スイッチの click 配線 (3f-3)', () => {
        it('BuildUpSelectArea が生成したスイッチの click で OnClickSwitchHandler が呼ばれる', () => {
            const inst = new CConfBase([]);
            (CConfBase as any).targetArray ??= [];
            const spy = vi.spyOn(CConfBase as any, 'OnClickSwitchHandler').mockImplementation(() => {});
            const root = document.createElement('div');
            document.body.appendChild(root);
            inst.BuildUpSelectArea(root, false);
            const sw = document.getElementById(
                inst.GetSwitchIdString((inst as any).instanceNo)) as HTMLElement;
            expect(sw).not.toBeNull();
            sw.click();
            expect(spy).toHaveBeenCalledWith((inst as any).instanceNo);
            spy.mockRestore();
            document.body.innerHTML = '';
        });
    });

});
