import {journeyStatus} from './story-mode/career/journey.mjs';
import StoryRomance from './StoryRomance';
import {useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from './CampaignText';
import {GameButton} from './GameUI';
import {CAREER_QUESTS} from './story-mode/quests.mjs';
import {questUnlocked,questById} from './story-mode/engine.mjs';
import {STORY_THREADS,chapterThread,chapterComplete,missingChapters} from './story-mode/career/threads.mjs';

export function CareerSummary({game,onOpen}:{game:any;onOpen:()=>void}){
 const count=CAREER_QUESTS.filter(q=>chapterComplete(game,q.id)).length;
 return <Pressable accessibilityRole="button" accessibilityLabel="Open your career" onPress={onOpen} style={s.summary}>
  <View style={s.row}><Text style={s.title}>Your stories</Text><Text style={s.small}>{count}/{CAREER_QUESTS.length} chapters ›</Text></View>
  <Text style={s.small}>{journeyStatus(game,'fame').title} · Fame, Celebrity, Star Quality & Romance</Text>
 </Pressable>;
}
export default function StoryCareer({game,onQuest,onChooseRomance,busy,initialThread='fame'}:{game:any;onQuest:(q:any)=>void;onChooseRomance:(id:string)=>void;busy?:boolean;initialThread?:string}){
 const [thread,setThread]=useState(initialThread);
 const chapters=CAREER_QUESTS.filter(q=>chapterThread(q)===thread);
 const next=chapters.find(q=>game.progress[q.id]?.status==='active')||chapters.find(q=>questUnlocked(game,q)&&!chapterComplete(game,q.id));
 const current=STORY_THREADS.find(t=>t.id===thread)!;
 const journey=journeyStatus(game,thread);
 return <View style={{flex:1,paddingHorizontal:18,paddingTop:14,gap:12}}>
  <Text accessibilityRole="header" style={s.heading}>Your stories</Text>
  <View accessibilityRole="tablist" style={s.tabs}>{STORY_THREADS.map(t=><Pressable key={t.id} accessibilityRole="tab" accessibilityState={{selected:t.id===thread}} accessibilityLabel={t.name} onPress={()=>setThread(t.id)} style={[s.tab,t.id===thread&&s.selected]}><Text numberOfLines={1} style={[s.tabText,t.id===thread&&{color:'#fff'}]}>{t.name}</Text></Pressable>)}</View>
  <ScrollView key={thread} contentContainerStyle={{gap:12,paddingBottom:30}}>
   <Text style={s.small}>{current.intro}</Text>
   {thread!=='romance'&&<View style={s.journey}><Text style={s.label}>RIGHT NOW</Text><Text style={s.title}>{journey.title}</Text><Text style={s.small}>{journey.detail}</Text></View>}
   {thread==='romance'?<StoryRomance game={game} busy={busy} onChoose={onChooseRomance} onQuest={onQuest}/>:<>
   {next?<GameButton selected label={`${game.progress[next.id]?.status==='active'?'Continue':'Play'} · ${next.title}`} onPress={()=>onQuest(next)}/>:null}
   {chapters.map(q=>{const open=questUnlocked(game,q),done=chapterComplete(game,q.id),history=game.career?.history?.find((h:any)=>h.id===q.id);return <Pressable key={q.id} accessibilityRole="button" accessibilityLabel={`${q.chapter}. ${q.title}, ${done?'replay':open?'available':'locked'}`} onPress={()=>onQuest(q)} style={[s.chapter,!open&&{opacity:.7}]}>
    <Text style={s.small}>{q.careerTime}</Text><Text style={s.title}>{done?'✓ ':''}{q.chapter}. {q.title}</Text>
    <Text style={s.small}>{done?history?.outcome||q.brief:q.brief}</Text>
    {!open?<View style={s.unlock}><Text style={s.label}>First complete:</Text>{missingChapters(game,q).map((id:string)=><Text key={id} style={s.small}>• {questById(id)?.title||id}</Text>)}</View>:null}
    <Text style={s.label}>{done?'Replay ›':open?'Open chapter ›':'View chapter ›'}</Text>
   </Pressable>;})}
   <Text style={s.small}>More to come. You can replay completed chapters or switch between available stories.</Text></>}
  </ScrollView>
 </View>;
}
const s=StyleSheet.create({journey:{padding:12,gap:4,borderLeftWidth:3,borderLeftColor:'#b48955',borderRadius:10,backgroundColor:'#fff6e9'},summary:{padding:14,gap:9,borderRadius:18,borderWidth:1,borderColor:'#ceb19b',backgroundColor:'#fff2df'},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},title:{fontSize:15,lineHeight:21,color:'#55365f',fontWeight:'800'},heading:{fontSize:25,fontWeight:'900',color:'#55365f'},small:{fontSize:12,lineHeight:18,color:'#826b8c',flexShrink:1},label:{fontSize:11,fontWeight:'800',color:'#876098'},chapter:{paddingVertical:14,borderBottomWidth:1,borderColor:'#d6c0df',gap:6},tabs:{flexDirection:'row',padding:4,gap:3,borderRadius:18,backgroundColor:'#e1d0e8',borderWidth:1,borderColor:'#cbb0d6'},tab:{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:11,borderRadius:14},selected:{backgroundColor:'#725082',borderWidth:1,borderColor:'#563364',shadowColor:'#382040',shadowOpacity:.2,shadowRadius:3,shadowOffset:{width:0,height:2}},tabText:{fontSize:11,fontWeight:'800',color:'#674875'},unlock:{padding:10,gap:3,borderRadius:10,backgroundColor:'#ece2f1'}});
