import {sound} from './audio';
import NpcAppearanceEditor from './NpcAppearanceEditor';
import type {Appearance} from './character-types';
import {InsetView} from './SafeInsets';
import {Modal,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import CampaignPortrait from './CampaignPortrait';
import {GameButton} from './GameUI';
import {groupMembers} from './story-mode/engine.mjs';
import {groupSpecialties,specialtyName} from './story-mode/specialties.mjs';
export default function StoryGroupTray({game,groupId,onClose,onEdit}:{game:any;groupId:string|null;onClose:()=>void;onEdit:(id:string,appearance:Appearance)=>Promise<unknown>}){
 const group=game.groups.find((g:any)=>g.id===groupId);
 const members=group?groupMembers(game,group.id).slice().sort((a:any,b:any)=>Number(b.id===group.leader)-Number(a.id===group.leader)):[];
 return <Modal onShow={()=>sound('menu-open')} visible={!!group} transparent animationType="slide" onRequestClose={onClose}><InsetView style={s.safe}><View style={s.scrim}>
 <Pressable accessibilityRole="button" accessibilityLabel="Close group members" onPress={onClose} style={StyleSheet.absoluteFill}/>
 <LinearGradient colors={['#fff8ff','#e8d8f0']} style={s.sheet}><View style={s.handle}/><View style={s.header}><View style={{flex:1,gap:4}}><Text style={s.heading}>{group?.name}</Text><Text style={s.caption}>{group?.storyRole==='rival'?'Rival circle · ':''}{group?groupSpecialties(game,group.id).map(specialtyName).join(' · '):''} · {members.length} people</Text></View><GameButton compact label="Close" onPress={onClose}/></View>
 <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>{members.map((person:any)=>{const leader=person.id===group.leader,role=group.memberRoles?.[person.id]||(person.role&&person.role!=='Entertainer / industry professional'?person.role:null);return <View key={person.id} style={s.postcard}>
 <View style={s.photo}><CampaignPortrait character={{...person,id:person.id==='player'?'ivan':person.id}} style={{width:'100%',height:'100%'}}/>{leader&&<View style={s.badge}><Text style={s.star}>✪</Text></View>}</View>
 <Text translate={false} style={s.name}>{person.name}</Text><Text style={s.role}>{person.id==='player'?'You · Group leader':leader?group.storyRole==='rival'?'Your rival · Group leader':'Group leader':role||'Member'}</Text>{leader&&person.id!=='player'&&role?<Text style={s.detail}>{role}</Text>:null}
 <NpcAppearanceEditor character={person} onSave={a=>onEdit(person.id,a)}/></View>;})}</ScrollView>
 </LinearGradient></View></InsetView></Modal>;
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:'#25152f80'},scrim:{flex:1,justifyContent:'flex-end',paddingHorizontal:12,paddingBottom:8},sheet:{width:'100%',maxWidth:540,alignSelf:'center',maxHeight:'92%',borderRadius:25,borderWidth:1,borderColor:'#d8c1e3',overflow:'hidden'},handle:{width:38,height:4,borderRadius:2,backgroundColor:'#c3aaca',alignSelf:'center',marginTop:10},header:{flexDirection:'row',alignItems:'center',gap:10,padding:17},heading:{fontSize:21,lineHeight:26,fontWeight:'800',color:'#50365d'},caption:{fontSize:11,lineHeight:17,color:'#806c8b'},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',paddingHorizontal:16,paddingBottom:16,gap:12},postcard:{width:'47.8%',backgroundColor:'#fffdf7',padding:6,paddingBottom:12,borderWidth:1,borderColor:'#e1d4dc',shadowColor:'#62476c',shadowOpacity:.12,shadowRadius:3,shadowOffset:{width:0,height:2},elevation:2},photo:{width:'100%',aspectRatio:1,backgroundColor:'#ddd5e7',overflow:'hidden'},badge:{position:'absolute',left:5,top:5,backgroundColor:'#fffdf5',borderRadius:12,width:23,height:23,alignItems:'center',justifyContent:'center'},star:{color:'#27232c',fontSize:18},name:{fontFamily:Platform.select({ios:'Noteworthy',android:'cursive',default:'cursive'}),fontStyle:'italic',fontSize:16,lineHeight:22,color:'#583e63',textAlign:'center',marginTop:8},role:{fontSize:10,lineHeight:15,color:'#7b657f',textAlign:'center',marginTop:4},detail:{fontSize:10,lineHeight:14,color:'#927c93',textAlign:'center'},footer:{padding:14,borderTopWidth:1,borderColor:'#d8c4e0'},owned:{textAlign:'center',fontSize:13,fontWeight:'700',color:'#527860'},error:{color:'#971e3d',fontSize:12,paddingTop:8}});
