import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createCipheriv,createHash,randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {TREE_FORMAT,validateTreePayload} from '../src/tree-crypto.js';

export function protectTree(payload,key=randomBytes(32)) {
  validateTreePayload(payload);if(key.length!==32)throw new Error('La clé doit contenir 256 bits.');
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(TREE_FORMAT));
  const ciphertext=Buffer.concat([cipher.update(JSON.stringify(payload),'utf8'),cipher.final(),cipher.getAuthTag()]);
  return {format:TREE_FORMAT,algorithm:'AES-256-GCM',iv:iv.toString('base64url'),ciphertext:ciphertext.toString('base64url')};
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const root=fileURLToPath(new URL('../',import.meta.url));
  const argument=name=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:null;};
  const sourcePath=argument('--source'),rootId=argument('--root');
  if(!sourcePath||!rootId)throw new Error('Utilisation : node scripts/protect-tree.mjs --source chemin.ged --root identifiant [--locations analyse.json]');
  await mkdir(path.join(root,'.private'),{recursive:true});await mkdir(path.join(root,'config'),{recursive:true});
  const privatePath=path.join(root,'.private/default-access.json');
  const previous=await readFile(privatePath,'utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;});
  const key=previous?Buffer.from(previous.key,'base64url'):randomBytes(32);
  const source=await readFile(path.resolve(sourcePath),'utf8'),locations={};
  const analysisPath=argument('--locations');
  if(analysisPath)for(const e of JSON.parse(await readFile(path.resolve(analysisPath),'utf8')).events)if(e.place&&e.geo)locations[e.place]={geo:e.geo,canonical:e.canonical};
  const payload={source,rootId,filename:'Arbre-familial.ged',locations};
  const bytes=Buffer.from(JSON.stringify(protectTree(payload,key)));
  const id=createHash('sha256').update(bytes).digest('hex').slice(0,20);
  const config={protection:'AES-256-GCM',id,file:'arbre-precharge.enc.json'};
  await writeFile(path.join(root,'assets',config.file),bytes);
  await writeFile(path.join(root,'config/default-tree.json'),JSON.stringify(config,null,2)+'\n');
  const url=new URL('https://tcglbodin-cyber.github.io/atlas-familial/');url.searchParams.set('arbre',id);url.hash='cle='+key.toString('base64url');
  await writeFile(privatePath,JSON.stringify({key:key.toString('base64url'),url:url.href,revision:id},null,2)+'\n');
  await writeFile(path.join(root,'.private/LIEN-PERSONNEL.txt'),url.href+'\n');
  console.log(`Arbre protégé préparé : ${Math.round(bytes.length/1024)} Ko. Le lien personnel est conservé dans .private/LIEN-PERSONNEL.txt ; aucune clé n’est placée dans les fichiers publics.`);
}
