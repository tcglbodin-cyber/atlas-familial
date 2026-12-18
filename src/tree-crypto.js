export const TREE_FORMAT = 'atlas-family-tree-v1';
const aad = new TextEncoder().encode(TREE_FORMAT);

export function decodeBase64(value) {
  if(typeof value !== 'string' || !/^[A-Za-z0-9_+/=-]*$/.test(value))throw new Error('Données chiffrées invalides.');
  return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
}
export function accessKeyFrom(input) {
  let value = String(input || '').trim();
  if(value.includes('://'))value = new URL(value).hash;
  if(value.startsWith('#'))value = new URLSearchParams(value.slice(1)).get('cle') || '';
  if(!/^[A-Za-z0-9_-]{43}$/.test(value) || decodeBase64(value).length!==32)throw new Error('Ouvrez votre lien personnel complet, ou saisissez sa clé d’accès.');
  return value;
}
export function validateTreePayload(payload) {
  if(!payload || typeof payload.source!=='string' || !/^0\s+@[^@]+@\s+INDI\s*$/m.test(payload.source) || typeof payload.rootId!=='string' || typeof payload.filename!=='string')throw new Error('Le fichier protégé ne contient pas un arbre généalogique valide.');
  if(![...payload.source.matchAll(/^0\s+@([^@\r\n]+)@\s+INDI\s*$/gm)].some(match=>match[1]===payload.rootId))throw new Error('La personne de référence est absente de l’arbre protégé.');
  return payload;
}
export async function decryptTree(envelope, input, cryptoProvider = globalThis.crypto) {
  const keyText = accessKeyFrom(input);
  if(envelope?.format!==TREE_FORMAT || envelope.algorithm!=='AES-256-GCM')throw new Error('Format d’arbre protégé non reconnu.');
  const iv=decodeBase64(envelope.iv),ciphertext=decodeBase64(envelope.ciphertext);
  if(iv.length!==12 || ciphertext.length<17)throw new Error('Fichier protégé incomplet.');
  if(!cryptoProvider?.subtle)throw new Error('Utilisez un navigateur récent et l’adresse HTTPS de l’application.');
  const key=await cryptoProvider.subtle.importKey('raw',decodeBase64(keyText),'AES-GCM',false,['decrypt']);
  let bytes;
  try { bytes=await cryptoProvider.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,ciphertext); }
  catch { throw new Error('Ce lien ne permet pas d’ouvrir cet arbre. Vérifiez votre lien personnel complet.'); }
  return validateTreePayload(JSON.parse(new TextDecoder().decode(bytes)));
}
