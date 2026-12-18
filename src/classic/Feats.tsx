import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import type {ScrollViewInstance} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../CampaignText';
import {GameButton} from '../GameUI';
import {tapHaptic} from '../haptics';
import {PlaceArt} from './PlaceArt';
import {CompanyPicture,PoseRenderer} from './CompanyPicture';
import type {Appearance} from '../character-types';
import {Avatar} from './ep1/kit';
import {num,usd,type P} from './ui';
import {F,V} from './vice/theme';
import * as Feats from '../../strategy/classic-feats.js';
import {weekLabel} from '../../strategy/classic-dates.js';

// The Feats tab (Fortune, December 2026): the three big things you plan weeks ahead, each a painted card that opens its
// own step-by-step planner. A tournament, a pilgrimage and a grand feast, on Essential Popstar 2's release engine
// (strategy/classic-feats.js). One choice per page, a picture on each, a line of text, and a Next button.
const FT:any=Feats;
export const FEAT_CARDS=[
 {id:'tourney',kicker:'Enter a Tournament',name:'The Maidenday Tourney',line:'The lists outside the Mud Gate of King’s Landing',room:'fw-kingslanding',focus:.5},
 {id:'pilgrimage',kicker:'Go on a Pilgrimage',name:'The Road of Shrines',line:'From the heart tree of Winterfell to the Stone Table',room:'fw-minastirith',focus:.5},
 {id:'feast',kicker:'Host a Grand Feast',name:'Your Grand Feast',line:'Your hall, your table, your guest list',room:'fw-winterfell',focus:.3},
] as const;
type Card=typeof FEAT_CARDS[number];
const cardOf=(id:string)=>FEAT_CARDS.find(c=>c.id===id)||FEAT_CARDS[0];
const pct=(n:number)=>`${Math.round(n*100)}%`;
const inWeeks=(n:number)=>n<=0?'This week':n===1?'Next week':`In ${n} weeks`;

/** The weeks until the day, as a big number and its label: "3 / weeks to go", "Now / this week". */
const countdown=(n:number):Stat=>n<=0?{value:'Now',label:'this week'}:{value:String(n),label:n===1?'week to go':'weeks to go'};
type Stat={value:string;label:string};
/** The numbers a card shows in bold once something is under way (Fortune, December 2026: the weeks to go, the Edge and
 *  the chance of the crown are the point of the card, so they're big and white, never a small coloured line). */
function cardStats(game:any,id:string):Stat[]|null{
 if(!FT.FEATS[id])return null;
 const v=FT.featView(game,id);
 if(v.state==='road')return [{value:'On the road',label:`next, ${v.next?.where||'home'}`}];
 if(v.state==='preparing'){
  const third:Stat=id==='feast'?{value:`${Math.round(v.guests)} of ${v.plan.guests.length}`,label:'guests coming'}:id==='pilgrimage'?{value:String(v.plan.stops.length),label:'shrines'}:{value:pct(v.chance),label:'crown chance'};
  return [countdown(v.weeks),{value:`+${v.edge}%`,label:'Edge'},third];
 }
 if(v.state==='telling'||v.state==='done')return [{value:v.done.placingName,label:'result'},{value:FT.starsLabel(v.done.rating).replace(/ stars?$/,'')+' ★',label:'rating'},{value:num(v.talkNow),label:'talking'}];
 return null;
}

export function FeatsHub({game,go}:Partial<P>){
 const {width}=useWindowDimensions(),w=Math.min(width,560)-28,h=Math.round(w*.56);
 return <ScrollView contentContainerStyle={st.page} showsVerticalScrollIndicator={false}>
  <Text accessibilityRole="header" style={st.title}>Feats</Text>
  {FEAT_CARDS.map(c=>{const open=!!FT.FEATS[c.id]&&!!go;const stats=game&&open?cardStats(game,c.id):null;
   const block=game&&open&&!stats?FT.startBlock(game,c.id):'';
   return <FeatCard key={c.id} card={c} width={w} height={h} stats={stats} block={block} onPress={open&&!block?()=>go!({name:'feat',id:c.id}):undefined}/>;})}
 </ScrollView>;
}

/** The bold numbers row: each a big white value over a small label, on a dark chip so it reads on any painting. */
function StatChips({stats}:{stats:Stat[]}){
 return <View style={st.chips}>{stats.map(x=><View key={x.label} style={st.chip}>
  <Text style={st.chipValue} numberOfLines={1} adjustsFontSizeToFit>{x.value}</Text>
  <Text style={st.chipLabel} numberOfLines={1}>{x.label.toUpperCase()}</Text>
 </View>)}</View>;
}

