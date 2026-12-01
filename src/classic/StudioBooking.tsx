import {useRef,useState,type ComponentRef,type ReactNode} from 'react';
import {FlatList,Image,Pressable,ScrollView,View} from 'react-native';
import TextInput from '../LocalizedTextInput';
import {LinearGradient} from '../RoundedLinearGradient';
import Text from '../CampaignText';
import MusicCover from '../MusicCover';
import {MusicStat} from '../MusicAssignment';
import {liveArt} from '../live-art';
import {ChoiceIcon,s,ticket,flow,opening} from '../Performances';
import * as Studio from '../../strategy/classic-studio.js';
import {C,num,short,usd,type P} from './ui';
import {SongOpener,VideoOpener,AlbumOpener} from './CreateOpeners';
import {CoverChoice} from './CoverPicker';

// Song, album and music video bookings for Classic, drawn like the campaign's tour booking (Performances.tsx).
// The city's studio and the Career tab both open these screens, so the flow is the same wherever you start.
const ST:any=Studio;

/** Header, progress bar and footer shared by the three bookings; the landing shows when no draft is open.
 * The steps are a render function: they read the draft, which is null on the landing, so they are only built once one is open. */
function Flow({title,steps,step,setStep,draft,cancel,back,ready,cta,onNext,landing,children,alert,note}:{title:string;steps:string[];step:number;setStep:(n:number)=>void;draft:any;cancel:()=>void;back:()=>void;ready:boolean;cta:string;onNext:()=>void;landing:ReactNode;children:()=>ReactNode;alert?:string|null;note?:string|null}){
 const last=steps.length-1;
 return <View style={s.root}>
  <View style={flow.header}><Pressable accessibilityRole="button" accessibilityLabel={draft?(step?'Previous step':'Cancel'):'Back'} onPress={()=>draft?(step?setStep(step-1):cancel()):back()} style={flow.tool}><Text style={flow.back}>‹</Text></Pressable><Text style={flow.headerTitle}>{draft?steps[step]:title}</Text>{draft?<Text style={flow.counter}>{step+1}/{steps.length}</Text>:null}</View>
  {!draft?landing:<>
   <View style={flow.track}><View style={[flow.fill,{width:`${(step+1)/steps.length*100}%`}]}/></View>
   {children()}
   {alert||note?<Text accessibilityRole={alert?'alert':undefined} style={{paddingHorizontal:16,paddingTop:8,color:alert?'#a43a57':'#7b5a1e',fontWeight:'700'}}>{alert||note}</Text>:null}
   <View style={s.footer}><Pressable accessibilityRole="button" accessibilityState={{disabled:!ready}} disabled={!ready} style={[flow.continue,!ready&&{opacity:.4}]} onPress={()=>{if(step<last)setStep(step+1);else onNext();}}><Text style={flow.continueText}>{step===last?cta:'Continue'}</Text><Text style={flow.continueText}>→</Text></Pressable></View>
  </>}
 </View>;
}
/** One project in a landing list. */
function Row({game,p,go,route}:{game:any;p:any;go:P['go'];route:string}){
 const wait=C.weeksLeft(game,p);
 return <Pressable accessibilityRole="button" accessibilityLabel={'Open '+p.name} onPress={()=>go({name:route,id:p.id})} style={ticket.event}><View style={ticket.eventRow}><MusicCover item={{id:p.id,name:p.name,kind:p.type==='Album'?'album':'track'}} size={54}/><View style={{flex:1,gap:4}}><Text style={ticket.eventName}>{p.name}</Text><Text style={s.muted}>{wait?`⏳ ${p.type==='Video Shoots'?'Shooting':'Recording'} · ready in ${wait} week${wait>1?'s':''}`:p.isReleased?'Released':'Ready to release'}{p.studio?` · ${p.studio.name}`:''}{p.location?` · shot in ${p.location}`:''}</Text></View><Text style={ticket.chevron}>›</Text></View></Pressable>;
}
function NameTicket({kicker,value,onChange,onSuggest,placeholder}:{kicker:string;value:string;onChange:(v:string)=>void;onSuggest?:()=>void;placeholder:string}){
 const ref=useRef<ComponentRef<typeof TextInput>>(null);
 return <View style={opening.ticketShadow}><LinearGradient colors={['#506bc5','#293760','#272746']} start={{x:0,y:0}} end={{x:1,y:1}} style={opening.nameTicket}><View style={opening.ticketShine}/><View style={{flex:1,gap:9}}><Text style={opening.kicker}>{kicker}</Text><View style={{flexDirection:'row',alignItems:'center',gap:6}}><TextInput ref={ref} selectTextOnFocus accessibilityLabel={kicker} placeholder={placeholder} placeholderTextColor="#c5d0f0" maxLength={60} value={value} onChangeText={onChange} style={[opening.nameInput,{flex:1}]}/>{onSuggest?<Pressable accessibilityRole="button" accessibilityLabel="Suggest a name" onPress={onSuggest} style={{width:36,height:40,alignItems:'center',justifyContent:'center'}}><Text style={{color:'#dce6ff',fontSize:21}}>🎲</Text></Pressable>:null}</View></View><View style={opening.stub}><Image source={liveArt.record} style={opening.stageArt}/><View style={opening.barcode}>{[2,1,3,1,2,3,1,2,1,3,2,1].map((w,i)=><View key={i} style={{width:w,height:17,backgroundColor:'#b9c9eb'}}/>)}</View></View></LinearGradient></View>;
}
/** A big radio card, as the campaign's ticket and merch choices. */
function Option({title,price,detail,selected,locked,art,onPress}:{title:string;price:string;detail:string;selected:boolean;locked?:string|null;art?:any;onPress:()=>void}){
 return <Pressable accessibilityRole="radio" accessibilityState={{checked:selected,disabled:!!locked}} accessibilityLabel={title} disabled={!!locked} onPress={onPress} style={[flow.option,selected&&flow.optionSelected,!!locked&&{opacity:.5}]}>{art?<Image source={art} style={flow.choiceArt}/>:null}<View style={{flex:1,gap:5}}><Text style={flow.optionTitle}>{title}</Text><Text style={flow.price}>{locked?`🔒 ${locked}`:price}</Text><Text style={s.muted}>{detail}</Text></View><ChoiceIcon name={selected?'checkmark-circle':'ellipse-outline'} size={22} color={selected?'#0756d8':'#b6c5d8'}/></Pressable>;
}
/** Pick someone from the roster for one job, or nobody. Big names say no until you're famous or hot. */
function HirePicker({game,slot,value,onChange,note,spare}:{game:any;slot:string;value:any;onChange:(id:any)=>void;note:string;spare:number}){
 const [search,setSearch]=useState('');
 // Someone you can't afford with what's left after the room and the other hires is greyed out here, not refused at Review.
 const list=ST.hireChoices(game,slot).map((x:any)=>!x.reason&&!x.contract&&x.fee>spare?{...x,reason:`${usd(x.fee)} fee · you have ${usd(Math.max(0,spare))} left`}:x).filter((x:any)=>x.name.toLowerCase().includes(search.toLowerCase()));
 return <FlatList keyboardShouldPersistTaps="handled" data={list} keyExtractor={(x:any)=>String(x.id)} contentContainerStyle={s.list} ListHeaderComponent={<View style={{gap:8}}><Text style={s.body}>{note}</Text><Text style={s.muted}>Optional · takes {ST.HIRE_ROYALTY[slot]||5}% royalty · {ST.HIRE_ENERGY} energy</Text><TextInput accessibilityLabel="Search people" value={search} onChangeText={setSearch} placeholder="Search" style={s.input}/><Pressable accessibilityRole="radio" accessibilityState={{checked:value==null}} onPress={()=>onChange(null)} style={[s.card,value==null&&s.selected]}><View style={s.row}><Text style={[s.title,{flex:1}]}>Myself</Text><ChoiceIcon name={value==null?'checkmark-circle':'ellipse-outline'} size={22} color="#0756d8"/></View></Pressable></View>} renderItem={({item:x}:any)=>{const on=value===x.id;return <Pressable accessibilityRole="radio" accessibilityLabel={x.name} accessibilityState={{checked:on,disabled:!!x.reason}} disabled={!!x.reason} onPress={()=>onChange(x.id)} style={[s.card,on&&s.selected,!!x.reason&&{opacity:.5}]}><View style={s.row}><View style={{flex:1,gap:3}}><Text style={s.title}>{x.name}</Text><Text style={s.muted}>{x.role}{x.genre?` · ${x.genre}`:''} · {short(x.fans)} fans{x.company?` · ${x.company}`:''}</Text><Text style={flow.price}>{x.reason||(x.contract?'Under contract · energy instead of a fee':`${usd(x.fee)} fee`)}</Text></View><ChoiceIcon name={on?'checkmark-circle':'ellipse-outline'} size={22} color="#0756d8"/></View></Pressable>;}}/>;
}
const stats=(rows:any[])=><View style={s.stats}>{rows.map(([icon,value,label])=><MusicStat key={label} icon={icon} value={value} label={label}/>)}</View>;
const hired=(people:any[])=>people.length?people.map((h:any)=><Text key={h.slot} style={s.body}>{h.slot[0].toUpperCase()+h.slot.slice(1)} · {h.name} · {usd(h.fee)}{h.royalty?` · ${h.royalty}% royalty`:''}</Text>):<Text style={s.muted}>You did it all yourself.</Text>;
/** Cash left for one slot once everything else in the plan is paid for. */
const spareFor=(game:any,f:any,part:number)=>game.player.money-((f?.cost||0)-part);
const feeOf=(f:any,slot:string)=>(f?.people||[]).find((h:any)=>h.slot===slot)?.fee||0;
/** The cover the player picked from their photos, if any, goes on the new release. */
const withCover=(p:any,cover?:string|null)=>{if(p&&cover)p.cover=cover;return p;};
const alertText=(f:any)=>f.error?<Text accessibilityRole="alert" style={{color:'#a43a57'}}>{f.error}</Text>:null;

