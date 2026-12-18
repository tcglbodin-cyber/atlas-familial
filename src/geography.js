const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\bST\b/g, 'SAINT').replace(/\bSTE\b/g, 'SAINTE').replace(/[^A-Z0-9]/g, '');
const aliases = new Map([['CLICHYLAGARENNE', 'CLICHY']]);

export function createPlaceResolver(communes = []) {
  const names = new Map();
  for (const c of communes) {
    const key = normalize(c.nom);
    if (!names.has(key)) names.set(key, []);
    names.get(key).push(c);
  }
  return place => {
    const parts = place.split(',').map(p => p.trim());
    if (parts.some(p => /^(USA|UNITED STATES|ETATS.UNIS|ALGERIE|ALGERIA|BELGIQUE|BELGIUM|ALLEMAGNE|GERMANY|ESPAGNE|SPAIN|ITALIE|ITALY|ROYAUME.UNI|CANADA)$/i.test(p))) return null;
    const first = parts[0].replace(/\s*\(\d{2,3}\)\s*$/, '').replace(/\s+\d{1,2}(E|ER|EME)?(?:\s+ARRONDISSEMENT)?$/i, '');
    const key = normalize(first);
    let candidates = names.get(aliases.get(key) || key) || [];
    const postal = parts.find(p => /^\d{5}$/.test(p));
    const department = /\((\d{2,3})\)/.exec(parts[0])?.[1];
    if (department) candidates = candidates.filter(c => c.dept === department);
    if (postal && candidates.length > 1) candidates = candidates.filter(c => c.postal.includes(postal) || c.code === postal);
    if (candidates.length !== 1) return null;
    const c = candidates[0];
    return { canonical: c.nom, geo: { commune: c.nom, code: c.code, lon: c.lon, lat: c.lat, precision: 'centre communal' } };
  };
}
