const AMOUNT = /(?:\brp\.?\s*)?(?<![\w.,])(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(ribu|rb|k|juta|jt)?(?![\w]|[.,]\d)/gi;
const UNITS = { ribu: 1000, rb: 1000, k: 1000, juta: 1000000, jt: 1000000 };
const DATE_WORDS = /\b(kemarin|hari ini|barusan|tadi)\b/gi;

const toAmount = (raw, unit) => {
  const thousands = /^\d{1,3}(\.\d{3})+$/.test(raw);
  const value = Number(thousands ? raw.replace(/\./g, "") : raw.replace(",", "."));
  return Math.round(value * (unit ? UNITS[unit.toLowerCase()] : 1));
};

const cleanName = (text) =>
  text
    .replace(DATE_WORDS, " ")
    .replace(/^\s*(?:(?:dan|sama|terus)\s+)+/i, "")
    .replace(/(?:\s+(?:dan|sama|terus))+\s*$/i, "")
    .replace(/[-:=+&]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const parseChat = (text) => {
  const items = [];
  const skipped = [];
  for (const line of String(text).split(/\n|;|,(?!\d)|(?<!\d),/)) {
    if (!line.trim()) continue;
    const matches = [...line.matchAll(AMOUNT)].filter((match) => match[2] || toAmount(match[1]) >= 100);
    let start = 0;
    let added = 0;
    matches.forEach((match, index) => {
      const end = match.index + match[0].length;
      const tail = index === matches.length - 1 ? line.slice(end) : "";
      const segment = `${line.slice(start, match.index)} ${tail}`;
      start = end;
      const name = cleanName(segment);
      if (!name) return;
      added += 1;
      items.push({
        name: name.slice(0, 100),
        amount: toAmount(match[1], match[2]),
        yesterday: /\bkemarin\b/i.test(segment),
      });
    });
    if (!added) skipped.push(line.trim());
  }
  return { items, skipped };
};

module.exports = { parseChat };