// ---------- Create Song ----------
export function SongBooking({game,act,go,back}:P){
 const studio=ST.studioOf(game),steps=['Song','Room','Producer','Writer','Feature','Review'];
 const [draft,setDraft]=useState<any>(null),[step,setStep]=useState(0);
 const patch=(v:any)=>setDraft({...draft,...v}),f=draft?ST.songForecast(game,draft):null;
 const tracks=C.unreleasedOf(game,'Studio Recording');
 const ready=!draft?false:step===0?!!draft.name.trim()&&game.genre.unlocked.includes(draft.genre):step===1?!!ST.STUDIO_ROOMS[draft.room]&&!ST.roomLocked(game,draft.room)&&!f.error:step>1?!f.error:true;
 const lowEnergy=game.energy.current<C.ENERGY.createTrack;
 const slot=step>=2&&step<=4?['producer','writer','feature'][step-2]:null;
 return <Flow title="Studio" steps={steps} step={step} setStep={setStep} draft={draft} cancel={()=>setDraft(null)} back={back} ready={ready} cta={f?`Book session · ${usd(f.cost)} · ${f.energy} energy`:''} alert={draft&&step>0&&step<steps.length-1?f.error:null}
  onNext={()=>{const p=act(g=>withCover(ST.recordSong(g,draft),draft.cover),`Booked ${draft.name} at ${studio.name}.`);if(p){setDraft(null);go({name:'track',id:p.id});}}}
  landing={<ScrollView contentContainerStyle={s.list}><SongOpener kicker={`${studio.name} · ${studio.cityName}`.toUpperCase()} title="Cut a record." sub={studio.sound.length?`${studio.cityName} is known for ${studio.sound.join(' and ')}.`:'Book a room and make something.'} button="Book a session" disabled={lowEnergy} alert={lowEnergy?`A session takes ${C.ENERGY.createTrack} energy. Rest or wait for next week.`:null} onPress={()=>{setDraft({name:'',genre:game.genre.last,room:'demo',producerId:null,writerId:null,featureId:null});setStep(0);}}/>
   <Text style={s.title}>Unreleased songs · {tracks.length}</Text>{tracks.length?tracks.map((p:any)=><Row key={p.id} game={game} p={p} go={go} route="track"/>):<View style={ticket.empty}><Text style={s.title}>Nothing in the studio yet</Text><Text style={s.muted}>Book a room, hire a producer and cut your first song.</Text></View>}</ScrollView>}>{()=><>
  {step===2||step===3||step===4?<HirePicker game={game} slot={['producer','writer','feature'][step-2]} value={draft[['producerId','writerId','featureId'][step-2]]} onChange={id=>patch({[['producerId','writerId','featureId'][step-2]]:id})} spare={spareFor(game,f,feeOf(f,slot||''))} note={step===2?'A producer shapes the sound. Each producer or writer you hire lifts the critic and fan scores.':step===3?'A writer sharpens the hook and the lyrics.':'A featured artist brings their fans to the song, and takes a bigger cut.'}/>:
  <ScrollView key={step} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled">
   {step===0?<><NameTicket kicker="SONG TITLE" placeholder="Name your song" value={draft.name} onChange={name=>patch({name})} onSuggest={()=>{const n=act(g=>C.suggestSongName(g));if(typeof n==='string')patch({name:n});}}/>
    <CoverChoice value={draft.cover} onChange={cover=>patch({cover})} item={{id:'draft-song',name:draft.name,kind:'track'}}/>
    <Text style={s.title}>Genre</Text><View style={s.wrap}>{C.GENRES.map((g:string)=>{const open=game.genre.unlocked.includes(g),on=draft.genre===g;return <Pressable key={g} accessibilityRole="radio" accessibilityState={{checked:on,disabled:!open}} disabled={!open} onPress={()=>patch({genre:g})} style={[s.chip,on&&s.selected,!open&&{opacity:.5}]}><Text style={s.body}>{open?g:`🔒 ${g} ${game.genre.counts[g]||0}/3`}{studio.sound.includes(g)?' ★':''}</Text></Pressable>;})}</View>
    <Text style={s.muted}>★ {studio.name} is known for {studio.sound.length>1?`${studio.sound.slice(0,-1).join(', ')} and ${studio.sound[studio.sound.length-1]}`:studio.sound[0]||'everything'}: +{ST.CITY_SOUND_BONUS} to the score when you record it here. Unlock a genre by working with three artists from it.</Text></>:null}
   {step===1?<View style={{gap:12}}>{Object.entries(ST.STUDIO_ROOMS).map(([id,r]:any)=><Option key={id} title={r.name} price={`${usd(r.cost)} · ${r.weeks} week${r.weeks>1?'s':''} · +${r.bonus} score`} detail={r.blurb} selected={draft.room===id} locked={ST.roomLocked(game,id)||(r.cost>spareFor(game,f,f.room?.cost||0)?`${usd(r.cost)} · you have ${usd(Math.max(0,spareFor(game,f,f.room?.cost||0)))}`:null)} art={liveArt.record} onPress={()=>patch({room:id})}/>)}</View>:null}
   {step===5?<><Text style={s.heading}>{draft.name}</Text><Text style={s.muted}>{draft.genre} · {f.room?.name} at {studio.name}, {studio.cityName}</Text>{stats([['cash',usd(f.cost),'Cost'],['energy',f.energy,'Energy'],['music',`${f.score[0]}–${f.score[1]}`,'Expected score']])}<Text style={s.body}>Ready in {f.weeks} week{f.weeks>1?'s':''}. You keep {f.keep}% of what it earns.</Text>{f.local?<Text style={s.body}>★ +{f.local} for recording {draft.genre} in {studio.cityName}.</Text>:null}{hired(f.people)}<Text style={s.muted}>The score is a range: critics and fans decide on release day. Star quality raises it.</Text>{alertText(f)}</>:null}
  </ScrollView>}
 </>}</Flow>;
}

