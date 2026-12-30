import { weaponsize } from '../../engine/data/element-affinity.dat.js';
import * as kind from '../../engine/const/EnumItemKind.js';

// 武器ID順に依存せず、片手・両手を並べて表示する。
const weapons = [
    [kind.ITEM_KIND_NONE, '素手'],
    [kind.ITEM_KIND_KNIFE, '短剣'],
    [kind.ITEM_KIND_SWORD, '片手剣'],
    [kind.ITEM_KIND_SWORD_2HAND, '両手剣'],
    [kind.ITEM_KIND_SPEAR, '片手槍'],
    [kind.ITEM_KIND_SPEAR_2HAND, '両手槍'],
    [kind.ITEM_KIND_AXE, '片手斧'],
    [kind.ITEM_KIND_AXE_2HAND, '両手斧'],
    [kind.ITEM_KIND_CLUB, '鈍器'],
    [kind.ITEM_KIND_STUFF, '片手杖'],
    [kind.ITEM_KIND_STUFF2HAND, '両手杖'],
    [kind.ITEM_KIND_BOW, '弓'],
    [kind.ITEM_KIND_KATAR, 'カタール'],
    [kind.ITEM_KIND_BOOK, '本'],
    [kind.ITEM_KIND_FIST, 'ナックル'],
    [kind.ITEM_KIND_MUSICAL, '楽器'],
    [kind.ITEM_KIND_WHIP, '鞭'],
    [kind.ITEM_KIND_FUMA, '風魔手裏剣'],
    [kind.ITEM_KIND_HANDGUN, 'ハンドガン'],
    [kind.ITEM_KIND_RIFLE, 'ライフル'],
    [kind.ITEM_KIND_SHOTGUN, 'ショットガン'],
    [kind.ITEM_KIND_GATLINGGUN, 'ガトリングガン'],
    [kind.ITEM_KIND_GRENADEGUN, 'グレネードガン'],
];

const tbody = document.getElementById('size-rates');
for (const [id, name] of weapons) {
    const row = tbody.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = name;
    row.append(label);
    for (const ratio of weaponsize[id]) {
        const cell = row.insertCell();
        cell.textContent = Math.round(ratio * 100) + '%';
        if (ratio < 1) cell.className = 'reduced';
    }
}
