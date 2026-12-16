import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as W from '../classic-word.js';

const game=(seed=7)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e7;S.ensureStar(s);return s;};
// Popstar's own offers and places, where they still live (Vice City switches them off, classic-vice.js).
const popstar=s=>{s.star.city='poppywood';S.ensureStar(s);return s;};
const offers=n=>Array.from({length:n},(_,k)=>({key:k+1,id:['festival-slot','brand-endorsement','playlist-add','label-offer','party-invite'][k%5],tier:0}));

test('about half of callers skip introducing themselves, and it never changes for the same call',()=>{
 const skipped=offers(400).filter(o=>W.skipsIntro(o)).length;
 assert.ok(skipped>150&&skipped<250,String(skipped));
 const o={key:9,id:'festival-slot'};assert.equal(W.skipsIntro(o),W.skipsIntro({...o}));
 // A skipped intro means the lines open on why they called, never on "Hi, this is…".
 const s=game(),k=[...Array(30).keys()].map(i=>i+1).find(k=>S.introSkipped({key:k,id:'festival-slot'}));
 const lines=S.callLines(s,{key:k,id:'festival-slot',tier:0,from:'',place:'arena',expires:s.week+2});
 assert.doesNotMatch(lines[0],/this is|I'm the|it's/i);
});

test('who is talking: jobs map to execs, bookers, brands, media, creators and hosts; celebrities to stars and friends',()=>{
 assert.equal(W.speakerKind({},'an A&R at the label'),'exec');
 assert.equal(W.speakerKind({},'the festival booker'),'booker');
 assert.equal(W.speakerKind({},"the brand's marketing director"),'brand');
 assert.equal(W.speakerKind({},"the magazine's photo editor"),'media');
 assert.equal(W.speakerKind({},'the playlist curator'),'creator');
 assert.equal(W.speakerKind({},"the host's assistant"),'host');
 assert.equal(W.speakerKind({caller:{name:'Rihanna'}},''),'star');
 assert.equal(W.speakerKind({who:{name:'Rihanna'}},''),'friend');
});

test('buzz facts are only what really happened, and they change the noise level',()=>{
 const s=game();
 assert.deepEqual(W.buzzFacts(s),[]);
 assert.equal(W.buzzLevel(s,{gap:3}),'low');
 assert.equal(W.buzzLevel(s,{gap:0,fame:1,momentum:1}),'low');
 const song={id:'p1',name:'Neon Heart',type:'Studio Recording',isPlayerPackage:true,isReleased:true,releaseWeek:s.week,sales:{kind:'song',chart:{position:7},buzz:{trending:true,value:5e5,triggers:[{kind:'meme'}]},radio:{status:'climbing'}}};
 s.packages.released.push(song);
 const facts=W.buzzFacts(s),kinds=facts.map(f=>f.kind);
 for(const k of ['trend','chart','radio','release'])assert.ok(kinds.includes(k),k);
 assert.equal(W.buzzLevel(s,{gap:0}),'high');
 // A huge star above you still isn't deferential unless something is really hot... which it is here.
 assert.equal(W.buzzLevel(s,{gap:3}),'mid');
 // Every line names the real song and position.
 const chart=facts.find(f=>f.kind==='chart');
 for(const kind of ['exec','booker','star','media'])assert.match(W.factLine(chart,kind,'high',{key:1,id:'x'}),/Neon Heart.*number 7|number 7.*Neon Heart/);
 assert.match(W.factLine(facts.find(f=>f.kind==='trend'),'booker','mid',{key:1,id:'x'}),/keep singing Neon Heart/);
});

