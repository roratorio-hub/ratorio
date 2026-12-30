import { test } from "node:test";
import assert from "node:assert/strict";
import { lethalRates } from "../../engine/battle/monster-skill-observation.js";

test("満タンのHPに届く倍率は上下端を区別し、等号・端数・60000%境界を含む", () => {
    const totalAt = rate => [3 * Math.floor(rate / 2), 3 * rate];
    assert.deepEqual(lethalRates(totalAt, 60), { possible: 20, certain: 40 });
    assert.deepEqual(lethalRates(totalAt, 61), { possible: 21, certain: 42 });
    assert.deepEqual(lethalRates(totalAt, 180000), { possible: 60000, certain: null });
    assert.equal(lethalRates(totalAt, 180001), null);
    assert.equal(lethalRates(totalAt, 0), null);
    assert.equal(lethalRates(() => [0, 0], 3000), null);
    assert.deepEqual(lethalRates(() => [100, 100], 100), { possible: 1, certain: 1 });
});
