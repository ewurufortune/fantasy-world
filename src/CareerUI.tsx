import Text from './CampaignText';
import TextInput from './LocalizedTextInput';
import {sound} from './audio';
import {GlossyIcon,GlossyIconButton,type GlossyIconName} from './GlossyIcon';
import {useState,useEffect,useRef} from 'react';
import {InsetView} from './SafeInsets';
import {Modal,ScrollView,View,StyleSheet,Pressable} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {GameButton} from './GameUI';
import {applyCareer,boostApplies,availableReach,careerChart,qualityFromMental,releasePreview,type Career,type CareerAction} from './career';
type Pane='music'|'catalog'|'reach'|'stats'|'phone'|'twitter'|'charts';
const number=(n:number)=>n.toLocaleString();
export default function CareerUI({career,setCareer,artist,controls='all',onCustomize}:{controls?:'all'|'stats'|'shortcuts';onCustomize?:()=>void;career:Career;setCareer:(update:(s:Career)=>Career)=>void;artist:string}){
 const [pane,setPane]=useState<Pane|null>(null),[kind,setKind]=useState<'song'|'album'>('song');
 const [title,setTitle]=useState(''),[tracks,setTracks]=useState<string[]>([]),[releaseId,setReleaseId]=useState<string|null>(null),[boosts,setBoosts]=useState<string[]>([]),[tweet,setTweet]=useState('');
 const [chart,setChart]=useState<'song'|'album'>('song');
 function dispatch(action:CareerAction){setCareer(s=>{try{return applyCareer(s,action);}catch(error){return {...s,notice:String(error instanceof Error?error.message:error)};}});}
 function open(next:Pane){sound('menu-open');setPane(next);setReleaseId(null);setBoosts([]);setCareer(s=>({...s,notice:''}));}
 const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(x=>x!==id):[...items,id];
 const released=career.music.filter(m=>m.released).length;const previousReleased=useRef(released);
 useEffect(()=>{if(released>previousReleased.current)sound('new-release');previousReleased.current=released;},[released]);
 useEffect(()=>{if(career.notice)sound('locked-or-error');},[career.notice]);
 const project=career.music.find(m=>m.id===releaseId);
 const preview=project?releasePreview(career,project,boosts):null;
 const songs=career.music.filter(m=>m.kind==='song');
 return <>
  {controls!=='shortcuts'&&<View style={{flexDirection:'row',gap:4}}>{[{label:'Reach',icon:'reach',value:number(availableReach(career)),pane:'reach'},{label:'Mental',icon:'mental',value:String(career.mental),pane:'stats'},{label:'Energy',icon:'energy',value:String(career.energy),pane:'stats'}].map(stat=><Pressable key={stat.label} accessibilityRole="button" accessibilityLabel={`${stat.label}: ${stat.value}`} onPress={()=>open(stat.pane as Pane)} style={{flex:1}}><LinearGradient colors={['#fff','#ece1fb','#b89ad7','#e4d2f7']} locations={[0,.47,.51,1]} style={{borderRadius:16,borderWidth:1,borderColor:'#50405f',paddingVertical:5,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:4}}><GlossyIcon name={stat.icon as GlossyIconName} size={23}/><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:11,fontWeight:'900',color:'#24162f'}}>{stat.value}</Text>{stat.label==='Energy'&&<View accessible accessibilityLabel="Buy energy — coming later" accessibilityRole="button" accessibilityState={{disabled:true}} style={{width:18,height:18,borderRadius:9,backgroundColor:'#fff4c7',borderWidth:1,borderColor:'#a98840',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#765423',fontSize:16,fontWeight:'900',lineHeight:17}}>+</Text></View>}</LinearGradient></Pressable>)}</View>}
  {controls!=='stats'&&<View style={{flexDirection:'row',gap:6,justifyContent:'flex-end'}}>{([{pane:'music',label:'Music'},{pane:'catalog',label:'Catalog'},{pane:'phone',label:'Phone'}] as const).map(p=><GlossyIconButton key={p.pane} name={p.pane} label={p.label} onPress={()=>open(p.pane)}/>)}{onCustomize&&<GlossyIconButton name="artist" label="Customize artist" onPress={onCustomize}/>}</View>}
  <Modal visible={pane!==null} animationType="slide" onRequestClose={()=>setPane(null)}>
   <LinearGradient colors={['#f8f1ff','#d6c2ec','#fce8f2']} style={{flex:1}}><InsetView style={{flex:1}}>
    <View style={s.header}><Text style={s.heading}>{releaseId?'Release music':pane==='charts'?'Billboard':pane==='twitter'?'X':pane?pane[0].toUpperCase()+pane.slice(1):''}</Text><GameButton compact label="Close" onPress={()=>setPane(null)}/></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:12,paddingBottom:36}}>
     {!!career.notice&&<Text accessibilityRole="alert" style={s.notice}>{career.notice}</Text>}
     {project?.released?<><Card><Text style={s.title}>{project.title} is out!</Text><Text style={s.copy}>{number(project.streams)} launch streams · {number(project.audience)} people reached</Text><Text style={s.copy}>Used boosts: {project.boosts.join(', ')||'Base reach only'}</Text></Card><GameButton label="View catalog" onPress={()=>open('catalog')}/></>:project&&preview?<>
      <Card><Text style={s.title}>{project.title}</Text><Text style={s.copy}>{project.kind==='album'?`${project.tracks.length} tracks · `:''}{project.quality.toFixed(1)} / 5 stars</Text><Text style={s.copy}>Choose which boosts to use. Each selected boost loses one use on release; all others are saved.</Text></Card>
      <Text style={s.copy}>Always included: {number(career.baseReach)} base reach.</Text>
      {career.boosts.filter(b=>b.uses>0&&boostApplies(career,project,b)).map(b=><GameButton key={b.id} label={`${boosts.includes(b.id)?'✓ ':''}${b.reason} · +${number(b.people)} · ${b.uses} uses`} selected={boosts.includes(b.id)} onPress={()=>setBoosts(toggle(boosts,b.id))}/>)}
      <Card><Text style={s.title}>{number(preview.audience)} people reached</Text><Text style={s.copy}>Estimated launch streams: {number(preview.streams)}</Text></Card>
      <GameButton label={project.released?'Released':'Release now'} disabled={project.released} onPress={()=>dispatch({type:'release',id:project.id,boostIds:boosts})}/>
      <GameButton label="Back to music" onPress={()=>setReleaseId(null)}/>
     </>:<>
      {pane==='music'&&<>
       <Text style={s.copy}>Take a written song to your bedroom or recording studio. Once recorded, release it here or add it to an album.</Text>
       <View style={s.row}><GameButton compact label="Written songs" selected={kind==='song'} onPress={()=>setKind('song')}/><GameButton compact label="Album" selected={kind==='album'} onPress={()=>setKind('album')}/></View>
       {kind==='song'?<>{career.writtenSongs.map(song=><Card key={song.id}><Text style={s.title}>{song.title}</Text><Text style={s.copy}>{song.recordedId?'Recorded':'Written · ready to record at a studio'}</Text></Card>)}</>:<>
        <TextInput accessibilityLabel="Album title" placeholder="Album title" placeholderTextColor="#8a7e96" value={title} maxLength={60} onChangeText={setTitle} style={s.input}/>
        <Text style={s.copy}>20 energy · $200 · Choose at least 2 recorded songs. Album quality is their average.</Text>
        {songs.map(m=><GameButton key={m.id} label={`${tracks.includes(m.id)?'✓ ':''}${m.title} · ${m.quality.toFixed(1)} ★`} selected={tracks.includes(m.id)} onPress={()=>setTracks(toggle(tracks,m.id))}/>)}
        {!songs.length&&<Text style={s.copy}>Record your written songs at a studio first.</Text>}
        <GameButton label="Create album" disabled={!title.trim()||career.energy<20||career.cash<200||tracks.length<2} onPress={()=>dispatch({type:'album',title,tracks})}/>
       </>}
       <Text style={s.title}>Booking passes</Text><Text style={s.copy}>Earn passes through the story, then reserve a slot at the concert venue. Each pass books one show.</Text>{!(career.bookingPasses?.length)&&<Text style={s.copy}>No passes yet. Help Ravyn Lenae put on the replacement show.</Text>}{career.bookingPasses?.map(p=><Card key={p.id}><Text style={s.title}>{p.reason}</Text><Text style={s.copy}>{p.used?'Used for a booking':'Available · book at the concert venue'}</Text></Card>)}
       <Text style={s.title}>Unreleased projects</Text>
       {!career.music.some(m=>!m.released)&&<Text style={s.copy}>Your new recordings will appear here.</Text>}
       {career.music.filter(m=>!m.released).map(m=><Card key={m.id}><Text style={s.title}>{m.title}</Text><Text style={s.copy}>{m.kind} · {m.quality.toFixed(1)} / 5 stars{m.kind==='album'?` · ${m.tracks.length} tracks`:''}</Text><GameButton compact label="Prepare release" onPress={()=>{setReleaseId(m.id);setBoosts([]);}}/></Card>)}
      </>}
      {pane==='catalog'&&<>
       <Text style={s.copy}>Your released music · {number(career.music.reduce((n,m)=>n+m.streams,0))} launch streams</Text>
       {!career.music.some(m=>m.released)&&<Text style={s.copy}>No releases yet. Create a song in Music, then release it.</Text>}
       {career.music.filter(m=>m.released).slice().reverse().map(m=><Card key={m.id}><Text style={s.title}>{m.title}</Text><Text style={s.copy}>{m.kind} · {m.quality.toFixed(1)} / 5 stars</Text><Text style={s.copy}>{number(m.streams)} streams · {number(m.audience)} reach at release</Text>{m.kind==='album'&&m.tracks.map((id,i)=><Text key={id} style={s.copy}>{i+1}. {songs.find(t=>t.id===id)?.title}</Text>)}<Text style={s.copy}>Boosts: {m.boosts.join(', ')||'None — base reach only'}</Text></Card>)}
      </>}
      {pane==='reach'&&<>
       <Card><Text style={s.title}>{number(availableReach(career))} available reach</Text><Text style={s.copy}>Base audience: {number(career.baseReach)}. The total includes all available boosts; choose which ones to activate for each release.</Text></Card>
       {career.boosts.map(b=><Card key={b.id}><Text style={s.title}>{b.reason}</Text><Text style={s.copy}>+{number(b.people)} people · {b.uses>0?`${b.uses} release uses remaining`:'Used up'}{b.writtenSongId?` · Only ${career.writtenSongs.find(w=>w.id===b.writtenSongId)?.title??'this song'} or an album containing it`: ""}</Text></Card>)}
      </>}
      {pane==='stats'&&<Card><Text style={s.title}>Your stats</Text><Text style={s.copy}>Cash: ${number(career.cash)}</Text><Text style={s.copy}>Mental: {career.mental}/100 · determines recording quality.</Text><Text style={s.copy}>Energy: {career.energy}/100 · used for actions.</Text><Text style={s.copy}>Record at either studio, work or unwind at the café, visit the radio studio for an interview, and perform at the club.</Text></Card>}
      {pane==='phone'&&<><Text style={s.copy}>Your apps</Text><Card><Text style={s.title}>X</Text><Text style={s.copy}>Post updates, read the feed and build release buzz.</Text><GameButton label="Open X" onPress={()=>setPane('twitter')}/></Card><Card><Text style={s.title}>Billboard</Text><Text style={s.copy}>Hot 100 · Billboard 200</Text><GameButton label="Open charts" onPress={()=>setPane('charts')}/></Card></>}
      {pane==='twitter'&&<><GameButton compact label="Phone apps" onPress={()=>setPane('phone')}/><Text style={s.copy}>In-game feed · 5 energy per post · +250 reach for 1 release.</Text><TextInput accessibilityLabel="Post" multiline maxLength={280} value={tweet} onChangeText={setTweet} placeholder="What's happening?" placeholderTextColor="#8a7e96" style={[s.input,{minHeight:80}]}/><GameButton label="Post" disabled={!tweet.trim()||career.energy<5} onPress={()=>{dispatch({type:'post',text:tweet});setTweet('');}}/>{career.posts.map(p=><Card key={p.id}><Text style={s.title}>{p.author==='You'?artist:p.author}</Text><Text style={s.copy}>{p.text}</Text></Card>)}</>}
      {pane==='charts'&&<><GameButton compact label="Phone apps" onPress={()=>setPane('phone')}/><View style={s.row}><GameButton compact label="Hot 100" selected={chart==='song'} onPress={()=>setChart('song')}/><GameButton compact label="Billboard 200" selected={chart==='album'} onPress={()=>setChart('album')}/></View><Text style={s.copy}>Ranked by launch streams.</Text>{careerChart(career,chart,artist).map((m,i)=><View key={m.id} style={[s.card,{flexDirection:'row',alignItems:'center',backgroundColor:m.player?'#fff0bb':'#fff',gap:12}]}><Text style={s.title}>{i+1}</Text><View style={{flex:1}}><Text style={s.title}>{m.title}</Text><Text style={s.copy}>{m.artist}{m.player?' · YOU':''}</Text></View><Text style={s.copy}>{number(m.streams)}</Text></View>)}</>}
     </>}
    </ScrollView>
   </InsetView></LinearGradient>
  </Modal>
 </>;
}
function Card({children}:{children:React.ReactNode}){return <View style={s.card}>{children}</View>;}
const s=StyleSheet.create({header:{padding:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},heading:{fontSize:24,fontWeight:'900',color:'#443050'},title:{fontSize:15,fontWeight:'900',color:'#493552'},copy:{fontSize:13,lineHeight:19,color:'#6b5875'},card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#bc9ccd',borderRadius:16,padding:14,gap:8},row:{flexDirection:'row',gap:6},input:{borderRadius:14,borderWidth:1,borderColor:'#b795c9',backgroundColor:'#fff',padding:14,color:'#34223e',fontSize:16},notice:{backgroundColor:'#fff3ce',borderRadius:12,padding:12,color:'#654b22',fontWeight:'700'}});