// ---------- Create Album ----------
export function AlbumBooking({game,act,go,back}:P){
 const steps=['Album','Songs','Lead single','Rollout','Review'];
 const [draft,setDraft]=useState<any>(null),[step,setStep]=useState(0);
 const patch=(v:any)=>setDraft({...draft,...v}),f=draft?ST.albumForecast(game,draft):null;
 const pool=[...game.packages.unreleased,...game.packages.released].filter((p:any)=>p.type==='Studio Recording'),albums=C.unreleasedOf(game,'Album');
 const T=ST.ALBUM_TRACKS;
 const ready=!draft?false:step===0?!!draft.name.trim():step===1?draft.trackIds.length>=T.min&&draft.trackIds.length<=T.max:step===2?true:step===3?!!ST.ALBUM_ROLLOUTS[draft.rollout]&&!f.error:!f.error;
 const toggle=(id:string)=>{const on=draft.trackIds.includes(id),ids=on?draft.trackIds.filter((x:string)=>x!==id):[...draft.trackIds,id];patch({trackIds:ids,leadId:ids.includes(draft.leadId)?draft.leadId:null});};
 const lowEnergy=game.energy.current<C.ENERGY.createAlbum;
 return <Flow title="Albums" steps={steps} step={step} setStep={setStep} draft={draft} cancel={()=>setDraft(null)} back={back} ready={ready} cta={`Create album · ${C.ENERGY.createAlbum} energy`} alert={draft&&step===3?f.error:null} note={draft&&step===3?f.warning:null}
  onNext={()=>{const a=act(g=>withCover(ST.makeAlbum(g,draft),draft.cover),`“${draft.name}” is set.`);if(a){setDraft(null);go({name:'album',id:a.id});}}}
  landing={<ScrollView contentContainerStyle={s.list}><AlbumOpener kicker="YOUR NEXT ERA" title="Make it a body of work." sub="Pick the songs, the single and how it drops." songs={pool} button="Plan an album" disabled={lowEnergy||pool.length<T.min} alert={pool.length<T.min?'Record at least two songs first.':lowEnergy?`An album takes ${C.ENERGY.createAlbum} energy.`:null} onPress={()=>{setDraft({name:'',trackIds:[],leadId:null,rollout:'standard'});setStep(0);}}/>
   <Text style={s.title}>Unreleased albums · {albums.length}</Text>{albums.length?albums.map((p:any)=><Row key={p.id} game={game} p={p} go={go} route="album"/>):<View style={ticket.empty}><Text style={s.title}>No album in the works</Text><Text style={s.muted}>Eight or more strong songs with one sound make the best albums.</Text></View>}</ScrollView>}>{()=><>
  <ScrollView key={step} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled">
   {step===0?<><NameTicket kicker="ALBUM TITLE" placeholder="Name your album" value={draft.name} onChange={name=>patch({name})}/><CoverChoice value={draft.cover} onChange={cover=>patch({cover})} item={{id:'draft-album',name:draft.name,kind:'album'}}/><Text style={s.muted}>Albums of {T.full} songs or more chart best. Shorter ones lose a point of score for each missing song.</Text></>:null}
   {step===1?<><Text style={s.muted}>{draft.trackIds.length}/{T.max} songs · at least {T.min}</Text>{pool.map((t:any)=>{const on=draft.trackIds.includes(t.id),crew=(t.collaborators||[]).some((c:any)=>c.role!=='Artiste'),wait=C.weeksLeft(game,t);return <Pressable key={t.id} accessibilityRole="checkbox" accessibilityState={{checked:on}} disabled={!on&&draft.trackIds.length>=T.max} onPress={()=>toggle(t.id)} style={[s.card,on&&s.selected]}><View style={s.row}><MusicCover item={{id:t.id,name:t.name,kind:'track'}} size={48}/><View style={{flex:1,gap:3,paddingHorizontal:8}}><Text style={s.title}>{t.name}</Text><Text style={s.muted}>{t.genre} · {t.isReleased?`Released · ${t.criticScore||'–'} Metacritic`:wait?`Recording · ${wait} wk`:'Unreleased'}{crew?'':' · demo, no crew'}</Text></View><ChoiceIcon name={on?'checkmark-circle':'ellipse-outline'} size={22} color="#0756d8"/></View></Pressable>;})}</>:null}
   {step===2?<><Text style={s.body}>Your lead single fronts the album. If it's already out when the album drops, the album sells more in its first week.</Text><Pressable accessibilityRole="radio" accessibilityState={{checked:!draft.leadId}} onPress={()=>patch({leadId:null})} style={[s.card,!draft.leadId&&s.selected]}><Text style={s.title}>No lead single</Text></Pressable>{f.tracks.map((t:any)=><Pressable key={t.id} accessibilityRole="radio" accessibilityState={{checked:draft.leadId===t.id}} onPress={()=>patch({leadId:t.id})} style={[s.card,draft.leadId===t.id&&s.selected]}><View style={s.row}><Text style={[s.title,{flex:1}]}>{t.name}</Text><Text style={s.muted}>{t.isReleased?'Out now':'Unreleased'}</Text></View></Pressable>)}</>:null}
   {step===3?<View style={{gap:12}}>{Object.entries(ST.ALBUM_ROLLOUTS).map(([id,r]:any)=><Option key={id} title={r.name} price={id==='singles'?(f.released?`${f.released} released`:'None out yet · release one before the album'):id==='surprise'?'All at once':'On release day'} detail={r.blurb} selected={draft.rollout===id} locked={ST.rolloutLockedFor(game,id,draft.trackIds)} onPress={()=>patch({rollout:id})}/>)}</View>:null}
   {step===4?<><Text style={s.heading}>{draft.name}</Text><Text style={s.muted}>{f.tracks.length} songs · {ST.ALBUM_ROLLOUTS[draft.rollout]?.name}{draft.leadId?` · lead single “${f.tracks.find((t:any)=>t.id===draft.leadId)?.name}”`:''}</Text>{stats([['energy',f.energy,'Energy'],['music',`${f.shape.bonus>=0?'+':''}${f.shape.bonus}`,'Album score'],['reach',`+${C.launchBoost(f.hype)}%`,'Release-week sales']])}
    <Text style={s.body}>{f.shape.genreBonus?`+${f.shape.genreBonus} one sound (${f.shape.mainGenre})`:`No main sound yet (three-quarters in one genre adds +5)`}</Text>
    <Text style={s.body}>{f.shape.producerBonus?`+${f.shape.producerBonus} one producer across the album`:'No shared producer (half the songs with one producer adds +3)'}</Text>
    {f.shape.fillerPenalty?<Text style={s.body}>{f.shape.fillerPenalty} for {f.shape.filler} demo songs with no producer or writer</Text>:null}
    {f.shape.shortPenalty?<Text style={s.body}>{f.shape.shortPenalty} for being under {T.full} songs</Text>:null}
    {f.knownScore!=null?<Text style={s.muted}>Songs already out average {f.knownScore} with critics.</Text>:null}
    <Text style={s.muted}>The album score adds to the critics' and fans' reviews when it comes out. Release it from the album page when every song is finished.</Text>{f.warning?<Text style={[s.body,{color:'#7b5a1e'}]}>{f.warning}</Text>:null}{alertText(f)}</>:null}
  </ScrollView>
 </>}</Flow>;
}

// ---------- Create Music Video ----------
export function VideoBooking({game,act,go,back}:P){
 const steps=['Song','Concept','Budget','Director','Co-star','Review'],studio=ST.studioOf(game);
 const [draft,setDraft]=useState<any>(null),[step,setStep]=useState(0);
 const patch=(v:any)=>setDraft({...draft,...v}),f=draft?ST.videoForecast(game,draft):null;
 const tracks=C.videoCandidates(game),videos=C.unreleasedOf(game,'Video Shoots');
 const ready=!draft?false:step===0?!!draft.trackId&&!C.weeksLeft(game,C.findPackage(game,draft.trackId)):step===1?!!ST.VIDEO_CONCEPTS[draft.concept]:step===2?!!ST.VIDEO_BUDGETS[draft.budget]&&!ST.budgetLocked(game,draft.budget)&&!f.error:step>2?!f.error:true;
 const track=draft?C.findPackage(game,draft.trackId):null;
 const lowEnergy=game.energy.current<C.ENERGY.createVideo;
 return <Flow title="Music videos" steps={steps} step={step} setStep={setStep} draft={draft} cancel={()=>setDraft(null)} back={back} ready={ready} cta={f?`Shoot · ${usd(f.cost)} · ${f.energy} energy`:''} alert={draft&&step>=2&&step<steps.length-1?f.error:null}
  onNext={()=>{const v=act(g=>withCover(ST.shootVideo(g,draft),draft.cover),'Video booked.');if(v){setDraft(null);go({name:'video',id:v.id});}}}
  landing={<ScrollView contentContainerStyle={s.list}><VideoOpener kicker={`ON LOCATION · ${studio.cityName.toUpperCase()}`} title="Roll camera." sub="A video lifts the song's streams and puts you on YouTube." button="Plan a video" disabled={lowEnergy||!tracks.length} alert={!tracks.length?'Record a song first.':lowEnergy?`A shoot takes ${C.ENERGY.createVideo} energy.`:null} onPress={()=>{setDraft({trackId:null,concept:'performance',budget:'standard',directorId:null,costarId:null});setStep(0);}}/>
   <Text style={s.title}>Unreleased videos · {videos.length}</Text>{videos.length?videos.map((p:any)=><Row key={p.id} game={game} p={p} go={go} route="video"/>):<View style={ticket.empty}><Text style={s.title}>No videos in the can</Text><Text style={s.muted}>Pick a song, a concept and a budget.</Text></View>}</ScrollView>}>{()=><>
  {step===3||step===4?<HirePicker game={game} slot={step===3?'director':'costar'} value={draft[step===3?'directorId':'costarId']} onChange={id=>patch({[step===3?'directorId':'costarId']:id})} spare={spareFor(game,f,feeOf(f,step===3?'director':'costar'))} note={step===3?`A director makes the video ${Math.round((ST.DIRECTOR_BOOST-1)*100)}% stronger.`:'A co-star brings their own followers to the video.'}/>:
  <ScrollView key={step} contentContainerStyle={s.list}>
   {step===0?<>{tracks.map((t:any)=>{const on=draft.trackId===t.id,wait=C.weeksLeft(game,t);return <Pressable key={t.id} accessibilityRole="radio" accessibilityState={{checked:on,disabled:!!wait}} disabled={!!wait} onPress={()=>patch({trackId:t.id})} style={[s.card,on&&s.selected,!!wait&&{opacity:.5}]}><View style={s.row}><MusicCover item={{id:t.id,name:t.name,kind:'track'}} size={48}/><View style={{flex:1,gap:3,paddingHorizontal:8}}><Text style={s.title}>{t.name}</Text><Text style={s.muted}>{t.genre} · {wait?`Still recording · ${wait} wk`:t.isReleased?'Released':'Unreleased'}</Text></View><ChoiceIcon name={on?'checkmark-circle':'ellipse-outline'} size={22} color="#0756d8"/></View></Pressable>;})}</>:null}
   {step===1?<View style={{gap:12}}>{Object.entries(ST.VIDEO_CONCEPTS).map(([id,c]:any)=>{const fits=track&&c.fits.includes(track.genre);return <Option key={id} title={c.name} price={fits?`Suits ${track.genre} · +${Math.round((ST.CONCEPT_FIT-1)*100)}%`:`Best for ${c.fits.join(', ')}`} detail={c.blurb+(c.viral?' More likely to go viral.':'')} selected={draft.concept===id} onPress={()=>patch({concept:id})}/>;})}</View>:null}
   {step===2?<View style={{gap:12}}>{Object.entries(ST.VIDEO_BUDGETS).map(([id,b]:any)=><Option key={id} title={b.name} price={`${usd(b.cost)} · ${b.weeks?`${b.weeks} week${b.weeks>1?'s':''}`:'ready now'}`} detail={b.blurb} selected={draft.budget===id} locked={ST.budgetLocked(game,id)||(b.cost>spareFor(game,f,f.budget?.cost||0)?`${usd(b.cost)} · you have ${usd(Math.max(0,spareFor(game,f,f.budget?.cost||0)))}`:null)} onPress={()=>patch({budget:id})}/>)}</View>:null}
   {step===5?<><CoverChoice value={draft.cover} onChange={cover=>patch({cover})} shape="wide" label="THUMBNAIL" hint="Pick a thumbnail from your photos, or keep the song's cover." item={{id:track?.id||'draft-video',name:track?.name||'',kind:'track'}}/><Text style={s.heading}>{track?.name} (Official Video)</Text><Text style={s.muted}>{ST.VIDEO_CONCEPTS[draft.concept]?.name} · {ST.VIDEO_BUDGETS[draft.budget]?.name} · shot in {f.location}</Text>{stats([['cash',usd(f.cost),'Cost'],['energy',f.energy,'Energy'],['artist',`×${f.quality}`,'Video strength']])}<Text style={s.body}>{f.weeks?`Ready in ${f.weeks} week${f.weeks>1?'s':''}.`:'Ready to premiere right away.'} Viral chance about {Math.round(f.viral*100)}% at Steady Momentum, higher when you're hot.</Text>{f.fits?<Text style={s.body}>+{Math.round((ST.CONCEPT_FIT-1)*100)}% because the concept suits {track?.genre}.</Text>:null}{hired(f.people)}<Text style={s.muted}>Views earn YouTube money and push the song's streams. A viral video pulls in far more views.</Text>{alertText(f)}</>:null}
  </ScrollView>}
 </>}</Flow>;
}
