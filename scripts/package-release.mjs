import {readFile,readdir,mkdir,writeFile,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const destination=path.join(root,'release',`atlas-familial-v${pkg.version}`);
await mkdir(destination,{recursive:true});
async function copyTree(relative){
  for(const entry of await readdir(path.join(root,relative),{withFileTypes:true})){
    const name=path.join(relative,entry.name);
    if(entry.isDirectory())await copyTree(name);
    else {await mkdir(path.dirname(path.join(destination,name)),{recursive:true});await copyFile(path.join(root,name),path.join(destination,name));}
  }
}
for(const directory of ['src','scripts','assets','.github'])await copyTree(directory);
try {await copyTree('config');}catch(error){if(error.code!=='ENOENT')throw error;}
await mkdir(path.join(destination,'test'),{recursive:true});
for(const name of (await readdir(path.join(root,'test'))).filter(name=>name.endsWith('.test.mjs')&&name!=='genealogy.test.mjs'))await copyFile(path.join(root,'test',name),path.join(destination,'test',name));
for(const name of ['package-lock.json','.gitignore','AGENTS.md','DEPLOIEMENT.md','EVOLUTIONS.md','THIRD-PARTY-NOTICES.txt'])await copyFile(path.join(root,name),path.join(destination,name));
const readme=await readFile(path.join(root,'README.public.md'),'utf8').catch(()=>readFile(path.join(root,'README.md'),'utf8'));
await writeFile(path.join(destination,'README.md'),readme);
pkg.scripts.build='node scripts/build.mjs --public';pkg.scripts.start='node scripts/serve.mjs --public';
await writeFile(path.join(destination,'package.json'),JSON.stringify(pkg,null,2)+'\n');
const entries=[];
async function collect(folder,relative=''){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const name=path.posix.join(relative,entry.name);
    if(name==='release-manifest.json'||entry.name==='.git')continue;
    if(/(^|\/)(dist|site|\.private|node_modules)(\/|$)/.test(name)||/\.ged(com)?$/i.test(name))throw new Error(`Fichier privé ou non prévu dans la distribution : ${name}`);
    if(entry.isDirectory())await collect(path.join(folder,entry.name),name);
    else {const bytes=await readFile(path.join(folder,entry.name));if(/\.(js|mjs|json|md|html|py|yml)$/.test(name)&&/0\s+@I\d+@\s+INDI/.test(bytes.toString()))throw new Error(`Enregistrement personnel dans ${name}`);entries.push({name,bytes});}
  }
}
await collect(destination);
const manifest=JSON.stringify(entries.map(e=>({path:e.name,sha256:createHash('sha256').update(e.bytes).digest('hex')})),null,2);
await writeFile(path.join(destination,'release-manifest.json'),manifest);
entries.push({name:'release-manifest.json',bytes:Buffer.from(manifest)});
const crcTable=Array.from({length:256},(_,i)=>{let n=i;for(let b=0;b<8;b++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(bytes){let crc=0xffffffff;for(const byte of bytes)crc=crcTable[(crc^byte)&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
const locals=[],central=[];let offset=0;
for(const entry of entries){
  const name=Buffer.from(entry.name),size=entry.bytes.length,crc=crc32(entry.bytes);
  const header=Buffer.alloc(30);header.writeUInt32LE(0x04034b50,0);header.writeUInt16LE(20,4);header.writeUInt16LE(0x800,6);header.writeUInt16LE(0x21,12);header.writeUInt32LE(crc,14);header.writeUInt32LE(size,18);header.writeUInt32LE(size,22);header.writeUInt16LE(name.length,26);
  locals.push(header,name,entry.bytes);
  const index=Buffer.alloc(46);index.writeUInt32LE(0x02014b50,0);index.writeUInt16LE(20,4);index.writeUInt16LE(20,6);index.writeUInt16LE(0x800,8);index.writeUInt16LE(0x21,14);index.writeUInt32LE(crc,16);index.writeUInt32LE(size,20);index.writeUInt32LE(size,24);index.writeUInt16LE(name.length,28);index.writeUInt32LE(offset,42);central.push(index,name);offset+=header.length+name.length+size;
}
const indexBytes=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(indexBytes.length,12);end.writeUInt32LE(offset,16);
const zip=path.join(root,'release',`atlas-familial-github-v${pkg.version}.zip`);await writeFile(zip,Buffer.concat([...locals,indexBytes,end]));
console.log(`Distribution contrôlée : ${entries.length} fichiers ; ${zip}`);
