const assert = require('node:assert/strict');
const test = require('node:test');
const { findContactDetails } = require('../src/utils/contactDetails');

const phones = [
  'call me 03001234567',
  '0300-1234567', '0300 123 4567', '0300,123,4567', '0300/123/4567', '0300.123.4567', '0300_123_4567',
  '0-3-0-0-1-2-3-4-5-6-7', '0,3,0,0,1,2,3,4,5,6,7', '0/3/0/0/1/2/3/4/5/6/7', '0*3*0*0*1*2*3*4*5*6*7',
  '(0300) 12 34 567', '0300 # 1234567', '0\n3\n0\n0\n1\n2\n3\n4\n5\n6\n7', '0300 🙂 1234567',
  '+92 300 1234567', '+923001234567', '00923001234567', '92-300-1234567', '+92 (0)300 1234567',
  '3001234567', '300 1234567', '300,123,4567', '3,001,234,567', '021-34567890', '+44 7911 123456', '+1 (212) 555-0147',
  'zero three zero zero one two three four five six seven', 'zero three double zero 1234567',
  'O3OO1234567', 'o300 l234567', '٠٣٠٠١٢٣٤٥٦٧', '۰۳۰۰۱۲۳۴۵۶۷', '0️⃣3️⃣0️⃣0️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣', '０３００１２３４５６７',
  '0\u200b300\u200b1234567', 'wa.me/923001234567', 'message me on wa.me', 'my no is 0300 1234567 ok', 'price 15,000 call 0300 1234567',
  'zero three do one 1234567',
];
const emails = [
  'ali@gmail.com', 'ALI.KHAN+work@Company.com.pk', 'ali @ gmail . com', 'ali@gmail,com', 'ali(at)gmail.com', 'ali [at] company [dot] com',
  'ali at gmail dot com', 'ali at company dot pk', 'ali@gmail', '@yahoo.com', 'ali g m a i l com', 'ali g-m-a-i-l', 'my gmail is ali22',
  'ali @company.com', 'ali@company dot com', 'ali/khan@outlook.com',
];
const allowed = [
  'Assalam-o-Alaikum! The shawls arrived, thank you.',
  'The budget is Rs 18,000, not 22,000.', 'Rs 10,000 / 30,000 / 35,000', 'Rs. 15000 - 20000', '300, 400, 5000', '1,250,000 PKR',
  'Deadline is 03/12/2026 at 10:30', '03-01-2027 to 05-01-2027', '2026-12-23 10:30', 'Meet between 09:30-10:30 on 12/12/2026',
  'I have 24,500 followers on Instagram and 48,200 on TikTok', 'Sizes 6, 7, 8, 9, 10', '1080x1920, 60 seconds, 30 fps',
  'https://www.tiktok.com/@fatimacreates/video/7301234567890123456', 'https://instagram.com/reel/DE_peshawari_winter_silk',
  'Please tag @fatimacreates and @khaadi.official', 'Look at instagram.com/reel/abc', 'I live in Peshawar', 'Send me the proof on email later',
  'one or two reels, three stories', 'do one reel, no more', 'Order TXN-JC-261024-10291', 'Reached 15.2k views in 12 hours', 'It is a big mailing list',
  'Call it done!', '100% yes, 50/50 split', 'We go live. Common mistakes later', 'See you at 5, bring 2 shawls',
];

test('phone numbers are found however they are written', () => {
  for (const text of phones) assert.ok(findContactDetails(text).includes('phone'), `missed: ${JSON.stringify(text)}`);
});
test('email addresses are found however they are written', () => {
  for (const text of emails) assert.ok(findContactDetails(text).includes('email'), `missed: ${text}`);
});
test('prices, dates, links and handles are allowed', () => {
  for (const text of allowed) assert.deepEqual(findContactDetails(text), [], `wrongly blocked: ${text}`);
});
test('a long message is checked quickly', () => {
  const start = Date.now();
  for (const piece of ['0 ', 'a ', 'a.', '1,000 ', 'o', '0o', 'double ', '@ a ', 'at a ']) {
    findContactDetails(piece.repeat(4000).slice(0, 4000));
  }
  assert.ok(Date.now() - start < 1500, `took ${Date.now() - start} ms`);
});
