import test from 'node:test';import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {buildUpdateScenes,urgentUpdate} from '../src/strategy/update-scenes.mjs';
import {directScene,completedSceneEvent,simplifySavedRecap} from '../src/strategy/direct-scenes.mjs';
import {goalDialogue,groupDialogue,sceneAddress} from '../src/strategy/dialogue-wording.mjs';
import {factionText} from '../src/strategy/terminology.mjs';
import {dialogueTailX} from '../src/dialogue-tail.mjs';
// Feed pacing is saved presentation state; these checks guard simulation state.
const simulationSnapshot=s=>{const {socialFeed,...state}=s;return JSON.stringify(state);};
const event=(tactic,target,success=true)=>({id:100,day:7,type:'movement',title:`${success?'Success':'Setback'}: ${tactic}`,success,action:{tactic,target,coordinator:'ivan'},detail:'Recorded result.'});
test('all tactics have a single player request followed by the response',()=>{const s=E.createGame(),before=simulationSnapshot(s);for(const t of E.TACTICS){const target=E.targets(s,t.id).find(c=>c.id!=='ivan');if(!target)continue;const cards=buildUpdateScenes(s,[event(t.id,target.id)],null).filter(c=>!c.social?.campaign);assert.equal(cards.length,1);const card=cards[0];if(card.direct){assert.ok(card.dialogue.length>=1,t.id);assert.ok(['player','npc','narrator'].includes(card.dialogue[0].speaker));assert.ok(card.dialogue[0].text);assert.ok(card.line);assert.equal(card.reactions,undefined);assert.equal(card.encounter,false);assert.ok(s.characters.some(c=>c.id===card.speaker));}}assert.equal(simulationSnapshot(s),before);});
test('personal meeting says you and a success does not promise recruitment',()=>{const s=E.createGame(),c=s.characters.find(c=>c.id!=='ivan'&&c.status==='available');c.side='neutral';const card=buildUpdateScenes(s,[event('meet',c.id)],null)[0];assert.ok(card.dialogue[0].text.length>30);assert.ok(!card.dialogue[0].text.includes(c.name));assert.match(card.line,/interested|listening|pay off/);assert.ok(buildUpdateScenes(s,[event('meet',c.id,false)],null)[0].line);});
test('recruitment reflects the recorded commitment or fear, not merely a success roll',()=>{const s=E.createGame(),c=s.characters.find(c=>c.id!=='ivan'&&c.status==='available');const e=event('recruit',c.id);assert.match(directScene(s,{...e,detail:`${c.name} joins personally.`},{line:'Report'}).line,/joining/);assert.match(directScene(s,{...e,detail:'fear prevents joining'},{line:'Report'}).line,/too afraid/);assert.match(directScene(s,e,{line:'Report'}).line,/convince/);});
test('training gains are independent of success and establishment training stays hidden',()=>{const s=E.createGame(41,{background:'scratch',name:'Nova'}),c=s.characters.find(c=>c.id==='playerCrew0');const e={...event('train',c.group,false),detail:`${c.name} learned Negotiation.`};assert.match(buildUpdateScenes(s,[e],null)[0].line,/learned Negotiation/);assert.deepEqual(buildUpdateScenes(s,[{type:'regime',opponentAction:{tactic:'trainRegime'},success:true},{type:'training',detail:'Gained during Repression training.'}],null),[]);});
test('quiet days do not create scenes; canceled actions stay reports',()=>{const s=E.createGame();assert.deepEqual(buildUpdateScenes(s,[],null),[]);const e={...event('meet','hollywood_0',false),title:'Canceled: Meet With'};assert.ok(!buildUpdateScenes(s,[e],null)[0].direct);assert.equal(completedSceneEvent(e),false);assert.equal(completedSceneEvent(event('meet','hollywood_0')),true);});
test('saved elaborate conversations are replaced and removed extra turns do not corrupt the index',()=>{const s=E.createGame(),e=event('meet','hollywood_0');s.log=[e];s.sceneUpdates={cards:[{id:99,type:'Memo',line:'Earlier'},{id:'99-response',line:'Extra'},{id:100,flavor:true,speaker:'fictional-Guest',line:'Old drama',details:'Original result',dialogue:[{text:'Old opening'},{text:'Old twist'}]}],index:2};simplifySavedRecap(s);assert.equal(s.sceneUpdates.index,1);assert.equal(s.sceneUpdates.cards[1].dialogue.length,1);assert.ok(!s.sceneUpdates.cards[1].speaker.startsWith('fictional-'));assert.equal(s.sceneUpdates.cards[1].details,'Original result');});
test('guide news and chart details remain available',()=>{const s=E.createGame(),report={day:7,funds:95,change:-35,income:14,pending:2,music:{payout:3,entries:[{id:'song',name:'Home',kind:'track',rank:8,last:15}]}};const all=buildUpdateScenes(s,[],report),cards=all.filter(c=>!c.social?.campaign&&!c.chartMoment&&!c.tabloid&&!c.collab&&!c.dms&&!c.plaque);assert.ok(all.some(c=>c.chartMoment?.rank===8));assert.match(all.find(c=>c.tabloid).tabloid.headline,/Home/);assert.equal(cards.length,2);assert.match(cards[0].details,/−\$35K/);assert.match(cards[1].line,/number 8/);assert.equal(urgentUpdate({type:'regime',success:true,opponentAction:{tactic:'detain'},detail:'Casey is restricted'}),true);});
test('labels, direct address and tail alignment remain correct',()=>{assert.equal(groupDialogue({name:'Festival crowd'}),'the festival crowd');assert.equal(factionText('The regime targets our movement.'),'The establishment targets our circle.');assert.equal(goalDialogue(E.OBJECTIVES.find(o=>o.id==='crew')).help,'Help me headline Coachella.');const card=sceneAddress({characters:[{id:'guest',name:'Alex'}]},{speaker:'guest',dialogue:[{speaker:'player',text:'Where Alex stands'}],line:'Nova is welcome.'},'Nova');assert.equal(card.dialogue[0].text,'Where you stand');assert.equal(card.line,'You are welcome.');assert.equal(dialogueTailX(.5,390,358)+14+16,195);});
test('request personality varies across actions but not with outcome or reload',()=>{
 const s=E.createGame(),c=s.characters.find(c=>c.id!=='ivan'&&c.status==='available'),before=simulationSnapshot(s),tones=new Set();
 for(let id=1;id<=30;id++){
  const e={...event('meet',c.id),id},base={id,line:'Report'};
  const card=directScene(s,e,base),failure=directScene(s,{...e,success:false},base);
  tones.add(card.requestTone);
  assert.deepEqual(card.dialogue,failure.dialogue);
  assert.ok(card.dialogue[0].text.length>30);
  assert.ok(card.dialogue[0].text.length>30);
  assert.deepEqual(directScene(s,e,base),card);
 }
 assert.equal(tones.size,5);assert.equal(simulationSnapshot(s),before);
 const e=event('meet',c.id);s.log=[e];s.sceneUpdates={index:0,cards:[{id:e.id,direct:true,dialogue:[{speaker:'player',text:'Old request'}],line:'Reply'}]};
 simplifySavedRecap(s);assert.ok(s.sceneUpdates.cards[0].requestTone);
 const saved=JSON.stringify(s.sceneUpdates);simplifySavedRecap(s);assert.equal(JSON.stringify(s.sceneUpdates),saved);
});
test('establishment scenes show only completed intimidation, with specific actor, target and outcome',()=>{
 const s=E.createGame(),actor=s.characters.find(c=>c.side==='regime'),target=s.groups.find(g=>g.id==='aeg');
 const make=(tactic,success=true,id=555)=>({id,day:20,type:'regime',title:'Completed: '+tactic,detail:'Recorded effects.',success,opponentAction:{id:2,tactic,coordinator:actor.id,target:target.id}});
 for(const t of ['assembly','propaganda','trainRegime','restrict','detain','houseArrest','release','infiltrate','raid'])assert.deepEqual(buildUpdateScenes(s,[make(t)],null),[],t);
 const before=simulationSnapshot(s),success=buildUpdateScenes(s,[make('intimidate')],null)[0],failure=buildUpdateScenes(s,[make('intimidate',false)],null)[0];
 assert.equal(success.speaker,actor.id);assert.match(success.dialogue[0].text,/After Hours/);assert.match(success.dialogue[0].text,/threat worked/);assert.match(failure.dialogue[0].text,/intimidation failed/);assert.equal(success.dialogue[0].text.split('. ')[0],failure.dialogue[0].text.split('. ')[0]);
 assert.deepEqual(buildUpdateScenes(s,[make('intimidate')],null)[0],success);assert.equal(simulationSnapshot(s),before);
 assert.ok(new Set(Array.from({length:30},(_,i)=>buildUpdateScenes(s,[make('intimidate',true,i)],null)[0].line)).size>3);
 assert.deepEqual(buildUpdateScenes(s,[{...make('intimidate'),title:'Canceled: Intimidate'}],null),[]);
 s.log=[make('assembly'),make('intimidate',false,556)];s.sceneUpdates={index:0,cards:s.log.map(e=>({id:e.id,line:'Old report'}))};simplifySavedRecap(s);assert.equal(s.sceneUpdates.cards.length,1);assert.match(s.sceneUpdates.cards[0].dialogue[0].text,/intimidation failed/);
 s.sceneUpdates={index:1,cards:[{id:555,line:'Rally'},{id:556,line:'Old intimidation'}]};simplifySavedRecap(s);assert.equal(s.sceneUpdates.index,0);
});


