import {useMemo,useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import Text from './CampaignText';
import CampaignPortrait from './CampaignPortrait';
import MusicCover from './MusicCover';
import TapToContinue from './TapToContinue';
import {SocialHeader,socialColors as C} from './SocialChrome';
import {Plaque} from './LifeMoments';
import {sound} from './audio';
import {tapHaptic} from './haptics';
import {relationshipWeb} from './strategy/relationship-web.mjs';
import {burnerStatus,burnerTargets,BURNER} from './strategy/burner.mjs';
import {plaqueWall} from './strategy/plaques.mjs';
const press=(fn:()=>void)=>()=>{sound('ui-click');tapHaptic();fn();};
const Button=({label,onPress,disabled,tone='#ffffff1a'}:{label:string;onPress:()=>void;disabled?:boolean;tone?:string})=><Pressable accessibilityRole="button" disabled={disabled} onPress={press(onPress)} style={({pressed})=>[s.button,{backgroundColor:tone,opacity:disabled?.45:pressed?.7:1}]}><Text style={s.buttonText}>{label}</Text></Pressable>;

// Direct messages: the weekly card shows new ones; the inbox shows everything.
export function Messages({game,ids,onAnswer,onBack,onContinue}:{game:any;ids?:string[];onAnswer:(id:string,index:number)=>void;onBack:()=>void;onContinue?:()=>void}){
 const list=(game.inbox||[]).filter((m:any)=>!ids||ids.includes(m.id)).slice().reverse();
 return <View style={{flex:1,backgroundColor:C.bg}}><StatusBar style="light"/><SafeAreaView style={{flex:1}}>
  <SocialHeader title="Messages" onBack={onBack}/>
  <ScrollView contentContainerStyle={{padding:14,gap:14,paddingBottom:24}}>{!list.length?<Text style={s.empty}>No messages yet. Fans write after releases, shows and drama.</Text>:null}
   {list.map((m:any)=>{const sender=game.characters.find((c:any)=>c.id===m.from),answer=m.answer!=null?m.replies[m.answer]:null;return <View key={m.id} style={s.thread}>
    <View style={s.row}><View style={s.avatar}>{sender?<CampaignPortrait character={sender} style={{width:42,height:42}}/>:null}</View><View style={{flex:1}}><Text translate={false} style={s.name}>{m.name}</Text><Text style={s.meta}>Day {m.day}</Text></View></View>
    <View style={s.them}><Text style={s.msg}>{m.text}</Text></View>
    {answer?<><View style={s.me}><Text style={s.msg}>{answer.label}</Text></View><View style={s.them}><Text style={s.msg}>{answer.reply}</Text></View></>:<View style={{gap:8}}>{m.replies.map((r:any,i:number)=><Button key={r.label} label={r.label} onPress={()=>onAnswer(m.id,i)}/>)}</View>}
   </View>;})}
  </ScrollView>
  {onContinue?<View style={{padding:14}}><Button label="Keep going ›" tone="#272f38" onPress={onContinue}/></View>:null}
 </SafeAreaView></View>;
}

// Wrapped-style recap; each tap shows the next slide.
export function YearReview({review,record,onContinue}:{review:any;record:any;onContinue:()=>void}){
 const slides=useMemo(()=>[
  {title:`Year ${review.year}`,big:review.player,body:'Here’s how your year went.'},
  {title:'You were streamed',big:review.streams.toLocaleString(),body:'times this year.'},
  ...(review.topSong?[{title:'Your top song',big:`“${review.topSong.name}”`,body:review.topSong.peak?`It peaked at #${review.topSong.peak} on the chart.`:`${review.topSong.streams.toLocaleString()} streams and counting.`,cover:true}]:[]),
  ...(review.bestShow?[{title:'Your biggest night',big:review.bestShow.name,body:`${review.bestShow.attendance.toLocaleString()} people came to see you.`}]:[]),
  {title:'You earned',big:`$${review.earned.toLocaleString()}K`,body:`from your connections and your music, with ${review.releases} new release${review.releases===1?'':'s'}.`},
  {title:review.awards.length?'You took home':'Awards',big:review.awards.length?String(review.awards.length):'Not this year',body:review.awards.length?review.awards.join(' · '):'Next year is a new chance.'},
  ...(review.beat.length?[{title:'Rivals you beat',big:review.beat.join(' & '),body:'They won’t forget it.'}]:[]),
  ...(review.scandals||review.turned?[{title:'The drama',big:`${review.scandals+review.turned}`,body:[review.scandals?`${review.scandals} burner scandal${review.scandals===1?'':'s'}`:'',review.turned?`${review.turned} people switched to the establishment`:''].filter(Boolean).join(' and ')+'.'}]:[]),
  {title:'See you next year',big:'Year '+(review.year+1),body:'Your people, money and music carry forward.'}
 ],[review]);
 const [i,setI]=useState(0),slide=slides[i],colors=[['#2b0f46','#7a1f6e'],['#0e2f4a','#1d7a72'],['#3d1406','#b4461c'],['#131848','#5b2bb0'],['#0c3320','#1f9a57'],['#3a2a06','#b98b18']][i%6] as [string,string];
 return <TapToContinue sceneKey={`year-${review.year}-${i}`} onContinue={()=>i+1<slides.length?setI(i+1):onContinue()} style={{flex:1}}><StatusBar hidden/><LinearGradient colors={colors} style={StyleSheet.absoluteFill}/>
  <SafeAreaView style={s.slide}><View style={s.progress}>{slides.map((_,n)=><View key={n} style={[s.segment,{backgroundColor:n<=i?'#fff':'#ffffff44'}]}/>)}</View>
   <View style={s.slideBody}><Text style={s.slideTitle}>{slide.title}</Text>{slide.cover&&record?<MusicCover item={record} size={170}/>:null}<Text style={s.slideBig}>{slide.big}</Text><Text style={s.slideText}>{slide.body}</Text></View>
   <Text style={s.tap}>Tap to continue</Text></SafeAreaView>
 </TapToContinue>;
}

// Rings around the player: allies inside, people who refused you in the middle, rivals and betrayals outside.
const KIND={ally:{color:'#4fd18b',label:'Ally'},helped:{color:'#4fd18b',label:'You helped them'},refused:{color:'#9aa3ad',label:'Turned you down'},rival:{color:'#ff9a3c',label:'Rival'},boss:{color:'#c4a3ff',label:'The establishment'},betrayal:{color:'#ff4d5e',label:'Betrayed you'}};
const FILTERS=[['all','All'],['ally','Allies'],['rival','Rivals'],['betrayal','Betrayals']] as const;
export function RelationshipWeb({game,onBack}:{game:any;onBack:()=>void}){
 const [filter,setFilter]=useState<'all'|'ally'|'rival'|'betrayal'>('all'),[selected,setSelected]=useState<string|null>(null),[size,setSize]=useState(340);
 const nodes=useMemo(()=>relationshipWeb(game),[game]),player=game.characters.find((c:any)=>c.id==='ivan');
 const shown=nodes.filter((n:any)=>filter==='all'||(filter==='ally'?['ally','helped'].includes(n.kind):filter==='rival'?['rival','boss'].includes(n.kind):n.kind==='betrayal'));
 const center=size/2,rings=[size*.2,size*.32,size*.44],perRing=[0,1,2].map(r=>shown.filter((n:any)=>n.ring===r));
 const placed=shown.map((n:any)=>{const ring=perRing[n.ring],k=ring.indexOf(n),angle=-Math.PI/2+(2*Math.PI*k)/Math.max(1,ring.length)+(n.ring*.4);return {...n,x:center+Math.cos(angle)*rings[n.ring],y:center+Math.sin(angle)*rings[n.ring]};});
 const focus=placed.find((n:any)=>n.id===selected);
 return <View style={{flex:1,backgroundColor:'#120b1a'}}><StatusBar style="light"/><SafeAreaView style={{flex:1}}>
  <SocialHeader title="Your circle" onBack={onBack}/>
  <View style={[s.row,{padding:12,flexWrap:'wrap'}]}>{FILTERS.map(([id,label])=><Pressable key={id} accessibilityRole="button" accessibilityState={{selected:filter===id}} onPress={press(()=>setFilter(id))} style={[s.chip,filter===id&&s.chipOn]}><Text style={[s.chipText,filter===id&&{color:'#120b1a'}]}>{label}</Text></Pressable>)}</View>
  <ScrollView contentContainerStyle={{alignItems:'center',paddingBottom:24}}>
   <View onLayout={e=>setSize(Math.min(e.nativeEvent.layout.width,520))} style={{width:'100%',alignItems:'center'}}><View style={{width:size,height:size}}>
    {rings.map(r=><View key={r} pointerEvents="none" style={{position:'absolute',left:center-r,top:center-r,width:r*2,height:r*2,borderRadius:r,borderWidth:1,borderColor:'#ffffff14'}}/>)}
    {placed.map((n:any)=>{const dx=n.x-center,dy=n.y-center,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);const dashed=n.kind==='refused';
     return <View key={`line-${n.id}`} pointerEvents="none" style={{position:'absolute',left:center+dx/2-len/2,top:center+dy/2-1,width:len,height:n.kind==='ally'?2+Math.round(n.support/34):2,backgroundColor:dashed?'transparent':KIND[n.kind as keyof typeof KIND].color,borderStyle:dashed?'dashed':'solid',borderTopWidth:dashed?2:0,borderColor:KIND[n.kind as keyof typeof KIND].color,opacity:selected&&selected!==n.id?.2:.75,transform:[{rotate:`${angle}rad`}]}}/>;})}
    <View style={[s.node,{left:center-34,top:center-34,width:68,height:68,borderRadius:34,borderColor:'#fff'}]}>{player?<CampaignPortrait character={player} style={{width:68,height:68}}/>:null}</View>
    {placed.map((n:any)=><Pressable key={n.id} accessibilityRole="button" accessibilityLabel={`${n.name}, ${KIND[n.kind as keyof typeof KIND].label}`} onPress={press(()=>setSelected(selected===n.id?null:n.id))} style={{position:'absolute',left:n.x-22,top:n.y-22,alignItems:'center',width:44}}>
     <View style={[s.node,{width:44,height:44,borderRadius:22,borderColor:KIND[n.kind as keyof typeof KIND].color,opacity:selected&&selected!==n.id?.4:1},n.recentBetrayal&&{borderWidth:4}]}><CampaignPortrait character={n.character} style={{width:44,height:44}}/></View>
     <Text translate={false} numberOfLines={1} style={s.nodeName}>{n.name.split(' ')[0]}</Text></Pressable>)}
   </View></View>
   {!shown.length?<Text style={s.empty}>Nobody here yet. Build relationships through tactics, and rivals will appear as you chase milestones.</Text>:null}
   {focus?<View style={s.card}><View style={s.row}><View style={s.avatar}><CampaignPortrait character={focus.character} style={{width:42,height:42}}/></View><View style={{flex:1}}><Text translate={false} style={s.name}>{focus.name}</Text><Text style={[s.meta,{color:KIND[focus.kind as keyof typeof KIND].color}]}>{KIND[focus.kind as keyof typeof KIND].label} · support for you {focus.support}</Text></View></View>
    {focus.notes.map((note:any,i:number)=><Text key={i} style={s.msg}>• {note.reason}</Text>)}
    <View style={s.barTrack}><View style={[s.barFill,{width:`${focus.support}%`,backgroundColor:KIND[focus.kind as keyof typeof KIND].color}]}/></View></View>:<Text style={s.empty}>Tap anyone to see why they’re here.</Text>}
   <View style={[s.row,{flexWrap:'wrap',justifyContent:'center',padding:12}]}>{Object.entries(KIND).filter(([id])=>id!=='helped').map(([id,k])=><View key={id} style={s.row}><View style={{width:14,height:4,backgroundColor:k.color}}/><Text style={s.meta}>{k.label}</Text></View>)}</View>
  </ScrollView>
 </SafeAreaView></View>;
}

