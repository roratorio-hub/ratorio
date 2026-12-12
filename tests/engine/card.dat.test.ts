import { describe, it, expect } from 'vitest';
import { CARD_ID_MAX, CardObjNew } from '@engine/equip/card.dat.js';

describe('card.dat.js', () => {
    // card-add でカードを足すたびに更新が要る値。更新し忘れると末尾のカードが範囲外になる
    it('CARD_ID_MAX が CardObjNew.length と一致', () => expect(CARD_ID_MAX).toBe(CardObjNew.length));
});
