import TextInput from './LocalizedTextInput';
import Cover from './MusicCover';
import MusicFolder from './MusicFolder';
import MusicDashboard from './MusicDashboard';
import Brands from './Brands';
import {runtime as E} from './strategy/engine-runtime';
import Text from './CampaignText';
import Performances from './Performances';
import MusicAssignment from './MusicAssignment';
import MusicProduction from './MusicProduction';
import {useState} from 'react';
import {SafeAreaProvider,initialWindowMetrics} from 'react-native-safe-area-context';
import {InsetView} from './SafeInsets';
import {Image,Modal,Pressable,ScrollView,StyleSheet,View,KeyboardAvoidingView,Platform} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import * as ImagePicker from 'expo-image-picker';
import {manipulateAsync,SaveFormat} from 'expo-image-manipulator';
import {GameButton} from './GameUI';
import {MusicPerformance,MusicReports,Hot100} from './MusicBusiness';
import {catalog,createRecord,updateRecord,releaseRecord} from './music/catalog.mjs';

type RecordItem={id:string;coverKey?:string;kind:string;name:string;cover:string|null;trackIds:string[];createdDay:number;releasedDay:number|null;productionState?:string;featuredArtists?:{id:string;name:string}[];projectBacking?:{name?:string;groupName:string;effect:string;bonus:number}|null};
const date=(day:number)=>`Year ${Math.floor(Math.max(0,day-1)/365)+1} · Day ${day===0?0:(day-1)%365+1}`;
function MusicLibrary({game,update}:{game:any;update:(change:(s:any)=>void)=>void}){
 const items:RecordItem[]=catalog(game);
 const [assignment,setAssignment]=useState<'production'|'promotion'|null>(null);
 const [filter,setFilter]=useState('all'),[editing,setEditing]=useState<RecordItem|null>(null),[detail,setDetail]=useState<string|null>(null),[help,setHelp]=useState(false),[error,setError]=useState(''),[picking,setPicking]=useState(false);
 const [statusFilter,setStatusFilter]=useState('all');
 const visibleItems=items.filter(x=>(filter==='all'||x.kind===filter)&&(statusFilter==='all'||(statusFilter==='released'?x.releasedDay!==null:x.releasedDay===null)));
 const selected=items.find(x=>x.id===detail);
 function begin(kind:string){setError('');setEditing({id:'',coverKey:`cover-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,kind,name:'',cover:null,trackIds:[],createdDay:game.day,releasedDay:null});}
 async function gallery(){
  setPicking(true);setError('');
  try{
   const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:1});
   if(result.canceled)return;
   const asset=result.assets[0];
   const edge=Math.min(asset.width,asset.height);
   const image=await manipulateAsync(asset.uri,[{crop:{originX:(asset.width-edge)/2,originY:(asset.height-edge)/2,width:edge,height:edge}},{resize:{width:512,height:512}}],{format:SaveFormat.JPEG,compress:.75,base64:true});
   if(!image.base64)throw Error('Could not read that image. Please choose another.');
   if(image.base64.length>4*1024*1024)throw Error('Please choose a smaller image (under 3 MB).');
   const cover=`data:image/jpeg;base64,${image.base64}`;
   setEditing(previous=>previous?{...previous,cover}:null);
  }catch(e){setError(e instanceof Error?e.message:'Could not open your gallery.');}finally{setPicking(false);}
 }
 function save(){
  if(!editing)return;
  if(!editing.name.trim()){setError('Give your music a title.');return;}
  if(editing.kind==='album'&&!editing.trackIds.length){setError('Choose at least one track.');return;}
  update(s=>{if(editing.id)updateRecord(s,editing.id,editing);else createRecord(s,editing);});
  setEditing(null);
 }
 if(assignment&&selected)return <MusicAssignment game={game} item={selected} kind={assignment} update={update} onBack={()=>setAssignment(null)} onComplete={()=>{setAssignment(null);setDetail(null);}}/>;
 return <View style={library.root}>
  <View style={styles.row}><Pressable accessibilityRole="button" accessibilityLabel="All music folders" onPress={()=>setFilter('all')}><Text style={library.breadcrumb}>Music files{filter!=='all'?`  /  ${filter==='track'?'Tracks':'Albums'}`:''}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="About your music catalog" style={styles.info} onPress={()=>setHelp(true)}><Text style={library.text}>i</Text></Pressable></View>
  <View style={styles.row}>{(filter==='all'?['track','album']:[filter]).map(kind=><Pressable key={kind} accessibilityRole="button" onPress={()=>begin(kind)} style={library.create}><Text style={library.createText}>+ New {kind}</Text></Pressable>)}</View>
  <ScrollView contentContainerStyle={{gap:18,paddingBottom:20}}>
   {filter==='all'?<View style={library.grid}>{['track','album'].map(kind=><Pressable key={kind} accessibilityRole="button" accessibilityLabel={'Open '+(kind==='track'?'Tracks':'Albums')+' folder'} onPress={()=>setFilter(kind)} style={library.folder}><MusicFolder/><Text style={library.title}>{kind==='track'?'Tracks':'Albums'}</Text><Text style={library.small}>{items.filter(x=>x.kind===kind).length} files</Text></Pressable>)}</View>:null}
   <View style={[styles.row,{justifyContent:'space-between',flexWrap:'wrap'}]}><Text style={library.section}>{filter==='all'?'Recent files':`${visibleItems.length} files`}</Text><View style={{flexDirection:'row',padding:3,borderRadius:10,backgroundColor:'#e6edf7'}}>{['all','draft','released'].map(status=><Pressable key={status} accessibilityRole="button" accessibilityLabel={'Show '+status+' files'} accessibilityState={{selected:statusFilter===status}} onPress={()=>setStatusFilter(status)} style={{paddingHorizontal:9,paddingVertical:6,borderRadius:8,backgroundColor:statusFilter===status?'#fff':'transparent'}}><Text style={{fontSize:10,fontWeight:'700',color:statusFilter===status?'#2364ae':'#8390a2'}}>{status[0].toUpperCase()+status.slice(1)}</Text></Pressable>)}</View></View>
   {!visibleItems.length?<View style={styles.empty}><MusicFolder small/><Text style={library.title}>{statusFilter==='all'?'No files yet':`No ${statusFilter} files`}</Text><Text style={library.small}>{statusFilter==='released'?'Your released music will appear here.':'Create a track or album to get started.'}</Text></View>:null}
   <View style={library.grid}>{visibleItems.slice().reverse().slice(0,filter==='all'?6:undefined).map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Open ${item.name}`} style={library.file} onPress={()=>{setDetail(item.id);setError('');}}><View style={library.document}><View style={library.fold}/><Cover item={item}/><Text style={library.fileType}>{item.kind==='album'?'ALBUM':'TRACK'}</Text></View><Text translate={false} numberOfLines={2} style={library.title}>{item.name}</Text><Text style={library.small}>{item.releasedDay===null?(item.productionState==='producing'?'In production':item.productionState==='ready'?'Ready to release':'Draft'):'Released'}</Text></Pressable>)}</View>
  </ScrollView>
  <Modal visible={!!editing||!!selected||help} transparent animationType="fade" onRequestClose={()=>{if(picking)return;setEditing(null);setDetail(null);setHelp(false);}}><InsetView style={{flex:1}}>
   <KeyboardAvoidingView style={styles.scrim} behavior={Platform.OS==='ios'?'padding':undefined}><LinearGradient colors={['#fffaff','#ead8f4']} style={styles.panel}>
    <View style={styles.row}><Text style={[styles.heading,{flex:1}]}>{help?'Your music':editing?(editing.id?'Edit draft':`Create ${editing.kind}`):selected?.name}</Text><Pressable disabled={picking} accessibilityRole="button" accessibilityLabel="Close music panel" onPress={()=>{setEditing(null);setDetail(null);setHelp(false);}} style={styles.info}><Text style={styles.title}>×</Text></Pressable></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:14,paddingBottom:8}}>
     {help?<Text style={styles.text}>Create tracks and assemble albums from your catalog. Save a draft, choose a cover, then release it when you’re ready. Releasing an album also releases its unreleased tracks. Previously released singles keep their original release date.{ '\n\n'}Critics rate releases out of 10. Strong reviews can help you qualify for milestones. Recording takes time, cash and crew. Released tracks earn streams and sales, with earnings paid weekly. Your circles can help promote your music. The Hot 100 and Billboard 200 update every seven days.</Text>:editing?<>
      <View style={{alignItems:'center'}}><Cover item={editing} large/></View>
      <TextInput accessibilityLabel={`${editing.kind} title`} placeholder={editing.kind==='track'?'Track title':'Album title'} placeholderTextColor="#9a83a4" maxLength={80} value={editing.name} onChangeText={name=>setEditing({...editing,name})} style={styles.input}/>
      <GameButton compact disabled={picking} label={picking?'Opening gallery…':'Choose cover from gallery'} onPress={gallery}/>
      {editing.cover?<Pressable accessibilityRole="button" onPress={()=>setEditing({...editing,cover:null})}><Text style={styles.link}>Use default cover</Text></Pressable>:null}
      {editing.kind==='album'?<><Text style={styles.title}>Track list · {editing.trackIds.length} selected</Text>{!items.some(x=>x.kind==='track')?<Text style={styles.text}>Create a track first, then add it to your album.</Text>:null}{items.filter(x=>x.kind==='track').map(track=><Pressable accessibilityRole="checkbox" accessibilityState={{checked:editing.trackIds.includes(track.id)}} key={track.id} style={styles.track} onPress={()=>setEditing({...editing,trackIds:editing.trackIds.includes(track.id)?editing.trackIds.filter(id=>id!==track.id):[...editing.trackIds,track.id]})}><Text style={styles.text}>{editing.trackIds.includes(track.id)?'✓':'○'}  {track.name}</Text></Pressable>)}</>:null}
      {error?<Text accessibilityRole="alert" style={styles.error}>{error}</Text>:null}
      <GameButton selected disabled={picking||!editing.name.trim()||(editing.kind==='album'&&!editing.trackIds.length)} label="Save draft" onPress={save}/>
     </>:selected?<>
      <View style={{alignItems:'center'}}><Cover item={selected} large/></View>
      {selected.releasedDay!==null?<Text style={styles.title}>Critics’ score · {E.recordReview(game,selected).toFixed(1)}/10</Text>:null}
      <Text style={styles.text}>{selected.kind==='album'?'Album':'Track'} · {selected.releasedDay===null?'Draft':`Released ${date(selected.releasedDay)}`}</Text>
      {selected.kind==='album'?selected.trackIds.map((id,i)=><Text key={id} style={styles.text}>{i+1}. {items.find(x=>x.id===id)?.name||'Unavailable track'}</Text>):null}
      {selected.projectBacking?<Text style={styles.small}>{selected.projectBacking.name||'Group backing'} · {selected.projectBacking.groupName}{'\n'}{E.backingBenefit(selected.projectBacking,'music')}</Text>:null}{selected.featuredArtists?.length?<Text style={styles.small}>Featuring {selected.featuredArtists.map(c=>c.name).join(' & ')}</Text>:null}{selected.releasedDay===null?<><MusicProduction game={game} item={selected} update={update} onSetup={()=>setAssignment('production')}/><GameButton compact disabled={selected.productionState==='producing'} label="Edit draft" onPress={()=>{setEditing({...selected,trackIds:[...selected.trackIds]});setDetail(null);}}/><GameButton selected disabled={selected.productionState!=='ready'} label={selected.kind==='album'?'Release album':'Release track'} onPress={()=>update(s=>releaseRecord(s,selected.id))}/></>:<MusicPerformance game={game} item={selected} update={update} onSetup={()=>setAssignment('promotion')}/>}
     </>:null}
    </ScrollView>
   </LinearGradient></KeyboardAvoidingView>
  </InsetView></Modal>
 </View>;
}
const styles=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',gap:8},heading:{fontSize:20,fontWeight:'800',color:'#4c335e'},text:{fontSize:15,color:'#604b70',lineHeight:22},small:{fontSize:12,color:'#80678e'},title:{fontSize:16,fontWeight:'700',color:'#4c335e'},info:{marginLeft:'auto',borderWidth:1,borderColor:'#b99cc9',borderRadius:22,width:36,height:36,alignItems:'center',justifyContent:'center'},chip:{paddingVertical:8,paddingHorizontal:12,borderRadius:18,backgroundColor:'#ffffff88'},active:{backgroundColor:'#ecd29d'},empty:{padding:22,gap:12},card:{flexDirection:'row',gap:12,padding:12,backgroundColor:'#fff8ff',borderRadius:18,alignItems:'center',borderWidth:1,borderColor:'#d2b8df'},scrim:{flex:1,backgroundColor:'#25143188',justifyContent:'center',padding:18},panel:{maxHeight:'90%',padding:18,borderRadius:24,gap:15,width:'100%',maxWidth:520,alignSelf:'center'},input:{backgroundColor:'#fffaff',borderWidth:1,borderColor:'#cdb2dc',borderRadius:12,padding:13,color:'#4c335e',fontSize:16},track:{padding:12,borderRadius:12,backgroundColor:'#ffffff99'},link:{color:'#7d519b',textAlign:'center',padding:6},error:{color:'#a33755',fontSize:14}});

