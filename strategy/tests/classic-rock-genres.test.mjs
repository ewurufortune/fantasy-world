import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import {popstarCity} from './popstar-city.mjs';
import * as K from '../classic-career.js';
import * as A from '../classic-apps.js';
import {AWARD_SHOWS} from '../classic-award-shows.js';
import {regenreRoster} from '../classic-roster.js';
import {RADIO_FORMATS,RADIO_FORMAT_NAMES,RADIO_FORMAT_MAX,RADIO_FORMAT_STATIONS,GENRE_FORMATS} from '../classic-sales.js';
import {featureLive} from '../classic-path-log.js';

const game=(startDate='2026-01-05T12:00:00Z')=>C.createClassicGame({name:'Nova',seed:11,startDate});
const npc=(s,name)=>s.npcs.find(n=>n.name===name);

test('Rock and Alternative are genres, and the career paths that need them switch on',()=>{
 assert.ok(C.GENRES.includes('Rock')&&C.GENRES.includes('Alternative'));
 assert.ok(A.SPOTIFY_GENRES.includes('Rock')&&A.SPOTIFY_GENRES.includes('Alternative'));
 assert.equal(featureLive('rock-genres'),true);
});

test('the roster files its rock and alternative artists under their genres',()=>{
 const s=game();
 for(const name of ['Dave Grohl','Hayley Williams','Joan Jett','Lenny Kravitz','Willow Smith'])assert.equal(npc(s,name).genre,'Rock',name);
 for(const name of ['Phoebe Bridgers','Hozier','Julien Baker','Lucy Dacus','Katie Gavin'])assert.equal(npc(s,name).genre,'Alternative',name);
 assert.equal(npc(s,'Taylor Swift').genre,'Pop');
});

test('older saves move those artists out of Pop when they open',()=>{
 const s=game();for(const n of s.npcs)if(n.genre==='Rock'||n.genre==='Alternative')n.genre='Pop';
 assert.equal(regenreRoster(s),10);
 assert.equal(npc(s,'Dave Grohl').genre,'Rock');assert.equal(npc(s,'Phoebe Bridgers').genre,'Alternative');
 assert.equal(regenreRoster(s),0);
});

test('three songs with rock artists unlock Rock, even on a save made before the genre existed',()=>{
 const s=game();s.player.money=1e9;delete s.genre.counts.Rock;
 for(const name of ['Dave Grohl','Joan Jett','Willow Smith']){
  s.energy.current=100;
  const p=C.createTrack(s,`Song with ${name}`,'Pop');
  C.addCollaborators(s,p.id,[{npcId:npc(s,name).id,royalty:10}]);
 }
 assert.ok(s.genre.unlocked.includes('Rock'));
 assert.ok(!s.genre.unlocked.includes('Alternative'));
 s.energy.current=100;const p=C.createTrack(s,'Loud Again','Rock');assert.equal(p.genre,'Rock');
});

test('the Grammys have Rock and Alternative categories with their real names',()=>{
 const s=popstarCity(game('2026-12-28T12:00:00Z'));// the Grammys are Popstar's: Vice City has the Pelicans
 C.nextWeek(s);C.nextWeek(s);
 const titles=s.grammy.categories.map(c=>c.title);
 assert.ok(titles.some(t=>/^Best Rock (Song|Album) \(/.test(t)),titles.join(', '));
 assert.ok(titles.some(t=>/^Best Alternative Music (Performance|Album) \(/.test(t)),titles.join(', '));
});

test('the other award shows add their rock and alternative awards',()=>{
 const titles=id=>AWARD_SHOWS.find(x=>x.id===id).categories.map(c=>c.title);
 assert.ok(titles('brits').includes('Alternative/Rock Act'));
 assert.ok(titles('iheart').includes('Rock Artist of the Year')&&titles('iheart').includes('Alternative Artist of the Year'));
 assert.ok(titles('billboard').includes('Top Rock Artist')&&titles('billboard').includes('Top Rock Album'));
 assert.ok(titles('vmas').includes('Best Rock')&&titles('vmas').includes('Best Alternative'));
 assert.ok(titles('amas').includes('Favorite Rock Artist'));
});

test('rock and alternative singles go to rock and alternative radio',()=>{
 for(const g of ['Rock','Alternative'])for(const f of GENRE_FORMATS[g]){
  assert.ok(RADIO_FORMATS.includes(f),f);assert.ok(RADIO_FORMAT_NAMES[f]&&RADIO_FORMAT_MAX[f]&&RADIO_FORMAT_STATIONS[f],f);
 }
 assert.equal(GENRE_FORMATS.Rock[0],'rock');assert.equal(GENRE_FORMATS.Alternative[0],'alternative');
 assert.equal(RADIO_FORMAT_NAMES.rock,'Mainstream Rock');
});
