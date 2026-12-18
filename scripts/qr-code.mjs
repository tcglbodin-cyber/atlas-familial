import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {PNG} from 'pngjs';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const allowed = new Set(['--url', '--output', '--personal', '--check']);
const options = {};
for(let i = 0; i < args.length; i++) {
  const flag = args[i];
  if(!allowed.has(flag) || Object.hasOwn(options, flag)) throw new Error('Option QR invalide.');
  options[flag] = flag === '--personal' || flag === '--check' ? true : args[++i];
  if(options[flag] === undefined || String(options[flag]).startsWith('--')) throw new Error('Valeur QR manquante.');
}
const personal = options['--personal'];
if(personal && (options['--url'] || options['--output'])) throw new Error('Le QR personnel doit rester dans .private/.');
const target = personal
  ? JSON.parse(await readFile(path.join(root, '.private/default-access.json'), 'utf8')).url
  : options['--url'] || 'https://tcglbodin-cyber.github.io/atlas-familial/';
const url = new URL(target);
if(url.protocol !== 'https:' || url.username || url.password) throw new Error('Une adresse HTTPS sans identifiants est nécessaire.');
if(!personal && (url.hash || url.search)) throw new Error('Un QR public ne doit contenir ni clé, ni jeton, ni paramètres.');
if(personal && (url.origin !== 'https://tcglbodin-cyber.github.io' || url.pathname !== '/atlas-familial/' || !/^#cle=[A-Za-z0-9_-]{43}$/.test(url.hash))) throw new Error('Lien personnel invalide.');
const output = personal ? path.join(root, '.private/qr-arbre-personnel.png') : path.resolve(root, options['--output'] || 'assets/qr-app.png');

if(!options['--check']) {
  const bytes = await QRCode.toBuffer(target, {
    type: 'png', errorCorrectionLevel: 'M', margin: 4, scale: 7,
    color: {dark: '#18284aff', light: '#ffffffff'}
  });
  await mkdir(path.dirname(output), {recursive: true});
  await writeFile(output, bytes);
}
const png = PNG.sync.read(await readFile(output));
const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height, {inversionAttempts: 'dontInvert'});
if(!decoded || decoded.data !== target) throw new Error('Le QR ne restitue pas exactement l’adresse attendue.');
console.log(`QR ${personal ? 'personnel privé' : 'public'} ${options['--check'] ? 'vérifié' : 'créé et relu'} : ${path.relative(root, output)} (${png.width} × ${png.height}).`);
