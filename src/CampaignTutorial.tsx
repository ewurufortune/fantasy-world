import {formatFunds} from './strategy/currency.mjs';
import {useRef,useState,type ElementRef} from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import {View,Pressable,StyleSheet,useWindowDimensions} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import {GlossyIcon} from './GlossyIcon';
import CampaignPortrait from './CampaignPortrait';
import {GameButton} from './GameUI';
import {runtime} from './strategy/engine-runtime';
import {createTutorialPractice,dispatchTutorial,advanceTutorialWeek,nextTutorialStep,tutorialSteps} from './strategy/tutorial-practice.mjs';
import TutorialSpotlight from './TutorialSpotlight';
import {groupDialogue} from './strategy/dialogue-wording.mjs';
const E:any=runtime;
export default function CampaignTutorial({game,name,onComplete,onExit}:{game:any;name:string;onComplete:()=>void;onExit:()=>void}){
 const [p,setPractice]=useState(()=>createTutorialPractice(E,game)),[index,setIndex]=useState(0),[layoutVersion,setLayoutVersion]=useState(0);
 const root=useRef<ElementRef<typeof View>>(null),target=useRef<ElementRef<typeof View>>(null);const {width,height}=useWindowDimensions();
 const step=tutorialSteps[index],is=(id:string)=>step===id;
 const tap=(id:string)=>{if(!is(id))return;if(id==='dispatch')setPractice(dispatchTutorial);if(id==='week')setPractice(advanceTutorialWeek);if(id==='finish'){onComplete();return;}setIndex(n=>nextTutorialStep(n,tutorialSteps.indexOf(id)));};
 const focus=(id:string,child:React.ReactNode,style?:any)=><View key={id} ref={is(id)?target:undefined} collapsable={false} style={style}>{child}</View>;
 const button=(id:string,label:string,compact=true)=>focus(id,<GameButton compact={compact} label={label} disabled={!is(id)} selected={is(id)} onPress={()=>tap(id)}/>);
 const members=(group:any)=>p.state.characters.filter((c:any)=>c.group===group?.id||c.groups?.includes(group?.id)).slice(0,3);
 const faces=(people:any[])=><View style={s.faces}>{people.map(c=><View key={c.id} style={s.face}><CampaignPortrait character={c} style={{width:'100%',height:height<700?78:106}}/><Text translate={false} numberOfLines={1} style={s.small}>{c.name}</Text></View>)}</View>;
 const card=(id:string,g:any)=>focus(id,<Pressable accessibilityRole="button" accessibilityLabel={g?.name||'Group'} disabled={!is(id)} onPress={()=>tap(id)} style={s.card}>{faces(members(g))}<Text style={s.heading}>{g?.name}</Text></Pressable>);
 const panel=(id:string,title:string,children:React.ReactNode)=>focus(id,<Pressable accessibilityRole="button" accessibilityLabel={title+'. Continue tutorial'} disabled={!is(id)} onPress={()=>tap(id)} style={s.card}><Text style={s.heading}>{title}</Text>{children}<Text style={s.link}>Continue ›</Text></Pressable>);
 const field=(id:string,label:string,value:string)=>focus(id,<Pressable accessibilityRole="button" accessibilityLabel={label+': '+value} disabled={!is(id)} onPress={()=>tap(id)} style={s.field}><Text style={s.small}>{label}</Text><Text style={s.heading}>{value} ▾</Text></Pressable>);
 const texts:Record<string,[string,string]>={
 team:['This is your team',`Welcome, ${name}. Tap ${groupDialogue(p.team)}.`],
 teamMembers:['Meet your people','These are the people you can send on jobs. You choose one as the coordinator. They stay busy until that job ends. Tap your team to continue.'],
 establishment:['Who are you up against?','Now tap The Establishment. These groups back the people already running the industry.'],
 rival:['The establishment has connections',`Open ${groupDialogue(p.rival)}. Groups have their own members and a leader.`],
 rivalMembers:['Groups and people can disagree','A group can back the establishment while one of its members likes you. Win people over, but remember that getting one person is not the same as getting the whole group.'],
 audience:['Who are you trying to reach?','Tap Audience. These are the people who listen, watch and judge your work.'],
 audienceExplain:['Earn their trust',`Support from ${groupDialogue(p.audience)} matters for your goal. Audiences don’t join your team or work for you. Your actions can change what they think of you.`],
 action:['Let’s work toward your goal',`You want to ${p.goal.wording?.managerGoalPhrase||'reach your chosen milestone'}. Tap + to plan a move.`],
 tactic:['Choose what to do','Tap Tactic. We’ll try Hang Out: talk with a group to build trust and find common ground.'],
 pickTactic:['Pick Hang Out','Tap Hang Out. Raise Money brings in money; training can help your people learn skills. Different jobs solve different problems.'],
 coordinator:['Choose who does the job','Tap Coordinator. This person will carry out the move for you.'],
 pickCoordinator:['Put someone on the job',`Choose ${p.coordinator?.name}. Useful skills improve the chance of success. Busy people can’t take another job.`],
 target:['Choose who to approach','Tap Target. This is the person or group the move is aimed at.'],
 pickTarget:['Build a useful connection',`Choose ${groupDialogue(p.target)}. ${p.goal.groups?.includes(p.target?.id)?'This group is part of your goal’s requirements.':'Let’s build their trust.'}`],
 dispatch:['Check before you send',`This move costs ${formatFunds(p.cost)} and uses ${p.assigned} people. It takes 7 days. Tap Dispatch.`],
 assignments:['Your people are working','The job is now assigned. Tap Assignments to check what is running.'],
 assignmentDetail:['Jobs need time',`${p.coordinator?.name} is reaching out to ${groupDialogue(p.target)}. There are 7 days left. Other free people can take other jobs while you wait.`],
 week:['Let one week pass','Tap +1 week to let your team finish the job.'],
 result:['Here’s what changed',`${p.coordinator?.name} got a good response from ${groupDialogue(p.target)}. Trust in your circle rose from ${Math.round(p.trustBefore)} to ${Math.round(p.trustAfter)}. Keep building their support to bring the group into your circle.`],
 milestones:['Check your progress','Tap Milestones. Every goal tells you which connections, audience support and projects you need.'],
 goal:['A goal is a checklist',`Your goal: ${p.goal.wording?.goalPhrase||p.goal.title}. Meet every requirement by day ${p.goal.deadline}.`],
 calendar:['Know what’s coming','Tap Calendar. When all requirements are met, the game announces the opportunity and lists the days left here. Keep the requirements met until the date.'],
 music:['Your work matters too','Tap Music. This is where you create and release tracks or albums, promote them, and book live shows. Some milestones need successful music or performances as well as connections.'],
 finish:['You’re ready to begin','Build your circle, make music, and work toward your goals. Tap Start playing.'],
 };
 const plan=['tactic','pickTactic','coordinator','pickCoordinator','target','pickTarget','dispatch'].includes(step);
 return <LinearGradient colors={['#fff2ff','#e5d0f1','#c3a8dc']} style={{flex:1}}><SafeAreaView style={{flex:1}}><View ref={root} collapsable={false} style={s.root} onLayout={()=>setLayoutVersion(v=>v+1)}>
 <View style={s.header}><Text numberOfLines={1} style={s.heading}>{name}</Text><Text style={s.small}>DAY {p.day}</Text></View>
 <View style={s.stats}><Text style={s.heading}>{formatFunds(p.funds)}</Text><Text style={s.heading}>{p.people} available</Text></View>
 <View style={s.bodyArea}>
 {index<8?<><Text style={s.title}>People & groups</Text><View style={s.tabs}>{['Your Circle','The Establishment','Audience'].map((label,i)=>{const id=['circle','establishment','audience'][i];return focus(id,<Pressable accessibilityRole="tab" accessibilityLabel={label} disabled={!is(id)} onPress={()=>tap(id)} style={s.tab}><Text style={s.small}>{label}</Text></Pressable>,{flex:1});})}</View>
 {is('team')?card('team',p.team):is('teamMembers')?panel('teamMembers',p.team?.name,faces(p.crew)):['establishment','rival'].includes(step)?card('rival',p.rival):is('rivalMembers')?panel('rivalMembers',p.rival?.name,faces(members(p.rival))):is('audience')?card('audienceWaiting',p.rival):is('audienceExplain')?panel('audienceExplain',p.audience?.name,<Text style={s.body}>Trust in your circle · {Math.round(p.audience?.movement?.legitimacy||0)} / 100</Text>):card('teamWaiting',p.team)}</>:null}
 {plan?<><Text style={s.title}>Plan your move</Text>{is('pickTactic')?<View style={s.card}>{button('pickTactic','Hang Out')}{button('otherTactic','Raise Money')}{button('otherTraining','Practice')}</View>:is('pickCoordinator')?<>{panel('pickCoordinator',p.coordinator?.name,faces([p.coordinator]))}</>:is('pickTarget')?card('pickTarget',p.target):<>{field('tactic','Tactic','Hang Out')}{field('coordinator','Coordinator',index>11?p.coordinator?.name:'Choose a person')}{field('target','Target',index>13?p.target?.name:'Choose a group')}<View style={s.stats}><Text style={s.small}>7 days</Text><Text style={s.small}>{formatFunds(p.cost)}</Text><Text style={s.small}>{p.assigned} people</Text></View>{button('dispatch','Dispatch')}</>}</>:null}
 {['assignments','assignmentDetail','week'].includes(step)?<><Text style={s.title}>Assignments</Text>{panel('assignmentDetail','Hang Out',<><Text style={s.body}>{p.coordinator?.name} → {p.target?.name}</Text><Text style={s.heading}>7 days left</Text></>)}</>:null}
 {is('result')?panel('result','Outreach succeeded',<>{faces([p.coordinator])}<Text style={s.body}>{p.target?.name}</Text><Text style={s.result}>Trust {Math.round(p.trustBefore)} → {Math.round(p.trustAfter)}</Text><Text style={s.small}>Coordinator and assigned crew are available again.</Text></>):null}
 {['milestones','goal','calendar'].includes(step)?<><Text style={s.title}>Milestones</Text>{panel('goal',p.goal.title,<>{E.objectiveRequirements(p.state,p.goal).slice(0,3).map((c:any)=><Text key={c.label} numberOfLines={2} style={s.body}>{c.met?'✓':'○'} {c.label}</Text>)}<Text style={s.small}>Deadline · Day {p.goal.deadline}</Text></>)}</>:null}
 {is('music')?<><Text style={s.title}>Calendar</Text><View style={s.card}><Text style={s.body}>No upcoming bookings.</Text><Text style={s.small}>Qualify for a milestone to add it here.</Text></View></>:null}
 {is('finish')?<><Text style={s.title}>Music</Text><View style={s.card}><Text style={s.heading}>Tracks · Albums · Live</Text><Text style={s.body}>Create → Produce → Release → Promote</Text></View>{button('finish','Start playing',false)}</>:null}
 </View>
 <View style={s.turn}>{[['assignments','Assignments'],['calendar','Calendar'],['day','+1 day'],['week','+1 week']].map(([id,label])=>focus(id,<Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!is(id)} onPress={()=>tap(id)} style={{paddingVertical:12,alignItems:'center'}}><Text style={s.small}>{label}</Text></Pressable>,{flex:1}))}</View>
 <View style={s.nav}>{[['people','People','artist'],['tactics','Tactics','phone'],['action','Take action','phone'],['milestones','Milestones','catalog'],['music','Music','music']].map(([id,label,icon])=>focus(id,<Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!is(id)} onPress={()=>tap(id)} style={id==='action'?s.plus:{alignItems:'center',paddingVertical:6}}>{id==='action'?<Text style={{fontSize:34,color:'#fff',fontWeight:'900'}}>+</Text>:<><GlossyIcon name={icon as any} size={25}/><Text style={s.small}>{label}</Text></>}</Pressable>,{flex:1,alignItems:'center'}))}</View>
 <TutorialSpotlight key={step} root={root} target={target} step={step} title={texts[step][0]} body={texts[step][1]} count={index+1} total={tutorialSteps.length} onExit={onExit} layoutVersion={layoutVersion+width+height}/>
 </View></SafeAreaView></LinearGradient>;
}
const s=StyleSheet.create({root:{flex:1,paddingTop:12,paddingBottom:12},header:{paddingHorizontal:16,paddingBottom:8},title:{fontSize:20,fontWeight:'900',color:'#553663'},heading:{fontSize:15,fontWeight:'800',color:'#553663'},small:{fontSize:11,lineHeight:16,color:'#7a6389'},body:{fontSize:14,lineHeight:21,color:'#65516e'},bodyArea:{flex:1,paddingHorizontal:14,gap:10,paddingTop:16},stats:{marginHorizontal:14,padding:12,flexDirection:'row',justifyContent:'space-between',backgroundColor:'#fff7ff',borderRadius:14},tabs:{flexDirection:'row',gap:5},tab:{padding:9,borderRadius:15,backgroundColor:'#fff5ff',borderWidth:1,borderColor:'#b99bc9'},card:{padding:14,gap:12,borderRadius:18,backgroundColor:'#fff7ff',borderWidth:1,borderColor:'#c7acd8'},faces:{flexDirection:'row',gap:6},face:{flex:1,alignItems:'center',backgroundColor:'#dfd1ef',borderRadius:8,overflow:'hidden'},field:{padding:13,backgroundColor:'#fff7ff',borderRadius:15,borderWidth:1,borderColor:'#c7acd8'},link:{fontSize:13,fontWeight:'800',color:'#9661a6',textAlign:'right'},result:{fontSize:24,fontWeight:'900',color:'#348254'},turn:{flexDirection:'row',justifyContent:'space-around',gap:3,padding:8},nav:{flexDirection:'row',alignItems:'center',justifyContent:'space-around',backgroundColor:'#c9a8df',padding:10},plus:{width:58,height:58,borderRadius:29,alignItems:'center',justifyContent:'center',backgroundColor:'#9b56be',borderWidth:4,borderColor:'#f6dc9e'}});
