// Fantasy World never shows a modern room: every room id in the art tables lands on a medieval room that has art and
// a layout (src/realm-rooms.mjs), the Realms' places play in their own rooms, and background people are the cast's
// silhouettes, never modelled stand-ins.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {realmRoomId,realmBackdropId,isMedieval,REALM_ROOM} from '../src/realm-rooms.mjs';

const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const assets=read('src/location-assets.ts'),layouts=read('src/location-layouts.ts');
const ids=[...assets.split('\n')[0].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
const hasArt=id=>new RegExp(`^["']${id}["']\\s*:\\s*\\[`,'m').test(assets);
const hasLayout=id=>layouts.includes(`'${id}':{label:`)||layouts.includes(`"${id}":{label:`)||layouts.includes(` ${id}:{label:`);

const NEW=['fw-procession','fw-royalbox','fw-pavilion','fw-feasthall','fw-dungeon','fw-keepsteps','fw-market','fw-study','fw-musicroom',
 'fw-bedchamber','fw-stables','fw-kitchen','fw-godswood'];

test('the new medieval rooms are in the tables with art and a layout',()=>{
 for(const id of NEW){
  assert.ok(ids.includes(id),`${id} is a LocationId`);
  assert.ok(hasArt(id),`${id} has art`);
  assert.ok(hasLayout(id),`${id} has a layout`);
 }
});

test('every room id plays in a medieval room that has art and a layout',()=>{
 for(const id of ids){
  const to=realmRoomId(id);
  assert.ok(isMedieval(to),`${id} -> ${to} is medieval`);
  assert.ok(ids.includes(to)&&hasArt(to)&&hasLayout(to),`${id} -> ${to} exists`);
 }
 for(const to of Object.values(REALM_ROOM))assert.ok(isMedieval(to),to);
});

test('red carpets, awards stages, studios, offices, clubs, cells and the concert stage have medieval matches',()=>{
 assert.equal(realmRoomId('redcarpet'),'fw-procession');
 assert.equal(realmRoomId('events-arrival'),'fw-procession');
 assert.equal(realmRoomId('awards'),'fw-royalbox');
 assert.equal(realmRoomId('recording'),'fw-musicroom');
 assert.equal(realmRoomId('office'),'fw-study');
 assert.equal(realmRoomId('velour-floor'),'sl-club');
 assert.equal(realmRoomId('police-cell'),'fw-dungeon');
 assert.equal(realmRoomId('fw-winterfell'),'fw-winterfell');
 assert.equal(realmBackdropId('concert'),'sl-club');
 assert.equal(realmBackdropId(null),null);
});

test('the Realms\' shared places play in their own rooms: jousting is on the lists',()=>{
 const src=read('src/classic/star-scenes.ts');
 const table=src.match(/const PLACE_SCENE[^=]*=\{([^}]*)\}/)[1];
 for(const [place,room] of [['events','sl-arsht'],['club','sl-club'],['court','sl-court'],['police','sl-police'],['yacht','sl-yacht'],['home','gl-setup']])
  assert.match(table,new RegExp(`${place}:'${room}'`),`${place} plays in ${room}`);
 assert.doesNotMatch(table,/redcarpet/);
});

test('scene views draw the medieval match, never the old room',()=>{
 assert.match(read('src/LocationScene.tsx'),/const location=realmRoom\(/);
 assert.match(read('src/classic/frames/Stage.tsx'),/const backdrop=realmBackdrop\(backdropIn\)/);
 assert.match(read('App.tsx'),/import '\.\/src\/realm-rooms';/);
});

test('background people in the Realms\' art are the cast\'s silhouettes',()=>{
 const kit=read('scripts/blender-fantasy-world/placekit.py');
 const fig=kit.slice(kit.indexOf('def figure('),kit.indexOf('\n\n\n',kit.indexOf('def figure(')));
 assert.match(fig,/silhouette\(/);
 assert.doesNotMatch(fig,/cyl\(|sphere\(/);
 assert.match(kit,/arrivals', 'crowd\.png'/);
});
