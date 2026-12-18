import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {DEMO_GEDCOM} from '../src/demo.js';
import {loadGenealogy} from '../src/data.js';
import {createPlaceResolver} from '../src/geography.js';
import {buildAncestryStory, ancestryFrame} from '../src/ancestry.js';
import {createFamilyIndex,branchStyle,familySymbols,familyGlyph} from '../src/families.js';
const reference=JSON.parse(gunzipSync(await readFile(new URL('../assets/geography.json.gz',import.meta.url))));
const resolver=createPlaceResolver(reference.communes);
const data=loadGenealogy(DEMO_GEDCOM,{}, {rootId:'D1',resolvePlace:resolver});

test('la démo publique contient seulement 23 personnes fictives, toutes localisées',()=>{
  assert.equal(data.people.size,23);assert.equal(data.events.filter(e=>e.geo).length,23);
  assert.equal(data.branches.length,4);assert.equal(data.defaultPerson,'D1');
  assert.ok([...data.people.keys()].every(id=>/^D\d+$/.test(id)));
});
test('les origines parisiennes apparaissent à leur première naissance connue, jamais avant',()=>{
  const story=buildAncestryStory(data,'D1');
  assert.equal(story.members.size,23);assert.equal(story.routes.length,22);assert.equal(story.omitted.length,0);
  assert.equal(story.firstByOrigin.paris,1872);
  assert.equal(ancestryFrame(story,1871).counts.paris,0);
  assert.equal(ancestryFrame(story,1872).counts.paris,1);
});
test('chaque origine suit une chaîne de filiation et converge au lieu de naissance de la cible',()=>{
  const story=buildAncestryStory(data,'D1');
  const before=ancestryFrame(story,story.minYear-1);assert.equal(before.points.length,0);
  for(const route of story.routes){assert.equal(route.steps.at(-1).id,'D1');assert.ok(route.steps.every((s,i)=>i===0||s.year>=route.steps[i-1].year));}
  const end=ancestryFrame(story,story.maxYear);
  assert.equal(end.arrived,22);assert.equal(end.appeared,22);
  assert.ok(end.points.every(p=>p.lat===story.root.geo.lat&&p.lon===story.root.geo.lon));
  for(const year of [1865,1880,1900,1930,1960,1985]) assert.ok(ancestryFrame(story,year).points.every(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&year>=p.route.start.year));
});
test('une étape sans date n’est pas transformée en résidence datée',()=>{
  const partial={...data,events:data.events.filter(e=>!e.owners.includes('D4'))};
  const story=buildAncestryStory(partial,'D1');
  assert.ok(story.omitted.some(p=>p.id==='D4'));
  const older=story.routes.find(r=>r.id==='D8');assert.ok(older.steps.some(s=>s.gap>0));assert.ok(older.approximate);
});
test('une cible sans naissance complète désactive la convergence',()=>{
  const partial={...data,events:data.events.filter(e=>!e.owners.includes('D1'))};
  const story=buildAncestryStory(partial,'D1');assert.equal(story.canPlay,false);assert.equal(story.root,null);assert.equal(story.routes.length,0);assert.equal(story.omitted.length,22);
});
test('un même ancêtre n’est jamais compté deux fois dans un flux',()=>{
  const story=buildAncestryStory(data,'D1');assert.equal(new Set(story.routes.map(r=>r.id)).size,story.routes.length);
  const frame=ancestryFrame(story,1900);assert.equal(Object.values(frame.counts).reduce((a,b)=>a+b,0),frame.appeared);
});

test('les parents relient deux branches et la référence relie les quatre, avec des codes stables',()=>{
  const families=createFamilyIndex(data);
  assert.equal(families.get('D1').length,4);assert.equal(families.get('D2').length,2);assert.equal(families.get('D3').length,2);assert.equal(families.get('D4').length,1);
  const all=buildAncestryStory(data,'D1'),father=buildAncestryStory(data,'D2');
  assert.deepEqual(all.routes.find(r=>r.id==='D4').branchKeys,father.routes.find(r=>r.id==='D4').branchKeys);
  const parent=all.routes.find(r=>r.id==='D2');assert.equal(parent.branchKeys.length,2);
  assert.equal(ancestryFrame(all,all.maxYear).appeared,22);
  assert.equal(familySymbols(families.get('D1')).length,4);assert.ok(familyGlyph(families.get('D2')).includes('<path'));
});

test('un patronyme identique sans ascendance commune ne crée pas de rattachement',()=>{
  const copy={...data,people:new Map([...data.people,['unknown',{id:'unknown',lastName:'MARTIN'}]])};
  assert.deepEqual(createFamilyIndex(copy).get('unknown'),[]);
  assert.equal(branchStyle({label:'BODIN',colorIndex:3}).color,'--birth');
  assert.equal(branchStyle({label:'NEIGE',colorIndex:0}).shape,'triangle');
});
test('le rapprochement des lieux est local, prudent et distingue les homonymes',()=>{
  assert.equal(resolver('Meymac (19), France').geo.commune,'Meymac');
  assert.equal(resolver('Paris, 75013, France').geo.commune,'Paris');
  assert.equal(resolver('Clichy la Garenne').geo.code,'92024');
  assert.equal(resolver('Paris, USA'),null);
  assert.equal(resolver('Lieu inexistant à vérifier'),null);
  const custom=createPlaceResolver([{nom:'Saint-Martin',code:'19001',dept:'19',postal:['19000'],lon:2,lat:45},{nom:'Saint-Martin',code:'36001',dept:'36',postal:['36000'],lon:1,lat:47}]);
  assert.equal(custom('Saint-Martin'),null);assert.equal(custom('Saint-Martin (36)').geo.code,'36001');
});
test('le fichier de géographie livré est national, sans données GEDCOM',()=>{
  assert.ok(reference.communes.length>30000);assert.ok(reference.birthContours.features.length>30000);
  assert.ok(!reference.source);assert.ok(!reference.people);assert.ok(!reference.events);
});
