const { normalizeWhitespace, toAscii } = require('./utils/text');

const CURRENCY_HINTS = [
  { rx: /\bINR\b|\bRs\.?\b|\bRupee?s?\b/i, code: 'INR' },
  { rx: /\bUSD\b|\$|\bUS\s*\$\b/i, code: 'USD' },
  { rx: /\bEUR\b|\b€\b/i, code: 'EUR' },
  { rx: /\bGBP\b|\b£\b/i, code: 'GBP' },
];

function scoreExtraction(tokens, currencyCode) {
  let score = 0.5;
  if (tokens.length >= 1) score += 0.1;
  if (tokens.length >= 3) score += 0.1;
  if (currencyCode) score += 0.14;
  return Math.max(0, Math.min(1, score));
}

function extractRaw(text) {
  const cleaned = normalizeWhitespace(toAscii(text || ''));
  if (!cleaned) {
    return { raw_tokens: [], currency_hint: null, confidence: 0.0 };
  }

  const percentMatches = [...cleaned.matchAll(/(?<![A-Za-z0-9])([0-9]{1,3}(?:\.[0-9]+)?)\s*%/g)].map(m => `${m[1]}%`);
  const numberMatches = [...cleaned.matchAll(/(?<![A-Za-z0-9])([0-9]{1,3}(?:[,\s][0-9]{2,3})*|[0-9]+)(?:\.[0-9]+)?(?![A-Za-z%])/g)].map(m => m[0].replace(/\s+/g, ''));

  const rawTokens = Array.from(new Set([...percentMatches, ...numberMatches]));

  let currency = null;
  for (const hint of CURRENCY_HINTS) {
    if (hint.rx.test(cleaned)) {
      currency = hint.code;
      break;
    }
  }

  const confidence = scoreExtraction(rawTokens, currency);
  return { raw_tokens: rawTokens, currency_hint: currency, confidence };
}

module.exports = { extractRaw };


