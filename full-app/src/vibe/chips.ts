import { LONG_QUERIES } from './longQueries';

export type Span = { start: number; end: number };

// 영어 질의(query_en)에서 칩이 되는 구간. 서로 다른 뜻은 단어별로 나누고,
// 한 덩어리로 읽히는 말("I've saved", "photo spots")만 묶는다.
const CHIP_PHRASES: Record<string, string[]> = {
  gq_01: ['Sydney', 'restaurant', "I've saved"],
  gq_02: ['Bondi', 'tomorrow'],
  gq_03: ['seaside park', 'video', 'last week'],
  gq_04: ["today's photos", 'framing'],
  gq_05: ['Jordan', 'recommended'],
  gq_06: ['photo spots', 'rest of my trip'],
  gq_07: ['buy', 'beach', 'tomorrow'],
  gq_08: ['unchecked', 'trip list'],
};

// 화면에 나오는 순서(위에서 아래)가 곧 칩이 생기는 순서다.
export function querySpans(cardId: string, query: string, customPhrases?: string[]): Span[] {
  const long = LONG_QUERIES[cardId];
  const phrases =
    Array.isArray(customPhrases) && customPhrases.length
      ? customPhrases
      : long?.text === query
        ? long.chips
        : CHIP_PHRASES[cardId];
  const lower = query.toLowerCase();
  const spans = (phrases ?? [])
    .map((phrase) => {
      const idx = lower.indexOf(String(phrase || '').toLowerCase());
      return { start: idx, end: idx + String(phrase || '').length };
    })
    .filter((span) => span.start >= 0 && span.end > span.start)
    .sort((a, b) => a.start - b.start);
  if (spans.length) return spans;
  // 동적 번역 문장에서 지정 구절이 어긋나면 핵심 단어 1~2개를 자동 하이라이트
  const words = [...query.matchAll(/[A-Za-z0-9']{4,}/g)];
  if (!words.length) return [];
  const picks = words.length > 2 ? [words[0], words[words.length - 1]] : words.slice(0, 2);
  return picks.map((m) => ({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length }));
}
