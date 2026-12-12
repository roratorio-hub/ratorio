import { describe, it, expect, beforeAll } from 'vitest';
// ELM_ID constants are defined in common.js (not yet migrated to ESM).
// Pre-define them here so monster.h.js module-level DefineEnum calls succeed.
const ELM_ID_VALUES: Record<string, number> = {
    ELM_ID_VANITY: 0, ELM_ID_WATER: 1, ELM_ID_EARTH: 2, ELM_ID_FIRE: 3,
    ELM_ID_WIND: 4, ELM_ID_POISON: 5, ELM_ID_HOLY: 6, ELM_ID_DARK: 7,
    ELM_ID_PSYCO: 8, ELM_ID_UNDEAD: 9,
};

let GetMonseterElmBasicType: (elm: number) => number;

beforeAll(async () => {
    for (const [key, val] of Object.entries(ELM_ID_VALUES)) {
        (globalThis as any)[key] = val;
    }
    const mod = await import('@engine/monster/monster.h.js');
    GetMonseterElmBasicType = mod.GetMonseterElmBasicType;
});

describe('monster.h.js', () => {

    describe('GetMonseterElmBasicType（属性ID → 基本属性）', () => {
        it('GetMonseterElmBasicType(11) が 1（水）', () => {
            expect(GetMonseterElmBasicType(11)).toBe(1);
        });
        it('GetMonseterElmBasicType(21) が 2（地）', () => {
            expect(GetMonseterElmBasicType(21)).toBe(2);
        });
    });

});