// The card's hierarchy (Fortune, December 2026): what you'd be doing is the big title ("Enter a Tournament"); the
// event's own name is the small line under it; once one is planned, its numbers sit in bold underneath.
function FeatCard({card,width,height,stats,block,onPress}:{card:Card;width:number;height:number;stats?:Stat[]|null;block?:string;onPress?:()=>void}){
 const said=block||(stats?stats.map(x=>`${x.value} ${x.label}`).join(', '):card.line);
 return <Pressable accessibilityRole="button" accessibilityState={{disabled:!onPress}} accessibilityLabel={`${card.kicker}. ${card.name}. ${said}`}
  disabled={!onPress} onPress={()=>{tapHaptic();onPress?.();}} style={({pressed})=>[st.card,{width,height,transform:[{scale:pressed?.985:1}]}]}>
  <PlaceArt room={card.room} width={width} height={height} focus={card.focus}/>
  <LinearGradient colors={['transparent','rgba(20,12,6,.35)','rgba(20,12,6,.88)']} locations={[0,.45,1]} style={StyleSheet.absoluteFill}/>
  <View style={st.cardText}>
   <Text style={st.name} numberOfLines={1} adjustsFontSizeToFit>{card.kicker}</Text>
   <Text style={st.sub} numberOfLines={1}>{card.name}</Text>
   {stats?<StatChips stats={stats}/>:null}
   {block?<View style={st.blockChip}><Text style={st.blockText} numberOfLines={2}>{block}</Text></View>:null}
  </View>
 </Pressable>;
}

// ---------- one feat: plan it, prepare for it, or look back on it ----------
type Extra={appearance?:Appearance|null;onHome?:()=>void};
export function FeatScreen({id,...p}:P&{id:string}&Extra){
 const [again,setAgain]=useState(false);
 const v=FT.featView(p.game,id);
 if(v.state==='preparing'||v.state==='road')return <Preparing {...p} id={id} v={v}/>;
 if((v.state==='telling'||v.state==='done')&&!again)return <Record {...p} id={id} v={v} onAgain={()=>setAgain(true)}/>;
 return <Planner {...p} id={id}/>;
}