test('earned honors use ceremonies, live performances or editorial spreads without changing game state',async()=>{
 const {achievementPresentation}=await import('../src/strategy/achievement-scenes.mjs');
 const s=E.createGame(),before=simulationSnapshot(s),works=[{id:'record',name:'My Actual Record',kind:'album'}];
 for(const [title,kind] of [
  ['Grammy Awards — Best Pop Solo Performance','award'],
  ['CFDA Fashion Awards — Fashion Icon Award','award'],
  ['Coachella Headline Set','performance'],
  ['Perform on the Grammy Awards Telecast','performance'],
  ['Perform the National Anthem at a Major International Final','performance'],
  ['Vogue Cover','spread'],
  ['Hollywood Walk of Fame Star in Recording','spread'],
  ['Madame Tussauds Wax Figure Unveiling','spread'],
 ]){
  const e={id:998,day:365,type:'objective',title:'Awarded: '+title,works};
  const presentation=achievementPresentation(e,E.OBJECTIVES);
  assert.equal(presentation.kind,kind,title);assert.equal(presentation.title,title);assert.equal(presentation.year,1);assert.deepEqual(presentation.works,works);
  const scenes=buildUpdateScenes(s,[e],null);assert.deepEqual(scenes.find(c=>c.achievement).achievement,presentation);assert.equal(scenes.some(c=>c.ceremony),kind==='award');
 }
 assert.equal(achievementPresentation({type:'objective',title:'Missed: Vogue Cover'},E.OBJECTIVES),null);
 assert.equal(achievementPresentation({type:'movement',title:'Awarded: Vogue Cover'},E.OBJECTIVES),null);
 assert.equal(simulationSnapshot(s),before);
});

