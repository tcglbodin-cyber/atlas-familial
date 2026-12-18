import {readFile,readdir} from 'node:fs/promises';
import {DEMO_GEDCOM} from '../src/demo.js';
import {createHash} from 'node:crypto';
import {decodeBase64,TREE_FORMAT} from '../src/tree-crypto.js';
const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
const payload=JSON.parse(html.match(/<script type="application\/json" id="bundled-data">([\s\S]*?)<\/script>/)[1]);
const config=await readFile(new URL('../config/default-tree.json',import.meta.url),'utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;});
if(!payload.public||Object.keys(payload.locations).length)throw new Error('Le site public contient des données de localisation personnelles en clair.');
if(config) {
  if(!payload.preloaded||payload.source!==''||payload.rootId!==null||JSON.stringify(payload.defaultTree)!==JSON.stringify(config))throw new Error('Le site public doit uniquement référencer l’arbre chiffré.');
  if(!/^[-a-zA-Z0-9.]+$/.test(config.file))throw new Error('Chemin du fichier chiffré invalide.');
  const bytes=await readFile(new URL('../site/'+config.file,import.meta.url)),envelope=JSON.parse(bytes);
  if(Object.keys(envelope).sort().join(',')!=='algorithm,ciphertext,format,iv'||envelope.format!==TREE_FORMAT||envelope.algorithm!=='AES-256-GCM'||decodeBase64(envelope.iv).length!==12||decodeBase64(envelope.ciphertext).length<17)throw new Error('Le fichier de l’arbre n’est pas une enveloppe chiffrée valide.');
  if(createHash('sha256').update(bytes).digest('hex').slice(0,20)!==config.id)throw new Error('L’arbre chiffré ne correspond pas à la version attendue.');
} else if(payload.source!==DEMO_GEDCOM||payload.rootId!=='D1')throw new Error('Le site de démonstration ne contient pas exclusivement le jeu fictif attendu.');
if(/0\s+@I\d+@\s+INDI/.test(html)) throw new Error('Un enregistrement extérieur à la démonstration a été détecté dans le site public.');
const files=await readdir(new URL('../site/',import.meta.url));
if(files.some(f=>/\.ged(com)?$/i.test(f))) throw new Error('Un fichier GEDCOM a été trouvé parmi les fichiers publics.');
if(config){const secret=await readFile(new URL('../.private/default-access.json',import.meta.url),'utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;});if(secret)for(const file of files){const bytes=await readFile(new URL('../site/'+file,import.meta.url));if(bytes.includes(Buffer.from(secret.key)))throw new Error('La clé personnelle a été détectée dans le site public.');}}
console.log(`Contrôle réussi : ${config?'arbre chiffré, aucune clé ni aucun GEDCOM personnel en clair':'exemple fictif uniquement'}.`);
