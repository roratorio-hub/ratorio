import { describe, it, expect, vi, beforeAll } from 'vitest';

let bridge: typeof import('@engine/equip/CShadowEquipControllerDataBridge.js');

beforeAll(async () => {
    const mockRoot = {
        querySelectorAll: vi.fn().mockReturnValue([]),
        querySelector: vi.fn().mockReturnValue(null),
    };
    vi.spyOn(document, 'getElementById').mockImplementation((id) =>
        id === 'OBJID_SHADOW_EQUIPS_MIG' ? (mockRoot as any) : null
    );
    await import('@engine/equip/CShadowEquipController.js');
    bridge = await import('@engine/equip/CShadowEquipControllerDataBridge.js');
});

describe('CShadowEquipController.js', () => {
    // 旧 window.g_shadowEquipController 互換テストを置換（48b20b91 で window 登録は除去）。
    // モジュール評価時に registerShadowEquipController 経由で DataBridge へ実体が
    // 配線されることを検証する（saveimage.js / equip.js / hmrndopt.js の参照経路）。
    describe('DataBridge への登録（window 除去後の配線）', () => {
        it('ロード後 isShadowEquipAvailable が true を返す', () => {
            expect(bridge.isShadowEquipAvailable()).toBe(true);
        });
    });
});
