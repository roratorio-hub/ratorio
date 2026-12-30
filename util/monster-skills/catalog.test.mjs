import assert from "node:assert/strict";
import test from "node:test";
import { MonsterObjNew } from "../../engine/monster/monster.dat.js";
import { getMonsterSkillCatalog as lookup } from "../../engine/monster/monster-skill.dat.js";

test("全登録IDに計算機と同じ名称があり、使用スキル名の重複がない", () => {
    for (const [id, name] of MonsterObjNew) {
        const entry = lookup(id);
        assert.equal(entry.name, name);
        assert.ok(entry.skills.every(skill => typeof skill === "string" && skill.trim()));
        assert.equal(entry.skills.length, new Set(entry.skills).size);
        if (entry.key === null && entry.status !== "複数個体") assert.deepEqual(entry.skills, []);
    }
});

test("公式での使用なし、未対応、保留中の候補は別々に扱う", () => {
    assert.equal(lookup(2).key, "BLUE_PLANT");
    assert.deepEqual(lookup(2).skills, []);
    assert.equal(lookup(44).status, "未対応");
    assert.equal(lookup(78).status, "対応保留");
    for (const id of [44, 78, 651]) assert.equal(lookup(id).key, null);
});

test("複数個体のいずれかを勝手に選ばない", () => {
    assert.equal(lookup(593).status, "複数個体");
    assert.equal(lookup(593).key, null);
    assert.deepEqual(lookup(593).skills, ["テレポート"]);
    assert.deepEqual(lookup(503).skills, []);
});

test("ID 0 と空欄を区別し、呼び出し側の変更で辞書を汚さない", () => {
    assert.equal(lookup(0).key, "ARCHANGELING");
    const before = lookup("0");
    assert.deepEqual(lookup(0), before);
    lookup(0).skills.length = 0;
    assert.deepEqual(lookup(0), before);
    for (const id of ["", " ", "0.0", null, false, NaN, -1, 1.5, MonsterObjNew.length, "constructor"]) {
        assert.equal(lookup(id), null);
    }
});
