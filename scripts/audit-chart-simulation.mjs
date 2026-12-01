import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {tickMusic} from '../strategy/music.js';
const s=E.createGame(418),stats={weeks:0,songLeaders:new Set(),albumLeaders:new Set(),minSongs:100,minAlbums:200,reloadChecks:0,weeklyMs:[],songMoves:[]};
for(let day=s.day+1;day<=735;day++){
 s.day=day;const start=performance.now();tickMusic(s);
 if(day%7)continue;
 stats.weeklyMs.push(performance.now()-start);stats.weeks++;stats.minSongs=Math.min(stats.minSongs,s.music.chart.length);stats.minAlbums=Math.min(stats.minAlbums,s.music.albumChart.length);
 stats.songLeaders.add(s.music.chart[0]?.id);stats.albumLeaders.add(s.music.albumChart[0]?.id);
 stats.songMoves.push(s.music.chart.filter(r=>r.last&&r.rank!==r.last).length);
 for(const chart of [s.music.chart,s.music.albumChart]){assert.equal(new Set(chart.map(r=>r.id)).size,chart.length);chart.forEach((r,i)=>assert.equal(r.rank,i+1));}
 const before=JSON.stringify(s.music);tickMusic(s);assert.equal(JSON.stringify(s.music),before,'same-day refresh changed chart');
 const reloaded=E.importGame(JSON.stringify(s));assert.equal(JSON.stringify(reloaded.music),before,'reload changed saved chart');stats.reloadChecks++;
}
console.log(JSON.stringify({...stats,songLeaders:stats.songLeaders.size,albumLeaders:stats.albumLeaders.size,weeklyMs:{average:stats.weeklyMs.reduce((a,b)=>a+b,0)/stats.weeks,max:Math.max(...stats.weeklyMs)},songMoves:{average:stats.songMoves.reduce((a,b)=>a+b,0)/stats.weeks,min:Math.min(...stats.songMoves.slice(1))}},null,2));
