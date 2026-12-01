import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import {logPath,pathCount,pathLast,pathItems,featureOn,featureLive} from '../classic-path-log.js';

const game=()=>{const s=C.createClassicGame({name:'Nova',seed:11,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e6;S.ensureStar(s);return s;};

test('the path log counts moments, keeps the week and the last few details',()=>{
 const s=game();
 assert.equal(pathCount(s,'talent.win'),0);assert.equal(pathLast(s,'talent.win'),null);
 s.week=4;logPath(s,'sync.placed',{song:'Midnight'});s.week=9;logPath(s,'sync.placed',{song:'Paper Hearts'});
 assert.equal(pathCount(s,'sync.placed'),2);assert.equal(pathLast(s,'sync.placed'),9);
 assert.deepEqual(pathItems(s,'sync.placed').map(x=>x.song),['Midnight','Paper Hearts']);
 for(let i=0;i<20;i++)logPath(s,'sync.placed',{song:`s${i}`});
 assert.equal(pathItems(s,'sync.placed').length,12);
});

test('features are off until their module switches them on',()=>{
 assert.equal(featureLive('test-only-feature'),false);
 featureOn('test-only-feature');
 assert.equal(featureLive('test-only-feature'),true);
 assert.equal(featureLive(undefined),true);
});

test('career actions and turned-down offers are counted for the path goals',()=>{
 const s=game();
 const r=S.doAction(s,'fame.radio');
 assert.equal(s.star.done[`do:fame.radio:${r.tier}`],1);
 s.star.offers.push({key:'k1',id:'magazine-cover',tier:0,place:'backlot'});
 S.pass(s,'k1');
 assert.equal(s.star.done['pass:magazine-cover'],1);
});
