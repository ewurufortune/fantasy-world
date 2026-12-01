import {Pressable,StyleSheet,View} from 'react-native';
import Text from './CampaignText';
import CampaignPortrait from './CampaignPortrait';
import {GameButton} from './GameUI';
import {romanceCandidates} from './story-mode/romance.mjs';
import {questById} from './story-mode/engine.mjs';
export default function StoryRomance({game,busy,onChoose,onQuest,showStart=true}:{game:any;busy?:boolean;showStart?:boolean;onChoose:(id:string)=>void;onQuest:(q:any)=>void}){
 const people=romanceCandidates(game),selected=people.find((c:any)=>c.id===game.romance?.selectedId);
 return <View style={{gap:16}}>
  <Text style={s.intro}>Who would you like to meet?</Text>
  <View style={s.people}>{people.map((c:any)=><Pressable key={c.id} disabled={busy} accessibilityRole="button" accessibilityLabel={`Choose ${c.name}, ${c.role}`} accessibilityState={{selected:c.id===selected?.id}} onPress={()=>onChoose(c.id)} style={[s.card,c.id===selected?.id&&s.selected]}>
   <CampaignPortrait character={c} style={s.photo}/><Text style={s.name}>{c.name.split(' ')[0]}</Text><Text style={s.role}>{c.role}</Text>
  </Pressable>)}</View>
  {selected?<View style={s.details}>
   <Text style={s.title}>{selected.name}</Text><Text style={s.body}>{selected.bio}</Text>
   <View style={s.meterLabels}><Text style={s.connection}>♥ Connection</Text><Text style={s.connection}>{game.romance?.scores?.[selected.id]||0}/100</Text></View>
   <View accessible accessibilityRole="progressbar" accessibilityLabel={`Connection with ${selected.name}`} accessibilityValue={{min:0,max:100,now:game.romance?.scores?.[selected.id]||0}} style={s.track}><View style={[s.fill,{width:`${game.romance?.scores?.[selected.id]||0}%`}]}/></View>
   {showStart&&<GameButton selected disabled={busy} label={`${game.progress['romance-01']?.status==='active'?'Continue your date with':'Coffee with'} ${selected.name.split(' ')[0]}`} onPress={()=>onQuest(questById('romance-01'))}/>}
   <Text style={s.body}>Your first coffee together attracts someone’s attention. Unfortunately, it isn’t the kind either of you wanted.</Text>
  </View>:<Text style={s.body}>Choose a portrait to plan your first date.</Text>}
 </View>;
}
const s=StyleSheet.create({intro:{fontSize:18,fontWeight:'800',color:'#55365f'},people:{flexDirection:'row',gap:8},card:{flex:1,minWidth:0,borderWidth:2,borderColor:'#cfb8d9',borderRadius:15,backgroundColor:'#fff8f0',overflow:'hidden',paddingBottom:10},selected:{borderColor:'#bc4c83',backgroundColor:'#ffe7ef'},photo:{width:'100%',height:130},name:{fontSize:16,fontWeight:'800',textAlign:'center',color:'#55365f',marginTop:6},role:{fontSize:10,color:'#826b8c',textAlign:'center',marginTop:3},details:{gap:12,padding:16,borderRadius:18,backgroundColor:'#fff6f0',borderWidth:1,borderColor:'#dfbacd'},title:{fontSize:21,fontWeight:'800',color:'#55365f'},body:{fontSize:13,lineHeight:20,color:'#775e80'},meterLabels:{flexDirection:'row',justifyContent:'space-between'},connection:{fontSize:12,fontWeight:'800',color:'#a34473'},track:{height:9,borderRadius:5,backgroundColor:'#edd6e0',overflow:'hidden'},fill:{height:'100%',backgroundColor:'#d65b91',borderRadius:5}});
