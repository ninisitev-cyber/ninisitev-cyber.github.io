// Shared by the local service, the public demo and result highlighting, so that
// a word counts as found in exactly the same cases everywhere.
export function normalize(s = '') {
  return String(s)
    .toLowerCase()
    .replace(
      /[يكۀىؤأإآ۰-۹٠-٩]/gu,
      (c) => 'یکهیوااا01234567890123456789'['يكۀىؤأإآ۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(c)],
    )
    .replace(/[\u064b-\u065fـ]/gu, '')
    .replace(/[\s\u200c]+/gu, ' ')
    .trim();
}
export const tokens = (s = '') => normalize(s).match(/[\p{L}\p{N}]+/gu) || [];

// Endings written onto a Persian noun, including colloquial plurals (لباسا) and object
// markers (پولشو). Free stacking is avoided: it would turn سرم into سرمایه (capital).
const OWNER = '(?:م|ت|ش|مون|تون|شون)(?:و|م)?';
const PLURAL = 'ها(?:' + OWNER + '|ی|یی|رو)?';
const ENDINGS =
  '(?:' + PLURAL + '|ا(?:' + OWNER + '|رو)?|' + OWNER + '|یی|ای|ی?ه|ی|و|رو|ام|ات|اش|یم|ست)?';
// Two-letter words collide with too many others once a short ending is attached (مو → موش).
const SHORT_ENDINGS = '(?:' + PLURAL + '|یی|ای|ی)?';

/**
 * Whole-word pattern for already normalized text. Short words accept only known
 * endings: وام must not match دوام or خوام. From five letters on, a word may
 * continue freely, so سامسون finds سامسونگ.
 */
export function wordSource(query: string) {
  const parts = tokens(query);
  if (!parts.length) return '';
  const last = parts[parts.length - 1];
  const ending =
    last.length >= 5
      ? '[\\p{L}\\p{N}]*'
      : !/^[\u0600-\u06ff]+$/u.test(last)
        ? ''
        : last.length > 2
          ? ENDINGS
          : SHORT_ENDINGS;
  return '(?<![\\p{L}\\p{N}])' + parts.join('[^\\p{L}\\p{N}]+') + ending + '(?![\\p{L}\\p{N}])';
}
const VARIANTS: Record<string, string> = { ا: 'اأإآ', ی: 'یيى', ک: 'کك', و: 'وؤ', ه: 'هۀ' };
/** The same pattern for text as the author typed it, used to highlight results. */
export const displaySource = (query: string) =>
  wordSource(query)
    .replace(/[ایکوه]/gu, (c) => '[' + VARIANTS[c] + ']')
    .replace(/[0-9]/g, (d) => '[' + d + '۰۱۲۳۴۵۶۷۸۹'[+d] + '٠١٢٣٤٥٦٧٨٩'[+d] + ']');
/** Test for a word or phrase. Symbols without letters, such as an emoji, match literally. */
export function finder(query: string): (text: string) => boolean {
  const source = wordSource(query);
  if (!source) {
    const literal = normalize(query);
    return (text) => text.includes(literal);
  }
  const rx = new RegExp(source, 'u');
  return (text) => rx.test(text);
}