test('how they heard: low buzz talks down, high buzz defers, and what they saw stays in the line',()=>{
 const s=game(),o={key:3,id:'festival-slot'};
 const low=W.heardLine(s,o,{kind:'exec',level:'low',seen:'I saw you nail a vocal in one take'});
 assert.match(low,/nail a vocal in one take\. (It wasn't bad|You've got potential)\./);
 const high=W.heardLine(s,o,{kind:'exec',level:'high',seen:'I saw you nail a vocal in one take'});
 assert.match(high,/nail a vocal in one take(, and so did half the room|\. People haven't)/);
 assert.ok(/everyone wants a piece|phone hasn't stopped|Before anyone else/.test(high),high);
 // Nothing going on and nothing seen: a friend mentioned them, never a made-up hit.
 assert.ok(W.NOBODY_LINES.some(l=>W.heardLine(s,o,{kind:'booker',level:'mid'}).includes(l)));
 // Friends asking you out never talk down to you.
 assert.match(W.heardLine(s,o,{kind:'friend',level:'low',seen:'I saw you sing'}),/I was impressed/);
});

test('delivery: execs mostly call, brands mostly DM on Instagram, creators on TikTok; fame moves DMs to calls',()=>{
 const all={instagram:true,tiktok:true};
 const share=(role,fame,medium)=>offers(600).filter(o=>W.mediumFor({...o,id:'x'+o.key},{role,fame,accounts:all})===medium).length/600;
 assert.ok(share('an A&R at the label',8,'call')>share('an A&R at the label',8,'instagram'));
 assert.ok(share("the brand's marketing director",3,'instagram')>share("the brand's marketing director",3,'call'));
 assert.ok(share('the playlist curator',3,'tiktok')>share('the playlist curator',3,'call'));
 assert.ok(share('the festival booker',10,'call')>share('the festival booker',1,'call'));
 assert.ok(share('the festival booker',1,'instagram')>share('the festival booker',10,'instagram'));
 // No account in an app: nothing arrives there.
 assert.equal(offers(200).filter(o=>W.mediumFor(o,{role:"the brand's PR team",accounts:{instagram:false,tiktok:false}})==='instagram').length,0);
 // In person, storylines and once-in-a-career offers keep their own way in.
 assert.equal(W.mediumFor({key:1,id:'x',inPerson:true},{accounts:all}),'scene');
 assert.equal(W.mediumFor({key:1,id:'x',story:true},{accounts:all}),'scene');
 assert.equal(W.mediumFor({key:1,id:'x',jackpot:{mult:3}},{accounts:all}),'call');
});

test('Next Week tags each call with how it arrives without rolling the dice or changing the offers',()=>{
 const s=game(11);s.instagram={username:'nova'};s.tiktok.profile={username:'@nova'};
 for(let i=0;i<8;i++)C.nextWeek(s);
 const before=s.rng,snapshot=JSON.stringify(s.star.offers.map(({medium,...o})=>o));
 for(const o of s.star.offers){S.deliveryFor(s,o);S.callLines(s,o);S.buzzFor(s,o);}
 assert.equal(s.rng,before);
 assert.equal(JSON.stringify(s.star.offers.map(({medium,...o})=>o)),snapshot);
 assert.ok(s.star.offers.every(o=>!o.medium||W.MEDIUMS.includes(o.medium)));
});

test('someone in the room who just watched you says so: no charts, TikToks, radio, posts or YouTube on top',()=>{
 const remote=/TikTok|Instagram|radio|Hot 100|For You|YouTube|clip|viral|reach out|get hold|on repeat|tagging|comments|haven't stopped talking/i;
 let seen=0;
 for(let seed=1;seed<=40;seed++){
  const s=popstar(game(seed));s.star.xp={fame:3000,celebrity:3000,starQuality:3000};
  s.packages.released.push({id:'p1',name:'Neon Heart',type:'Studio Recording',isPlayerPackage:true,isReleased:true,releaseWeek:s.week,sales:{kind:'song',chart:{position:7},buzz:{trending:true,value:5e5,triggers:[{kind:'tiktok'}]},radio:{status:'climbing'}}});
  for(const pl of ['studio','arena','backlot']){
   for(const m of S.placeMoves(s,pl)){
    if(m.locked||m.wait)continue;
    let r;try{r=S.doMove(s,m.id,pl);}catch{continue;}
    for(const o of [r.offer,r.watched].filter(x=>x&&String(x.from).startsWith('loc:'))){
     // The event they're at can have "TikTok" or "radio" in its name; the rest of what they say can't.
     const said=S.callLines(s,o).join(' ').replace(/So here's what.*/,'').replace(/I came for [^.]*? and /,'');
     assert.match(said,/I just watched you/);assert.doesNotMatch(said,remote,said);seen++;
    }
   }
  }
 }
 assert.ok(seen>40,`enough in-person offers (${seen})`);
 // A call a week later about the same move can still bring up what's going on around you.
 const s=game();s.packages.released.push({id:'p1',name:'Neon Heart',type:'Studio Recording',isPlayerPackage:true,isReleased:true,releaseWeek:s.week,sales:{kind:'song',chart:{position:7},buzz:{trending:true,value:5e5,triggers:[{kind:'tiktok'}]}}});
 assert.match(W.heardLine(s,{key:3,id:'festival-slot',medium:'call'},{kind:'booker',level:'high',seen:'I saw you nail a vocal in one take'}),/I saw you/);
});
