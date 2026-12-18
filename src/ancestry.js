import { ancestorsOf, fullName } from './data.js';
import { birthOf } from './presentation.js';
import { createFamilyIndex } from './families.js';

export const ORIGINS = [
  { key: 'indre', label: 'Indre', color: '--birth' },
  { key: 'correze', label: 'Corrèze et plateau voisin', color: '--union' },
  { key: 'yvelines', label: 'Yvelines', color: '--other' },
  { key: 'paris', label: 'Paris et région', color: '--death' },
  { key: 'other', label: 'Autres lieux', color: '--grey' },
];

export function originOf(geo) {
  const department = geo?.code?.slice(0, 2);
  if (department === '36') return 'indre';
  if (['19', '23', '87'].includes(department)) return 'correze';
  if (department === '78') return 'yvelines';
  if (['75', '77', '91', '92', '93', '94', '95'].includes(department)) return 'paris';
  return 'other';
}

export function birthStep(data, id) {
  const birth = birthOf(data, id);
  if (!birth?.geo || !birth.years || !Number.isFinite(birth.years.min) || !Number.isFinite(birth.years.max)) return null;
  return { id, name: fullName(data.people.get(id)), year: Math.round((birth.years.min + birth.years.max) / 2), approximate: birth.years.approximate, date: birth.date, geo: birth.geo };
}

export function buildAncestryStory(data, rootId) {
  const families = createFamilyIndex(data);
  const members = ancestorsOf(data.graph, rootId);
  const childTowardRoot = new Map(), queue = [rootId], seen = new Set([rootId]);
  for (const child of queue) {
    const family = data.graph.getPersonParentFamily(child);
    if (!family) continue;
    for (const parent of data.graph.getFamilyPartners(family)) {
      if (!parent || seen.has(parent)) continue;
      seen.add(parent); childTowardRoot.set(parent, child); queue.push(parent);
    }
  }
  const root = birthStep(data, rootId);
  const routes = [], omitted = [];
  for (const id of members) {
    if (id === rootId) continue;
    const start = birthStep(data, id);
    if (!start) {
      const birth = birthOf(data, id);
      omitted.push({ id, name: fullName(data.people.get(id)), reason: !birth?.geo ? 'Lieu de naissance non localisé' : 'Date de naissance inconnue ou non bornée', birth });
      continue;
    }
    if (!root) { omitted.push({ id, name: start.name, reason: 'Naissance de la personne d’arrivée incomplète', birth: birthOf(data, id) }); continue; }
    const steps = [start]; let child = childTowardRoot.get(id), gap = 0;
    while (child) {
      const step = birthStep(data, child);
      if (step) { steps.push({ ...step, gap }); gap = 0; } else gap++;
      if (child === rootId) break;
      child = childTowardRoot.get(child);
    }
    if (steps.at(-1)?.id !== rootId || steps.some((s, i) => i && s.year < steps[i - 1].year)) {
      omitted.push({ id, name: start.name, reason: 'Chronologie ou chaîne de filiation à vérifier', birth: birthOf(data, id) }); continue;
    }
    routes.push({ id, name: start.name, origin: originOf(start.geo), branchKeys: families.get(id).map(b=>b.key), start, steps, approximate: steps.some(s => s.approximate || s.gap) });
  }
  const minYear = routes.length ? Math.min(...routes.map(r => r.start.year)) : root?.year || 1500;
  const maxYear = root?.year || minYear + 1;
  const firstByOrigin = Object.fromEntries(ORIGINS.map(o => [o.key, routes.filter(r => r.origin === o.key).reduce((min, r) => Math.min(min, r.start.year), Infinity)]));
  return { rootId, rootName: fullName(data.people.get(rootId)), referenceName: fullName(data.people.get(data.defaultPerson)), branches: data.branches, root, members, routes, omitted, minYear, maxYear: Math.max(minYear + 1, maxYear), firstByOrigin, canPlay: Boolean(root && routes.length) };
}

export function routeAtYear(route, year) {
  if (year < route.start.year) return null;
  const steps = route.steps;
  let index = 0;
  while (index + 1 < steps.length && steps[index + 1].year <= year) index++;
  const from = steps[index], to = steps[index + 1];
  if (!to) return { lat: from.geo.lat, lon: from.geo.lon, from, to: null, progress: 1, arrived: true, reached: steps };
  const progress = Math.max(0, Math.min(1, (year - from.year) / Math.max(1, to.year - from.year)));
  return { lat: from.geo.lat + (to.geo.lat - from.geo.lat) * progress, lon: from.geo.lon + (to.geo.lon - from.geo.lon) * progress, from, to, progress, arrived: false, reached: steps.slice(0, index + 1) };
}

export function ancestryFrame(story, year) {
  const points = [], counts = Object.fromEntries(ORIGINS.map(o => [o.key, 0]));
  for (const route of story.routes) {
    const position = routeAtYear(route, year);
    if (position) { points.push({ route, ...position }); counts[route.origin]++; }
  }
  return { year, points, counts, appeared: points.length, arrived: points.filter(p => p.arrived).length };
}