/** The painted header every feat page starts with: the room, the kicker, the title, and a back arrow. */
function Header({id,title,kicker,sub,onBack,children,company,corner}:{id:string;title:string;kicker?:string;sub?:string;onBack:()=>void;children?:ReactNode;company?:{team:string[];you?:Appearance|null};corner?:ReactNode}){
 const {width}=useWindowDimensions(),w=Math.min(width,560),h=Math.round(w*(company?.78:.5)),c=cardOf(id);
 return <View style={{width,alignItems:'center'}}><View style={{width:w,height:h}}>
  {company?<CompanyPicture room={c.room} width={w} height={h} you={company.you} company={company.team} focus={c.focus} square/>:<PlaceArt room={c.room} width={w} height={h} focus={c.focus}/>}
  <LinearGradient colors={['rgba(20,12,6,.45)','transparent','rgba(20,12,6,.9)']} locations={[0,.35,1]} style={StyleSheet.absoluteFill}/>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} onPress={()=>{tapHaptic();onBack();}} style={st.back}><Text style={st.backText}>‹</Text></Pressable>
  {corner?<View style={st.corner}>{corner}</View>:null}
  <View style={st.headText}>
   {kicker?<Text style={st.kicker}>{kicker.toUpperCase()}</Text>:null}
   <Text style={st.name} numberOfLines={2} adjustsFontSizeToFit>{title}</Text>
   {sub?<Text style={st.sub} numberOfLines={1}>{sub}</Text>:null}
   {children}
  </View>
 </View></View>;
}
function Tile({label,value,tone,big}:{label:string;value:string;tone?:'good'|'gold';big?:boolean}){
 return <View accessible accessibilityLabel={`${label} ${value}`} style={[st.tile,big&&st.tileBig]}><Text style={[st.tileValue,big&&st.tileValueBig,tone==='good'&&{color:V.cyan},tone==='gold'&&{color:V.amber}]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text><Text style={[st.tileLabel,big&&st.tileLabelBig]} numberOfLines={big?2:1}>{big?label.toUpperCase():label}</Text></View>;
}
/** A feat page's main buttons (Fortune, December 2026): anchored to the bottom of the screen, never inside the scroll,
 *  so Next, Set out or Back to the map is always in reach however long the page runs. The page scrolls above it. */
function Foot({children}:{children:ReactNode}){
 return <View style={st.anchor}>
  <LinearGradient pointerEvents="none" colors={[V.midnight+'00',V.midnight]} style={st.anchorFade}/>
  <View style={st.anchorRow}>{children}</View>
 </View>;
}
function Dots({n,at}:{n:number;at:number}){return <View style={st.dots}>{Array.from({length:n},(_,i)=><View key={i} style={[st.dot,i===at&&st.dotOn,i<at&&st.dotDone]}/>)}</View>;}

const STAT_WORD:Record<string,string>={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'};
/** Each feat's five pages. The tourney opens on the lists; the pilgrimage on its shrines. */
const PAGES:Record<string,{titles:string[];patronLead:string;go:string;teamWord:string}>={
 tourney:{titles:['The tourney','Your colours','Your entourage','When','Ride in'],patronLead:'A great house pays half your entry and takes {n}% of the purse.',go:'Enter the tourney',teamWord:'You ride alone.'},
 pilgrimage:{titles:['Your shrines','Who sends you','Your company','When','Set out'],patronLead:'Your patron pays half the provisions and takes {n}% of the offerings.',go:'Set out',teamWord:'You walk alone.'},
 feast:{titles:['Your hall','Your guests','Your household','When','Send the invitations'],patronLead:'',go:'Send the invitations',teamWord:'You cook and pour yourself.'},
};
/** One shrine on the pilgrimage's first page: its picture, where it is, its blessing, and its place in your road. */
function StopRow({stop,order,open,onPress}:{stop:any;order:number;open:boolean;onPress:()=>void}){
 const on=order>0;
 return <Pressable accessibilityRole="button" accessibilityState={{selected:on,disabled:!open}} accessibilityLabel={`${stop.name}, ${stop.where}${open?'':', not open yet'}`} disabled={!open} onPress={onPress} style={[st.stopRow,on&&st.choiceOn,!open&&{opacity:.55}]}>
  <View style={st.stopArt}><PlaceArt room={`fw-${stop.place}`} width={74} height={52} focus={.5}/></View>
  <View style={{flex:1}}><Text style={st.rowTitle} numberOfLines={1}>{stop.name}</Text><Text style={st.rowLine} numberOfLines={1}>{stop.where} · {open?`${STAT_WORD[stop.stat]}${stop.big?', big':''}`:'Opens at the top tier'}</Text></View>
  {on?<View style={st.order}><Text style={st.orderN}>{order}</Text></View>:open?null:<Text style={st.lock}>🔒</Text>}
 </Pressable>;
}
/** A hall for the feast: its picture, where it is, who it pulls, and its hire. */
function HallRow({hall,on,price,onPress}:{hall:any;on:boolean;price:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={`${hall.name}, ${hall.where}, ${price}`} onPress={onPress} style={[st.stopRow,on&&st.choiceOn]}>
  <View style={st.stopArt}><PlaceArt room={hall.place==='club'?'sl-club':`fw-${hall.place}`} width={74} height={52} focus={.5}/></View>
  <View style={{flex:1}}><Text style={st.rowTitle} numberOfLines={1}>{hall.name}</Text><Text style={st.rowLine} numberOfLines={1}>{hall.line}</Text></View>
  <Text style={st.hallPrice}>{price}</Text>
 </Pressable>;
}
const GUESTS_SHOWN=15;
function Planner({game,act,back,id,appearance}:P&{id:string}&Extra){
 const F0=FT.FEATS[id],[step,setStep]=useState(0),[patron,setPatron]=useState<string|null>(null),[team,setTeam]=useState<Record<string,string>>({});
 const [role,setRole]=useState<string>(F0.roles[0].id),[refused,setRefused]=useState<string|null>(null),[weeks,setWeeks]=useState(3);
 const [stops,setStops]=useState<string[]>([]),pilgrim=id==='pilgrimage',feast=id==='feast',PG=PAGES[id]||PAGES.tourney;
 const [hall,setHall]=useState<string|null>(null),[guests,setGuests]=useState<string[]>([]),[honour,setHonour]=useState<string|null>(null);
 const plan={team,patron,stops,hall,guests,honour,readiness:weeks>=FT.SCHEDULE.announceWeeks?FT.SCHEDULE.announceBonus:0,drills:0};
 const quote=FT.entryQuote(game,id,{patron,team,weeks,stops,hall,guests,honour}),shares=FT.sharesOf(id,plan);
 const pool=useMemo(()=>feast?FT.guestPool(game,hall):[],[feast,hall,game.week]);// eslint-disable-line react-hooks/exhaustive-deps
 const shown=[...guests,...pool.filter((g:string)=>!guests.includes(g))].slice(0,Math.max(GUESTS_SHOWN,guests.length));
 const toggleGuest=(g:string)=>{tapHaptic('selection');if(guests.includes(g)){setGuests(guests.filter(x=>x!==g));if(honour===g)setHonour(null);}else if(guests.length<FT.MAX_GUESTS)setGuests([...guests,g]);};
 const titles=PG.titles;
 const toggleStop=(sid:string)=>{tapHaptic('selection');setStops(stops.includes(sid)?stops.filter(x=>x!==sid):stops.length<FT.STOP_COUNT.max?[...stops,sid]:stops);};
 const startBlock:string=FT.startBlock(game,id);
 const blocked=(pilgrim&&step===0&&stops.length<FT.STOP_COUNT.min)||(feast&&step===0&&!hall)||(feast&&step===1&&!guests.length);
 const next=()=>{if(blocked)return;tapHaptic();setStep(step+1);};
 const backStep=()=>step?setStep(step-1):back();
 const ask=(who:string)=>{tapHaptic('selection');
  if(team[role]===who){const t={...team};delete t[role];setTeam(t);return;}
  if(!FT.saysYes(game,who)){setRefused(who);return;}
  setRefused(null);setTeam({...team,[role]:who});
  const i=F0.roles.findIndex((r:any)=>r.id===role),open=F0.roles.find((r:any,j:number)=>j>i&&!team[r.id]);if(open)setRole(open.id);
 };
 const enter=()=>{act(g=>FT.enter(g,id,{patron,team,weeks,stops,hall,guests,honour}),feast?`The ravens are out: ${guests.length} invitations for ${inWeeks(weeks).toLowerCase()}.`:pilgrim?`You set out on ${F0.name} ${inWeeks(weeks).toLowerCase()}.`:`You’re entered in ${F0.name}.`);};
 const roleNow=F0.roles.find((r:any)=>r.id===role);
 const scroll=useRef<ScrollViewInstance>(null);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[step]);
 const page=(()=>{switch(step){
  case 0:return feast?<View style={st.body}>
   <Text style={st.lead}>Where you’ll host. Each hall pulls its own crowd.</Text>
   {FT.HALLS.map((h:any)=><HallRow key={h.id} hall={h} on={hall===h.id} price={usd(FT.feeFor(game,'feast',{hall:h.id}))} onPress={()=>{tapHaptic('selection');setHall(h.id);}}/>)}
  </View>:pilgrim?<View style={st.body}>
   <Text style={st.lead}>Pick {FT.STOP_COUNT.min} to {FT.STOP_COUNT.max} shrines, in the order you’ll walk them. One a week.</Text>
   {FT.STOPS.map((x:any)=><StopRow key={x.id} stop={x} order={stops.indexOf(x.id)+1} open={FT.stopOpen(game,x.id)} onPress={()=>toggleStop(x.id)}/>)}
  </View>:<View style={st.body}>
   <Text style={st.lead}>Ride the lists against the best of the Realms. The better you place, the bigger the purse.</Text>
   <View style={st.tiles}><Tile label="Purse" value={usd(FT.purseFor(game,id))} tone="gold"/><Tile label="Entry" value={usd(FT.feeFor(game,id))}/></View>
  </View>;
  case 1:return feast?<View style={st.body}>
   <Text style={st.lead}>Up to {FT.MAX_GUESTS} at the high table. Tap someone at your table to make them guest of honour.</Text>
   <View style={st.table}>{Array.from({length:FT.MAX_GUESTS},(_,i)=>{const g=guests[i];return <Pressable key={i} disabled={!g} accessibilityRole="button" accessibilityLabel={g?`${FT.shortName(g)}${honour===g?', guest of honour':''}`:'Empty seat'} onPress={()=>{if(!g)return;tapHaptic('selection');setHonour(honour===g?null:g);}} style={[st.seat,honour===g&&st.seatHonour]}>
    {g?<Avatar name={FT.shortName(g)} celebId={g} size={38}/>:null}{honour===g?<Text style={st.honourStar}>★</Text>:null}
   </Pressable>;})}</View>
   <View style={st.guestGrid}>{shown.map((g:string)=>{const on=guests.includes(g),odds=FT.guestOdds(game,g,{hall,team});
    return <Pressable key={g} accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={`${FT.shortName(g)}, ${FT.oddsWord(odds)}`} onPress={()=>toggleGuest(g)} style={[st.guest,on&&st.pickOn]}>
     <Avatar name={FT.shortName(g)} celebId={g} size={44}/>
     <Text style={st.pickName} numberOfLines={1}>{FT.shortName(g)}</Text>
     <Text style={st.pickOdds} numberOfLines={1}>{on?'Invited':FT.oddsWord(odds)}</Text>
    </Pressable>;})}</View>
  </View>:<View style={st.body}>
   <Text style={st.lead}>{PG.patronLead.replace('{n}',String(F0.patronShare))}</Text>
   {F0.patrons.map((h:any)=>{const on=patron===h.id;return <Pressable key={h.id} accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={`${h.name}. ${h.line}`} onPress={()=>{tapHaptic('selection');setPatron(on?null:h.id);}} style={[st.choiceRow,on&&st.choiceOn]}>
    <Avatar name={FT.shortName(h.who)} celebId={h.who} size={52}/>
    <View style={{flex:1}}><Text style={st.rowTitle}>{h.name}</Text><Text style={st.rowLine}>{pilgrim?h.line:`${h.line} · ${FT.shortName(h.who)}`}</Text></View>
    {on?<Text style={st.tick}>✓</Text>:null}
   </Pressable>;})}
  </View>;
  case 2:return <View style={st.body}>
   <View style={st.circles}>{F0.roles.map((r:any)=>{const who=team[r.id],on=role===r.id;return <Pressable key={r.id} accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={`${r.name}${who?`: ${FT.shortName(who)}`:''}`} onPress={()=>{tapHaptic('selection');setRole(r.id);setRefused(null);}} style={st.circleCell}>
    <View style={[st.circle,on&&st.circleOn]}>{who?<Avatar name={FT.shortName(who)} celebId={who} size={60}/>:<Text style={st.plus}>+</Text>}</View>
    <Text style={[st.circleRole,on&&{color:V.moon}]} numberOfLines={1}>{r.name}</Text>
    <Text style={st.circleName} numberOfLines={1}>{who?FT.shortName(who):' '}</Text>
   </Pressable>;})}</View>
   <View style={st.pickPanel}>
    <Text style={st.rowTitle}>{roleNow.name}</Text>
    <Text style={st.rowLine}>{roleNow.perk} · {feast?`paid ${usd(FT.wageFor(game))}`:`takes ${roleNow.share}%`}</Text>
    <View style={st.pickRow}>{roleNow.choices.map((who:string)=>{const odds=FT.askOdds(game,who),on=team[role]===who,no=refused===who;
     return <Pressable key={who} accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={`${FT.shortName(who)}, ${FT.oddsWord(odds)}`} onPress={()=>ask(who)} style={[st.pick,on&&st.pickOn]}>
      <Avatar name={FT.shortName(who)} celebId={who} size={48}/>
      <Text style={st.pickName} numberOfLines={1}>{FT.shortName(who)}</Text>
      <Text style={[st.pickOdds,no&&{color:V.pink}]} numberOfLines={1}>{no?'Said no this week':on?(feast?'Hired':pilgrim?'Walking with you':'Riding with you'):FT.oddsWord(odds)}</Text>
     </Pressable>;})}</View>
   </View>
  </View>;
  case 3:return <View style={st.body}>
   <Text style={st.lead}>More weeks, more time to prepare. Three or more and the heralds start crying your name early.</Text>
   <View style={st.weeks}>{[1,2,3,4,5,6].map(n=>{const on=weeks===n;return <Pressable key={n} accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={`${n} weeks`} onPress={()=>{tapHaptic('selection');setWeeks(n);}} style={[st.week,on&&st.weekOn]}>
    <Text style={[st.weekN,on&&{color:V.onArt}]}>{n}</Text><Text style={[st.weekWord,on&&{color:V.onArtSoft}]} numberOfLines={1}>{weekLabel(game,game.week+n,{short:true})}</Text>
   </Pressable>;})}</View>
  </View>;
  default:return <View style={st.body}>
   {Object.values(team).length?null:<Text style={[st.rowLine,{textAlign:'center'}]}>{PG.teamWord}</Text>}
   <View style={st.tiles}>
    {feast?<Tile label="Guests likely to come" value={`${Math.round(FT.expectedGuests(game,plan))} of ${guests.length}`} tone="good"/>:pilgrim?null:<Tile label="Chance of the crown" value={pct(FT.crownChance(game,plan))} tone="good"/>}
    <Tile label="You pay" value={usd(quote.youPay)}/>
    {feast?<Tile label="Guest of honour" value={honour?FT.shortName(honour):'None'}/>:<Tile label={pilgrim?'Shares of the offerings':'Shares of the purse'} value={`${shares}%`}/>}
   </View>
   {quote.error?<Text style={[st.rowLine,{color:V.pink}]}>{quote.error}</Text>:null}
  </View>;
 }})();
 return <View style={{flex:1}}><ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={st.screen} showsVerticalScrollIndicator={false}>
  <Header id={id} kicker={step?`${F0.verb} · ${step+1} of 5`:`Step 1 of 5`} title={step?titles[step]:F0.verb} sub={step?undefined:F0.name} onBack={backStep} company={step===4?{team:Object.values(team),you:appearance}:undefined}><Dots n={5} at={step}/></Header>
  {startBlock?<View style={st.body}><View style={st.blockPanel}><Text style={st.blockPanelText}>{startBlock}</Text></View></View>:null}
  {page}
 </ScrollView>
 <Foot>{step<4?<GameButton label={startBlock?'Not now':blocked?`Pick ${FT.STOP_COUNT.min-stops.length} more`:'Next'} disabled={blocked||!!startBlock} onPress={next}/>:<GameButton selected label={PG.go} disabled={!!quote.error} onPress={enter}/>}</Foot>
 <PoseRenderer/></View>;
}

// ---------- preparing: how sharp you are, and where to get sharper ----------
function Preparing({game,act,back,id,v,appearance,onHome}:P&{id:string;v:any}&Extra){
 const plan=v.plan,F0=FT.FEATS[id],road=v.state==='road';
 const visited=new Set((plan.visits||[]).map((x:any)=>x.id));
 return <View style={{flex:1}}><ScrollView style={{flex:1}} contentContainerStyle={st.screen} showsVerticalScrollIndicator={false}>
  <Header id={id} title={F0.verb} sub={plan.name} onBack={back} company={{team:Object.values(plan.team||{}) as string[],you:appearance}}
   corner={road?null:<GameButton compact label="Withdraw" onPress={()=>act(g=>FT.withdraw(g),'You withdrew. The fee stays with the heralds.')}/>}/>
  <View style={st.body}>
   <View style={st.tiles}>{road?<Tile big label="Shrines walked" value={`${visited.size} of ${plan.stops.length}`}/>:<Tile big label={countdown(v.weeks).label} value={countdown(v.weeks).value}/>}
    <Tile big label="Edge" value={`+${v.edge}%`} tone="good"/>
    {id==='feast'?<Tile big label="Guests coming" value={`${Math.round(v.guests)} of ${plan.guests.length}`} tone="good"/>:id==='pilgrimage'?(road?null:<Tile big label="Shrines" value={String(plan.stops.length)}/>):<Tile big label="Crown chance" value={pct(v.chance)} tone="good"/>}</View>
   {plan.stops?<View style={st.road}>{plan.stops.map((sid:string,i:number)=>{const x=FT.stopOf(sid),done=visited.has(sid),nextUp=road&&i===plan.at;
    return <View key={sid} style={st.roadStop}><View style={[st.roadDot,done&&st.roadDone,nextUp&&st.roadNext]}><Text style={[st.orderN,!done&&!nextUp&&{color:V.chrome}]}>{done?'✓':i+1}</Text></View><Text style={st.roadName} numberOfLines={2}>{x?.where}</Text></View>;})}</View>:null}
   {road?<Text style={st.lead}>{v.next?`Next week: ${v.next.name}, ${v.next.where}.`:'Home next week.'}</Text>:null}
  </View>
 </ScrollView>
 {onHome?<Foot><GameButton selected label="Back to the map" onPress={onHome}/></Foot>:null}
 <PoseRenderer/></View>;
}

// ---------- after: the Rating, the weeks of Talk, and the deeds that keep it going ----------
function StarsRow({rating,size=22}:{rating:number;size?:number}){
 return <View accessible accessibilityLabel={`${FT.starsLabel(rating)} of 10`} style={{flexDirection:'row',gap:1}}>{Array.from({length:10},(_,i)=>{const fill=Math.max(0,Math.min(1,rating-i));
  return <View key={i} style={{width:size*.92,height:size*1.15}}><Text style={{fontSize:size,color:V.dim}}>★</Text>{fill>0?<View style={{position:'absolute',left:0,top:0,bottom:0,width:size*.92*fill,overflow:'hidden'}}><Text style={{fontSize:size,color:'#C9962E'}}>★</Text></View>:null}</View>;})}</View>;
}
function Record({game,back,id,v,onAgain,appearance,onHome}:P&{id:string;v:any;onAgain:()=>void}&Extra){
 const d=v.done,F0=FT.FEATS[id],talk:number[]=d.talk||[],max=Math.max(1,...talk),now=v.talkNow;
 const guide=v.state==='telling'?FT.featGuide(game).filter((x:any)=>x.promo.telling):[];
 const canAgain=!FT.planOf(game);
 return <View style={{flex:1}}><ScrollView style={{flex:1}} contentContainerStyle={st.screen} showsVerticalScrollIndicator={false}>
  <Header id={id} kicker={`${F0.verb} · ${d.placingName}`} title={d.name} onBack={back} company={{team:d.kind==='feast'?(d.guests||[]).filter((g:any)=>g.came).sort((a:any,b:any)=>(b.id===d.honour?1:0)-(a.id===d.honour?1:0)).map((g:any)=>g.id):Object.values(d.team||{}) as string[],you:appearance}}/>
  <View style={st.body}>
   <View style={st.ratingBox}><Text style={st.section}>Rating</Text><StarsRow rating={d.rating}/><Text style={st.rowLine}>{FT.starsLabel(d.rating)} of 10</Text></View>
   {d.title?<Text style={[st.section,{alignSelf:'center',color:V.amber}]}>{d.title}</Text>:null}
   {d.kind==='feast'?<View style={st.team}>{(d.guests||[]).map((g:any)=><View key={g.id} style={{alignItems:'center',gap:2,opacity:g.came?1:.35}}><Avatar name={FT.shortName(g.id)} celebId={g.id} size={44}/><Text style={st.circleRole}>{g.id===d.honour?'★ ':''}{g.came?FT.shortName(g.id).split(' ')[0]:'Sent regrets'}</Text></View>)}</View>:null}
   <View style={st.tiles}>{d.kind==='feast'?<Tile label="Guests came" value={d.placingName.replace(' came','')} tone="gold"/>:<Tile label={d.kind==='pilgrimage'?'Offerings':'Purse'} value={d.won?usd(d.won):'None'} tone="gold"/>}<Tile label="Talk this week" value={num(now)} tone="good"/><Tile label="Talk so far" value={num(v.total)}/></View>
   <View style={st.bars} accessible accessibilityLabel={`Talk by week: ${talk.map(num).join(', ')}`}>{talk.map((t,i)=><View key={i} style={[st.bar,{height:6+64*t/max},i===talk.length-1&&{backgroundColor:V.cyan}]}/>)}</View>
   <View style={{gap:4}}>{FT.TALK_SPLIT.map(([inn,share]:[string,number])=><View key={inn} style={st.splitRow}><Text style={st.rowLine}>{inn}</Text><Text style={st.splitNum}>{num(now*share)}</Text></View>)}</View>
   {guide.length?<><Text style={st.section}>Keep them talking · {v.windowLeft===0?'last week':`${v.windowLeft+1} weeks left`}</Text>
    {guide.map((x:any)=><View key={x.id} style={[st.guide,(x.promo.spent||x.wait||x.locked)&&{opacity:.5}]}>
     <View style={{flex:1}}><Text style={st.rowTitle} numberOfLines={2}>{x.title}</Text><Text style={st.rowLine}>{x.placeName}</Text></View>
     <Text style={st.guideEffect}>{x.promo.effect}</Text>
    </View>)}</>:null}
  </View>
 </ScrollView>
 {onHome||canAgain?<Foot>
  {canAgain?<GameButton compact label={d.kind==='pilgrimage'?'Plan another road':d.kind==='feast'?'Host another feast':'Enter again'} onPress={onAgain}/>:null}
  {onHome?<GameButton selected label="Back to the map" onPress={onHome}/>:null}
 </Foot>:null}
 <PoseRenderer/></View>;
}

const st=StyleSheet.create({
 page:{paddingHorizontal:14,paddingTop:12,paddingBottom:96,gap:14,alignItems:'center'},
 screen:{paddingBottom:28,alignItems:'center'},
 title:{alignSelf:'flex-start',fontFamily:F.display,fontSize:32,lineHeight:40,color:V.moon},
 card:{borderRadius:18,overflow:'hidden',borderWidth:2,borderColor:'#9c7d52',backgroundColor:'#2a1d12',shadowColor:'#3a2614',shadowOpacity:.28,shadowRadius:10,shadowOffset:{width:0,height:5},elevation:5},
 cardText:{position:'absolute',left:16,right:16,bottom:14,gap:2},
 kicker:{fontFamily:F.caps,fontSize:11,letterSpacing:1.6,color:'#F2D27A'},
 name:{fontFamily:F.display,fontSize:24,lineHeight:30,color:V.onArt},
 line:{fontFamily:F.body,fontSize:14,color:V.onArtSoft},
 sub:{fontFamily:F.caps,fontSize:13.5,letterSpacing:.3,color:V.onArtSoft},
 blockChip:{alignSelf:'flex-start',marginTop:8,paddingVertical:7,paddingHorizontal:12,borderRadius:12,backgroundColor:'rgba(16,10,4,.78)',borderWidth:1,borderColor:'rgba(255,255,255,.35)'},
 blockText:{fontFamily:F.caps,fontSize:14,lineHeight:18,color:V.onArt},
 blockPanel:{backgroundColor:V.velvet,borderRadius:14,paddingVertical:12,paddingHorizontal:14,borderWidth:1.5,borderColor:V.pink},
 blockPanelText:{fontFamily:F.caps,fontSize:15,lineHeight:20,color:V.pink},
 chips:{flexDirection:'row',gap:8,marginTop:8},
 chip:{flexShrink:1,minWidth:72,paddingVertical:6,paddingHorizontal:11,borderRadius:12,backgroundColor:'rgba(16,10,4,.72)',borderWidth:1,borderColor:'rgba(242,210,122,.45)'},
 chipValue:{fontFamily:F.heavy,fontSize:22,lineHeight:26,color:V.onArt},
 chipLabel:{fontFamily:F.caps,fontSize:10,letterSpacing:.9,color:'rgba(255,255,255,.78)'},
 back:{position:'absolute',left:10,top:10,width:38,height:38,borderRadius:19,backgroundColor:'rgba(20,12,6,.55)',alignItems:'center',justifyContent:'center'},
 backText:{color:V.onArt,fontSize:30,lineHeight:32,marginTop:-3},
 headText:{position:'absolute',left:18,right:18,bottom:14,gap:3},
 dots:{flexDirection:'row',gap:6,marginTop:6},
 dot:{width:8,height:8,borderRadius:4,backgroundColor:'rgba(255,255,255,.3)'},
 dotOn:{backgroundColor:'#F2D27A',width:22},
 dotDone:{backgroundColor:'rgba(242,210,122,.7)'},
 body:{width:'100%',maxWidth:560,paddingHorizontal:18,paddingTop:16,gap:14},
 lead:{fontFamily:F.body,fontSize:16,lineHeight:22,color:V.chrome},
 tiles:{flexDirection:'row',flexWrap:'wrap',gap:10},
 tile:{flexGrow:1,flexBasis:'45%',backgroundColor:V.velvet,borderRadius:14,paddingVertical:12,paddingHorizontal:14,borderWidth:1,borderColor:V.paperEdge},
 tileValue:{fontFamily:F.heavy,fontSize:22,color:V.moon},
 tileLabel:{fontFamily:F.caps,fontSize:11.5,letterSpacing:.5,color:V.chrome,marginTop:2},
 tileBig:{flexBasis:'30%',paddingVertical:14,paddingHorizontal:12,alignItems:'center',borderBottomWidth:4,borderBottomColor:V.lip},
 tileValueBig:{fontSize:30,lineHeight:36},
 tileLabelBig:{fontSize:10.5,letterSpacing:.8,color:V.chrome,textAlign:'center'},
 choiceRow:{flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:16,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge,borderBottomWidth:4,borderBottomColor:V.lip},
 choiceOn:{borderColor:V.cyan,borderBottomColor:V.accentDeep,backgroundColor:V.plush},
 rowTitle:{fontFamily:F.caps,fontSize:16,color:V.moon},
 rowLine:{fontFamily:F.body,fontSize:14,lineHeight:19,color:V.chrome},
 tick:{fontFamily:F.heavy,fontSize:22,color:V.cyan},
 circles:{flexDirection:'row',justifyContent:'space-between'},
 circleCell:{alignItems:'center',width:'24%',gap:3},
 circle:{width:68,height:68,borderRadius:34,borderWidth:2,borderColor:V.paperEdge,backgroundColor:V.velvet,alignItems:'center',justifyContent:'center',overflow:'hidden'},
 circleOn:{borderColor:V.cyan,borderWidth:3},
 plus:{fontFamily:F.display,fontSize:28,color:V.dim},
 circleRole:{fontFamily:F.caps,fontSize:11.5,color:V.chrome,textAlign:'center'},
 circleName:{fontFamily:F.body,fontSize:12,color:V.moon,textAlign:'center'},
 pickPanel:{backgroundColor:V.velvet,borderRadius:16,padding:14,gap:6,borderWidth:1,borderColor:V.paperEdge},
 pickRow:{flexDirection:'row',gap:8,marginTop:6},
 pick:{flex:1,alignItems:'center',gap:4,paddingVertical:10,paddingHorizontal:4,borderRadius:14,backgroundColor:V.midnight,borderWidth:1.5,borderColor:'transparent'},
 pickOn:{borderColor:V.cyan,backgroundColor:V.plush},
 pickName:{fontFamily:F.caps,fontSize:13,color:V.moon,textAlign:'center'},
 pickOdds:{fontFamily:F.body,fontSize:12,color:V.chrome,textAlign:'center'},
 weeks:{flexDirection:'row',gap:8},
 week:{flex:1,alignItems:'center',paddingVertical:12,borderRadius:14,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge,borderBottomWidth:4,borderBottomColor:V.lip},
 weekOn:{backgroundColor:V.cyan,borderColor:V.cyan,borderBottomColor:V.accentDeep},
 weekN:{fontFamily:F.heavy,fontSize:22,color:V.moon},
 weekWord:{fontFamily:F.caps,fontSize:10,color:V.chrome},
 team:{flexDirection:'row',gap:12,justifyContent:'center',flexWrap:'wrap'},
 anchor:{width:'100%',alignItems:'center',backgroundColor:V.midnight,paddingTop:10,paddingBottom:12},
 anchorFade:{position:'absolute',left:0,right:0,top:-24,height:24},
 anchorRow:{width:'100%',maxWidth:560,paddingHorizontal:18,flexDirection:'row',flexWrap:'wrap',justifyContent:'center',alignItems:'center',gap:10},
 corner:{position:'absolute',right:10,top:10},
 section:{fontFamily:F.caps,fontSize:12,letterSpacing:1.4,color:V.chrome,textTransform:'uppercase',marginTop:4},
 guide:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,paddingHorizontal:12,borderRadius:12,backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge},
 guideEffect:{fontFamily:F.caps,fontSize:13,color:V.cyan},
 ratingBox:{alignItems:'center',gap:6,backgroundColor:V.velvet,borderRadius:16,paddingVertical:14,borderWidth:1,borderColor:V.paperEdge},
 bars:{flexDirection:'row',alignItems:'flex-end',gap:5,height:74,paddingHorizontal:4},
 bar:{flex:1,maxWidth:26,borderRadius:4,backgroundColor:V.dim},
 splitRow:{flexDirection:'row',justifyContent:'space-between'},
 splitNum:{fontFamily:F.caps,fontSize:14,color:V.moon},
 hallPrice:{fontFamily:F.caps,fontSize:13,color:V.amber},
 table:{flexDirection:'row',justifyContent:'space-between',paddingVertical:10,paddingHorizontal:8,borderRadius:16,backgroundColor:'#5a3a22',borderBottomWidth:4,borderBottomColor:'#3a2614'},
 seat:{width:38,height:38,borderRadius:19,backgroundColor:'rgba(255,255,255,.14)',alignItems:'center',justifyContent:'center'},
 seatHonour:{borderWidth:2,borderColor:'#F2D27A'},
 honourStar:{position:'absolute',top:-9,right:-6,fontSize:15,color:'#F2D27A'},
 guestGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},
 guest:{width:'31.5%',alignItems:'center',gap:3,paddingVertical:9,borderRadius:14,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge},
 stopRow:{flexDirection:'row',alignItems:'center',gap:12,padding:8,paddingRight:12,borderRadius:16,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge,borderBottomWidth:4,borderBottomColor:V.lip},
 stopArt:{width:74,height:52,borderRadius:10,overflow:'hidden'},
 order:{width:30,height:30,borderRadius:15,backgroundColor:V.cyan,alignItems:'center',justifyContent:'center'},
 orderN:{fontFamily:F.heavy,fontSize:15,color:V.onArt},
 lock:{fontSize:16},
 road:{flexDirection:'row',justifyContent:'space-around',alignItems:'flex-start'},
 roadStop:{alignItems:'center',gap:4,flex:1},
 roadDot:{width:34,height:34,borderRadius:17,borderWidth:2,borderColor:V.paperEdge,backgroundColor:V.velvet,alignItems:'center',justifyContent:'center'},
 roadDone:{backgroundColor:V.amber,borderColor:V.amber},
 roadNext:{backgroundColor:V.cyan,borderColor:V.cyan},
 roadName:{fontFamily:F.caps,fontSize:11,color:V.chrome,textAlign:'center'},
});
