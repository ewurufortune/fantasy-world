import {useMemo,useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import {GameButton} from '../GameUI';
import {tapHaptic} from '../haptics';
import * as Star from '../../strategy/classic-star.js';
import * as Calendar from '../../strategy/classic-calendar.js';
import * as Talent from '../../strategy/classic-talent.js';
import {weekLabel} from '../../strategy/classic-dates.js';
import {Avatar} from './ep1/kit';
import {type P} from './ui';
import {F,V} from './vice/theme';

// Opportunities as a calendar on parchment: week rows by day, so the next few weeks read at a glance. Each promise or
// summons is the face (or wax seal) of whoever it's with on its night; tap it for the details and what you can do about it.
const ST:any=Star,CAL:any=Calendar;
const DAY_LETTERS=['M','T','W','T','F','S','S'];
const DAY_NAMES=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const C={ink:V.moon,soft:V.chrome,booked:V.cyan,pending:V.amber,clash:V.pink,live:'#3A6B35',line:'#DCCDAA',now:'#E6DABF',card:V.plush};

type Item={o:any;week:number;day:number|null;pending:boolean};
const whoOf=(o:any)=>o.caller||o.who||null;
const nameOf=(o:any)=>whoOf(o)?.name||o.placeName||'?';
/** Who it's with and where, in one short line. */
const withWhere=(o:any)=>[whoOf(o)?.name,whereOf(o)].filter(Boolean).join(' · ');
const ringOf=(it:Item)=>it.o.clashed?C.clash:it.pending?C.pending:C.booked;
// Every offer is in one city: the row names it, so you know where you have to be (and when you have to fly).
const whereOf=(o:any)=>o.cityName?`${o.placeName}, ${o.cityName}`:o.placeName;
const relWeek=(gap:number)=>gap<=0?'This week':`In ${gap} week${gap>1?'s':''}`;

function Face({it,size}:{it:Item;size:number}){
 const o=it.o,ring=ringOf(it);
 return <View style={{width:size+4,height:size+4,borderRadius:(size+4)/2,borderWidth:2,borderColor:ring,borderStyle:it.pending?'dashed':'solid',alignItems:'center',justifyContent:'center',opacity:o.clashed?.45:1,backgroundColor:C.card}}>
  <Avatar name={nameOf(o)} celebId={whoOf(o)?.id} size={size} fallback={<View style={{width:size,height:size,borderRadius:size/2,backgroundColor:'#8a2b1d',alignItems:'center',justifyContent:'center'}}><Text style={{fontFamily:F.display,fontSize:size*.4,color:'#F6E7C1'}}>{nameOf(o).replace(/^The /,'')[0]}</Text></View>}/>
 </View>;
}

export function OpportunityCalendar({game,act,setToast,onClose,onGo}:{game:any;act:P['act'];setToast:(t:string)=>void;onClose:()=>void;onGo:(o:any)=>void}){
 const now=game.week;
 const {items,weeks}=useMemo(()=>{
  const list:Item[]=[];
  for(const w of ST.schedule(game))for(const o of w.offers)list.push({o,week:w.week,day:o.dated?o.day:null,pending:false});
  for(const o of ST.awaitingAnswer(game))list.push({o,week:o.dated?Math.max(now,o.on):now,day:o.dated?o.day:null,pending:true});
  const last=Math.max(now+3,...list.map(x=>x.week));
  return {items:list,weeks:Array.from({length:last-now+1},(_,i)=>now+i)};
 },[game,now]);
 const [pick,setPick]=useState<{week:number;day:number|null}>({week:now,day:null});
 const [open,setOpen]=useState<Item|null>(null);
 const booked=items.filter(x=>!x.pending).length,waiting=items.filter(x=>x.pending).length;
 const live=(w:number)=>CAL.tourNights(game,w) as {day:number;tour:string;venue:string}[];
 // The Golden Mic's next show: any night of its week, at its venue. Missing it gives your place away.
 const tv=(Talent as any).talentDate(game) as null|{week:number;live:boolean;title:string;venue:string;place:string;city:string;cityName:string;away:boolean;line:string};

 function tapCell(week:number,day:number|null,here:Item[]){
  tapHaptic();
  if(here.length===1){setOpen(here[0]);return;}
  setPick({week,day});
 }
 const agenda=items.filter(x=>x.week===pick.week).sort((a,b)=>Number(pick.day!=null&&b.day===pick.day)-Number(pick.day!=null&&a.day===pick.day)||(a.day??-1)-(b.day??-1));
 const pickLive=live(pick.week);

 if(open)return <Detail it={open} game={game} onBack={()=>setOpen(null)}
  onYes={()=>{const r=act(g=>ST.book(g,open.o.key));if(r){setToast(`Promised: ${open.o.title}.`);setOpen(null);}}}
  onPass={()=>{const r=act(g=>ST.pass(g,open.o.key));if(r){setToast(r.text||'Passed.');setOpen(null);}}}
  onGo={()=>onGo(open.o)}/>;

 return <View style={k.sheet}>
  <View style={k.head}>
   <Text style={k.title}>Opportunities</Text>
   <GameButton compact label="Close" onPress={onClose}/>
  </View>
  <View style={k.tallies}>
   <View style={[k.tally,{borderColor:C.booked}]}><Text style={[k.tallyNum,{color:C.booked}]}>{booked}</Text><Text style={k.tallyLabel}>Promised</Text></View>
   <View style={[k.tally,{borderColor:C.pending,borderStyle:'dashed'}]}><Text style={[k.tallyNum,{color:C.pending}]}>{waiting}</Text><Text style={k.tallyLabel}>Need an answer</Text></View>
  </View>
  <ScrollView contentContainerStyle={{gap:12,paddingBottom:6}} showsVerticalScrollIndicator={false}>
   <View style={k.grid}>
    <View style={k.row}>
     <View style={k.weekCol}/>
     {DAY_LETTERS.map((d,i)=><Text key={i} style={k.dayHead}>{d}</Text>)}
    </View>
    {weeks.map(w=>{
     const nights=live(w),anyDay=items.filter(x=>x.week===w&&x.day==null),isPick=pick.week===w;
     return <View key={w} style={[k.row,w===now&&k.nowRow]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${relWeek(w-now)}, any day`} onPress={()=>tapCell(w,null,anyDay)} style={[k.weekCol,isPick&&pick.day==null&&k.picked]}>
       <Text style={[k.weekName,w===now&&{color:C.booked}]} numberOfLines={1}>{relWeek(w-now)}</Text>
       <Text style={k.weekSub} numberOfLines={1}>{weekLabel(game,w,{short:true})}</Text>
       {tv?.week===w?<Text style={k.tvTag}>⚔ GREAT EVENT</Text>:null}
       {anyDay.length?<View style={k.faces}>{anyDay.slice(0,2).map((it,i)=><View key={it.o.key} style={i?{marginLeft:-8}:null}><Face it={it} size={18}/></View>)}{anyDay.length>2?<Text style={k.more}>+{anyDay.length-2}</Text>:null}</View>:null}
      </Pressable>
      {DAY_LETTERS.map((_,d)=>{
       const here=items.filter(x=>x.week===w&&x.day===d),show=nights.find(n=>n.day===d);
       return <Pressable key={d} accessibilityRole="button" accessibilityLabel={`${DAY_NAMES[d]}, ${relWeek(w-now)}: ${here.length?here.map(x=>x.o.title).join(', '):show?`on the bill at ${show.venue}`:'free'}`}
        onPress={()=>tapCell(w,d,here)} style={[k.cell,show&&k.liveCell,isPick&&pick.day===d&&k.picked]}>
        {here.length?<View style={k.stack}>{here.slice(0,2).map((it,i)=><View key={it.o.key} style={i?{marginTop:-10}:null}><Face it={it} size={22}/></View>)}</View>:null}
        {here.length>2?<Text style={k.more}>+{here.length-2}</Text>:null}
        {show?<Text style={k.liveTag}>⚑</Text>:null}
       </Pressable>;
      })}
     </View>;
    })}
    <View style={k.legend}>
     <View style={k.key}><View style={[k.dot,{borderColor:C.booked}]}/><Text style={k.keyText}>Promised</Text></View>
     <View style={k.key}><View style={[k.dot,{borderColor:C.pending,borderStyle:'dashed'}]}/><Text style={k.keyText}>Needs an answer</Text></View>
     <View style={k.key}><View style={[k.dot,{borderColor:C.live,backgroundColor:'#DDE8D0'}]}/><Text style={k.keyText}>On the bill</Text></View>
    </View>
   </View>

   <Text style={k.section}>{pick.day!=null?`${DAY_NAMES[pick.day]} · `:''}{relWeek(pick.week-now)}</Text>
   {pickLive.filter(n=>pick.day==null||n.day===pick.day).map(n=><View key={`${n.day}-${n.venue}`} style={[k.agendaRow,{borderColor:'#B9CBA6',backgroundColor:'#EEF2E4'}]}>
    <View style={[k.liveBadge]}><Text style={k.liveBadgeText}>⚑</Text></View>
    <View style={{flex:1}}><Text style={k.rowTitle} numberOfLines={1}>{n.tour}</Text><Text style={k.rowSub} numberOfLines={1}>{n.venue}</Text></View>
    <Text style={k.dayTag}>{CAL.SHORT_DAYS[n.day]}</Text>
   </View>)}
   {tv&&tv.week===pick.week?<Pressable accessibilityRole="button" accessibilityLabel={`${tv.title}, ${tv.venue}`} onPress={()=>{tapHaptic();if(tv.live)onGo({place:tv.place,city:tv.city,away:tv.away});else setToast(`${tv.title} is ${relWeek(tv.week-now).toLowerCase()}, at ${tv.venue}${tv.away?` in ${tv.cityName}`:''}. Be there that week.`);}} style={({pressed})=>[k.agendaRow,{borderColor:'#C9A24A',borderWidth:2,backgroundColor:'#FBF1D6'},{transform:[{scale:pressed?.98:1}]}]}>
    <View style={k.tvBadge}><Text style={{fontSize:20}}>⚔</Text></View>
    <View style={{flex:1,gap:1}}>
     <Text style={k.rowTitle} numberOfLines={2}>{tv.title}</Text>
     <Text style={k.rowSub} numberOfLines={2}>{tv.venue}{tv.away?`, ${tv.cityName}`:''} · {tv.live?'be there before Next Week':'that week'}</Text>
    </View>
    <View style={{alignItems:'flex-end',gap:4}}>
     <Text style={k.dayTag}>Any day</Text>
     {tv.live?<Text style={[k.state,{color:C.clash}]}>{tv.away?`Ride`:`Go`}</Text>:null}
    </View>
   </Pressable>:null}
   {agenda.map(it=><Pressable key={it.o.key} accessibilityRole="button" onPress={()=>{tapHaptic();setOpen(it);}} style={({pressed})=>[k.agendaRow,it.o.jackpot&&{borderColor:'#C9A24A',borderWidth:2},pick.day!=null&&it.day!==pick.day&&{opacity:.55},{transform:[{scale:pressed?.98:1}]}]}>
    <Face it={it} size={40}/>
    <View style={{flex:1,gap:1}}>
     <Text style={k.rowTitle} numberOfLines={2}>{it.o.title}</Text>
     <Text style={k.rowSub} numberOfLines={1}>{withWhere(it.o)}</Text>
    </View>
    <View style={{alignItems:'flex-end',gap:4}}>
     <Text style={k.dayTag}>{it.day!=null?CAL.SHORT_DAYS[it.day]:'Any day'}</Text>
     {it.o.clashed?<Text style={[k.state,{color:C.clash}]}>Missed</Text>:it.pending?<Text style={[k.state,{color:C.pending}]}>Answer</Text>:null}
    </View>
   </Pressable>)}
   {!agenda.length&&!pickLive.length&&tv?.week!==pick.week?<Text style={k.empty}>{items.length?'Nothing on. Tap a face in the calendar to see it.':'Nothing lined up yet. Do deeds across the Realms, and letters and messengers come for you when you press Next Week.'}</Text>:null}
  </ScrollView>
 </View>;
}

function Detail({it,game,onBack,onYes,onPass,onGo}:{it:Item;game:any;onBack:()=>void;onYes:()=>void;onPass:()=>void;onGo:()=>void}){
 const o=it.o;
 const day=it.day!=null?DAY_NAMES[it.day]:'Any day';
 const canGo=!it.pending&&!o.upcoming&&!o.clashed;
 return <View style={k.sheet}>
  <View style={k.head}>
   <GameButton compact label="Back" onPress={onBack}/>
  </View>
  <ScrollView style={{flexShrink:1}} contentContainerStyle={{gap:14,paddingBottom:6}} showsVerticalScrollIndicator={false}>
   <View style={{flexDirection:'row',gap:12,alignItems:'center'}}>
    <Face it={it} size={64}/>
    <View style={{flex:1,gap:2}}>
     <Text style={k.detailTitle}>{o.title}</Text>
     <Text style={k.rowSub}>{o.from}</Text>
    </View>
   </View>
   <View style={k.facts}>
    <View style={k.fact}><Text style={k.factLabel}>When</Text><Text style={k.factBig}>{o.soon}</Text><Text style={k.factSmall}>{day}</Text></View>
    <View style={k.fact}><Text style={k.factLabel}>Where</Text><Text style={k.factBig} numberOfLines={2}>{o.placeName}</Text>{o.cityName?<Text style={k.factSmall}>{o.away?`${o.cityName} · ride there to take it`:o.cityName}</Text>:null}</View>
   </View>
   {o.blurb?<Text style={k.blurb}>{o.blurb}</Text>:null}
   {o.clashed?<Text style={[k.note,{color:C.clash,backgroundColor:'#F3DCD3'}]}>You were at {o.clashed} that night.</Text>:null}
   {it.pending?<Text style={k.factSmall}>{o.weeksLeft>1?'Answer by the end of next week.':'Answer this week, or it runs out.'}</Text>:null}
  </ScrollView>
  {/* The answer buttons sit under the scroll, anchored to the sheet's foot, so a long letter never hides them. */}
  {(it.pending||canGo)?<View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>
   {it.pending&&!o.clashed?<GameButton selected label="Yes, I'm in" onPress={onYes}/>:null}
   {it.pending?<GameButton label="No thanks" onPress={onPass}/>:null}
   {canGo?<GameButton selected label={o.away?`Ride to ${o.cityName}`:`Go to ${o.placeName}`} onPress={onGo}/>:null}
  </View>:null}
 </View>;
}

const k=StyleSheet.create({
 sheet:{margin:10,padding:14,gap:12,borderRadius:14,backgroundColor:V.paper,borderWidth:2,borderColor:'#C9A24A',maxHeight:'88%'},
 head:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 title:{fontSize:22,fontFamily:F.display,color:C.ink},
 tallies:{flexDirection:'row',gap:8},
 tally:{flex:1,flexDirection:'row',alignItems:'baseline',gap:6,paddingHorizontal:12,paddingVertical:8,borderRadius:14,borderWidth:1.5,backgroundColor:C.card},
 tallyNum:{fontSize:24,fontFamily:F.caps},tallyLabel:{fontSize:12,fontFamily:F.semi,color:C.soft},
 grid:{gap:4},
 row:{flexDirection:'row',gap:3,alignItems:'stretch',borderRadius:12,padding:2},
 nowRow:{backgroundColor:C.now},
 weekCol:{width:74,paddingHorizontal:4,paddingVertical:3,justifyContent:'center',borderRadius:10,borderWidth:1.5,borderColor:'transparent'},
 weekName:{fontSize:11,fontFamily:F.caps,color:C.ink},weekSub:{fontSize:9,fontFamily:F.semi,color:C.soft},
 faces:{flexDirection:'row',alignItems:'center',marginTop:3},
 dayHead:{flex:1,textAlign:'center',fontSize:11,fontFamily:F.caps,color:C.soft},
 cell:{flex:1,minHeight:54,borderRadius:10,backgroundColor:C.card,borderWidth:1.5,borderColor:C.line,alignItems:'center',justifyContent:'center',paddingVertical:3},
 liveCell:{backgroundColor:'#DDE8D0',borderColor:'#B9CBA6'},
 picked:{borderColor:C.ink},
 stack:{alignItems:'center'},
 more:{fontSize:9,fontFamily:F.caps,color:C.soft,marginLeft:2},
 tvTag:{fontSize:8,fontFamily:F.caps,color:V.amberDeep,letterSpacing:.4,marginTop:2},
 tvBadge:{width:44,height:44,borderRadius:22,backgroundColor:'#E9C46A',alignItems:'center',justifyContent:'center'},
 liveTag:{fontSize:8,fontFamily:F.caps,color:C.live,letterSpacing:.5,marginTop:1},
 legend:{flexDirection:'row',flexWrap:'wrap',gap:12,marginTop:4,paddingHorizontal:2},
 key:{flexDirection:'row',alignItems:'center',gap:5},dot:{width:12,height:12,borderRadius:6,borderWidth:2},keyText:{fontSize:11,fontFamily:F.semi,color:C.soft},
 section:{fontSize:15,fontFamily:F.caps,color:C.ink},
 agendaRow:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderRadius:16,backgroundColor:C.card,borderWidth:1,borderColor:C.line},
 rowTitle:{fontSize:15,fontFamily:F.caps,color:C.ink,lineHeight:19},rowSub:{fontSize:12,color:C.soft,fontFamily:F.semi},
 dayTag:{fontSize:11,fontFamily:F.caps,color:C.ink,backgroundColor:'#E6DABF',paddingHorizontal:7,paddingVertical:3,borderRadius:8,overflow:'hidden'},
 state:{fontSize:10,fontFamily:F.caps,letterSpacing:.3},
 liveBadge:{width:44,height:44,borderRadius:22,backgroundColor:C.live,alignItems:'center',justifyContent:'center'},liveBadgeText:{color:'#fff',fontSize:11,fontFamily:F.caps,letterSpacing:.5},
 empty:{fontSize:13,fontFamily:F.body,color:C.soft,lineHeight:19},
 detailTitle:{fontSize:19,fontFamily:F.display,color:C.ink,lineHeight:25},
 facts:{flexDirection:'row',gap:8},
 fact:{flex:1,padding:10,borderRadius:14,backgroundColor:C.card,borderWidth:1,borderColor:C.line,gap:2},
 factLabel:{fontSize:10,fontFamily:F.caps,color:C.soft,letterSpacing:.4,textTransform:'uppercase'},
 factBig:{fontSize:18,fontFamily:F.caps,color:C.ink},factMid:{fontSize:14,fontFamily:F.semi,color:C.ink},factSmall:{fontSize:12,color:C.soft,fontFamily:F.semi},
 note:{fontSize:13,fontFamily:F.semi,padding:10,borderRadius:12,overflow:'hidden'},
 blurb:{fontSize:14,lineHeight:20,color:V.chrome,fontFamily:F.body},
});
