import { gedcomToModel } from 'topola/gedcom';
import { createModelGraph } from 'topola/model';

export const eventLabels = { BIRT: 'Naissance', DEAT: 'Décès', MARR: 'Union', BURI: 'Inhumation', CHR: 'Baptême', BAPM: 'Baptême', RESI: 'Résidence', EVEN: 'Événement', CENS: 'Recensement', IMMI: 'Immigration', EMIG: 'Émigration' };
export const fullName = p => [p?.firstName, p?.lastName || p?.maidenName].filter(Boolean).join(' ') || p?.id || 'Nom inconnu';
const value = (record, tag) => record?.children.find(n => n.tag === tag)?.value || '';
const cleanId = id => id?.replace(/^@|@$/g, '');

// Limited to the known empty OCCU + sole PLAC export pattern. Source stays intact.
export function normalizeOccupations(source) {
  const lines = source.split(/\r\n|\n|\r/);
  let reclassified = 0;
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === '1 OCCU' && /^2 PLAC .+/.test(lines[i + 1] || '') && !/^[2-9]\d* /.test(lines[i + 2] || '')) {
      out.push('1 OCCU ' + lines[++i].slice(7));
      reclassified++;
    } else out.push(lines[i]);
  }
  return { text: out.join('\n'), reclassified };
}

export function readRecords(text) {
  const records = [], stack = [];
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)) {
    const m = /^(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?:\s+(.*))?$/.exec(line);
    if (!m) continue;
    const node = { level: Number(m[1]), id: cleanId(m[2]), tag: m[3], value: m[4] || '', children: [] };
    while (stack.length && stack.at(-1).level >= node.level) stack.pop();
    if (stack.length) stack.at(-1).children.push(node); else records.push(node);
    stack.push(node);
  }
  return records;
}

export function yearsOf(date) {
  const years = [...date.matchAll(/(?<!\d)\d{3,4}(?!\d)/g)].map(m => Number(m[0]));
  if (!years.length) return null;
  if (/^(BET|FROM)\b/i.test(date) && years.length > 1) return { min: Math.min(years[0], years[1]), max: Math.max(years[0], years[1]), approximate: true };
  if (/^(BEF|TO)\b/i.test(date)) return { min: -Infinity, max: years[0], approximate: true };
  if (/^AFT\b/i.test(date)) return { min: years[0], max: Infinity, approximate: true };
  return { min: years[0], max: years[0], approximate: /^(ABT|EST|CAL)\b/i.test(date) };
}

export function matchesPeriod(event, from, to) {
  return Boolean(event.years && event.years.min <= to && event.years.max >= from);
}

export function ancestorsOf(graph, start) {
  const result = new Set(), queue = [start];
  for (const id of queue) {
    if (!id || result.has(id) || !graph.hasPerson(id)) continue;
    result.add(id);
    const family = graph.getPersonParentFamily(id);
    if (family) queue.push(...graph.getFamilyPartners(family));
  }
  return result;
}

export function grandparentBranches(graph, people, rootId) {
  const parentFamily = graph.getPersonParentFamily(rootId);
  const parents = parentFamily ? graph.getFamilyPartners(parentFamily).filter(Boolean) : [];
  const grandparents = parents.flatMap(id => { const family = graph.getPersonParentFamily(id); return family ? graph.getFamilyPartners(family).filter(Boolean) : []; });
  return [...new Set(grandparents)].map((anchor, index) => {
    const person = people.get(anchor), label = person?.lastName || person?.firstName || `Branche ${index + 1}`;
    const key = label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '') || `branche${index+1}`;
    return { key: grandparents.some((id,i)=>i<index && people.get(id)?.lastName===person?.lastName) ? `${key}-${index}` : key, label, anchor, colorIndex:index, members:ancestorsOf(graph,anchor) };
  });
}

export function loadGenealogy(source, locations = {}, options = {}) {
  const normalized = normalizeOccupations(source);
  const model = gedcomToModel(normalized.text);
  if (!model.indis.length) throw new Error('Ce fichier ne contient aucune personne GEDCOM lisible.');
  const graph = createModelGraph(model);
  const people = new Map(model.indis.map(p => [p.id, p]));
  const records = readRecords(normalized.text);
  const recordById = new Map(records.filter(r => r.id).map(r => [r.id, r]));
  // Topola deduplicates identical OCCU strings. Retain every source mention.
  for (const person of model.indis) {
    const raw = recordById.get(person.id);
    person.occupations = raw?.children.filter(n => n.tag === 'OCCU').map(recordText).filter(Boolean) || [];
  }
  const events = [];
  for (const r of records) {
    if (!['INDI', 'FAM'].includes(r.tag)) continue;
    const owners = r.tag === 'INDI' ? [r.id] : [cleanId(value(r, 'HUSB')), cleanId(value(r, 'WIFE'))].filter(id => people.has(id));
    r.children.forEach((e, index) => {
      if (['OCCU', 'NAME', 'SEX', 'CHAN', 'NOTE', 'SOUR', 'FAMC', 'FAMS', 'HUSB', 'WIFE', 'CHIL', 'RIN', 'UID', '_UID'].includes(e.tag)) return;
      const date = value(e, 'DATE'), place = value(e, 'PLAC');
      if (!date && !place) return;
      const location = locations[place] || options.resolvePlace?.(place);
      events.push({ id: `${r.id}:${index}`, tag: e.tag, date, place, years: yearsOf(date), owners, geo: location?.geo || null, canonical: location?.canonical || place, record: e });
    });
  }
  const defaultPerson = people.has(options.rootId) ? options.rootId : model.indis[0].id;
  const branches = grandparentBranches(graph, people, defaultPerson);
  return { source, normalized: normalized.text, reclassified: normalized.reclassified, model, graph, people, records: recordById, events, branches, defaultPerson };
}

export function branchMembers(data, key) {
  return data.branches.find(b => b.key === key)?.members || new Set(data.people.keys());
}

export function scopedEvents(data, members, from, to) {
  return data.events.filter(e => e.owners.some(id => members.has(id)) && (!e.years || matchesPeriod(e, from, to)));
}

export function recordText(record) {
  if (!record) return '';
  return record.value + record.children.filter(c => ['CONT', 'CONC'].includes(c.tag)).map(c => (c.tag === 'CONT' ? '\n' : '') + recordText(c)).join('');
}

export function decodeGedcom(buffer) {
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buffer); }
  catch { text = new TextDecoder('windows-1252').decode(buffer); }
  if (/^1 CHAR ANSEL\s*$/m.test(text)) throw new Error('Cet export utilise ANSEL. Exportez-le en UTF-8 depuis votre logiciel pour conserver les accents.');
  return text.replace(/^\uFEFF/, '');
}
