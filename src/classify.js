const { fixOcrDigits } = require('./normalize');

const LABEL_PATTERNS = [
  { type: 'total_bill', rx: /\b(total|gross|bill\s*total|amount\s*due\s*\(before\s*payment\))\b/i },
  { type: 'paid', rx: /\b(paid|payment\s*received|amount\s*paid)\b/i },
  { type: 'due', rx: /\b(due|balance|outstanding|arrears)\b/i },
  { type: 'discount', rx: /\b(discount|rebate)\b/i },
  { type: 'tax', rx: /\b(gst|tax|vat|cgst|sgst|igst)\b/i },
];

function tokenizeForProvenance(text) {
  const spans = [];
  const rx = /(total|gross|paid|payment|due|balance|discount|rebate|gst|tax|vat|amount|bill)\s*[:\-]?\s*([^|\n\r]+)/gi;
  let m;
  while ((m = rx.exec(text)) !== null) {
    spans.push({ label: m[1], valueText: m[2].trim(), full: m[0].trim(), index: m.index });
  }
  return spans;
}

function classifyAmounts(text, normalizedAmounts) {
  const t = (text || '').toString();
  const spans = tokenizeForProvenance(t);

  const results = [];

  for (const span of spans) {
    const cleanValue = fixOcrDigits(span.valueText).replace(/[,]/g, '');
    const numberMatch = cleanValue.match(/(\d+(?:\.\d+)?)/);
    if (!numberMatch) continue;
    const value = Number(numberMatch[1]);
    if (!Number.isFinite(value)) continue;

    let detectedType = null;
    for (const lp of LABEL_PATTERNS) {
      if (lp.rx.test(span.full)) { detectedType = lp.type; break; }
    }
    if (!detectedType) continue;
    results.push({ type: detectedType, value, source: `text: '${span.full}'` });
  }

  if (!results.find(r => r.type === 'due')) {
    const total = results.find(r => r.type === 'total_bill');
    const paid = results.find(r => r.type === 'paid');
    if (total && paid) {
      const inferred = Math.max(0, Math.round((total.value - paid.value) * 100) / 100);
      results.push({ type: 'due', value: inferred, source: "inferred: total - paid" });
    }
  }

  const uniqTypes = new Set(results.map(r => r.type)).size;
  const confidence = Math.max(0.4, Math.min(1, 0.6 + 0.1 * uniqTypes));

  return { amounts: results, confidence };
}

module.exports = { classifyAmounts };


