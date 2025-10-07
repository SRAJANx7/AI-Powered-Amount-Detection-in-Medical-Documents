const { extractRaw } = require('./extract');
const { normalizeAmounts } = require('./normalize');
const { classifyAmounts } = require('./classify');

function analyzeText(text) {
  const extracted = extractRaw(text);
  if (!extracted.raw_tokens || extracted.raw_tokens.length === 0) {
    return { status: 'no_amounts_found', reason: 'document too noisy' };
  }

  const normalized = normalizeAmounts(extracted.raw_tokens);

  const classified = classifyAmounts(text, normalized.normalized_amounts);

  return {
    currency: extracted.currency_hint || null,
    amounts: classified.amounts,
    status: 'ok',
    meta: {
      extraction_confidence: extracted.confidence,
      normalization_confidence: normalized.normalization_confidence,
      classification_confidence: classified.confidence,
      raw_tokens: extracted.raw_tokens,
    },
  };
}

module.exports = { analyzeText };


