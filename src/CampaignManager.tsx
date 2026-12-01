import {formatFunds} from './strategy/currency.mjs';
import MilestoneBrowser from './MilestoneBrowser';
import {recentTargetsFirst} from './strategy/recent-targets.mjs';
import Text from './CampaignText';
import {goalDialogue,tacticPlan} from './strategy/dialogue-wording.mjs';
import {useCallback,useState} from 'react';
import {ScrollView,StyleSheet,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LocationScene from './LocationScene';
import {GameButton,GameDialog} from './GameUI';
import {generateStoryCast} from './story-cast.mjs';
import {defaultAppearance} from './character.mjs';
import type {Appearance} from './character-types';
import {runtime} from './strategy/engine-runtime';
import {recommendMoves,recommendPractical,practicalTargets,PRACTICAL_GOALS} from './strategy/advice.mjs';
const E:any=runtime;
export default function CampaignManager({game,name,appearance,initialGoal,firstVisit,onTarget,onFocus,onPlan,onBrowse,onClose}:{game:any;name:string;appearance?:Appearance;initialGoal:string;firstVisit:boolean;onTarget:(id:string)=>void;onFocus:(id:string)=>void;onPlan:(request:any)=>void;onBrowse:()=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 const [speakerPosition,setSpeakerPosition]=useState(.5);
 const [npc]=useState(()=>{let seed=71;return generateStoryCast(()=>{seed=(seed*16807)%2147483647;return seed/2147483647;}).jordan;});
 const [ready,setReady]=useState(false),[step,setStep]=useState(firstVisit?'welcome':'ask'),[goal,setGoal]=useState(initialGoal),[page,setPage]=useState(0),[suggestion,setSuggestion]=useState(0),[pick,setPick]=useState<any>(null);
 const [intent,setIntent]=useState(''),[target,setTarget]=useState(''),[helpPage,setHelpPage]=useState(0);
 const loaded=useCallback((value:boolean)=>setReady(value),[]);
 const practicalGoals=game.playMode==='simple'?PRACTICAL_GOALS.filter(g=>g.id!=='beliefs').map(g=>({...g,title:({money:'Raise money',economy:'Weaken The Establishment',trust:'Win support',recruit:'Recruit someone'} as Record<string,string>)[g.id]||g.title})):PRACTICAL_GOALS;
 const annualAdvice=recommendMoves(E,game,goal);
 const advice={...annualAdvice,...(intent?recommendPractical(E,game,intent,target,goal):{})},playerTurn=['playerGoal','playerHelp','playerMove'].includes(step);
 const change=(next:string)=>{setSuggestion(0);setStep(next);};
 const move=advice.moves[suggestion%Math.max(1,advice.moves.length)];
 let message='';
 if(step==='welcome')message=E.campaignYear(game.day)===1?`Welcome, ${name}. You want a place in this industry? Start small. This town runs on who you know.`:`Welcome back, ${name}. A new year, a fresh set of chances. Let’s pick your next goal.`;
 if(step==='startingOut')message='Bring people and groups into your circle. Make music, put it out, and give people a reason to back you. You don’t need everyone on your side to get somewhere.';
 if(step==='firstGoal')message='Pick one thing you want this year. I’ll help you work toward it. It’s a starting point—you can chase other opportunities too.';
 if(step==='helpGoals')message='What do you want to change? Pick an aim and I’ll help you find a tactic.';
 if(step==='targets')message='Who or which group do you want to focus on?';
 if(step==='goals')message='What would you like to work toward this year?';
 if(step==='playerGoal')message=goalDialogue(advice.goal).choose+' What do we need?';
 if(step==='brief')message=`To ${advice.goal.wording?.managerGoalPhrase||'reach this goal'}, we need the backing listed below by day ${advice.goal.deadline}. ${advice.message}`;
 if(step==='ask')message='What do you want to work on? I can suggest a move for your goal, or you can pick your own.';
 if(step==='playerHelp')message=goalDialogue(advice.goal).ask;
 if(step==='suggestions')message=move?move.why:advice.message;
 if(step==='playerMove')message=tacticPlan(E,game,pick);
 const options: {id:string;label:string;onPress:()=>void}[]=[];
 if(step==='welcome')options.push({id:'start',label:'Where do I start?',onPress:()=>change('startingOut')});
 if(step==='startingOut')options.push({id:'goalIntro',label:'Okay. Let’s make a plan.',onPress:()=>change('firstGoal')});
 if(step==='firstGoal')options.push({id:'goals',label:'Choose my goal',onPress:()=>change('goals')});
 if(step==='playerGoal')options.push({id:'hear',label:'Hear the plan',onPress:()=>change(firstVisit?'brief':'suggestions')});
 if(step==='ask')options.push({id:'help',label:goalDialogue(advice.goal).help,onPress:()=>change('playerHelp')},{id:'otherGoal',label:'Help with something else',onPress:()=>{setHelpPage(0);change('helpGoals');}},{id:'browse',label:'I’ll choose a tactic',onPress:onBrowse});
 if(step==='helpGoals'){
  for(const aim of practicalGoals.slice(helpPage*3,helpPage*3+3))options.push({id:aim.id,label:aim.title,onPress:()=>{setIntent(aim.id);setTarget('');setPage(0);change('targets');}});
  options.push({id:'moreHelp',label:'More aims',onPress:()=>setHelpPage((helpPage+1)%Math.ceil(practicalGoals.length/3))},{id:'milestones',label:'Work toward another yearly milestone',onPress:()=>{setIntent('');setPage(0);change('goals');}});
 }
 if(step==='targets'){
  const targets=recentTargetsFirst(game,practicalTargets(E,game,intent));
  for(const item of targets.slice(page*4,page*4+4))options.push({id:item.id,label:`${item.name} · ${item.side==='neutral'?'Undecided':item.side==='movement'?'Movement':'Regime'}`,onPress:()=>{setTarget(item.id);onTarget(item.id);change('suggestions');}});
  if(targets.length>4)options.push({id:'moreTargets',label:'More people / groups',onPress:()=>setPage((page+1)%Math.ceil(targets.length/4))});
  if(!targets.length)message='There are no suitable targets for this aim right now. Try another aim.';
  options.push({id:'backAims',label:'Choose another aim',onPress:()=>change('helpGoals')});
 }
 if(step==='playerHelp')options.push({id:'hear',label:'What do you suggest?',onPress:()=>change('suggestions')});
 if(step==='playerMove')options.push({id:'plan',label:'Set up this move',onPress:()=>onPlan(pick.request)},{id:'back',label:'Show the other suggestions',onPress:()=>change('suggestions')});
 return <View style={styles.root}>
 <View style={styles.scene}><LocationScene initialLocation="office" storyMode sceneActions={<></>} cameraZoom={1} onBack={onClose} player={{name,appearance:appearance||defaultAppearance}} scripted={{onSpeakerPosition:setSpeakerPosition,npc,speaker:playerTurn?'player':'npc',target:playerTurn?'npc':'player',seated:true,talking:ready,action:playerTurn?2:step==='suggestions'?5:1,sequence:['welcome','startingOut','firstGoal','goals','playerGoal','brief','ask','playerHelp','suggestions','playerMove'].indexOf(step),onReady:loaded}}/></View>
 {step==='goals'?<View style={[styles.goalBrowser,{bottom:12+insets.bottom},!ready&&{opacity:0}]} pointerEvents={ready?'auto':'none'}><Text style={styles.effect}>Choose a career goal</Text><MilestoneBrowser game={game} onSelect={id=>{setGoal(id);change('playerGoal');}}/></View>:null}
 <ScrollView pointerEvents={ready?'auto':'none'} style={[styles.conversation,{bottom:insets.bottom},step==='goals'&&{display:'none'},!ready&&{opacity:0}]} contentContainerStyle={{paddingBottom:24}} keyboardShouldPersistTaps="handled">
 <GameDialog character={playerTurn?game.characters.find((c:any)=>c.id==='ivan'):{celebrityTier:'C'}} side={speakerPosition} speaker={playerTurn?name:'Manager'} message={message} onContinue={()=>{}} options={options.length?options:undefined} disabled={!ready} hideContinue/>
 {['brief','suggestions'].includes(step)?<View style={styles.advice}>
 {step==='brief'?<>{advice.checks.map((c:any)=><Text key={c.label} style={styles.requirement}>{c.met?'✓':'○'} {c.label}</Text>)}{advice.needsProject?<Text style={styles.body}>{advice.message}</Text>:null}{advice.moves.slice(0,2).map((m:any)=><Text key={m.tactic+m.target} style={styles.body}>{m.why}</Text>)}<GameButton selected label="That’s my goal. Let’s go." onPress={()=>onFocus(goal)}/><GameButton compact label="Choose another goal" onPress={()=>change('goals')}/></>:<>
 {(move?[move]:[]).map((m:any)=><View key={m.tactic+m.target} style={styles.suggestion}><Text style={styles.effect}>{m.effects}</Text><Text style={styles.cost}>{m.name} · {m.forecast.chance}% chance · {m.forecast.days} days · {m.forecast.cost>0?'−':''}{formatFunds(m.forecast.cost)}</Text>{advice.daysLeft>=0&&m.forecast.days>advice.daysLeft?<Text style={styles.warning}>This would finish after this year’s deadline.</Text>:null}<GameButton compact label="Let’s make that plan" onPress={()=>{setPick(m);change('playerMove');}}/></View>)}
 <View style={{flexDirection:'row',gap:8}}>{advice.moves.length>1?<View style={{flex:1}}><GameButton compact label={`Suggestion ${suggestion+1}/${advice.moves.length} · Next`} onPress={()=>setSuggestion((suggestion+1)%advice.moves.length)}/></View>:null}<View style={{flex:1}}><GameButton compact label="Other tactics" onPress={onBrowse}/></View></View><GameButton compact label="Another aim / target" onPress={()=>{setHelpPage(0);change(intent?'targets':'helpGoals');}}/>
 </>}
 </View>:null}
 </ScrollView></View>;
}
const styles=StyleSheet.create({goalBrowser:{position:'absolute',bottom:12,width:'94%',height:'62%',maxWidth:650,alignSelf:'center',padding:14,borderRadius:20,backgroundColor:'#f7ecfc',gap:8},root:{flex:1},scene:{position:'absolute',top:0,bottom:0,left:0,right:0},conversation:{position:'absolute',bottom:0,left:0,right:0,maxHeight:'60%',flexGrow:0,width:'100%',maxWidth:650,alignSelf:'center',marginHorizontal:'auto'},advice:{marginHorizontal:18,padding:12,borderRadius:18,backgroundColor:'rgba(255,249,255,0.96)',gap:10},requirement:{fontSize:14,color:'#695078',lineHeight:20},body:{fontSize:14,color:'#61496f',lineHeight:20},suggestion:{padding:12,borderRadius:16,backgroundColor:'#fff9ff',borderWidth:1,borderColor:'#cbb0db',gap:8},effect:{fontSize:13,fontWeight:'800',color:'#547d65',lineHeight:19},cost:{fontSize:12,color:'#856893'},warning:{fontSize:12,color:'#a14e62'}});
