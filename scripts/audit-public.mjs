import {readFile,readdir} from 'node:fs/promises';
import {DEMO_GEDCOM} from '../src/demo.js';
const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
const payload=JSON.parse(html.match(/<script type="application\/json" id="bundled-data">([\s\S]*?)<\/script>/)[1]);
if(!payload.public||payload.source!==DEMO_GEDCOM||payload.rootId!=='D1'||Object.keys(payload.locations).length) throw new Error('Le site public ne contient pas exclusivement la démonstration fictive attendue.');
if(/0\s+@I\d+@\s+INDI/.test(html)) throw new Error('Un enregistrement extérieur à la démonstration a été détecté dans le site public.');
const files=await readdir(new URL('../site/',import.meta.url));
if(files.some(f=>/\.ged(com)?$/i.test(f))) throw new Error('Un fichier GEDCOM a été trouvé parmi les fichiers publics.');
console.log('Contrôle réussi : exemple fictif uniquement, aucun GEDCOM personnel dans le site public.');