test('cafe meetings vary between the existing chairs and standing without rerolling during dialogue',async()=>{
 const {cafeMeetingSeated}=await import('../src/strategy/direct-scenes.mjs');
 const choices=Array.from({length:40},(_,i)=>cafeMeetingSeated(`direct-${i}`));
 assert.ok(choices.includes(true));assert.ok(choices.includes(false));
 assert.equal(choices.filter(Boolean).length,20);
 for(let i=0;i<40;i++)assert.equal(cafeMeetingSeated(`direct-${i}`),choices[i]);
});

test('entertainment requests address people, cover five tones and preserve result branches',async()=>{
 const {REQUESTS,TONES}=await import('../src/strategy/tactic-dialogue.mjs');
 for(const [id,lines] of Object.entries(REQUESTS)){
  assert.equal(lines.length,TONES.length,id);
  for(const line of lines)assert.doesNotMatch(line,/Out of Office|our circle|yme|me deserves|me can|undefined/);
 }
 const s=E.createGame(),g=s.groups.find(g=>s.characters.some(c=>c.group===g.id&&c.id!=='ivan'&&c.status==='available'));
 for(const t of E.TACTICS)for(let id=1;id<=20;id++){
  const card=directScene(s,{...event(t.id,g.id),id},{line:'Recorded result'});
  for(const line of [card.dialogue?.[0]?.text||'',card.line])assert.doesNotMatch(line,/yme|me deserves|me can|me stands|undefined/);
 }
 const expected={fraternize:'Hang Out',meet:'Talk Privately',recruit:'Recruit',community:'Do a Favor',fundraise:'Raise Money',noncooperation:'Cut Ties',protest:'Take a Stand',train:'Practice',rest:'Rest',press:'Press Conference',petition:'Petition',boycott:'Boycott',strike:'Strike'};
 for(const [id,name] of Object.entries(expected))assert.equal(E.TACTICS.find(t=>t.id===id).name,name);
});

test('hang outs stage the encounter or report a rejection without putting the target in the office',()=>{
 const s=E.createGame(41,{background:'scratch',name:'Nova'});const target=E.targets(s,'fraternize').find(g=>s.characters.some(c=>c.group===g.id&&c.id!=='ivan'&&c.status==='available'));
 const e=event('fraternize',target.id);
 const yes=directScene(s,e,{line:'Outcome'}),no=directScene(s,{...e,success:false},{line:'Outcome'});
 assert.equal(yes.dialogue[0].speaker,'narrator');assert.equal(yes.dialogue[1].speaker,'npc');assert.equal(yes.finalSpeaker,'player');
 assert.equal(no.location,'office');assert.equal(no.speaker,'playerCrew0');assert.equal(no.dialogue[0].speaker,'npc');assert.equal(no.finalSpeaker,'player');
 assert.deepEqual(directScene(s,e,{line:'Outcome'}),yes);
});
test('favors pair a concrete need with its response across reloads and outcomes',()=>{
 const s=E.createGame(),g=s.groups.find(g=>s.characters.some(c=>c.group===g.id&&c.id!=='ivan'&&c.status==='available')),seen=new Set();
 for(let id=1;id<25;id++){
  const e={...event('community',g.id),id},yes=directScene(s,e,{}),no=directScene(s,{...e,success:false},{});
  seen.add(yes.dialogue[0].text);assert.deepEqual(yes.dialogue,no.dialogue);assert.notEqual(yes.line,no.line);
  assert.match(yes.dialogue[0].text,/I heard/);
 }
 assert.equal(seen.size,4);
});

