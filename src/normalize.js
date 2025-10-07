

function fixOcrDigits(token) {
  if (typeof token !== 'string') return token;
  let s = token;
  s = s.replace(/O/g, '0').replace(/l/g, '1').replace(/I/g, '1').replace(/B/g, '8').replace(/S/g, '5').replace(/Z/g, '2');
  
  s = s.replace(/o/g, '0').replace(/b/g, '6');
  s = s.replace(/\s+/g, '');
  return s;
}

function parseAmount(token) {
  if (typeof token !== 'string') return null;
  const t = fixOcrDigits(token).replace(/[,]/g, '');
  if (/^\d+(?:\.\d+)?%$/.test(t)) return null;
  const match = t.match(/^\d+(?:\.\d+)?$/);
  if (!match) return null;
  const num = Number(t);
  return Number.isFinite(num) ? num : null;
}

function normalizationConfidence(parsed) {
  if (parsed.length === 0) return 0.0;
  const ratio = parsed.filter(v => v != null).length / parsed.length;
  return Math.max(0.4, Math.min(1, 0.6 + 0.4 * ratio));
}

function normalizeAmounts(rawTokens) {
  const values = [];
  for (const tok of rawTokens || []) {
    const v = parseAmount(tok);
    if (v != null) values.push(v);
  }
  return { normalized_amounts: values, normalization_confidence: normalizationConfidence(rawTokens || []) };
}

module.exports = { normalizeAmounts, fixOcrDigits };


