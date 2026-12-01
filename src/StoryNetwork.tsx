import TextInput from './LocalizedTextInput';
import Text from './CampaignText';
import {reachRank} from './reach.mjs';
import React, {useEffect,useState} from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Image,Clipboard,Platform,ActivityIndicator,ScrollView,View,Pressable,StyleSheet,Modal,useWindowDimensions} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import network from './story-network.json';
import {PortraitRenderer,requestPortrait,portraitKey} from './PortraitCache';
import {generateRandomCharacter} from './random-character.mjs';
function CastPortrait({appearance,modal=false}:{appearance:Record<string,number>;modal?:boolean}) {
  const [width,setWidth]=useState(0);
  const [result,setResult]=useState<{key:string;uri?:string;error?:string}|null>(null);
  const [retry,setRetry]=useState(0);
  const key=portraitKey(appearance);
  useEffect(()=>{let active=true;requestPortrait(appearance).then(uri=>{if(active)setResult({key,uri});},error=>{if(active)setResult({key,error:String(error)});});return()=>{active=false;};},[key,retry]);
  const current=result?.key===key?result:null;
  return <View style={modal?s.largePortrait:s.portrait} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
    {width>0&&current?.uri&&<Image source={{uri:current.uri}} resizeMode="stretch"
      style={{position:'absolute',width:width*2.42,height:width*3.85,left:width*(modal?-1.11:-.71),top:-width*.72}}/>}
    {!current?.uri&&<View style={{...StyleSheet.absoluteFill,backgroundColor:'#e8def0',alignItems:'center',justifyContent:'center',padding:8}}>
      {current?.error?<Pressable onPress={()=>setRetry(n=>n+1)} accessibilityRole="button"><Text style={s.caption}>Could not load portrait. Tap to retry.</Text></Pressable>:<><ActivityIndicator color="#8753a2"/><Text style={s.caption}>Preparing portrait…</Text></>}
    </View>}
  </View>;
}


