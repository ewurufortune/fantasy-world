import {useEffect,useMemo,useState} from 'react';
import {Modal,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {useHoldMoments} from '../moment-gate';
import * as SP from '../../../strategy/classic-spotlight.js';
import {BackArrow,Card,Empty,Section,s,short} from '../ui';
import RadioMap from './RadioMap';
import TicketQueue from './TicketQueue';
import ReleaseDayCounter from './ReleaseDayCounter';
import ListenerMap from './ListenerMap';
import FestivalPoster from './FestivalPoster';
import Wrapped from './Wrapped';
import {MetacriticReveal,PitchforkReveal} from './ScoreReveal';
import * as Reviews from '../../../strategy/classic-review-reveals.js';

const S:any=SP;
export type SpotlightView={kind:'radio'|'tickets'|'releaseDay'|'listeners'|'poster'|'wrapped'|'metacritic'|'pitchfork';id?:string;venue?:number};
const R:any=Reviews;

/** Builds a spotlight screen's data from the save; null when there is nothing to show yet. */
export function spotlightData(game:any,v:SpotlightView){
 switch(v.kind){
  case 'radio':return S.radioRun(game,v.id);
  case 'tickets':return S.ticketDrop(game,v.id,v.venue);
  case 'releaseDay':return S.releaseDay(game,v.id);
  case 'listeners':{const m=S.listenerMap(game);return m.weeks.length?m:null;}
  case 'poster':return S.festivalPoster(game,v.id);
  case 'wrapped':{const w=S.wrapped(game);return w.totalStreams>0?w:null;}
  case 'metacritic':return R.metacriticReveal(game,v.id);
  case 'pitchfork':return R.pitchforkReveal(game,v.id);
 }
}

export function SpotlightScreen({game,view,onClose}:{game:any;view:SpotlightView;onClose:()=>void}){
 const data=useMemo(()=>spotlightData(game,view),[game,view]);
 // Nothing to show (the song or date is gone): close straight away so the screen never sits empty.
 useEffect(()=>{if(!data)onClose();},[data]);
 if(!data)return null;
 switch(view.kind){
  case 'radio':return <RadioMap run={data} onClose={onClose}/>;
  case 'tickets':return <TicketQueue drop={data} onClose={onClose}/>;
  case 'releaseDay':return <ReleaseDayCounter day={data} onClose={onClose}/>;
  case 'listeners':return <ListenerMap map={data} artist={game.player.name} onClose={onClose}/>;
  case 'poster':return <FestivalPoster poster={data} onClose={onClose}/>;
  case 'wrapped':return <Wrapped data={data} onClose={onClose}/>;
  case 'metacritic':return <MetacriticReveal data={data} onClose={onClose}/>;
  case 'pitchfork':return <PitchforkReveal data={data} onClose={onClose}/>;
 }
}

/** Full-screen presentation for any spotlight view. */
export function SpotlightModal({game,view,onClose}:{game:any;view:SpotlightView|null;onClose:()=>void}){
 useHoldMoments(!!view);
 return <Modal visible={!!view} animationType="fade" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={onClose}>
  {view?<SpotlightScreen key={`${view.kind}-${view.id??''}-${view.venue??''}`} game={game} view={view} onClose={onClose}/>:null}
 </Modal>;
}

const songsOf=(game:any)=>game.packages.released.filter((p:any)=>p.type==='Studio Recording').sort((a:any,b:any)=>(b.releaseWeek??0)-(a.releaseWeek??0));
const toursOf=(game:any)=>[...game.packages.released,...game.packages.unreleased].filter((p:any)=>p.type==='Promotional Tours'&&p.venues?.length);

// The Career tab's Spotlight workspace: every visual, with a pick of song or tour date.
export function SpotlightHub({game,back}:{game:any;back?:()=>void}){
 const [view,setView]=useState<SpotlightView|null>(null),[open,setOpen]=useState<string|null>(null);
 const songs=songsOf(game),tours=toursOf(game);
 const wrapped=S.wrappedYear(game),toggle=(id:string)=>setOpen(open===id?null:id);
 const songList=(kind:'radio'|'releaseDay')=>songs.length?<View style={st.picks}>{songs.slice(0,12).map((p:any)=><Card key={p.id} title={p.name} detail={`${short(p.totalSales)} streams · ${p.weeksOut} week${p.weeksOut===1?'':'s'} out`} left={<Cover item={{id:p.id,name:p.name,kind:'track'}} size={36}/>} onPress={()=>setView({kind,id:p.id})}/>)}</View>:<Empty text="Release a song first."/>;
 return <ScrollView contentContainerStyle={s.list}>
  <View style={{flexDirection:'row',alignItems:'center',gap:4}}><BackArrow onPress={back}/><Text style={[s.caption,{flex:1}]}>The biggest moments of your career, on the big screen.</Text></View>
  <Section title="Music">
   <Card title="📻 Radio takeover" detail="Stations light up across the map as they add your song" onPress={()=>toggle('radio')}/>
   {open==='radio'?songList('radio'):null}
   <Card title="⚡ Release day" detail="Watch your day-one streams roll in, hour by hour" onPress={()=>toggle('releaseDay')}/>
   {open==='releaseDay'?songList('releaseDay'):null}
   <Card title="🌍 Where people listen" detail="Your listeners city by city, spreading week by week" disabled={!songs.length} onPress={()=>setView({kind:'listeners'})}/>
  </Section>
  <Section title="Live">
   <Card title="🎟️ Ticket drop" detail="Join the queue on sale day and watch the seats go" onPress={()=>toggle('tickets')}/>
   {open==='tickets'?tours.length?<View style={st.picks}>{tours.flatMap((t:any)=>t.venues.slice(0,8).map((v:any,i:number)=><Card key={t.id+i} title={v.name} detail={`${t.name} · ${v.hasHappened?`${Math.round(v.attendance/v.capacity*100)}% sold`:'upcoming'} · ${short(v.capacity)} seats`} onPress={()=>setView({kind:'tickets',id:t.id,venue:i})}/>))}</View>:<Empty text="Plan a tour first."/>:null}
   <Card title="🎪 Festival poster" detail="See where your name would sit on a lineup today" onPress={()=>setView({kind:'poster'})}/>
  </Section>
  <Section title="Your year">
   <Card title={`🎁 ${wrapped} Wrapped`} detail={S.wrappedReady(game)?'Your year-end recap is ready':'Your year so far'} disabled={!songs.length} onPress={()=>setView({kind:'wrapped'})}/>
  </Section>
  <SpotlightModal game={game} view={view} onClose={()=>setView(null)}/>
 </ScrollView>;
}

/** The spotlight moments this week earned, in the order they play: release days, review reveals (Pitchfork, then the
 * Metascore), radio, a sell-out, then the year or the map. */
export function spotlightMoments(game:any,report:any){
 const out:{key:string;view:SpotlightView}[]=[];
 const fresh=game.packages.released.filter((p:any)=>(p.type==='Studio Recording'||p.type==='Album')&&p.weeksOut===1);
 for(const p of fresh.slice(0,2))out.push({key:`release-${p.id}`,view:{kind:'releaseDay',id:p.id}});
 // Reviews land a week or two after release (strategy/classic-review-dates.js); each plays the week it lands, once.
 for(const r of R.dueReviewReveals(game))out.push({key:r.key,view:{kind:r.site,id:r.id}});
 const climbing=game.packages.released.filter((p:any)=>p.type==='Studio Recording'&&p.weeksOut>=2&&p.weeksOut<=10).sort((a:any,b:any)=>(b.weeklySales.at(-1)||0)-(a.weeklySales.at(-1)||0))[0];
 if(climbing){const run=S.radioRun(game,climbing.id),w=run?.weeks.at(-1);if(w&&w.adds.length)out.push({key:`radio-${climbing.id}-${game.week}`,view:{kind:'radio',id:climbing.id}});}
 for(const show of (report?.shows||[]).filter((x:any)=>x.crowd>=x.capacity*.985).slice(0,1)){
  const tour=toursOf(game).find((t:any)=>t.name===show.tour),i=tour?tour.venues.findIndex((v:any)=>v.name===show.venue&&v.hasHappened):-1;
  if(tour&&i>=0)out.push({key:`tickets-${tour.id}-${i}`,view:{kind:'tickets',id:tour.id,venue:i}});
 }
 if(S.wrappedReady(game)&&songsOf(game).length)out.push({key:`wrapped-${S.wrappedYear(game)}`,view:{kind:'wrapped'}});
 else if(game.week%4===0&&songsOf(game).length)out.push({key:`listeners-${game.week}`,view:{kind:'listeners'}});
 return out;
}

/** Picks this week's spotlight moments for the full-screen run after Next Week and marks them seen in the save,
 * so each one plays once (Wrapped once a year, not every week of December). Only moments with something to show are kept. */
export function queueSpotlight(s:any,report:any):SpotlightView[]{
 let moments:{key:string;view:SpotlightView}[]=[];
 try{moments=spotlightMoments(s,report);}catch{return [];}
 return S.takeUnseen(s,moments,(v:SpotlightView)=>spotlightData(s,v));
}

const st=StyleSheet.create({
 picks:{gap:6,paddingLeft:12},
});
