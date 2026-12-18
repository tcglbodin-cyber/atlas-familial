import {accessKeyFrom,decryptTree,validateTreePayload} from './tree-crypto.js';
import {readLocalFile,storeLocalFile} from './local-file.js';
import {decodeGedcom} from './data.js';

export async function openPreloadedTree(config) {
  const gate=document.getElementById('preload-gate'),workspace=document.getElementById('atlas-workspace'),status=document.getElementById('preload-status'),form=document.getElementById('preload-form'),input=document.getElementById('preload-link');
  const controls=[...document.querySelectorAll('.file-actions button')].filter(b=>b.id!=='open-file'&&b.id!=='refresh-app');
  gate.hidden=false;workspace.hidden=true;controls.forEach(b=>b.disabled=true);
  document.getElementById('refresh-app').onclick=()=>location.reload();
  document.getElementById('file-info').textContent='Votre arbre familial est préchargé et protégé';
  const cacheKey='atlas-default-v1:'+new URL('.',location.href).pathname+':'+config.id;
  const finish = result => {gate.hidden=true;controls.forEach(b=>b.disabled=false);return {...result,cacheKey};};
  const cache = async payload => {try {await storeLocalFile({payload},cacheKey);}catch { /* The personal URL also works without browser storage. */ }};
  let envelope;
  const unlock = async key => {
    status.textContent='Ouverture de votre arbre préchargé…';
    if(!envelope) {const response=await fetch(config.file);if(!response.ok)throw new Error('Le fichier préchargé ne peut pas être téléchargé. Réessayez avec une connexion Internet.');envelope=await response.json();}
    const payload=await decryptTree(envelope,key);await cache(payload);return payload;
  };
  const fragment = new URLSearchParams(location.hash.slice(1)).get('cle');
  if(fragment) {
    try {return finish({payload:await unlock(fragment),temporary:false});}
    catch(error) {status.textContent=error.message;}
  } else {
    const cached=await readLocalFile(cacheKey);
    if(cached?.payload) {try {return finish({payload:validateTreePayload(cached.payload),temporary:false});}catch { /* Ask for the personal link again. */ }}
    status.textContent='Ouvrez votre lien personnel pour afficher automatiquement votre arbre. Aucun fichier GEDCOM à importer.';
  }
  form.hidden=false;
  return new Promise(resolve=>{
    const onHashChange=()=>{const key=new URLSearchParams(location.hash.slice(1)).get('cle');if(key&&!form.querySelector('button').disabled){input.value=key;form.requestSubmit();}};
    window.addEventListener('hashchange',onHashChange);
    const complete=result=>{window.removeEventListener('hashchange',onHashChange);resolve(finish(result));};
    form.onsubmit=async event=>{
      event.preventDefault();const button=form.querySelector('button');button.disabled=true;
      try {const key=accessKeyFrom(input.value),payload=await unlock(key);const url=new URL(location.href);url.hash='cle='+key;history.replaceState(null,'',url);input.value='';complete({payload,temporary:false});}
      catch(error) {status.textContent=error.message;}
      finally {button.disabled=false;}
    };
    const fileInput=document.getElementById('file-input');document.getElementById('open-file').onclick=()=>fileInput.click();
    fileInput.onchange=async()=>{
      const file=fileInput.files[0];if(!file)return;
      try {const source=decodeGedcom(await file.arrayBuffer());if(!/^0\s+@[^@]+@\s+INDI\s*$/m.test(source))throw new Error('Ce fichier ne contient pas de personnes GEDCOM lisibles.');fileInput.value='';complete({payload:{source,filename:file.name,locations:{}},temporary:true});}
      catch(error) {status.textContent=error.message;}
    };
  });
}
