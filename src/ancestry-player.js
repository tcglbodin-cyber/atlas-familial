import L from 'leaflet';
import { buildAncestryStory, ancestryFrame, ORIGINS } from './ancestry.js';
import { branchStyle, familyGlyph, familySymbols, UNASSIGNED } from './families.js';

const $ = id => document.getElementById(id);
const text = (tag, value, className) => { const n = document.createElement(tag); n.textContent = value; if (className) n.className = className; return n; };

export class AncestryPlayer {
  constructor(map, { onFrame, onMissing, onLabels, color }) {
    this.map = map; this.onFrame = onFrame; this.onMissing = onMissing; this.onLabels = onLabels; this.color = color;
    this.layer = L.layerGroup(); this.particles = new Map(); this.trails = new Map(); this.active = false; this.playing = false; this.speed = 1; this.colorMode = 'families';
    $('ancestry-play').onclick = () => this.playing ? this.pause() : this.play();
    $('ancestry-restart').onclick = () => { this.pause(); this.seek(this.story.minYear); };
    $('ancestry-fit').onclick = () => this.fit();
    $('ancestry-speed').onchange = e => { this.speed = Number(e.target.value); };
    $('ancestry-colors').onchange = e => { this.pause(); this.colorMode = e.target.value; for(const item of [...this.particles.values(),...this.trails.values()]) this.layer.removeLayer(item); this.particles.clear(); this.trails.clear(); this.buildLegend(); this.render(); };
    $('ancestry-slider').oninput = e => { this.pause(); this.seek(Number(e.target.value)); };
    $('ancestry-year').onchange = e => { this.pause(); this.seek(Number(e.target.value)); };
    $('ancestry-year').onfocus = () => this.pause();
    $('ancestry-missing').onclick = () => this.onMissing(this.story.omitted);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
  }
  prepare(data, rootId) {
    const signature = data.branches.map(b=>b.key+':'+b.anchor).join('|');
    if (this.data === data && this.story?.rootId === rootId && this.branchSignature === signature) return false;
    this.branchSignature = signature;
    this.pause(); this.data = data; this.story = buildAncestryStory(data, rootId); this.year = this.story.minYear;
    this.layer.clearLayers(); this.particles.clear(); this.trails.clear(); this.target = null;
    const story = this.story;
    $('ancestry-subject').textContent = `Ascendance de ${story.rootName}`;
    $('ancestry-range').textContent = `${story.minYear}–${story.maxYear} · ${story.routes.length} origines positionnées sur ${story.members.size - 1} ancêtres`;
    $('ancestry-missing').textContent = `${story.omitted.length} ancêtres à compléter · voir`;
    $('ancestry-missing').hidden = !story.omitted.length;
    $('ancestry-unavailable').hidden = story.canPlay;
    $('ancestry-unavailable').textContent = story.root ? 'Aucune chaîne datée et localisée ne peut être animée pour cette personne.' : 'Une naissance datée et localisée est nécessaire pour définir la personne d’arrivée.';
    for (const id of ['ancestry-slider', 'ancestry-year']) { $(id).min = story.minYear; $(id).max = story.maxYear; $(id).value = this.year; $(id).disabled = !story.canPlay; }
    $('ancestry-play').disabled = !story.canPlay;
    this.buildLegend();
    if (story.root) {
      const root = story.root;
      this.target = L.circleMarker([root.geo.lat, root.geo.lon], { radius: 11, color: this.color('--primary'), fillColor: this.color('--primary-soft'), weight: 3, fillOpacity: 1 }).addTo(this.layer);
      this.target.getElement()?.setAttribute('data-ancestry-target', story.rootId);
      const label = text('span', `Arrivée : ${root.geo.commune} · ${root.year}`);
      this.target.bindTooltip(label, { permanent: true, direction: 'right', offset: [14, 0], className: 'arrival-label' });
    }
    return true;
  }
  buildLegend() {
    const legend = $('ancestry-origins'); legend.replaceChildren();
    const entries = this.colorMode === 'families' ? [...this.story.branches.map(b=>({key:b.key,label:b.label,...branchStyle(b)})),{key:'unassigned',label:'Sans rattachement établi',...UNASSIGNED}] : ORIGINS;
    for (const entry of entries) {
      const item = text('span', '', 'origin-item'); item.style.setProperty('--origin-color',`var(${entry.color})`); item.dataset.symbol = entry.symbol || '●'; item.dataset.legendKey = entry.key;
      item.append(text('span',entry.label),text('strong','0'));
      if(this.colorMode==='origin' && Number.isFinite(this.story.firstByOrigin[entry.key]))item.title=`Première naissance connue : ${this.story.firstByOrigin[entry.key]}`;
      legend.append(item);
    }
    $('ancestry-color-caption').textContent = this.colorMode==='families' ? `Branches de ${this.story.referenceName} · les repères multiples signalent plusieurs branches, sans double comptage du total.` : 'Couleur : région de naissance · forme : branche familiale.';
  }
  activate() { this.active = true; this.layer.addTo(this.map); $('ancestry-player').hidden = false; this.render(); requestAnimationFrame(() => this.fit()); }
  deactivate() { this.pause(); this.active = false; this.map.removeLayer(this.layer); $('ancestry-player').hidden = true; }
  fit() {
    const points = this.story.routes.flatMap(r => r.steps.map(s => [s.geo.lat, s.geo.lon]));
    if (this.story.root) points.push([this.story.root.geo.lat, this.story.root.geo.lon]);
    if (points.length) this.map.fitBounds(L.latLngBounds(points), { padding: [55, 55], maxZoom: 8, animate: false });
  }
  seek(year) { if (!Number.isFinite(year)) return; this.year = Math.max(this.story.minYear, Math.min(this.story.maxYear, year)); this.render(); }
  pause() { this.playing = false; cancelAnimationFrame(this.raf); $('ancestry-play').textContent = 'Lire'; $('ancestry-play').setAttribute('aria-pressed', 'false'); }
  play() {
    if (!this.active || !this.story.canPlay) return;
    if (this.year >= this.story.maxYear) this.year = this.story.minYear;
    this.playing = true; this.previous = null; $('ancestry-play').textContent = 'Pause'; $('ancestry-play').setAttribute('aria-pressed', 'true');
    const tick = timestamp => {
      if (!this.playing) return;
      if (this.previous !== null && timestamp - this.previous < 32) { this.raf = requestAnimationFrame(tick); return; }
      const delta = this.previous === null ? 0 : Math.min(100, timestamp - this.previous); this.previous = timestamp;
      this.year = Math.min(this.story.maxYear, this.year + delta / 35000 * (this.story.maxYear - this.story.minYear) * this.speed);
      this.render();
      if (this.year >= this.story.maxYear) this.pause(); else this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  render() {
    if (!this.active || !this.story) return;
    const frame = ancestryFrame(this.story, this.year);
    const visible = new Set(frame.points.map(p => p.route.id));
    for (const [id, particle] of this.particles) if (!visible.has(id)) { this.layer.removeLayer(particle); this.layer.removeLayer(this.trails.get(id)); }
    for (const p of frame.points) {
      const id = p.route.id, origin = ORIGINS.find(o => o.key === p.route.origin);
      const branches = this.story.branches.filter(b=>p.route.branchKeys.includes(b.key));
      const packetColor = this.colorMode === 'origin' ? origin.color : branchStyle(branches[0]).color;
      let particle = this.particles.get(id), trail = this.trails.get(id);
      if (!particle) {
        trail = L.polyline([], { color: this.color(packetColor), weight: 1.5, opacity: .3, dashArray: p.route.approximate ? '4 5' : undefined, interactive: false });
        particle = L.marker([p.lat,p.lon],{icon:L.divIcon({className:'ancestry-token',html:familyGlyph(branches,this.colorMode==='origin'?origin.color:undefined),iconSize:[16,16],iconAnchor:[8,8]}),keyboard:true});
        const label = text('span', `${p.route.name} · ${familySymbols(branches)} ${branches.map(b=>b.label).join(' / ') || 'branche non établie'} · naissance ${p.route.start.date} · ${p.route.start.geo.commune} · origine transmise par filiation${p.route.approximate?' · date estimée ou étape manquante':''}`);
        particle.bindTooltip(label);
        this.particles.set(id, particle); this.trails.set(id, trail);
      }
      trail.setLatLngs([...p.reached.map(s => [s.geo.lat, s.geo.lon]), [p.lat, p.lon]]).addTo(this.layer);
      particle.setLatLng([p.lat, p.lon]).addTo(this.layer);
      particle.getElement()?.setAttribute('data-origin', p.route.origin);
      particle.getElement()?.setAttribute('data-ancestor', id);
      particle.getElement()?.setAttribute('data-families', p.route.branchKeys.join(' '));
      particle.getElement()?.setAttribute('aria-label',`${p.route.name} · ${branches.map(b=>b.label).join(' / ') || 'rattachement non établi'}`);
    }
    this.target?.bringToFront();
    this.target?.getElement()?.setAttribute('data-ancestry-target', this.story.rootId);
    this.target?.openTooltip();
    const year = Math.floor(this.year);
    if (document.activeElement !== $('ancestry-year')) $('ancestry-year').value = year;
    $('ancestry-slider').value = year;
    $('ancestry-progress').textContent = `${frame.appeared} origines apparues · ${frame.arrived} arrivées à la personne choisie`;
    for(const item of $('ancestry-origins').children) { const key=item.dataset.legendKey; item.querySelector('strong').textContent=this.colorMode==='origin' ? frame.counts[key] : frame.points.filter(p=>key==='unassigned'?!p.route.branchKeys.length:p.route.branchKeys.includes(key)).length; }
    const towns = new Map();
    for (const p of frame.points) { const geo = p.route.start.geo; if (!towns.has(geo.code)) towns.set(geo.code, { ...geo, priority: 0 }); towns.get(geo.code).priority++; }
    this.onLabels([...towns.values()], this.story.root?.geo);
    this.onFrame(frame, this.story);
  }
}
