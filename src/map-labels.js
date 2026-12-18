import L from 'leaflet';

export class MapLabels {
  constructor(map) {
    this.map = map; this.layer = L.layerGroup().addTo(map); this.entries = []; this.signature = '';
    map.on('zoomend moveend resize', () => this.draw());
  }
  set(entries, reserved = null) {
    const signature = entries.map(e => `${e.code}:${e.priority || 0}`).join('|') + ':' + reserved?.code;
    this.entries = entries; this.reserved = reserved;
    if (signature !== this.signature) { this.signature = signature; this.draw(); }
  }
  draw() {
    this.layer.clearLayers();
    const { x: W, y: H } = this.map.getSize();
    if (!W || !H) return;
    const placed = [];
    if (this.reserved) { const p = this.map.latLngToContainerPoint([this.reserved.lat, this.reserved.lon]); placed.push({ x: p.x - 100, y: p.y - 42, w: 200, h: 38 }); }
    const overlaps = r => placed.some(p => r.x < p.x + p.w + 5 && r.x + r.w + 5 > p.x && r.y < p.y + p.h + 4 && r.y + r.h + 4 > p.y);
    const limit = Math.min(20, Math.max(4, Math.floor(W * H / 11000)));
    for (const entry of [...this.entries].sort((a, b) => (b.priority || 0) - (a.priority || 0) || a.commune.localeCompare(b.commune, 'fr'))) {
      if (entry.code === this.reserved?.code || placed.length >= limit + (this.reserved ? 1 : 0)) continue;
      const p = this.map.latLngToContainerPoint([entry.lat, entry.lon]);
      const w = Math.min(195, entry.commune.length * 6.5 + 14), h = 21;
      const choices = [
        { direction: 'top', x: p.x - w / 2, y: p.y - h - 12, offset: [0, -11] },
        { direction: 'right', x: p.x + 14, y: p.y - h / 2, offset: [13, 0] },
        { direction: 'bottom', x: p.x - w / 2, y: p.y + 13, offset: [0, 12] },
        { direction: 'left', x: p.x - w - 14, y: p.y - h / 2, offset: [-13, 0] },
      ];
      const choice = choices.find(c => c.x >= 5 && c.y >= 5 && c.x + w <= W - 5 && c.y + h <= H - 5 && !overlaps({ ...c, w, h }));
      if (!choice) continue;
      placed.push({ ...choice, w, h });
      const text = document.createElement('span'); text.textContent = entry.commune;
      L.tooltip({ permanent: true, direction: choice.direction, offset: choice.offset, className: 'city-label', opacity: .97 }).setLatLng([entry.lat, entry.lon]).setContent(text).addTo(this.layer);
    }
  }
}
