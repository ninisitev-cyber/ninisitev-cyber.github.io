import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displaySource, finder, normalize } from '../dist/src/words.js';

const found = (query, text) => finder(query)(normalize(text));

test('short words never match letters inside another word', () => {
  for (const [query, text] of [
    ['وام', 'خیلی دوام داره و بادوام هست'],
    ['تب', 'کتاب مرتب رو خوندم'],
    ['مو', 'این موضوع رو عموم مردم می‌دونن'],
    ['مو', 'موش دیدم'],
    ['طلا', 'طلاق گرفت و اطلاع نداد'],
    ['کرم', 'رفتیم کرمان'],
    ['لباس', 'لباسشویی خریدم'],
    ['mac', 'machine'],
    ['سرم', 'سرمایه گذاری'],
    ['کیف', 'کیفیت خوبی داره'],
    ['پول', 'پولیپ دارم'],
  ])
    assert.equal(found(query, text), false, query + ' / ' + text);
});

test('words match alone, with Persian endings and across spelling variants', () => {
  for (const [query, text] of [
    ['وام', 'وام گرفتم'],
    ['وام', 'وامم جور شد'],
    ['مو', 'موهام میریزه'],
    ['کرم', 'کرم\u200cهای ضدآفتاب'],
    ['کرم', 'كرم خریدم'],
    ['لباس', 'لباسو شستم'],
    ['لباس', 'لباسا رو شستم'],
    ['پول', 'پولشو پس داد'],
    ['مو', 'موهاتو کوتاه کن'],
    ['بچه', 'بچها خوابن'],
    ['سامسون', 'گوشی سامسونگ'],
    ['آیفون', 'ایفون ۱۳'],
    ['ضد آفتاب', 'کرم ضد‌آفتاب'],
    ['۱۳', 'ایفون 13'],
    ['😂', 'خیلی خندیدم 😂'],
  ])
    assert.equal(found(query, text), true, query + ' / ' + text);
});

test('highlighting finds the spelling the author used', () => {
  const marks = (query, text) => text.match(new RegExp(displaySource(query), 'giu'));
  assert.deepEqual(marks('ایفون', 'گوشی آیفون'), ['آیفون']);
  assert.deepEqual(marks('13', 'مدل ۱۳'), ['۱۳']);
  assert.equal(marks('وام', 'دوام'), null);
});
