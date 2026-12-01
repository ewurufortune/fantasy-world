import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {t,setLanguage,getLanguage,subscribeLanguage} from '../src/localization/index.mjs';
import {reviewed} from '../src/localization/overrides.mjs';
import {OFFERED_LANGUAGES} from '../src/localization/index.mjs';
const OFFERED=OFFERED_LANGUAGES.map(l=>l.id);
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {createStory,startQuest,storyLine,playerPronouns,STORY_QUESTS} from '../src/story-mode/engine.mjs';
import {defaultAppearance} from '../src/character.mjs';
const tokens=s=>(s.match(/\{\w+\}/g)||[]).sort();
for(const language of OFFERED.filter(id=>id!=='en')){
 test(`${language}: all extracted strings preserve substitution tokens`,()=>{
  const source=JSON.parse(readFileSync(new URL('../src/localization/source.json',import.meta.url),'utf8'));
  const raw=JSON.parse(readFileSync(new URL(`../src/localization/${language}.json`,import.meta.url),'utf8'));
  // Coverage of current code is checked in localization-coverage.test.mjs; here every catalog entry must keep its tokens.
  for(const en of source){if(!raw[en])continue;assert.deepEqual(tokens(raw[en]),tokens(en),en);assert.doesNotMatch(raw[en],/ZXLINE\d|ZXQ\d/i,en);}
  for(const [en,text] of Object.entries(reviewed[language]))assert.deepEqual(tokens(text),tokens(en),en);
 });
 test(`${language}: translate story before interpolation and preserve its state`,()=>{
  const state=createStory('Aria',defaultAppearance,E.createGame(941,{background:'scratch',name:'Aria'}),'music');
  state.playerGender='Woman';startQuest(state,'unwanted-favorite-01');const saved=JSON.stringify(state);
  setLanguage('en');const english=storyLine(state,'unwanted-favorite-01').text;
  setLanguage(language);const localized=storyLine(state,'unwanted-favorite-01').text;
  assert.notEqual(localized,english);assert.match(localized,/\*\*Martin\*\*/);assert.equal(JSON.stringify(state),saved);
  assert.equal(playerPronouns(state).playerSubject,language==='fr'?'elle':'ela');
  assert.equal(t('Future'),'Future');assert.equal(t('Bodak W.A.P.'),'Bodak W.A.P.');
  assert.match(t('Available funds: $104K.'),/\$104K/);
  setLanguage('en');assert.equal(storyLine(state,'unwanted-favorite-01').text,english);
 });
 test(`${language}: every authored story line and choice has a catalog entry`,()=>{
  const raw=JSON.parse(readFileSync(new URL(`../src/localization/${language}.json`,import.meta.url),'utf8'));
  const walk=value=>{if(!value||typeof value!=='object')return;for(const [key,x]of Object.entries(value)){if(['text','label','yes','no'].includes(key)&&typeof x==='string'&&x.length>1&&/[A-Za-z]/.test(x)&&!/^\{\w+\}$/.test(x)){const norm=x.replace(/\s+/g,' ').trim();assert.ok(raw[norm]||reviewed[language][norm],norm);}else if(typeof x==='object')walk(x);}};
  STORY_QUESTS.forEach(walk);
 });
}
test('language switching notifies subscribers and invalid language falls back safely',()=>{
 // Switch only between offered languages. With English the only one offered (Fantasy World launches in English),
 // a language that isn't offered must neither switch nor notify.
 const other=OFFERED.find(id=>id!=='en');
 setLanguage('en');let calls=0;const stop=subscribeLanguage(()=>calls++);
 if(other){setLanguage(other);setLanguage(other);assert.equal(calls,1);assert.equal(getLanguage(),other);stop();setLanguage('en');assert.equal(calls,1);}
 else{setLanguage('fr');setLanguage('pt-BR');assert.equal(calls,0);assert.equal(getLanguage(),'en');stop();}
 setLanguage('invalid');assert.equal(getLanguage(),'en');assert.equal(t('Unknown\n  player title'),'Unknown\n  player title');
});
test('reviewed menus, numbered chapters and compound labels remain complete',()=>{
 assert.equal(t('Album','pt-BR'),'Álbum');
 assert.equal(t('constructor','fr'),'constructor');
 assert.equal(t('toString','pt-BR'),'toString');
 assert.equal(t('Albums','fr'),'Albums');
 assert.equal(t('Book show','fr'),'Réserver un concert');
 assert.equal(t('Team Aria','fr'),'Équipe Aria');
 assert.equal(t('ESSENTIAL POPSTAR 2','fr'),'ESSENTIAL POPSTAR 2');
 assert.equal(t('1. The Unwanted Favorite','fr'),'1. Une préférence qui dérange');
 assert.equal(t('Play · The Unwanted Favorite','fr'),'Jouer · Une préférence qui dérange');
 assert.equal(t('What do\nyou do?','pt-BR'),'Qual é a sua área?');
 assert.equal(t('First complete:','fr'),'À terminer d’abord :');
 assert.equal(t('Supporters contribute 12 funds.','fr'),'Les soutiens contribuent à hauteur de 12 fonds.');
});
test('translated story emphasis stays balanced',()=>{
 for(const locale of OFFERED.filter(id=>id!=='en')){
  const walk=v=>{if(!v||typeof v!=='object')return;for(const[k,x]of Object.entries(v)){if(['text','yes','no'].includes(k)&&typeof x==='string')assert.equal((t(x,locale).match(/\*\*/g)||[]).length,(x.match(/\*\*/g)||[]).length,x);else if(typeof x==='object')walk(x);}};STORY_QUESTS.forEach(walk);
 }
});