export function BurnerSheet({game,onPost,onBack}:{game:any;onPost:(move:'shade'|'defend',targetId:string|null)=>any;onBack:()=>void}){
 const status=burnerStatus(game),targets=burnerTargets(game);
 const [move,setMove]=useState<'shade'|'defend'>('shade'),[target,setTarget]=useState<string|null>(null),[result,setResult]=useState<any>(null),[error,setError]=useState('');
 const canPost=status.ready&&(move==='defend'||!!target);
 return <View style={{flex:1,backgroundColor:C.bg}}><StatusBar style="light"/><SafeAreaView style={{flex:1}}>
  <SocialHeader title="Burner account" onBack={onBack}/>
  <ScrollView contentContainerStyle={{padding:16,gap:14}}>
   {result?<View style={[s.card,{borderColor:result.exposed?'#ff4d5e':'#4fd18b'}]}><Text style={[s.name,{fontSize:20}]}>{result.exposed?'You got caught.':'Nobody knows it was you.'}</Text><Text style={s.msg}>{result.exposed?(result.targetName?`People traced the account to you. Critics and the Youth Audience trust you less, and ${result.targetName} is furious.`:'People traced the account to you. Critics and the Youth Audience trust you less.'):(result.targetName?`${result.targetName}’s standing with the establishment took a hit.`:'Your Stans are a little more fired up.')}</Text><Text style={s.meta}>The reaction shows up in your next feed.</Text><Button label="Done" onPress={onBack}/></View>:<>
   <Text style={s.msg}>Post anonymously once a week. It’s a quick boost, but someone might trace it back to you.</Text>
   <View style={[s.card,{borderColor:status.risk>=40?'#ff4d5e':'#ff9a3c'}]}><Text style={s.name}>{status.risk}% chance of getting caught</Text><Text style={s.meta}>{`Starts at ${BURNER.baseRisk}% and rises ${BURNER.repeatRisk}% for each post in the last ${BURNER.repeatWindow} days.${status.techHelps?` Remy is free and lowers it by ${BURNER.techSaving}%.`:''}`}{status.exposures?` You’ve been caught ${status.exposures} time${status.exposures===1?'':'s'}.`:''}</Text></View>
   {!status.ready?<Text style={s.msg}>You already posted this week. You can post again on day {status.nextDay}.</Text>:null}
   <View style={s.row}>{([['shade','Shade someone'],['defend','Defend yourself']] as const).map(([id,label])=><Pressable key={id} accessibilityRole="button" accessibilityState={{selected:move===id}} onPress={press(()=>setMove(id))} style={[s.chip,{flex:1},move===id&&s.chipOn]}><Text style={[s.chipText,{textAlign:'center'},move===id&&{color:'#120b1a'}]}>{label}</Text></Pressable>)}</View>
   <Text style={s.meta}>{move==='shade'?`Lowers your target’s standing with the establishment. If you’re caught, they turn against you and two audiences trust you less.`:`Raises your Stans’ trust and excitement a little. If you’re caught, two audiences trust you less.`}</Text>
   {move==='shade'?(targets.length?targets.map((t:any)=>{const c=game.characters.find((c:any)=>c.id===t.id);return <Pressable key={t.id} accessibilityRole="radio" accessibilityState={{checked:target===t.id}} onPress={press(()=>setTarget(t.id))} style={[s.target,target===t.id&&{borderColor:'#ff9a3c'}]}><View style={s.avatar}>{c?<CampaignPortrait character={c} style={{width:42,height:42}}/>:null}</View><View style={{flex:1}}><Text translate={false} style={s.name}>{t.name}</Text><Text style={s.meta}>{t.reason}</Text></View></Pressable>;}):<Text style={s.msg}>Nobody to post about yet. Rivals, people who turned you down and anyone who switched sides show up here.</Text>):null}
   {error?<Text style={[s.msg,{color:'#ff8a95'}]}>{error}</Text>:null}
   <Button label="Post anonymously" tone="#3b2244" disabled={!canPost} onPress={()=>{try{setError('');setResult(onPost(move,move==='shade'?target:null));}catch(e:any){setError(e?.message||'Could not post.');}}}/>
  </>}
  </ScrollView>
 </SafeAreaView></View>;
}

