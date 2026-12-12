import { vi, describe, it, expect } from 'vitest';

vi.hoisted(() => {
    // Phase 3b で hmjob.js が CAttackMethodAreaComponentManager を import するようになり
    // 連鎖的に CShadowEquipController.initializeHTML() が呼ばれる
    const mockEl = {
        querySelectorAll: () => [],
        querySelector: () => null,
        appendChild: () => {},
        setAttribute: () => {},
        removeAttribute: () => {},
        getAttribute: () => null,
        addEventListener: () => {},
        style: {},
        value: 0,
    };
    (document as any).getElementById = () => mockEl;
});
import { StoreBasicStatusBonusAll, GetBasicStatusBonus } from '@engine/chara/hmjob.js';
import { MIG_PARAM_ID_STR } from '@engine/const/EnumMigItemParamId.js';

describe('hmjob.js', () => {
    it('StoreBasicStatusBonusAll で保存した値を GetBasicStatusBonus で取得できる', () => {
        StoreBasicStatusBonusAll(1, 2, 3, 4, 5, 6);
        expect(GetBasicStatusBonus(MIG_PARAM_ID_STR)).toBe(1);
    });
});
