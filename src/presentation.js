export const EVENT_KINDS = [
  { key: 'BIRT', label: 'Naissances', singular: 'Naissance', color: '--birth' },
  { key: 'MARR', label: 'Unions', singular: 'Union', color: '--union' },
  { key: 'DEAT', label: 'Décès', singular: 'Décès', color: '--death' },
  { key: 'OTHER', label: 'Autres', singular: 'Autre événement', color: '--other' },
];

export function birthOf(data, personId) {
  return data.events.find(e => e.tag === 'BIRT' && e.owners.includes(personId)) || null;
}

export function lifeLandmarks(data, personId) {
  const events = data.events.filter(e => e.owners.includes(personId));
  return ['BIRT', 'MARR', 'DEAT'].map(tag => events.find(e => e.tag === tag)).filter(Boolean);
}

// Imprecise dates remain inspectable separately; no invented year enters a bar.
export function timeDistribution(events, from, to, targetBars) {
  const needed = (to - from + 1) / Math.max(2, targetBars);
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000].find(n => n >= needed) || 3000;
  const buckets = [];
  const indexed = new Map();
  for (let year = Math.floor(from / step) * step; year <= to; year += step) {
    const bucket = { from: Math.max(from, year), to: Math.min(to, year + step - 1), items: [], groups: Object.fromEntries(EVENT_KINDS.map(k => [k.key, []])) };
    buckets.push(bucket); indexed.set(year, bucket);
  }
  const undated = [], imprecise = [];
  for (const event of events) {
    if (!event.years) { undated.push(event); continue; }
    const { min, max, approximate } = event.years;
    if (approximate || min !== max || !Number.isFinite(min)) { imprecise.push(event); continue; }
    if (min < from || min > to) continue;
    const bucket = indexed.get(Math.floor(min / step) * step);
    const category = EVENT_KINDS.some(k => k.key === event.tag) ? event.tag : 'OTHER';
    bucket.items.push(event); bucket.groups[category].push(event);
  }
  return { step, buckets, undated, imprecise, total: buckets.reduce((n, b) => n + b.items.length, 0) };
}
