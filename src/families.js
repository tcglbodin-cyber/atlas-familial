import { ancestorsOf } from './data.js';

const STYLES = [
  { color: '--birth', symbol: '●', shape: 'circle' },
  { color: '--union', symbol: '◆', shape: 'diamond' },
  { color: '--death', symbol: '■', shape: 'square' },
  { color: '--other', symbol: '▲', shape: 'triangle' },
];
const NAMED = { bodin: 0, gallais: 1, danlos: 2, neige: 3 };
export const UNASSIGNED = { color: '--grey', symbol: '○', shape: 'circle' };
export function branchStyle(branch) {
  const name = branch?.label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return branch ? STYLES[NAMED[name] ?? branch.colorIndex % STYLES.length] : UNASSIGNED;
}

// A branch denotes a documented shared ancestry with its grandparent anchor.
// This also identifies parents, descendants and collateral relatives; no surname guess.
export function createFamilyIndex(data) {
  const result = new Map();
  for (const id of data.people.keys()) {
    const ancestors = ancestorsOf(data.graph, id);
    result.set(id, data.branches.filter(branch => [...ancestors].some(ancestor => branch.members.has(ancestor))));
  }
  return result;
}
export function familySymbols(branches) { return branches.length ? branches.map(b => branchStyle(b).symbol).join('') : UNASSIGNED.symbol; }

// Only fixed SVG geometry and our own CSS variable names are interpolated here.
export function familyGlyph(branches, overrideColor) {
  const colors = (branches.length ? branches.map(branchStyle) : [UNASSIGNED]).map(s => `var(${overrideColor || s.color})`);
  let geometry;
  if (colors.length > 1) {
    geometry = colors.map((color,i) => {
      const start = -Math.PI / 2 + i * Math.PI * 2 / colors.length, end = start + Math.PI * 2 / colors.length;
      const point = a => `${8 + 6 * Math.cos(a)},${8 + 6 * Math.sin(a)}`;
      return `<path d="M8,8L${point(start)}A6,6 0 0,1 ${point(end)}Z" fill="${color}"/>`;
    }).join('');
  } else {
    const shape = branchStyle(branches[0]).shape;
    geometry = shape === 'triangle' ? '<path d="M8,1L15,14H1Z"/>' : shape === 'diamond' ? '<path d="M8,1L15,8L8,15L1,8Z"/>' : shape === 'square' ? '<rect x="2" y="2" width="12" height="12" rx="1"/>' : '<circle cx="8" cy="8" r="6"/>';
    geometry = `<g fill="${colors[0]}">${geometry}</g>`;
  }
  return `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" style="stroke:var(--paper);stroke-width:1">${geometry}</svg>`;
}
