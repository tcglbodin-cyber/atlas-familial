import './styles.css';
import './theme.css';
import { createChart, expanderKey } from 'topola/core';
import { createDetailedNodePlugin } from 'topola/presets';
import { select } from 'd3-selection';
import { zoom, zoomIdentity } from 'd3-zoom';
import L from 'leaflet';
import { loadGenealogy, branchMembers, scopedEvents, fullName, eventLabels, recordText, decodeGedcom, matchesPeriod, grandparentBranches } from './data.js';
import { birthOf, lifeLandmarks, timeDistribution, EVENT_KINDS } from './presentation.js';
import { createPlaceResolver } from './geography.js';
import { birthStep } from './ancestry.js';
import { MapLabels } from './map-labels.js';
import { AncestryPlayer } from './ancestry-player.js';
import { readLocalFile, storeLocalFile, forgetLocalFile } from './local-file.js';
import { branchStyle, createFamilyIndex, familySymbols } from './families.js';
import {openPreloadedTree} from './preloaded-tree.js';

async function main() {
const $ = s => document.querySelector(s);
const bundled = JSON.parse($('#bundled-data').textContent);
const preloadedResult = bundled.defaultTree ? await openPreloadedTree(bundled.defaultTree) : null;
if(preloadedResult)Object.assign(bundled,preloadedResult.payload);
if (bundled.geographyAsset) {
  $('#file-info').textContent = 'Chargement du fond géographique public…';
  const response = await fetch(bundled.geographyAsset);
  if (!response.ok) throw new Error('Le fond géographique public ne peut pas être chargé.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const reference = bytes[0]===31&&bytes[1]===139 ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json() : JSON.parse(new TextDecoder().decode(bytes));
  Object.assign(bundled, reference);
}
const resolvePlace = createPlaceResolver(bundled.communes || []);
const storageBase = (bundled.public ? 'atlas-public-v3:' : 'atlas-personal-v3:') + new URL('.',location.href).pathname;
const storageKey = storageBase + (bundled.defaultTree ? ':'+bundled.defaultTree.id : '');
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { saved = null; }
if(preloadedResult?.temporary)saved=null;
const stored = bundled.preloaded ? null : await readLocalFile(storageKey);
let filename = stored?.filename || bundled.filename;
let originalBytes = stored?.bytes || new TextEncoder().encode(bundled.source);
let data = loadGenealogy(stored ? decodeGedcom(stored.bytes) : bundled.source, bundled.locations, { resolvePlace, rootId: bundled.preloaded ? bundled.rootId : stored?.rootId || saved?.reference || bundled.rootId });
let isBundled = !stored && !preloadedResult?.temporary;
const state = { reference: data.defaultPerson, person: data.defaultPerson, branch: 'all', from: 1500, to: 2030, slots: ['tree', 'map', 'time'], generations: '3' };
try {
  if (saved && data.people.has(saved.person)) state.person = saved.person;
  if (data.branches.some(b => b.key === saved?.branch)) state.branch = saved.branch;
  if (Number.isInteger(saved?.from) && Number.isInteger(saved?.to) && saved.from > 0 && saved.to <= 3000 && saved.from < saved.to) { state.from = saved.from; state.to = saved.to; }
  if (saved?.slots?.length === 3 && new Set(saved.slots).size === 3 && saved.slots.every(s => ['tree', 'map', 'time'].includes(s))) state.slots = saved.slots;
  if (['3', '5', '8', 'all'].includes(saved?.generations)) state.generations = saved.generations;
} catch { /* Local preferences are optional. */ }
let chart, layout, clickTimer, collapsed = new Set(), baseGeneration = 0;
let members = branchMembers(data, state.branch), contextEvents = [], activePeople = new Set();
let mapMode = 'events', scopeBeforeAnimation, lastAnimationFrame, timelineScale, lastAnimationYear;
let familyIndex;
const svg = $('#tree-svg'), camera = $('#tree-camera'), treeHost = $('#topola-host');
const svgSelection = select(svg);
const treeZoom = zoom().scaleExtent([0.16, 2.4]).filter(event => !event.ctrlKey && !event.button).on('zoom', event => { camera.setAttribute('transform', event.transform); });
svgSelection.call(treeZoom).on('dblclick.zoom', null);
const map = L.map('map', { minZoom: 3, maxZoom: 13, zoomControl: true, attributionControl: true }).setView([46.6, 2.4], 4);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
map.createPane('base-geography').style.zIndex = 300;
map.createPane('birth-region').style.zIndex = 350;
map.createPane('birth-point').style.zIndex = 450;
L.geoJSON(bundled.france, { pane: 'base-geography', style: { color: css('--grey'), fillColor: css('--paper'), weight: 1, fillOpacity: 0.85 }, interactive: false }).addTo(map);
L.geoJSON(bundled.departments, { pane: 'base-geography', style: { color: css('--grey'), fillColor: css('--other'), weight: 0.7, fillOpacity: 0.045 }, interactive: false }).addTo(map);
const birthLayer = L.layerGroup().addTo(map);
const birthContours = new Map((bundled.birthContours?.features || []).map(f => [f.properties.code, f]));
const markers = L.layerGroup().addTo(map);
const cityLabels = new MapLabels(map);
const ancestryPlayer = new AncestryPlayer(map, { color: css, onFrame: onAncestryFrame, onMissing: showMissingAncestors, onLabels: (entries, reserved) => cityLabels.set(entries, reserved) });
map.attributionControl.addAttribution('Contours Natural Earth · IGN/INSEE');

function save() {
  if(bundled.preloaded && !isBundled)return;
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Still usable without storage. */ }
}
function message(text, error = false) {
  $('#message').textContent = text;
  $('#message').classList.toggle('error', error);
  $('#message').hidden = !text;
}
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function personButton(id, prefix = '', closeDialog = false) {
  const button = el('button', prefix + familySymbols(familyIndex.get(id) || []) + ' ' + fullName(data.people.get(id)), 'person-link');
  button.type = 'button';
  button.onclick = () => {
    if (closeDialog) { $('#person-dialog').close(); $('#event-dialog').close(); }
    selectPerson(id);
  };
  return button;
}
function updateScope() {
  members = mapMode === 'ancestry' ? ancestryPlayer.story.members : branchMembers(data, state.branch);
  contextEvents = scopedEvents(data, members, state.from, state.to);
  activePeople = new Set(contextEvents.flatMap(e => e.owners).filter(id => members.has(id)));
}
function fillPeople() {
  const picker = $('#person'); picker.replaceChildren();
  const ids = [...data.people.keys()];
  ids.sort((a, b) => fullName(data.people.get(a)).localeCompare(fullName(data.people.get(b)), 'fr'));
  let inside, outside;
  if(state.branch!=='all' && mapMode!=='ancestry') { inside=el('optgroup'); inside.label='Dans l’ascendance affichée'; outside=el('optgroup'); outside.label='Autres personnes de l’arbre — choisir enlève le filtre'; picker.append(inside,outside); }
  for (const id of ids) {
    const p = data.people.get(id), option = el('option', `${familySymbols(familyIndex.get(id))} ${fullName(p)} · ${p.birth?.date?.year || '?'}`);
    option.value = id; (inside ? members.has(id)?inside:outside : picker).append(option);
  }
  picker.value = state.person;
  $('#person-scope').textContent = `${data.people.size} personnes accessibles, quelle que soit la période`;
}
function initializeBranches() {
  familyIndex = createFamilyIndex(data);
  const picker = $('#branch'); picker.replaceChildren();
  const all = el('option', 'Toutes les branches'); all.value = 'all'; picker.append(all);
  for (const branch of data.branches) { const o = el('option', `${branchStyle(branch).symbol} ${branch.label} · ascendance`); o.value = branch.key; picker.append(o); }
  picker.disabled = !data.branches.length;
  $('#family-names').textContent = data.branches.length ? data.branches.map(b => b.label).join(' · ') : 'ARBRE · CARTE · TEMPS';
  const legend = $('.family-legend'); legend.replaceChildren();
  for (const branch of data.branches) { const item = el('span', branch.label); item.dataset.symbol=branchStyle(branch).symbol; item.style.setProperty('--key-color', `var(${branchStyle(branch).color})`); legend.append(item); }
  const unknown=el('span','Rattachement non établi'); unknown.dataset.symbol='○'; unknown.style.setProperty('--key-color','var(--grey)'); legend.append(unknown);
  $('#select-reference').title = `Revenir à ${fullName(data.people.get(data.defaultPerson))}`;
}
function updateHeader() {
  const branch = data.branches.find(b => b.key === state.branch);
  $('#branch').value = state.branch;
  $('#from-year').value = state.from; $('#to-year').value = state.to;
  $('#main-view').value = state.slots[0]; $('#generations').value = state.generations;
  $('#file-info').textContent = `${filename} · ${data.people.size} personnes · ${data.model.fams.length} familles`;
  $('#branch-description').textContent = mapMode === 'ancestry' ? `Ascendance de ${fullName(data.people.get(state.person))}` : branch ? `${branch.label} · ascendance de ${fullName(data.people.get(branch.anchor))}` : 'Toutes les branches';
  $('#context-count').textContent = `${members.size} personnes · ${contextEvents.length} événements, dont ${contextEvents.filter(e => e.geo).length} localisés · ${state.from}–${state.to}`;
  const jobs = data.model.indis.reduce((n, p) => n + (p.occupations?.length || 0), 0);
  $('#quality-info').textContent = `${jobs} mentions de profession conservées. ${data.reclassified ? `${data.reclassified} libellés de profession reclassés à la lecture. ` : ''}${data.events.filter(e => !e.geo).length} événements sans coordonnées restent accessibles dans les fiches. ${data.branches.length ? '' : 'Choisissez une personne et définissez-la comme référence pour calculer les branches de ses grands-parents.'}`;
  $('#branch').disabled = mapMode === 'ancestry' || !data.branches.length;
  $('#from-year').disabled = $('#to-year').disabled = mapMode === 'ancestry';
  $('#filters button[type="submit"]').disabled = mapMode === 'ancestry';
  document.querySelectorAll('[data-century]').forEach(button => button.disabled = mapMode === 'ancestry');
  $('#forget-file').hidden = isBundled;
  $('#restore-default').hidden = !bundled.preloaded;
  $('#lock-default').hidden = !bundled.defaultTree;
  $('#protected-tree-about').hidden = !bundled.defaultTree;
  $('#forget-file').textContent = bundled.preloaded ? 'Fermer le GEDCOM temporaire et retrouver mon arbre' : 'Oublier le fichier conservé sur cet appareil';
}

function createTree() {
  chart?.dispose(); collapsed = new Set(); baseGeneration = 0;
  const scheme = {
    id: 'selection',
    classifyPerson: ({ personId }) => personId === state.person ? 'chosen-person' : !members.has(personId) ? 'outside-branch' : activePeople.has(personId) ? 'active-person' : 'without-event',
    getCss: scope => `${scope} .chosen-person .frame {stroke:var(--primary);stroke-width:3px} ${scope} .chosen-person .background {fill:var(--primary-soft)} ${scope} .outside-branch {opacity:.62} ${scope} .without-event .frame {stroke-dasharray:3 2}`,
  };
  const familyScheme = {
    id: 'families',
    classifyPerson: ({ personId }) => { const branch = familyIndex.get(personId)?.[0]; return branch ? 'family-' + branch.key : undefined; },
    getCss: scope => data.branches.map(b => { const color = branchStyle(b).color; return `${scope} .family-${b.key}:not(.chosen-person) .frame {stroke:var(${color});stroke-width:1.6px} ${scope} .family-${b.key}:not(.chosen-person) .background {fill:color-mix(in srgb,var(${color}) 5%,var(--paper))}`; }).join(' '),
  };
  const displayModel = { ...data.model, indis: data.model.indis.map(p => ({ ...p, firstName: `${familySymbols(familyIndex.get(p.id))} ${p.firstName || ''}`, images: [] })) };
  const plugin = createDetailedNodePlugin({ model: displayModel, locale: 'fr', hideId: true, hideSex: true, showOccupations: true });
  chart = createChart({ svg: treeHost, config: {
    graph: data.graph, chart: 'hourglass', direction: 'down', nodePlugin: plugin, animate: false, updateSvgSize: false, expanders: true, keyboard: true,
    maxAncestorGenerations: 3, maxDescendantGenerations: 2, schemes: [familyScheme, scheme],
    theme: { fontFamily: 'system-ui, sans-serif', generationSpacing: 65, siblingSpacing: 28, linkColor: 'var(--grey)', boxFill: 'var(--paper)', underlayFill: 'var(--paper)', boxStroke: 'var(--line)', boxStrokeWidth: 1.25, textColor: 'var(--ink)', cornerRadius: 7, minWidth: 125,
      roles: { name: { fontSize: 14, fontWeight: 600, lineHeight: 19, align: 'center' }, details: { fontSize: 12, lineHeight: 17, align: 'start' }, id: { fontSize: 11, lineHeight: 15, align: 'start' } },
    },
    expanderLabel: info => info.slot === 'children' ? 'Afficher ou replier les enfants' : 'Afficher ou replier les parents',
    onPersonClick: info => {
      clearTimeout(clickTimer);
      if (info.event.detail >= 2) selectPerson(info.id, { detail: true, generation: info.generation });
      else if (info.event.detail === 0) selectPerson(info.id, { generation: info.generation });
      else clickTimer = setTimeout(() => selectPerson(info.id, { generation: info.generation }), 270);
    },
    onExpanderClick: ({ nodeId, slot }) => { const key = expanderKey(nodeId, slot); if (collapsed.has(key)) collapsed.delete(key); else collapsed.add(key); drawTree(); },
    onLayout: next => { layout = next; const visible = new Set(next.nodes.flatMap(n => [n.indiId, n.spouseId]).filter(Boolean)); $('#tree-count').textContent = `${visible.size} personnes dessinées sur ${data.people.size}`; },
  }});
}
function drawTree() {
  const count = state.generations === 'all' ? undefined : Number(state.generations);
  chart.patchConfig({ maxAncestorGenerations: count, maxDescendantGenerations: 2 }, { startIndi: state.person, baseGeneration, collapsed }, { animate: false });
  if (!layout) layout = chart.update({ startIndi: state.person, baseGeneration, collapsed }).layout;
}
function centerTree() {
  if (!layout) return;
  const rootNode = layout.nodes.find(n => n.isRoot);
  const region = rootNode?.regions.find(r => r.kind === 'person' && r.id === state.person);
  const x = layout.origin[0] + (rootNode?.x || 0) + (region ? region.x + region.width / 2 : 0);
  const y = layout.origin[1] + (rootNode?.y || 0) + (region ? region.y + region.height / 2 : 0);
  svgSelection.call(treeZoom.transform, zoomIdentity.translate(svg.clientWidth / 2 - x, svg.clientHeight * 0.58 - y));
}
function fitTree() {
  if (!layout?.size[0]) return;
  const k = Math.max(.16, Math.min(1, (svg.clientWidth - 30) / layout.size[0], (svg.clientHeight - 30) / layout.size[1]));
  svgSelection.call(treeZoom.transform, zoomIdentity.translate((svg.clientWidth - layout.size[0] * k) / 2, (svg.clientHeight - layout.size[1] * k) / 2).scale(k));
}
function showEvents(events, heading) {
  $('#event-title').textContent = heading;
  const body = $('#event-body'); body.replaceChildren();
  for (const event of events) {
    const row = el('div', undefined, 'dialog-event');
    row.append(el('strong', `${eventLabels[event.tag] || event.tag} · ${event.date || 'Date inconnue'}`), el('p', event.place || 'Lieu non renseigné'));
    for (const id of event.owners) row.append(personButton(id, '', true));
    body.append(row);
  }
  $('#event-dialog').showModal();
}
function drawMap() {
  markers.clearLayers();
  if (mapMode === 'ancestry') { birthLayer.clearLayers(); updateBirthBanner(); $('#map-places').textContent='Lieux'; if (!ancestryPlayer.active) ancestryPlayer.activate(); else ancestryPlayer.render(); return; }
  const groups = new Map();
  for (const event of contextEvents) {
    if (!event.geo) continue;
    const key = event.geo.code;
    if (!groups.has(key)) groups.set(key, { ...event.geo, events: [] });
    groups.get(key).events.push(event);
  }
  for (const group of groups.values()) {
    const marker = L.circleMarker([group.lat, group.lon], { radius: Math.min(16, 4 + Math.sqrt(group.events.length)), color: css('--other'), fillColor: css('--other'), fillOpacity: .55, weight: 1 }).addTo(markers);
    marker.bindTooltip(`${group.commune} · ${group.events.length} événement(s)`);
    const popup = el('div'); popup.append(el('h3', `${group.commune} · ${group.events.length} événements`));
    const people = [...new Set(group.events.flatMap(e => e.owners))].sort((a, b) => fullName(data.people.get(a)).localeCompare(fullName(data.people.get(b)), 'fr'));
    for (const id of people) popup.append(personButton(id));
    const acts = el('button', 'Voir les événements'); acts.type = 'button'; acts.onclick = () => { map.closePopup(); showEvents(group.events, group.commune); }; popup.append(acts);
    marker.bindPopup(popup, { maxHeight: 240, maxWidth: 310 });
    const path = marker.getElement();
    path?.setAttribute('role', 'button'); path?.setAttribute('tabindex', '0'); path?.setAttribute('aria-label', `${group.commune}, ${group.events.length} événements`);
    path?.addEventListener('keydown', e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); marker.openPopup(); } });
    if (group.events.some(e => e.owners.includes(state.person))) L.circleMarker([group.lat, group.lon], { radius: Math.min(21, 9 + Math.sqrt(group.events.length)), color: css('--selected'), weight: 2.5, fill: false, interactive: false }).addTo(markers);
  }
  drawBirthplace();
  cityLabels.set([...groups.values()].map(g=>({...g,priority:g.events.length})), birthOf(data,state.person)?.geo);
  $('#map-places').textContent = `Lieux (${groups.size})`;
}
function updateBirthBanner() {
  const birth = birthOf(data, state.person);
  const located = Boolean(birth?.geo);
  $('#birth-caption').textContent = `Naissance de ${fullName(data.people.get(state.person))}`;
  $('#map-birth').classList.toggle('unlocated', !located);
  $('#birth-place').textContent = birth?.geo?.commune || birth?.place || 'Lieu non renseigné';
  $('#birth-period').textContent = !located ? (birth?.place ? 'Position à préciser' : '') : birth.years && !matchesPeriod(birth, state.from, state.to) ? 'Naissance hors période affichée' : '';
  return birth;
}
function drawBirthplace() {
  birthLayer.clearLayers();
  const birth = updateBirthBanner(), located = Boolean(birth?.geo);
  if (!located) return;
  const feature = birthContours.get(birth.geo.code);
  if (feature) {
    const area = L.geoJSON(feature, { pane: 'birth-region', interactive: false, style: { color: css('--birth'), fillColor: css('--birth'), fillOpacity: .26, weight: 2, className: 'birth-area' } }).addTo(birthLayer);
    area.eachLayer(layer => layer.getElement()?.setAttribute('data-birth-commune', birth.geo.code));
  }
  const point = L.circleMarker([birth.geo.lat, birth.geo.lon], { pane: 'birth-point', radius: 7, color: css('--paper'), weight: 3, fillColor: css('--birth'), fillOpacity: 1, interactive: false }).addTo(birthLayer);
  point.getElement()?.setAttribute('data-birth-point', birth.geo.code);
  point.getElement()?.setAttribute('data-birth-person', state.person);
  point.bindTooltip(`Naissance · ${birth.geo.commune}`, { permanent: true, direction: 'top', offset: [0, -11], className: 'birth-label' }).openTooltip();
}
function focusBirthplace() {
  const birth = birthOf(data, state.person);
  if (!birth?.geo) {
    map.fitBounds(regions.france, { padding: [12, 12], animate: false });
    return false;
  }
  const feature = birthContours.get(birth.geo.code);
  if (feature) map.fitBounds(L.geoJSON(feature).getBounds().pad(.8), { padding: [25, 25], maxZoom: 10, animate: false });
  else map.setView([birth.geo.lat, birth.geo.lon], 8, { animate: false });
  return true;
}
function drawTimeline() {
  const host = $('#timeline'), W = host.clientWidth, H = host.clientHeight;
  if (!W || !H) return;
  host.replaceChildren();
  const NS = 'http://www.w3.org/2000/svg', left = 36, right = 15, top = 26, bottom = W < 450 ? 25 : 31;
  const add = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; host.append(n); return n; };
  const distribution = timeDistribution(contextEvents, state.from, state.to, Math.max(3, Math.floor((W - left - right) / 46)));
  const maxCount = Math.max(1, ...distribution.buckets.map(b => b.items.length));
  const magnitude = 10 ** Math.floor(Math.log10(maxCount));
  const maximum = Math.ceil(maxCount / (magnitude / 2)) * (magnitude / 2);
  const plotHeight = Math.max(24, H - top - bottom);
  const y = count => H - bottom - count / maximum * plotHeight;
  const width = (W - left - right) / distribution.buckets.length;
  timelineScale = { W, H, left, right, top, bottom, width, buckets: distribution.buckets };
  const ticks = [...new Set([0, Math.round(maximum / 2), maximum])];
  for (const count of ticks) {
    add('line', { x1: left, x2: W - right, y1: y(count), y2: y(count), class: 'tick-line' });
    add('text', { x: left - 7, y: y(count) + 4, 'text-anchor': 'end', class: 'axis-label' }, count);
  }
  add('text', { x: left, y: 12, class: 'axis-label' }, 'Événements');
  distribution.buckets.forEach((bucket, index) => {
    const center = left + (index + .5) * width, barWidth = Math.max(4, width * .62);
    let sum = 0;
    for (const kind of EVENT_KINDS) {
      const items = bucket.groups[kind.key]; if (!items.length) continue;
      const label = `${items.length} ${kind.label.toLowerCase()} · ${bucket.from}–${bucket.to}`;
      const chosen = items.some(e => e.owners.includes(state.person));
      const bar = add('rect', { x: center - barWidth / 2, y: y(sum + items.length), width: barWidth, height: y(sum) - y(sum + items.length), fill: css(kind.color), class: 'time-bar' + (chosen ? ' selected' : ''), role: 'button', tabindex: 0, 'aria-label': label, 'data-count': items.length, 'data-category': kind.key });
      const title = document.createElementNS(NS, 'title'); title.textContent = label + (chosen ? ` · comprend un événement de ${fullName(data.people.get(state.person))}` : ''); bar.append(title);
      bar.onclick = () => showEvents(items, `${kind.label} · ${bucket.from}–${bucket.to}`);
      bar.onkeydown = e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); bar.onclick(); } };
      sum += items.length;
    }
    if (sum) add('text', { x: center, y: y(sum) - 7, 'text-anchor': 'middle', class: 'bar-count' }, sum);
    add('text', { x: center, y: H - 8, 'text-anchor': 'middle', class: 'axis-label' }, bucket.from);
  });
  if (!distribution.total) add('text', { x: (left + W - right) / 2, y: top + plotHeight / 2, 'text-anchor': 'middle', class: 'empty-label' }, 'Aucun événement à année précise dans cette période');
  const interval = distribution.step === 1 ? 'un an' : `${distribution.step} ans`;
  $('#time-explanation').textContent = `1 barre = ${interval} · hauteur = nombre d’événements · nombre au-dessus = total`;
  for (const [id, items, label] of [['#time-imprecise', distribution.imprecise, 'date(s) imprécise(s)'], ['#time-undated', distribution.undated, 'sans date']]) {
    const button = $(id); button.hidden = !items.length; button.textContent = `${items.length} ${label} · voir`;
    button.onclick = () => showEvents(items, label === 'sans date' ? 'Événements sans date' : 'Dates imprécises, non attribuées à une année exacte');
  }
  document.querySelectorAll('[data-century]').forEach(button => { const year = Number(button.dataset.century); button.setAttribute('aria-pressed', String(state.from === year && state.to === year + 99)); });
  $('#time-caption').textContent = `${distribution.total} événements à année précise · contour foncé : personne choisie · clic : détails`;
  drawLandmarks();
  paintAncestryCursor();
}
function drawLandmarks() {
  const host = $('#person-landmarks'); host.replaceChildren();
  host.append(el('p', `Repères de ${fullName(data.people.get(state.person))}`, 'landmark-name'));
  const list = el('div', undefined, 'landmark-items');
  const events = lifeLandmarks(data, state.person);
  for (const event of events) {
    const kind = EVENT_KINDS.find(k => k.key === event.tag);
    const button = el('button', undefined, 'landmark'); button.type = 'button'; button.style.setProperty('--event-color', `var(${kind.color})`);
    button.append(el('strong', kind.singular), el('span', event.date || 'Date inconnue'), el('small', event.geo?.commune || event.place || 'Lieu non renseigné'));
    if (event.years && !matchesPeriod(event, state.from, state.to)) button.append(el('small', 'Hors période affichée'));
    button.onclick = () => showEvents([event], `${kind.singular} · ${fullName(data.people.get(state.person))}`);
    list.append(button);
  }
  if (!events.length) list.append(el('span', 'Aucun repère daté renseigné', 'muted'));
  host.append(list);
}
function updateSelection() {
  const p = data.people.get(state.person);
  $('#selected-name').textContent = fullName(p);
  const events = data.events.filter(e => e.owners.includes(p.id));
  const birth = events.find(e => e.tag === 'BIRT'), death = events.find(e => e.tag === 'DEAT');
  $('#selected-dates').textContent = [birth && `Naissance : ${birth.date || 'date inconnue'}${birth.place ? ' · ' + birth.place : ''}`, death && `Décès : ${death.date || 'date inconnue'}${death.place ? ' · ' + death.place : ''}`].filter(Boolean).join(' — ') || 'Dates non renseignées';
  $('#selected-jobs').textContent = p.occupations?.length ? 'Profession : ' + p.occupations.join(' ; ') : 'Profession non renseignée';
  const relatives = $('#relatives'); relatives.replaceChildren();
  const parents = data.graph.getPersonParentFamily(p.id);
  if (parents) for (const id of data.graph.getFamilyPartners(parents).filter(Boolean)) relatives.append(personButton(id, 'Parent : '));
  const partners = new Set();
  for (const family of data.graph.getPersonSpouseFamilies(p.id)) for (const id of data.graph.getFamilyPartners(family)) if (id && id !== p.id) partners.add(id);
  for (const id of partners) relatives.append(personButton(id, 'Conjoint : '));
}
function showDetail() {
  const p = data.people.get(state.person), raw = data.records.get(p.id), body = $('#detail-body'); body.replaceChildren();
  $('#detail-name').textContent = fullName(p);
  const appendSection = title => { body.append(el('h3', title)); };
  appendSection('Professions');
  body.append(el('p', p.occupations?.length ? p.occupations.join(' ; ') : 'Non renseignées'));
  appendSection('Événements');
  for (const event of data.events.filter(e => e.owners.includes(p.id))) {
    const row = el('div', undefined, 'dialog-event');
    row.append(el('strong', eventLabels[event.tag] || event.tag), el('p', `${event.date || 'Date inconnue'} · ${event.place || 'Lieu non renseigné'}`));
    if (event.geo) row.append(el('p', `Position : centre de ${event.geo.commune}`, 'muted'));
    body.append(row);
  }
  appendSection('Famille');
  const relatives = el('div');
  const parentFamily = data.graph.getPersonParentFamily(p.id);
  if (parentFamily) for (const id of data.graph.getFamilyPartners(parentFamily).filter(Boolean)) relatives.append(personButton(id, 'Parent : ', true));
  const seen = new Set();
  for (const family of data.graph.getPersonSpouseFamilies(p.id)) {
    for (const id of data.graph.getFamilyPartners(family).filter(id => id && id !== p.id)) { if (!seen.has(id)) relatives.append(personButton(id, 'Conjoint : ', true)); seen.add(id); }
    for (const id of data.graph.getFamilyChildren(family)) { if (!seen.has(id)) relatives.append(personButton(id, 'Enfant : ', true)); seen.add(id); }
  }
  body.append(relatives);
  for (const note of raw?.children.filter(n => n.tag === 'NOTE') || []) {
    appendSection('Note');
    const target = /^@(.+)@$/.exec(note.value);
    body.append(el('p', recordText(target ? data.records.get(target[1]) || note : note), 'note'));
  }
  const disclosure = el('details'); disclosure.append(el('summary', 'Données GEDCOM de cette personne'));
  function rawLines(node, level = 0) { return `${level} ${node.id ? '@' + node.id + '@ ' : ''}${node.tag}${node.value ? ' ' + node.value : ''}\n` + node.children.map(c => rawLines(c, level + 1)).join(''); }
  disclosure.append(el('pre', raw ? rawLines(raw) : 'Aucune donnée')); body.append(disclosure);
  if (!$('#person-dialog').open) $('#person-dialog').showModal();
}
function showMissingAncestors(items) {
  $('#event-title').textContent = 'Ancêtres dont la position ou la chronologie est à compléter';
  const body = $('#event-body'); body.replaceChildren();
  for (const item of items) { const row = el('div', undefined, 'dialog-event'); row.append(personButton(item.id, '', true), el('p', item.reason), el('p', [item.birth?.date, item.birth?.place].filter(Boolean).join(' · '), 'muted')); body.append(row); }
  $('#event-dialog').showModal();
}
function onAncestryFrame(frame) {
  lastAnimationFrame = frame;
  paintAncestryCursor();
  const year = Math.floor(frame.year);
  if (lastAnimationYear !== year) {
    lastAnimationYear = year;
    for (const region of treeHost.querySelectorAll('[data-topola-region^="person:"]')) {
      const id = region.getAttribute('data-topola-region').slice(7), birth = birthStep(data, id);
      region.classList.toggle('animation-future', id !== state.person && Boolean(birth && birth.year > year));
    }
  }
}
function paintAncestryCursor() {
  $('#timeline').querySelector('.ancestry-cursor')?.remove();
  if (mapMode !== 'ancestry' || !lastAnimationFrame || !timelineScale) return;
  const s = timelineScale, year = lastAnimationFrame.year;
  const index = s.buckets.findIndex(b => year >= b.from && year < b.to + 1);
  if (index < 0) return;
  const bucket = s.buckets[index], x = s.left + (index + (year - bucket.from) / (bucket.to - bucket.from + 1)) * s.width;
  const ns = 'http://www.w3.org/2000/svg', group = document.createElementNS(ns,'g'); group.setAttribute('class','ancestry-cursor'); group.setAttribute('aria-hidden','true');
  const line = document.createElementNS(ns,'line'); for (const [k,v] of Object.entries({x1:x,x2:x,y1:s.top,y2:s.H-s.bottom})) line.setAttribute(k,v);
  const label = document.createElementNS(ns,'text'); label.setAttribute('x',Math.max(45,Math.min(s.W-25,x))); label.setAttribute('y',22); label.setAttribute('text-anchor','middle'); label.textContent = Math.floor(year);
  group.append(line,label); $('#timeline').append(group);
}
function setMapMode(mode) {
  if (mode === mapMode) return;
  if (mode === 'ancestry') { scopeBeforeAnimation = {from:state.from,to:state.to,branch:state.branch}; mapMode = mode; promote('map'); }
  else {
    ancestryPlayer.deactivate(); mapMode = 'events'; lastAnimationFrame = null; lastAnimationYear = null;
    treeHost.querySelectorAll('.animation-future').forEach(el => el.classList.remove('animation-future'));
    if (scopeBeforeAnimation) { Object.assign(state,scopeBeforeAnimation); scopeBeforeAnimation = null; if (!branchMembers(data,state.branch).has(state.person)) state.branch = 'all'; }
  }
  $('#map-events').setAttribute('aria-pressed',String(mode==='events')); $('#map-ancestry').setAttribute('aria-pressed',String(mode==='ancestry'));
  $('#map-context-key').textContent = mode==='ancestry' ? 'Points colorés : origines ancestrales transmises' : 'Autres points : événements de la branche';
  render({focusBirth:mode==='events'});
  if(mode==='ancestry') requestAnimationFrame(()=>$('#ancestry-player').scrollIntoView({block:'start',behavior:'instant'}));
}
let birthFocusFrame;
function render({ center = false, focusBirth = false } = {}) {
  let newStory = false;
  if (mapMode === 'ancestry') {
    newStory = ancestryPlayer.prepare(data,state.person);
    if (newStory) { state.from = ancestryPlayer.story.minYear; state.to = ancestryPlayer.story.maxYear; state.branch = 'all'; lastAnimationYear = null; }
  }
  updateScope(); updateHeader(); fillPeople(); drawTree(); drawMap(); drawTimeline(); updateSelection();
  if (center) centerTree();
  cancelAnimationFrame(birthFocusFrame);
  if (focusBirth && mapMode === 'events') birthFocusFrame = requestAnimationFrame(focusBirthplace);
  if (newStory) requestAnimationFrame(()=>ancestryPlayer.fit());
  save();
}
function selectPerson(id, { detail = false, generation } = {}) {
  if (!data.people.has(id)) return;
  clearTimeout(clickTimer); message('');
  if (!members.has(id)) state.branch = 'all';
  state.person = id; collapsed = new Set(); baseGeneration = generation ?? 0;
  render({ center: true, focusBirth: true });
  if (detail) showDetail();
}
function updatePanels() {
  const mapExtent = map.getBounds();
  state.slots.forEach((kind, index) => {
    const panel = $(`#${kind}-panel`);
    panel.style.gridColumn = index === 0 ? '1' : '2';
    panel.style.gridRow = index === 0 ? '1 / span 2' : String(index);
    panel.classList.toggle('is-primary', index === 0);
    panel.querySelector('[data-promote]').hidden = index === 0;
  });
  $('#main-view').value = state.slots[0];
  requestAnimationFrame(() => { map.invalidateSize({ pan: true, animate: false }); if (state.slots[0] === 'map') { if(mapMode==='ancestry') ancestryPlayer.fit(); else map.fitBounds(mapExtent, { padding: [12, 12], animate: false }); } drawTimeline(); centerTree(); cityLabels.draw(); });
  save();
}
function promote(kind) {
  const index = state.slots.indexOf(kind);
  if (index > 0) [state.slots[0], state.slots[index]] = [state.slots[index], state.slots[0]];
  updatePanels();
}
function setPeriod(from, to) {
  if (mapMode === 'ancestry') return;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > 3000 || from >= to) { message('Choisissez deux années entières entre 1 et 3000, dans l’ordre chronologique.', true); return; }
  state.from = from; state.to = to; message(''); render();
}
$('#filters').onsubmit = e => { e.preventDefault(); setPeriod(Number($('#from-year').value), Number($('#to-year').value)); };
$('#branch').onchange = e => { state.branch = e.target.value; const branch = data.branches.find(b => b.key === state.branch); if (branch) state.person = branch.anchor; collapsed = new Set(); baseGeneration = 0; message(''); render({ center: true, focusBirth: true }); };
$('#person').onchange = e => selectPerson(e.target.value);
$('#main-view').onchange = e => promote(e.target.value);
document.querySelectorAll('[data-promote]').forEach(button => button.onclick = () => promote(button.dataset.promote));
document.querySelectorAll('[data-century]').forEach(button => button.onclick = () => { const year = Number(button.dataset.century); setPeriod(year, year + 99); });
$('#generations').onchange = e => { state.generations = e.target.value; collapsed = new Set(); drawTree(); centerTree(); save(); };
$('#center-tree').onclick = centerTree; $('#fit-tree').onclick = fitTree;
$('#show-detail').onclick = showDetail;
$('#reset').onclick = () => { if(mapMode==='ancestry') setMapMode('events'); state.person = data.defaultPerson; state.branch = 'all'; state.from = 1500; state.to = 2030; state.generations = '3'; collapsed = new Set(); baseGeneration = 0; message(''); render({ center: true }); map.fitBounds([[41.3, -5.3], [51.2, 9.8]], { padding: [12, 12], animate: false }); };
$('#map-events').onclick = () => setMapMode('events');
$('#map-ancestry').onclick = () => setMapMode('ancestry');
$('#start-ancestry').onclick = () => { setMapMode('ancestry'); $('#ancestry-player').scrollIntoView({block:'start'}); };
$('#select-reference').onclick = () => { state.branch='all'; selectPerson(data.defaultPerson); };
$('#map-places').onclick = () => {
  const events = mapMode==='ancestry' ? data.events.filter(e=>ancestryPlayer.story.members.has(e.owners[0])&&e.tag==='BIRT') : contextEvents;
  const groups = new Map(); for(const event of events) if(event.geo) { if(!groups.has(event.geo.code)) groups.set(event.geo.code,{geo:event.geo,events:[]}); groups.get(event.geo.code).events.push(event); }
  $('#event-title').textContent = 'Lieux connus'; const body=$('#event-body'); body.replaceChildren();
  for(const group of [...groups.values()].sort((a,b)=>a.geo.commune.localeCompare(b.geo.commune,'fr'))) { const row=el('div',undefined,'dialog-event'); const button=el('button',`${group.geo.commune} · ${group.events.length} événements`); button.type='button'; button.onclick=()=>{ $('#event-dialog').close(); map.setView([group.geo.lat,group.geo.lon],9,{animate:false}); }; row.append(button); body.append(row); }
  $('#event-dialog').showModal();
};
$('#set-reference').onclick = async () => {
  if(mapMode==='ancestry') setMapMode('events');
  data.defaultPerson = state.reference = state.person; data.branches = grandparentBranches(data.graph,data.people,state.person); state.branch='all';
  layout=null; initializeBranches(); createTree(); render({center:true,focusBirth:true});
  if(!bundled.preloaded)try { await storeLocalFile({filename,bytes:originalBytes,rootId:state.reference},storageKey); isBundled=false; updateHeader(); } catch { /* Preferences still work for this session. */ }
  message(`Les branches sont calculées depuis les grands-parents de ${fullName(data.people.get(state.person))}.`);
};
$('#refresh-app').onclick = () => location.reload();
$('#restore-default').onclick = () => {localStorage.removeItem(storageKey);location.reload();};
$('#lock-default').onclick = async () => {await forgetLocalFile(preloadedResult.cacheKey);await forgetLocalFile(storageKey);if(storageKey!==storageBase)await forgetLocalFile(storageBase);localStorage.removeItem(storageKey);const url=new URL(location.href);url.hash='';history.replaceState(null,'',url);location.reload();};
$('#forget-file').onclick = async () => { await forgetLocalFile(storageKey); localStorage.removeItem(storageKey); location.reload(); };
const regions = { france: [[41.3, -5.3], [51.2, 9.8]], indre: [[46.7, .9], [47.3, 1.95]], correze: [[45.1, 1.1], [46.05, 2.8]], paris: [[48.4, 1.5], [49.1, 2.65]] };
document.querySelectorAll('[data-region]').forEach(button => button.onclick = () => map.fitBounds(regions[button.dataset.region], { padding: [15, 15], animate: false }));
$('#map-person').onclick = () => {
  if(mapMode==='ancestry') { ancestryPlayer.fit(); return; }
  if (!focusBirthplace()) message('Le lieu de naissance de cette personne n’est pas localisé. Les informations connues restent dans sa fiche.');
  else message('');
};
$('#download-file').onclick = () => {
  const url = URL.createObjectURL(new Blob([originalBytes], { type: 'application/octet-stream' }));
  const a = el('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('#open-file').onclick = () => $('#file-input').click();
$('#file-input').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const bytes = await file.arrayBuffer();
    const next = loadGenealogy(decodeGedcom(bytes), bundled.locations, {resolvePlace});
    if(mapMode==='ancestry') setMapMode('events');
    data = next; filename = file.name; originalBytes = bytes; isBundled = false;
    state.reference = state.person = data.defaultPerson; state.branch = 'all'; state.from = 1500; state.to = 2030;
    layout = null; initializeBranches(); createTree(); render({ center: true, focusBirth: true });
    let remembered = false;
    if(!bundled.preloaded)try { await storeLocalFile({filename,bytes,rootId:state.reference},storageKey); remembered = true; } catch { /* Session-only fallback. */ }
    message(`${data.people.size} personnes chargées localement.${data.reclassified ? ` ${data.reclassified} professions reclassées pour l’affichage.` : ''} ${remembered?'Fichier conservé sur cet appareil.':'Fichier chargé pour cette session seulement.'} ${bundled.preloaded?'« Mon arbre » retrouve votre généalogie préchargée.':'Choisissez votre personne de référence, puis « Définir comme référence familiale ».'}`);
  } catch (error) { message(`Impossible d’ouvrir ce fichier : ${error.message}`, true); }
  e.target.value = '';
};
let timeDrag;
$('#timeline').addEventListener('pointerdown', e => {
  if(mapMode==='ancestry') return;
  if (e.button || e.target.closest('.time-bar')) return;
  e.preventDefault(); timeDrag = { x: e.clientX, from: state.from, to: state.to, moved: false };
  e.currentTarget.setPointerCapture(e.pointerId);
});
$('#timeline').addEventListener('pointermove', e => {
  if (!timeDrag) return;
  const delta = e.clientX - timeDrag.x;
  if (Math.abs(delta) < 4 && !timeDrag.moved) return;
  timeDrag.moved = true;
  const shift = Math.round(-delta / $('#timeline').clientWidth * (timeDrag.to - timeDrag.from));
  const width = timeDrag.to - timeDrag.from;
  state.from = Math.max(1, Math.min(3000 - width, timeDrag.from + shift)); state.to = state.from + width;
  updateScope(); drawTimeline(); $('#from-year').value = state.from; $('#to-year').value = state.to;
});
$('#timeline').addEventListener('pointerup', () => { if (timeDrag?.moved) render(); timeDrag = null; });
$('#timeline').addEventListener('pointercancel', () => { timeDrag = null; });
$('#timeline').addEventListener('wheel', e => {
  if(mapMode==='ancestry') { e.preventDefault(); return; }
  e.preventDefault(); const rect = $('#timeline').getBoundingClientRect(), fraction = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const width = Math.min(1500, Math.max(10, Math.round((state.to - state.from) * Math.exp(e.deltaY * .001))));
  const anchor = state.from + fraction * (state.to - state.from);
  const from = Math.max(1, Math.min(3000 - width, Math.round(anchor - fraction * width)));
  setPeriod(from, from + width);
}, { passive: false });
new ResizeObserver(drawTimeline).observe($('.time-body'));
new ResizeObserver(() => map.invalidateSize({ pan: true, animate: false })).observe($('.map-body'));
new ResizeObserver(centerTree).observe($('.tree-body'));
initializeBranches(); updateScope(); createTree(); updatePanels(); render({ center: true, focusBirth: true });
$('#atlas-workspace').hidden=false;
const entry = new URLSearchParams(location.search);
if(entry.get('animation')==='origines') { if(entry.get('reference')==='1') {state.branch='all';selectPerson(data.defaultPerson);} setMapMode('ancestry'); }
if(bundled.defaultTree && isBundled)message('Votre arbre est préchargé. « Mon arbre » revient à la version initiale ; vous pouvez consulter un autre GEDCOM pour cette session.');
else if(bundled.public && isBundled) message('Exemple entièrement fictif. Ouvrez votre GEDCOM pour explorer vos propres données, conservées sur cet appareil.');
else if(stored) message('Votre fichier a été retrouvé sur cet appareil. Aucune donnée GEDCOM n’est envoyée au serveur.');
let deferredInstall;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstall=event;$('#install-app').hidden=false;});
$('#install-app').onclick=async()=>{if(deferredInstall){await deferredInstall.prompt();deferredInstall=null;$('#install-app').hidden=true;}};
if(bundled.public && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
main().catch(error=>{document.getElementById('atlas-workspace').hidden=false;document.getElementById('preload-gate').hidden=true;const box=document.getElementById('message');box.hidden=false;box.classList.add('error');box.textContent=`L’application ne peut pas démarrer : ${error.message}`;});