export function PlaqueWall({game,onBack}:{game:any;onBack:()=>void}){
 const wall=plaqueWall(game);
 return <View style={{flex:1,backgroundColor:'#16111d'}}><StatusBar style="light"/><SafeAreaView style={{flex:1}}>
  <SocialHeader title="Your plaques" onBack={onBack}/>
  <ScrollView contentContainerStyle={{padding:16,gap:16,flexDirection:'row',flexWrap:'wrap',justifyContent:'center'}}>
   {!wall.length?<Text style={s.empty}>No plaques yet. Gold at 1 million streams, Platinum at 5 million, Diamond at 20 million.</Text>:wall.map((p:any)=><View key={p.record.id} style={{alignItems:'center',gap:6}}><Plaque record={p.record} level={p.level} size={130}/><Text style={s.meta}>{(p.streams/1000000).toFixed(1)}M streams</Text></View>)}
  </ScrollView>
 </SafeAreaView></View>;
}

// Small picture for the tabloid: the real place the player visited, with their cached photo in front.
export function PaparazziShot({assets,snapshot,caption}:{assets:any[];snapshot:string|null;caption:string}){
 const w=150,h=96,scale=w/1920;
 return <View style={s.polaroid}><View style={{width:w,height:h,overflow:'hidden',backgroundColor:'#222'}}>
  {[...assets].reverse().map((a:any,i:number)=><View key={i} style={{position:'absolute',left:a.x*scale,top:a.y*scale,width:a.width*scale,height:a.height*scale}}><LayerImage source={a.source}/></View>)}
  {snapshot?<View style={{position:'absolute',left:w*.3,top:h*.05,width:w*.42,height:h*1.1}}><LayerImage source={{uri:snapshot}}/></View>:null}
  <View style={{position:'absolute',left:0,top:0,right:0,bottom:0,backgroundColor:'#ffffff10'}}/>
 </View><Text style={s.polaroidText}>{caption}</Text></View>;
}
const LayerImage=({source}:{source:any})=><Image source={source} resizeMode="contain" style={{width:'100%',height:'100%'}}/>;