test('back-to-back action scenes change place, banner and framing, and admit repeats',async()=>{
 const {varySceneCards,dressingRoomGreeting,scheduledNotice}=await import('../src/strategy/scene-variety.mjs');
 const s=E.createGame(),people=s.characters.filter(c=>c.id!=='ivan'&&c.status==='available'),before=simulationSnapshot(s);
 const a=people[0],b=people[1];
 const make=(id,tactic,target,day=7)=>({id,day,type:'movement',title:'Success: '+tactic,success:true,action:{tactic,target,coordinator:'ivan'},detail:'Recorded result.'});
 // Two meetings with different people on the same day.
 const events=[make(1,'meet',a.id),make(2,'meet',b.id)];
 const cards=buildUpdateScenes(s,events,null).filter(c=>c.direct);
 assert.equal(cards.length,2);
 assert.notEqual(cards[0].location,cards[1].location);
 assert.notEqual(cards[0].showcase.title.replace(a.name,''),cards[1].showcase.title.replace(b.name,''));
 assert.notEqual(cards[0].cameraZoom,cards[1].cameraZoom);
 assert.equal(cards[1].dialogue[0].speaker,'narrator');
 assert.match(cards[1].dialogue[0].text,new RegExp(b.name));
 // The original request and result still follow the lead-in, unchanged.
 assert.equal(cards[1].line,directScene(s,events[1],{line:'x'}).line);
 assert.deepEqual(cards[1].dialogue.slice(1),directScene(s,events[1],{line:'x'}).dialogue);
 // The same person twice is acknowledged and tagged.
 const again=buildUpdateScenes(s,[make(3,'meet',a.id),make(4,'recruit',a.id)],null).filter(c=>c.direct);
 assert.equal(again[1].showcase.tag,'Again');assert.match(again[1].dialogue[0].text,new RegExp(a.name));
 // Press keeps its podcast studio and says it's back there.
 const press=buildUpdateScenes(s,[make(5,'press',a.id),make(6,'press',b.id)],null).filter(c=>c.direct);
 assert.ok(press.every(c=>c.location==='podcast'));assert.match(press[1].dialogue[0].text,/back|Back/);
 // Stable across rebuilds and never touches the simulation.
 assert.deepEqual(buildUpdateScenes(s,events,null),buildUpdateScenes(s,events,null));
 assert.equal(simulationSnapshot(s),before);
 // A later turn remembers the last scene from the log.
 s.log=[make(1,'meet',a.id)];
 const later=varySceneCards(s,buildUpdateScenes(s,[],null),[]);assert.deepEqual(later,[]);
 const next=buildUpdateScenes(s,[make(9,'meet',a.id,9)],null).find(c=>c.direct);
 assert.equal(next.showcase.tag,'Again');assert.doesNotMatch(next.dialogue[0].text,/today|moment ago/);
 // Dressing room greets a returning venue differently and varies between shows.
 const show=(id,day,venue)=>({id,day,type:'performance',show:{venue}});
 s.log=[show(1,10,'The Forum'),show(2,20,'The Forum')];
 assert.equal(dressingRoomGreeting(s,s.log[0]).returning,false);
 const back=dressingRoomGreeting(s,s.log[1]);assert.equal(back.returning,true);assert.match(back.line,/The Forum/);
 const lines=new Set(Array.from({length:12},(_,i)=>dressingRoomGreeting({log:[]},show(i,i,'Club '+i)).line.replace(/Club \d+/,'')));assert.ok(lines.size>2);
 // Dispatch pop-ups never reuse the last status and call out a repeat target.
 let prev=null;const statuses=[];
 for(let i=0;i<8;i++){const n=scheduledNotice({tactic:'meet',target:a.id,targetName:a.name,message:'m'+i},prev);if(prev)assert.notEqual(n.status,prev.status);if(prev)assert.ok(n.again);statuses.push(n.statusText);prev=n;}
 assert.ok(new Set(statuses).size>2);
});
