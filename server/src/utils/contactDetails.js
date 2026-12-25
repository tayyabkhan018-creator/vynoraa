// Finds phone numbers and email addresses in chat messages, including ones written with
// extra symbols, spaces, number words or look-alike characters to get past the check.

const NUMBER_WORDS = {
  zero: '0', sifar: '0', one: '1', aik: '1', ek: '1', two: '2', three: '3', teen: '3',
  four: '4', char: '4', chaar: '4', five: '5', panch: '5', paanch: '5', six: '6', chay: '6',
  seven: '7', saat: '7', eight: '8', aath: '8', nine: '9', nau: '9',
};
// These are also everyday words, so they only count as digits right next to another digit
const UNCLEAR_WORDS = { oh: '0', o: '0', do: '2', che: '6', sat: '7', ath: '8', no: '9' };
const REPEATS = { double: 2, triple: 3 };

const PROVIDERS = 'gmail|googlemail|hotmail|yahoo|ymail|outlook|icloud|proton(?:mail)?|live|msn';
const DOMAIN_ENDINGS = 'com|net|org|pk|co|edu|gov|io|info|me|biz|xyz|online|store|shop';

const EMAIL_PATTERNS = [
  // name@company.com, also with commas, spaces or "dot" in the domain
  new RegExp(`[\\w.+-]+(?:@|\\s+@\\s+|@\\s+)[a-z0-9][\\w-]*(?:\\s*(?:[.,]|\\bdot\\b)\\s*[a-z]{2,})+`),
  /[\w.+-]+\s+@[a-z0-9][\w-]*\s*(?:[.,]|\bdot\b)\s*(?:com|net|org)\b/,
  // name at company dot com, name (at) company.com
  new RegExp(`\\w\\s*[([{<]\\s*at\\s*[)\\]}>]\\s*[a-z0-9]`),
  new RegExp(`\\w\\s+at\\s+[a-z0-9][\\w-]*\\s*[([{]?\\s*\\bdot\\b\\s*[)\\]}]?\\s*(?:${DOMAIN_ENDINGS})\\b`),
  // name@gmail, name at gmail, @yahoo.com
  new RegExp(`(?:@|\\bat\\b)\\W*(?:${PROVIDERS})\\b`),
  new RegExp(`\\b(?:${PROVIDERS})\\s*(?:\\W|\\bdot\\b)\\s*com\\b`),
  /g[\W_]*mail\b(?<=\bg[\W_]*mail)/,
  /\bhotmail\b/,
];
const CHAT_APP_LINK = /\bwa\s*\.\s*me\b|\b(?:api|chat)\.whatsapp\.com\b|\bt\.me\//;

function normalize(text) {
  return (
    text
      .normalize('NFKC')
      // Invisible characters and the marks that turn a digit into an emoji
      .replace(/[\p{Cf}\uFE0F\u20E3]/gu, '')
      // Urdu and Arabic digits
      .replace(/[\u0660-\u0669]/g, (digit) => digit.charCodeAt(0) - 0x0660)
      .replace(/[\u06F0-\u06F9]/g, (digit) => digit.charCodeAt(0) - 0x06f0)
      .toLowerCase()
  );
}

// "zero three double one" becomes "0 3 11"
function wordsToDigits(text) {
  const parts = text.split(/([a-z]+)/);
  const nextValue = (index) => {
    const between = parts[index + 1] || '';
    if (/\d/.test(between)) return between;
    return NUMBER_WORDS[parts[index + 2]] || UNCLEAR_WORDS[parts[index + 2]] || '';
  };
  for (let i = 1; i < parts.length; i += 2) {
    const word = parts[i];
    if (NUMBER_WORDS[word]) {
      parts[i] = NUMBER_WORDS[word];
    } else if (REPEATS[word]) {
      const digit = nextValue(i).match(/\d/)?.[0];
      // The digit itself follows, so add only the extra copies
      if (digit) parts[i] = digit.repeat(REPEATS[word] - 1);
    } else if (UNCLEAR_WORDS[word]) {
      const before = parts[i - 1].trim() ? parts[i - 1] : parts[i - 2] || '';
      if (/\d\D*$/.test(before) && nextValue(i)) parts[i] = UNCLEAR_WORDS[word];
    }
  }
  return parts.join('');
}

// Letters typed in place of digits, as in O3OO or 03l2
function lookalikesToDigits(text) {
  let previous;
  do {
    previous = text;
    text = text
      .replace(/(?<=\d)o(?![a-z])|(?<=\d)o(?=o*\d)|(?<![a-z])o(?=\d)/g, '0')
      .replace(/(?<=\d)[il](?=[\doil]*\d)|(?<![a-z])[il](?=\d{3})/g, '1');
  } while (text !== previous);
  return text;
}

// Dates, times and prices are full of digits but are not phone numbers
function removeOrdinaryNumbers(text) {
  const day = '(?:0?[1-9]|[12]\\d|3[01])';
  const month = '(?:0?[1-9]|1[0-2])';
  const year = '20[2-3]\\d';
  return text
    .replace(new RegExp(`(?<!\\d)(?:${day}([-/.])(?:${month})\\1${year}|${month}/${day}/${year}|${year}-${month}-${day})(?!\\d|[-/.]\\d)`, 'g'), ' x ')
    .replace(/(?<![\d:])(?:[01]?\d|2[0-3]):[0-5]\d(?![\d:]|\s*:)/g, ' x ')
    .replace(/(?<![\d,])[1-9]\d{0,2}(?:,\d{3}){0,1},\d(?:00|50)(?!\d|,\d)/g, ' x ');
}

const isRound = (group) => /^0+$|00$/.test(group);

function hasPhoneNumber(text) {
  // A run is a series of digit groups with only symbols or spaces between them
  const runs = removeOrdinaryNumbers(text).match(/\+?\d(?:[^\p{L}]*\d)*/gu) || [];
  return runs.some((run) => {
    const groups = run.match(/\d+/g);
    const digits = groups.join('');

    // Pakistani mobile numbers: 03xx, 923xx, +923xx, 00923xx
    let start = 0;
    for (const group of groups) {
      if (/^(?:(?:00)?920?|0)3[0-7]\d{8}/.test(digits.slice(start))) return true;
      start += group.length;
    }
    if (groups.every(isRound)) return false;
    // The same without the leading zero, landlines, and numbers from other countries
    if (/^3[0-7]\d{8}$/.test(digits)) return true;
    if (/^0[1-9]\d{7,10}$/.test(digits)) return true;
    return (run.startsWith('+') || digits.startsWith('00')) && digits.length >= 9 && digits.length <= 15;
  });
}

function hasEmail(text) {
  // "g m a i l" and "g-m-a-i-l" become "gmail"
  const joined = text.replace(/(?<![a-z0-9])[a-z](?:[^a-z0-9@]+[a-z](?![a-z0-9]))+/g, (letters) =>
    letters.replace(/[^a-z]/g, '')
  );
  return EMAIL_PATTERNS.some((pattern) => pattern.test(text) || pattern.test(joined));
}

// Returns the kinds of contact details in a message: [], ['phone'], ['email'] or both
function findContactDetails(rawText) {
  const text = normalize(rawText);
  const kinds = [];
  if (CHAT_APP_LINK.test(text) || hasPhoneNumber(text) || hasPhoneNumber(lookalikesToDigits(wordsToDigits(text)))) {
    kinds.push('phone');
  }
  if (hasEmail(text)) kinds.push('email');
  return kinds;
}

module.exports = { findContactDetails };