const s=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',gap:10},avatar:{width:42,height:42,borderRadius:21,overflow:'hidden',backgroundColor:'#393345'},name:{fontSize:16,fontWeight:'800',color:C.text},meta:{fontSize:13,color:C.muted},msg:{fontSize:15,lineHeight:21,color:C.text},empty:{fontSize:15,lineHeight:22,color:C.muted,textAlign:'center',padding:20},
 thread:{gap:8,padding:12,borderRadius:16,backgroundColor:'#151c22'},them:{alignSelf:'flex-start',maxWidth:'85%',padding:11,borderRadius:16,borderBottomLeftRadius:4,backgroundColor:'#2a3138'},me:{alignSelf:'flex-end',maxWidth:'85%',padding:11,borderRadius:16,borderBottomRightRadius:4,backgroundColor:'#1d6fd1'},
 button:{paddingVertical:12,paddingHorizontal:16,borderRadius:14,alignItems:'center'},buttonText:{fontSize:15,fontWeight:'700',color:'#fff'},
 slide:{flex:1,padding:24},progress:{flexDirection:'row',gap:4},segment:{flex:1,height:3,borderRadius:2},slideBody:{flex:1,justifyContent:'center',alignItems:'center',gap:16},slideTitle:{fontSize:18,fontWeight:'800',color:'#ffffffcc',textAlign:'center'},slideBig:{fontSize:44,fontWeight:'900',color:'#fff',textAlign:'center'},slideText:{fontSize:18,lineHeight:26,color:'#fff',textAlign:'center'},tap:{textAlign:'center',color:'#ffffffaa',fontSize:13},
 chip:{paddingHorizontal:14,paddingVertical:8,borderRadius:16,borderWidth:1,borderColor:'#ffffff33'},chipOn:{backgroundColor:'#f4e3ff',borderColor:'#f4e3ff'},chipText:{fontSize:14,fontWeight:'700',color:'#f4e3ff'},
 node:{position:'absolute',overflow:'hidden',borderWidth:2,backgroundColor:'#2c2238'},nodeName:{marginTop:46,fontSize:10,fontWeight:'700',color:'#e8dcf2',width:70,textAlign:'center'},
 card:{width:'92%',maxWidth:520,gap:8,padding:14,borderRadius:16,backgroundColor:'#1d1528',borderWidth:1,borderColor:'#ffffff22'},barTrack:{height:6,borderRadius:3,backgroundColor:'#ffffff1a',overflow:'hidden'},barFill:{height:6},
 target:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderRadius:14,backgroundColor:'#151c22',borderWidth:2,borderColor:'transparent'},
 polaroid:{padding:6,paddingBottom:8,backgroundColor:'#fff',transform:[{rotate:'4deg'}],width:162,gap:4,shadowColor:'#000',shadowOpacity:.4,shadowRadius:6},polaroidText:{fontSize:10,lineHeight:12,fontWeight:'800',color:'#222'}});
