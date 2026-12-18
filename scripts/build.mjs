import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DEMO_GEDCOM } from '../src/demo.js';
const root = fileURLToPath(new URL('../', import.meta.url));
const workspace = path.resolve(root, '..');
const {version} = JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const publicMode = process.argv.includes('--public');
const defaultTree = publicMode ? await readFile(path.join(root,'config/default-tree.json'),'utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;}) : null;
if(defaultTree && (defaultTree.protection!=='AES-256-GCM'||path.basename(defaultTree.file)!==defaultTree.file||!/^[-a-zA-Z0-9.]+$/.test(defaultTree.file)))throw new Error('Configuration de l’arbre protégé invalide.');
let payload;
if(publicMode) {
  payload = defaultTree ? {public:true,preloaded:true,defaultTree,source:'',filename:'Arbre familial protégé',rootId:null,locations:{},geographyAsset:'geography.json.gz'} : { public:true, source:DEMO_GEDCOM, filename:'exemple-fictif.ged', rootId:'D1', locations:{}, geographyAsset:'geography.json.gz' };
} else {
  const filename = (await readdir(path.join(workspace,'outputs'))).find(n=>n.endsWith('_nettoye.ged'));
  if(!filename) throw new Error('GEDCOM personnel absent. Utilisez npm run build:public pour la version publiable.');
  const source = await readFile(path.join(workspace,'outputs',filename),'utf8');
  const analysis = JSON.parse(await readFile(path.join(workspace,'work/arbre-complet.json'),'utf8'));
  const profile = JSON.parse(await readFile(path.join(root,'.private/profile.json'),'utf8'));
  const locations = {};
  for(const e of analysis.events) if(e.place&&e.geo) locations[e.place]={geo:e.geo,canonical:e.canonical};
  const france=JSON.parse(await readFile(path.join(workspace,'work/france-mainland.json'),'utf8'));
  const birthContours=JSON.parse(await readFile(path.join(workspace,'work/contours-naissances.geojson'),'utf8'));
  payload={public:false,preloaded:true,source,filename,locations,france,birthContours,departments:analysis.departments,rootId:profile.rootId};
}
const output = path.join(root, publicMode?'site':'dist');
await mkdir(output, { recursive: true });
const result = await build({ entryPoints: [path.join(root, 'src/app.js')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', loader: { '.png': 'dataurl' }, legalComments: 'inline', outfile: 'app.js' });
const js = result.outputFiles.find(f => f.path.endsWith('.js')).text;
const css = result.outputFiles.find(f => f.path.endsWith('.css'))?.text || '';
const escape = s => s.replace(/</g, '\\u003c');
const template = (await readFile(path.join(root, 'src/index.html'), 'utf8')).replaceAll('__APP_VERSION__',`v${version}`);
const html = template.replace('<!--APP_MANIFEST-->',publicMode?'<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png">':'').replace('<!--APP_CSS-->', () => `<style>${css}</style>`).replace('<!--APP_DATA-->', () => `<script type="application/json" id="bundled-data">${escape(JSON.stringify(payload))}</script>`).replace('<!--APP_JS-->', () => `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
await writeFile(path.join(output, 'index.html'), html);
if(publicMode) {
  if(defaultTree)await copyFile(path.join(root,'assets',defaultTree.file),path.join(output,defaultTree.file));
  await copyFile(path.join(root,'assets/geography.json.gz'),path.join(output,'geography.json.gz'));
  await copyFile(path.join(root,'assets/icon-192.png'),path.join(output,'icon-192.png'));
  await copyFile(path.join(root,'assets/icon-512.png'),path.join(output,'icon-512.png'));
  await writeFile(path.join(output,'manifest.webmanifest'),JSON.stringify({name:'Atlas familial',short_name:'Atlas familial',id:'./',start_url:'./',scope:'./',display:'standalone',background_color:'#f5f6fc',theme_color:'#18284a',lang:'fr',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'}]}));
  const worker = (await readFile(path.join(root,'src/sw.js'),'utf8')).replaceAll('__VERSION__',`${version}-${Date.now()}`).replace('__EXTRA_FILES__',JSON.stringify(defaultTree?['./'+defaultTree.file]:[]));
  await writeFile(path.join(output,'sw.js'),worker); await writeFile(path.join(output,'.nojekyll'),'');
} else await copyFile(path.join(output,'index.html'),path.join(output,`Atlas-familial-v${version}.html`));
console.log(`Construit : ${publicMode?'site':'dist'}/index.html (${Math.round(Buffer.byteLength(html)/1024)} Ko), version ${version}${publicMode?defaultTree?' — arbre préchargé chiffré':' — exemple fictif uniquement':''}.`);
