import SupportBalance from './SupportBalance';
import {SUPPORT_LABELS,SUPPORT_EXPLANATIONS,supportOutlook} from './strategy/support-outlook.mjs';
import Text from './CampaignText';
import {useState} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {runtime} from './strategy/engine-runtime';
const E:any=runtime;
const explanations:Record<string,string>={
 ...SUPPORT_EXPLANATIONS,
 fear:'Fear can discourage participation and lower action chances. A group needs enthusiasm above fear to change allegiance. Do a Favor and Rest can reduce fear.',
 enthusiasm:'Willingness to act. Higher enthusiasm helps coordinators’ forecasts. Groups need enthusiasm above fear to change sides.',
 people:'The group’s pool of participants. Allied groups add this crew to the movement’s shared personnel pool. Assignments reserve crew from that shared pool; named characters are coordinators, not the full participant count.',
 income:'Weekly income through this group’s connections, such as paid appearances, promotional work or financial backing. K means thousands of dollars. ',
 base:'Political base points this institution contributes while it backs the regime. Winning its allegiance removes those points from the regime’s total.',
 influence:'A coordinator’s credibility affects action chances. An influential group leader can pull the group toward their own allegiance.',
 profile:'How publicly visible this character is. Your artist earns lasting profile from completed milestones. First wins: Breakthrough +4, Established +7, Acclaimed +10, Icon +15, Legacy +20. Each repeat contributes half as much as the previous win. Lower tiers have contribution limits, so superstar status needs major honors. Profile shapes the celebrity star, ticket demand and brand demand. NPCs retain their own profile.',
 competencies:'Skills and qualities help tactics that use them. Each matching skill or quality adds 15 percentage points to the forecast, before the final chance cap. Training can award new competencies; the journal records who learned what.',
};
export default function CampaignStats({game,entity,person=false}:{game:any;entity:any;person?:boolean}){
 const [expanded,setExpanded]=useState('');
 const row=(id:string,label:string,value:string|number,topic=id)=> <View key={id}><Pressable accessibilityRole="button" accessibilityLabel={`Explain ${label}`} accessibilityState={{expanded:expanded===id}} onPress={()=>setExpanded(expanded===id?'':id)} style={s.row}><Text style={s.label}>{label} <Text style={s.info}>ⓘ</Text></Text><Text style={s.value}>{typeof value==='number'?Math.round(value):value}</Text></Pressable>{expanded===id?<Text style={s.explanation}>{explanations[topic]}</Text>:null}</View>;
 const section=(title:string,children:any)=><View style={s.card}><Text style={s.title}>{title}</Text>{children}</View>;
 return <View style={s.page}>
 <Text style={s.hint}>Tap any stat to see what it means.</Text>
 {section('Support & allegiance',<>
 <Pressable accessibilityRole="button" accessibilityLabel="Explain Support" accessibilityState={{expanded:expanded==='overall'}} onPress={()=>setExpanded(expanded==='overall'?'':'overall')} style={s.supportCard}>
 <Text style={s.supportTitle}>Support <Text style={s.info}>ⓘ</Text></Text>
 {game.playMode==='simple'&&!E.isAudience(entity)?<SupportBalance entity={entity}/>:<View style={s.comparison}>{['movement','regime'].map(side=><View key={side} style={s.supportSide}><Text style={s.sideName}>{side==='movement'?'Your circle':'The establishment'}</Text><Text style={[s.supportNumber,{color:side==='movement'?'#32684e':'#9b3653'}]}>{Math.round(E.support(entity,side))}<Text style={s.outOf}> / 100</Text></Text><View style={s.track}><View style={{height:5,width:`${Math.max(0,Math.min(100,E.support(entity,side)))}%`,backgroundColor:side==='movement'?'#4f8468':'#aa5269',borderRadius:4}}/></View></View>)}</View>}
 </Pressable>
 {expanded==='overall'?<Text style={s.explanation}>{game.playMode==='simple'&&!E.isAudience(entity)?'Support runs from The Establishment to you. Reach 60 to bring them to your side; below 40 they favor The Establishment. Fear can still hold them back.':explanations.overall}</Text>:null}
 {!person?<Text style={s.outlook}>{supportOutlook(entity,E.isAudience(entity))}</Text>:null}
 {game.playMode!=='simple'&&!E.isAudience(entity)?<>
 <View style={s.tableHead}><Text style={[s.label,{flex:1}]}>Reasons for support</Text><Text style={s.column}>You</Text><Text style={s.column}>Establishment</Text></View>
 {(['legitimacy','ideology','financial'] as const).map(key=><View key={key}><Pressable accessibilityRole="button" accessibilityLabel={`Explain ${SUPPORT_LABELS[key]}`} accessibilityState={{expanded:expanded===key}} onPress={()=>setExpanded(expanded===key?'':key)} style={s.row}><Text style={[s.label,{flex:1}]}>{SUPPORT_LABELS[key]} <Text style={s.info}>ⓘ</Text></Text>{['movement','regime'].map(side=><Text key={side} style={[s.column,s.value]}>{Math.round(entity[side][key])}</Text>)}</Pressable>{expanded===key?<Text style={s.explanation}>{explanations[key]}</Text>:null}</View>)}
 </>:null}
 </>)}
 {entity.powerBase?<Text style={s.hint}>{entity.powerBase}</Text>:null}
 {section('Readiness',<>{row('fear','Fear',entity.fear)}{row('enthusiasm','Enthusiasm',entity.enthusiasm)}</>)}
 {person?section('Character',<>{row('influence','Influence',entity.influence)}{row('profile','Public profile',entity.profile)}</>):E.isAudience(entity)?section('Audience segment',<Text style={s.note}>Trust is tracked separately for this segment. Audiences do not join either side or supply personnel and income. Named voices speak only for themselves.</Text>):null}

 {person?section('Skills',<>{row('competencies','How competencies help','?', 'competencies')}<Text style={s.note}>{[...entity.skills,...entity.qualities].join(', ')||'None yet'}</Text></>):null}
 {person&&(entity.description||entity.bio)?section('Background',<Text style={s.note}>{entity.description||entity.bio}</Text>):null}
 </View>;
}
const s=StyleSheet.create({supportCard:{padding:12,borderRadius:14,backgroundColor:'#f0e7f5',gap:10},supportTitle:{fontSize:16,fontWeight:'800',color:'#543261'},comparison:{flexDirection:'row',gap:16},supportSide:{flex:1,gap:5},sideName:{fontSize:13,fontWeight:'700',color:'#634275'},supportNumber:{fontSize:30,fontWeight:'900'},outOf:{fontSize:12,fontWeight:'500',color:'#786482'},track:{height:5,backgroundColor:'#ddcee5',borderRadius:4},outlook:{fontSize:14,lineHeight:21,color:'#563d63',paddingVertical:10},page:{gap:12},hint:{fontSize:12,color:'#886894'},card:{backgroundColor:'#fffaff',borderRadius:17,padding:13,borderWidth:1,borderColor:'#dbc5e5',gap:3},title:{fontSize:16,fontWeight:'900',color:'#634275',marginBottom:6},note:{fontSize:13,lineHeight:19,color:'#786482',marginVertical:4},tableHead:{flexDirection:'row',alignItems:'center',paddingVertical:8},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6,paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#f0e6f4'},label:{fontSize:13,color:'#695174',flexShrink:1},column:{width:86,textAlign:'right',fontSize:11,fontWeight:'800'},value:{fontSize:15,fontWeight:'800',color:'#5c3e70'},info:{color:'#ae8dbb'},explanation:{fontSize:13,lineHeight:20,color:'#67477a',padding:10,backgroundColor:'#f0e4f6',borderRadius:10}});
