import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,webcrypto} from 'node:crypto';
import {protectTree} from '../scripts/protect-tree.mjs';
import {accessKeyFrom,decryptTree} from '../src/tree-crypto.js';
import {DEMO_GEDCOM} from '../src/demo.js';
import {loadGenealogy} from '../src/data.js';
const payload={source:DEMO_GEDCOM,rootId:'D1',filename:'exemple-fictif.ged',locations:{}};

test('le fichier chiffré par Node s’ouvre avec Web Crypto et conserve toutes les personnes',async()=>{
  const key=randomBytes(32),envelope=protectTree(payload,key);
  assert.ok(!JSON.stringify(envelope).includes('MARTIN'));
  const restored=await decryptTree(envelope,key.toString('base64url'),webcrypto);
  assert.deepEqual(restored,payload);assert.equal(loadGenealogy(restored.source,{},restored).people.size,23);
});
test('une clé incorrecte et une modification du fichier sont refusées',async()=>{
  const key=randomBytes(32),envelope=protectTree(payload,key);
  await assert.rejects(decryptTree(envelope,randomBytes(32).toString('base64url'),webcrypto),/Ce lien/);
  const bytes=Buffer.from(envelope.ciphertext,'base64url');bytes[0]^=1;
  await assert.rejects(decryptTree({...envelope,ciphertext:bytes.toString('base64url')},key.toString('base64url'),webcrypto),/Ce lien/);
});
test('chaque chiffrement réutilisant une clé emploie un nouveau nonce',()=>{
  const key=randomBytes(32),one=protectTree(payload,key),two=protectTree(payload,key);
  assert.notEqual(one.iv,two.iv);assert.notEqual(one.ciphertext,two.ciphertext);
});
test('la clé est lue uniquement dans le fragment du lien personnel',()=>{
  const key=randomBytes(32).toString('base64url'),url=new URL('https://example.test/atlas/');url.hash='cle='+key;
  assert.equal(accessKeyFrom(url.href),key);assert.equal(url.search,'');assert.equal(url.pathname,'/atlas/');
  assert.throws(()=>accessKeyFrom('https://example.test/atlas/?cle='+key),/lien personnel/);
  assert.throws(()=>accessKeyFrom('invalide'),/lien personnel/);
});
test('une enveloppe de format inconnu ou incomplète est refusée',async()=>{
  const key=randomBytes(32),envelope=protectTree(payload,key);
  await assert.rejects(decryptTree({...envelope,format:'other'},key.toString('base64url'),webcrypto),/Format/);
  await assert.rejects(decryptTree({...envelope,iv:'AA'},key.toString('base64url'),webcrypto),/incomplet/);
});
test('la préparation refuse une référence absente du GEDCOM',()=>{
  assert.throws(()=>protectTree({...payload,rootId:'missing'}),/référence est absente/);
});
