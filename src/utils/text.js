function normalizeWhitespace(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/\s+/g, ' ').trim();
}

function toAscii(text) {
  if (typeof text !== 'string') return '';
  return text
    .normalize('NFKD')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[\u00A0\u2000-\u200B]/g, ' ');
}

module.exports = {
  normalizeWhitespace,
  toAscii,
};