type Person = typeof network.characters[number];
const colors: Record<string,string> = {movement:'#6479bd',regime:'#ae4969',mixed:'#8460a4',undecided:'#a97925'};
const people = Object.fromEntries(network.characters.map(p=>[p.id,p]));
const overrides: Record<string,string> = network.allegiances;
export default function StoryNetwork({onBack}:{onBack:()=>void}) {
  const [showInfo,setShowInfo]=useState(false);
  const [tab,setTab]=useState<'regime'|'movement'|'undecided'>('movement');
  const [copyStatus,setCopyStatus]=useState('');
  const [copyFallback,setCopyFallback]=useState('');
  const [,refresh]=useState(0);
  const [selected,setSelected]=useState<string|null>(null);
  const [person,setPerson]=useState<Person|null>(null);
  useEffect(()=>{Object.values(people).forEach(p=>{requestPortrait(p.appearance).catch(()=>{});});},[]);
  const story=network.stories.find(s=>s.id===selected);
  function allegiance(id:string,side:string) {
    return overrides[id]||(story?.undecided.includes(id)?'undecided':side==='mixed'?'movement':side);
  }
  function regenerate() {
    if(!person)return;
    const updated={...person,appearance:generateRandomCharacter(Math.random,{bodyType:person.appearance.bodyType===1?1:0}) as Person['appearance']};
    people[person.id]=updated;
    setPerson(updated);refresh(n=>n+1);setCopyStatus('');setCopyFallback('');
  }
  async function copyCharacter() {
    if(!person)return;
    const value=JSON.stringify({id:person.id,name:person.name,stageName:person.stageName,appearance:person.appearance},null,2);
    try {
      if(Platform.OS==='web')await navigator.clipboard.writeText(value);
      else Clipboard.setString(value);
      setCopyStatus('Copied character settings');setCopyFallback('');
    } catch {setCopyStatus('Select and copy the settings below');setCopyFallback(value);}
  }
  function personCard(id:string,side:string) {
    const p=people[id]; const sideLabel=allegiance(id,side);
    return <Pressable key={id} accessibilityRole="button" accessibilityLabel={`View ${p.name}`} onPress={()=>{setPerson(p);setCopyStatus('');setCopyFallback('');}} style={({pressed})=>[s.person,pressed&&{opacity:.7}]}>
      <CastPortrait appearance={p.appearance}/>
      <View style={s.label}><Text style={[s.name,{textAlign:'center'}]}>{p.name}</Text>{p.stageName&&<Text style={s.alias}>“{p.stageName}”</Text>}<Text style={s.caption}>{p.role}</Text><Text style={s.caption}>Reach {p.reach.toLocaleString()} · {reachRank(p.reach)}</Text><Text style={[s.allegiance,{color:colors[sideLabel]}]}>{sideLabel}</Text></View>
      
    </Pressable>;
  }
  return <SafeAreaView style={s.screen}>
    <PortraitRenderer/>
    <LinearGradient colors={['#efe4ff','#faf5fa','#e5eafa']} style={StyleSheet.absoluteFill}/>
    <View style={s.header}><Pressable accessibilityRole="button" onPress={()=>story?setSelected(null):onBack()} style={s.back}><Text style={s.name}>‹ {story?'Stories':'Home'}</Text></Pressable><Text style={[s.heading,{flex:1}]}>{story?.title||'Story atlas'}</Text>{story&&<Pressable accessibilityRole="button" accessibilityLabel="Scenario information" onPress={()=>setShowInfo(true)} style={{width:40,height:40,borderRadius:20,borderWidth:1,borderColor:'#aa8dc0',backgroundColor:'#fff',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:23,fontWeight:'800',color:'#72528b'}}>i</Text></Pressable>}</View>
    <ScrollView contentContainerStyle={s.content} key={selected||'index'}>
      {!story?<>
        <Text style={s.title}>Three movements. One city.</Text><Text style={s.body}>A planning view of the cast and their starting allegiances. You carry out tactics alongside these movements; their leaders coordinate the campaigns.</Text>
        {network.stories.map((item,i)=><Pressable accessibilityRole="button" key={item.id} onPress={()=>setSelected(item.id)} style={({pressed})=>[s.story,pressed&&{transform:[{scale:.99}]}]}>
          <LinearGradient colors={['#ffffff','#e8d6fa','#b394db']} style={s.storyTop}><Text style={s.kicker}>0{i+1} · {people[item.lead].name}</Text><Text style={s.storyTitle}>{item.title}</Text></LinearGradient>
          <View style={{padding:18}}><Text style={s.body}>{item.summary}</Text><Text style={s.link}>{item.groups.length} groups · {new Set([...item.groups.flatMap(g=>g.members),...item.undecided]).size} characters · View network →</Text></View>
        </Pressable>)}
        <Text style={s.section}>The larger story</Text><View style={s.grid}>{personCard('lovelace','regime')}{personCard('sister','movement')}</View>
      </>:<>
        <View style={s.legend}>{(['regime','movement','undecided'] as const).map(side=><Pressable accessibilityRole="tab" accessibilityState={{selected:tab===side}} key={side} onPress={()=>setTab(side)} style={[s.close,{flex:1,padding:10,backgroundColor:tab===side?colors[side]:'#fff'}]}><Text style={[s.name,{textAlign:'center',color:tab===side?'#fff':'#493158'}]}>{side[0].toUpperCase()+side.slice(1)}</Text></Pressable>)}</View>
        {story.groups.map(g=>({...g,members:g.members.filter(id=>allegiance(id,g.side)===tab)})).filter(g=>g.members.length>0).map(g=><View key={g.id} style={[s.group,{borderTopColor:colors[tab]}]}>
          <Text style={s.groupName}>{g.name}</Text>
          <View style={s.grid}>{g.members.map(id=>personCard(id,g.side))}</View>
        </View>)}
        {tab==='undecided'&&<View style={s.grid}>{story.undecided.filter(id=>!story.groups.some(g=>g.members.includes(id))).map(id=>personCard(id,'undecided'))}</View>}
      </>}
    </ScrollView>
    <Modal visible={showInfo&&!!story} transparent animationType="fade" onRequestClose={()=>setShowInfo(false)}>
      <View style={s.scrim}><View style={s.profile}><ScrollView>{story&&<>
        <Text style={s.title}>{story.title}</Text><Text style={s.body}>{story.summary}</Text>
        <View style={s.goal}><Text style={s.kicker}>MOVEMENT OBJECTIVE</Text><Text style={s.name}>{story.objective}</Text><Text style={s.caption}>Player role: participant carrying out tactics · Choose which movement to help next</Text></View>
        <View style={s.goal}><Text style={s.kicker}>CONNECTION TO LOVELACE</Text><Text style={s.body}>{story.connection}</Text></View>
        <Text style={s.section}>Tactics in this storyline</Text><View style={s.legend}>{story.tactics.map(t=><Text key={t} style={s.tactic}>{t}</Text>)}</View>
        <Text style={s.caption}>This atlas tracks the planned starting cast. It does not add branching endings or change allegiances automatically.</Text>
        <Text style={s.section}>Groups</Text>{story.groups.map(g=><View key={g.id} style={{marginVertical:8}}><Text style={s.name}>{g.name}</Text><Text style={s.body}>{g.description}</Text></View>)}
      </>}</ScrollView><Pressable accessibilityRole="button" onPress={()=>setShowInfo(false)} style={s.close}><Text style={s.name}>Close</Text></Pressable></View></View>
    </Modal>
    <Modal visible={!!person} transparent animationType="fade" onRequestClose={()=>setPerson(null)}>
      <View style={s.scrim}><View style={s.profile}><ScrollView><Text style={s.kicker}>CHARACTER FILE</Text>{person&&<CastPortrait key={person.id} appearance={person.appearance} modal/>}<Text style={s.title}>{person?.name}</Text><Text style={s.alias}>{person?.stageName?`Stage / public name: ${person.stageName}`:'Uses their real name professionally'}</Text><Text style={s.section}>{person?.role}</Text><Text style={s.body}>{person?.bio}</Text><Text style={s.caption}>{network.stories.filter(st=>st.groups.some(g=>g.members.includes(person?.id||''))||st.undecided.includes(person?.id||'')).map(st=>st.title).join(' · ')}</Text></ScrollView><View style={s.legend}><Pressable accessibilityRole="button" onPress={regenerate} style={[s.close,{flex:1}]}><Text style={s.name}>Regenerate</Text></Pressable><Pressable accessibilityRole="button" onPress={copyCharacter} style={[s.close,{flex:1}]}><Text style={s.name}>Copy</Text></Pressable></View>{!!copyStatus&&<Text accessibilityLiveRegion="polite" style={s.caption}>{copyStatus}</Text>}{!!copyFallback&&<TextInput multiline selectTextOnFocus value={copyFallback} style={{height:90,borderWidth:1,padding:8}}/>}<Pressable accessibilityRole="button" onPress={()=>setPerson(null)} style={s.close}><Text style={s.name}>Close</Text></Pressable></View></View>
    </Modal>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#eee4f6'},header:{flexDirection:'row',alignItems:'center',gap:14,padding:16},back:{backgroundColor:'#fff',borderRadius:22,borderWidth:1,borderColor:'#9d8eae',paddingHorizontal:16,paddingVertical:11},heading:{fontSize:19,fontWeight:'800',color:'#493158'},content:{padding:18,paddingBottom:45,gap:12,maxWidth:1200,width:'100%',alignSelf:'center'},title:{fontSize:28,fontWeight:'900',color:'#35233e'},body:{fontSize:15,lineHeight:23,color:'#594e62'},story:{borderWidth:1,borderColor:'#b4a1c2',borderRadius:22,overflow:'hidden',backgroundColor:'#fff'},storyTop:{padding:18,gap:6},kicker:{fontSize:11,fontWeight:'900',letterSpacing:1,color:'#685575'},storyTitle:{fontSize:23,fontWeight:'900',color:'#372344'},link:{marginTop:12,fontSize:13,fontWeight:'800',color:'#7e479e'},section:{fontSize:17,fontWeight:'800',color:'#493158',marginTop:12,marginBottom:5},group:{backgroundColor:'#ffffffd9',borderRadius:16,padding:14,borderTopWidth:4,borderTopColor:'#8764aa',gap:8},groupName:{fontSize:17,fontWeight:'900',color:'#392c46'},caption:{fontSize:12,lineHeight:18,color:'#74677d',marginTop:3},connector:{width:2,height:14,backgroundColor:'#cbbdd4',marginLeft:27},person:{width:'47%',maxWidth:240,padding:7,borderRadius:3,backgroundColor:'#fff',borderWidth:1,borderColor:'#d6c9df',shadowColor:'#33203c',shadowOpacity:.16,shadowRadius:4,shadowOffset:{width:1,height:3},elevation:3},grid:{flexDirection:'row',flexWrap:'wrap',gap:12,paddingVertical:8,alignItems:'flex-start'},portrait:{width:'100%',aspectRatio:1.25,backgroundColor:'#e8def0',overflow:'hidden'},character:{position:'absolute',width:'242%',height:'385%',left:'-71%',top:'-32%'},pin:{position:'absolute',top:4,left:'47%',width:10,height:10,borderRadius:5,borderWidth:1,borderColor:'#fff'},label:{alignItems:'center',paddingVertical:10,gap:3},largePortrait:{width:'100%',aspectRatio:1.25,overflow:'hidden',backgroundColor:'#e8def0',marginVertical:12,borderRadius:8},avatar:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center'},initials:{color:'#fff',fontWeight:'800',fontSize:15},name:{fontSize:14,fontWeight:'800',color:'#3a2b43'},alias:{fontSize:13,color:'#8753a2',marginTop:3},allegiance:{fontSize:10,textTransform:'uppercase',fontWeight:'800',marginTop:5},arrow:{fontSize:24,color:'#9a82ad'},goal:{padding:16,borderRadius:16,backgroundColor:'#fff9e9',gap:7,marginTop:8},legend:{flexDirection:'row',flexWrap:'wrap',gap:8},badge:{fontSize:12,fontWeight:'800',padding:7},tactic:{paddingHorizontal:12,paddingVertical:8,borderRadius:18,backgroundColor:'#fff',color:'#624079',fontSize:12,fontWeight:'700'},scrim:{flex:1,backgroundColor:'#21142bb0',alignItems:'center',justifyContent:'center',padding:22},profile:{maxWidth:520,width:'100%',maxHeight:'85%',backgroundColor:'#fff8ff',borderRadius:24,borderWidth:2,borderColor:'#cab6df',padding:24,gap:18},close:{alignItems:'center',padding:14,borderRadius:25,backgroundColor:'#e6d4f6',borderWidth:1,borderColor:'#aa8dc0'}
});
