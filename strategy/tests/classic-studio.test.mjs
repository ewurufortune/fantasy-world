import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import * as S from '../classic-studio.js';

const game=(seed=7)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-02T12:00:00Z'});M.setAudience(s,2e7);s.player.money=1e9;s.energy.current=100;return s;};
const week=s=>{s.energy.current=100;C.nextWeek(s);s.energy.current=100;};
const open=(s,slot)=>S.hireChoices(s,slot).find(x=>!x.reason);

test('a session pays for the room and the hires, and the song is ready after the room’s weeks',()=>{
 const s=game(),prod=open(s,'producer'),money=s.player.money;
 const d={name:'Glow',genre:'Pop',room:'demo',producerId:prod.id};
 const f=S.songForecast(s,d);
 assert.equal(f.error,null);
 assert.equal(f.cost,S.STUDIO_ROOMS.demo.cost+prod.fee);
 const p=S.recordSong(s,d);
 assert.equal(money-s.player.money,f.cost);
 assert.ok(p.collaborators.some(c=>c.id===prod.id));
 assert.equal(p.playerPercentage,100-S.HIRE_ROYALTY.producer);
 assert.throws(()=>C.releaseTrack(s,p.id),/still in the studio/);
 week(s);
 C.releaseTrack(s,p.id);
 assert.ok(p.isReleased);
});

test('recording a city’s own genre there adds to the score; bigger rooms need Fame',()=>{
 const s=game(),studio=S.studioOf(s);
 const local=S.songForecast(s,{name:'A',genre:studio.sound[0],room:'demo'});
 assert.equal(local.local,S.CITY_SOUND_BONUS);
 const unknown=C.createClassicGame({name:'Nova',seed:3,startDate:'2026-01-02T12:00:00Z'});unknown.player.money=1e9;unknown.energy.current=100;
 assert.ok(S.roomLocked(unknown,'legendary'));
 assert.match(S.songForecast(unknown,{name:'A',genre:'Pop',room:'legendary'}).error,/Renown level/);
 assert.ok(S.budgetLocked(unknown,'blockbuster'));
});

test('big names turn you down until you are famous enough',()=>{
 const s=game();M.setAudience(s,1000);
 const stars=S.hireChoices(s,'feature');
 assert.ok(stars.some(x=>x.reason));
 const busy=stars.find(x=>x.reason);
 assert.match(S.songForecast(s,{name:'A',genre:'Pop',room:'demo',featureId:busy.id}).error,/isn't taking your calls/);
});

test('an album takes released and unreleased songs and its rollout adds hype on release',()=>{
 const s=game();
 const a1=S.recordSong(s,{name:'One',genre:'Pop',room:'demo'});week(s);C.releaseTrack(s,a1.id);
 const a2=S.recordSong(s,{name:'Two',genre:'Pop',room:'demo'});week(s);
 assert.match(S.albumForecast(s,{name:'LP',trackIds:[a1.id,a2.id],rollout:'surprise'}).error,/surprise/);
 const f=S.albumForecast(s,{name:'LP',trackIds:[a1.id,a2.id],rollout:'singles',leadId:a1.id});
 assert.equal(f.error,null);
 assert.equal(f.hype,40+50);
 assert.equal(f.shape.shortPenalty,-(S.ALBUM_TRACKS.full-2));
 const a=S.makeAlbum(s,{name:'LP',trackIds:[a1.id,a2.id],rollout:'singles',leadId:a1.id});
 const before=a.hype||0;C.releaseAlbum(s,a.id);
 assert.equal(a.hype,before+90);
 assert.ok(a2.isReleased);
});

test('singles first can be booked with nothing out, but the album waits for a single',()=>{
 const s=game();
 const a1=S.recordSong(s,{name:'One',genre:'Pop',room:'demo'}),a2=S.recordSong(s,{name:'Two',genre:'Pop',room:'demo'});week(s);
 const f=S.albumForecast(s,{name:'LP',trackIds:[a1.id,a2.id],rollout:'singles'});
 assert.equal(f.error,null);
 assert.equal(f.warning,S.ROLLOUT_WAIT);
 const a=S.makeAlbum(s,{name:'LP',trackIds:[a1.id,a2.id],rollout:'singles'});
 assert.match(C.albumReleaseBlock(s,a),/release a single/);
 assert.throws(()=>C.releaseAlbum(s,a.id),/release a single/);
 C.releaseTrack(s,a1.id);
 assert.equal(C.albumReleaseBlock(s,a),null);
 C.releaseAlbum(s,a.id);
 assert.ok(a.isReleased&&a2.isReleased);
});

test('a surprise drop is ruled out on the rollout step when a song is already out',()=>{
 const s=game();
 const a1=S.recordSong(s,{name:'One',genre:'Pop',room:'demo'}),a2=S.recordSong(s,{name:'Two',genre:'Pop',room:'demo'});week(s);
 assert.equal(S.rolloutLockedFor(s,'surprise',[a1.id,a2.id]),null);
 C.releaseTrack(s,a1.id);
 assert.match(S.rolloutLockedFor(s,'surprise',[a1.id,a2.id]),/surprise.*already out/);
 assert.equal(S.rolloutLockedFor(s,'singles',[a1.id,a2.id]),null);
});

test('an album waits for songs still being recorded',()=>{
 const s=game();
 const a1=S.recordSong(s,{name:'One',genre:'Pop',room:'demo'}),a2=S.recordSong(s,{name:'Two',genre:'Pop',room:'demo'});
 const a=S.makeAlbum(s,{name:'LP',trackIds:[a1.id,a2.id],rollout:'standard'});
 assert.match(C.albumReleaseBlock(s,a),/still in the studio/);
 assert.throws(()=>C.releaseAlbum(s,a.id),/still in the studio/);
});

test('a video’s concept, budget and director set its strength and it lifts views',()=>{
 const s=game();
 const t=S.recordSong(s,{name:'Glow',genre:'Pop',room:'demo'});
 assert.match(S.videoForecast(s,{trackId:t.id,concept:'dance',budget:'phone'}).error,/still in the studio/);
 week(s);C.releaseTrack(s,t.id);
 const dir=open(s,'director');
 const f=S.videoForecast(s,{trackId:t.id,concept:'dance',budget:'standard',directorId:dir?.id??null});
 assert.equal(f.error,null);
 assert.equal(f.fits,true);
 assert.equal(f.quality,Math.round(S.CONCEPT_FIT*(dir?S.DIRECTOR_BOOST:1)*100)/100);
 const v=S.shootVideo(s,{trackId:t.id,concept:'dance',budget:'standard',directorId:dir?.id??null});
 assert.equal(v.readyWeek,s.week+1);
 assert.throws(()=>C.releaseVideo(s,v.id),/being shot/);
 week(s);C.releaseVideo(s,v.id);
 assert.ok(v.isReleased);
});