const projectPages=[
 {id:'catalog',title:'Catalog',detail:'Tracks, albums & promotions',icon:'♫',color:'#248e59'},
 {id:'live',title:'Live',detail:'Shows, tours & tickets',icon:'▰',color:'#1759d9'},
 {id:'brands',title:'Brands',detail:'Your labels & collections',icon:'◇',color:'#8a6943'},
 {id:'reports',title:'Music reports',detail:'Streams, sales & earnings',icon:'▥',color:'#6860cb'},
 {id:'chart',title:'Hot 100',detail:'The singles chart',icon:'100',color:'#181818'},
 {id:'albums200',title:'Billboard 200',detail:'The albums chart',icon:'200',color:'#181818'},
];
export default function MusicCatalog({game,update,initialPage=null}:{initialPage?:string|null;game:any;update:(change:(s:any)=>void)=>void}){
 const [page,setPage]=useState<string|null>(initialPage),current=projectPages.find(p=>p.id===page);
 const background=page==='catalog'?'#f4f7fc':page==='live'?'#f4f7fc':page==='reports'?'#f4f5fa':'#fcfaf6';
 return <View style={{flex:1}}><MusicDashboard game={game} onOpen={setPage}/>
 <Modal visible={!!page} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>setPage(null)}><SafeAreaProvider initialMetrics={initialWindowMetrics}><InsetView edges={['top','bottom','left','right']} style={{flex:1,backgroundColor:background}}>{page!=='live'?<View style={[hub.header,{borderBottomColor:'#e2e5ec'}]}><Pressable accessibilityRole="button" accessibilityLabel="Back to project categories" onPress={()=>setPage(null)} style={{padding:8}}><Text style={{fontSize:22,color:'#303444'}}>‹</Text></Pressable><Text style={{fontWeight:'700',fontSize:15,color:'#303444'}}>{page==='chart'||page==='albums200'?'Charts':current?.title}</Text></View>:null}
 {page==='catalog'?<MusicLibrary game={game} update={update}/>:page==='live'?<Performances game={game} update={update} onBack={()=>setPage(null)}/>:page==='brands'?<Brands game={game} update={update}/>:page==='reports'?<MusicReports game={game}/>:page==='chart'?<Hot100 key="tracks" game={game}/>:page==='albums200'?<Hot100 key="albums" game={game} albums/>:null}
 </InsetView></SafeAreaProvider></Modal></View>;
}
const hub=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',padding:14,gap:14,backgroundColor:'#fff8ff',borderWidth:1,borderColor:'#e3d2eb',borderRadius:18},icon:{width:50,height:50,borderRadius:14,alignItems:'center',justifyContent:'center'},header:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:10,paddingVertical:3,borderBottomWidth:1}});
const library=StyleSheet.create({root:{flex:1,padding:16,gap:16,backgroundColor:'#f4f7fc'},breadcrumb:{fontSize:14,color:'#3274b8',fontWeight:'700'},text:{color:'#273d58',fontSize:13},small:{color:'#8390a2',fontSize:11},title:{color:'#273d58',fontSize:14,fontWeight:'700',textAlign:'center'},section:{fontSize:12,fontWeight:'700',color:'#8390a2'},grid:{flexDirection:'row',flexWrap:'wrap',gap:14},folder:{width:'47%',alignItems:'center',padding:14,gap:7,backgroundColor:'#eaf1fa',borderRadius:16},file:{width:'47%',alignItems:'center',gap:7,padding:10},document:{width:110,height:132,backgroundColor:'#fff',borderRadius:10,borderWidth:1,borderColor:'#dbe3ee',justifyContent:'center',alignItems:'center',gap:12},fold:{position:'absolute',right:0,top:0,width:19,height:19,borderBottomLeftRadius:7,backgroundColor:'#e1e9f4'},fileType:{fontSize:8,color:'#8799b0',fontWeight:'800',letterSpacing:1.5},create:{flex:1,padding:12,borderRadius:12,alignItems:'center',backgroundColor:'#e1edff'},createText:{color:'#2364ae',fontSize:12,fontWeight:'800'}});
