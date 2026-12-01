import {useMemo,useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {A,Avatar,IMG,Ionicons,fmt,money,pickSeed,seed,playerAvatar} from './kit';
import type {P} from '../ui';

// Ticket Master (EP1's Ticket King): every tour in the game as an event, its dates, seat tiers,
// checkout with the player's own money and a wallet of the tickets they bought.
const T={bg:'#0A1020',card:'#141C30',raised:'#1A2440',line:'#26324F',text:'#FFFFFF',sub:'#9AA6C2',dim:'#66728F',blue:'#2B6CFF',blueSoft:'#1B2C55',green:'#2FD27A',amber:'#FFB547',red:'#FF5A6E',gold:'#E8C46A'};
const tourArt=(e:any)=>e.cover?{uri:e.cover}:pickSeed(`tour${e.id}`,IMG.aesthetics);
const day=(iso:string)=>{const d=new Date(iso);return {month:d.toLocaleDateString('en-US',{month:'short'}).toUpperCase(),date:String(d.getDate()),weekday:d.toLocaleDateString('en-US',{weekday:'short'}),long:d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})};};
const fill=(x:any)=>x.capacity?x.sold/x.capacity:0;
function showStatus(x:any){
 if(x.status==='played')return {label:'Played',color:T.dim};
 if(x.status==='sold out'||fill(x)>=1)return {label:'Sold out',color:T.red};
 if(fill(x)>=.85)return {label:'Few left',color:T.amber};
 if(fill(x)>=.5)return {label:'Selling fast',color:T.amber};
 return {label:'On sale',color:T.green};
}
function eventStatus(e:any){
 if(e.finished)return {label:'Tour ended',color:T.dim};
 if(e.shows.every((x:any)=>x.status!=='on sale'))return {label:'Sold out',color:T.red};
 if(e.selling>=.6)return {label:'Selling fast',color:T.amber};
 return {label:'On sale',color:T.green};
}
const useEvents=(game:any)=>useMemo(()=>A.ticketMasterEvents(game),[game]);
const findShow=(events:any[],key:string)=>{const [tourId,showId]=key.split('~'),e=events.find((x:any)=>x.id===tourId);return {e,show:e?.shows.find((x:any)=>x.id===showId)};};

function Pill({label,color}:{label:string;color:string}){return <View style={[st.pill,{borderColor:color}]}><View style={[st.pillDot,{backgroundColor:color}]}/><Text style={[st.pillText,{color}]}>{label}</Text></View>;}
function DateBlock({iso,dim}:{iso:string;dim?:boolean}){const d=day(iso);return <View style={[st.dateBlock,dim&&{opacity:.5}]}><Text style={st.dateMonth}>{d.month}</Text><Text style={st.dateDay}>{d.date}</Text><Text style={st.dateWeekday}>{d.weekday}</Text></View>;}
function Bar({value,color=T.blue,height=6}:{value:number;color?:string;height?:number}){return <View style={{height,borderRadius:height/2,backgroundColor:T.line,overflow:'hidden'}}><View style={{width:`${Math.round(Math.max(0,Math.min(1,value))*100)}%`,height,backgroundColor:color,borderRadius:height/2}}/></View>;}
function TopBar({title,onBack,right,subtitle}:{title?:string;onBack:()=>void;right?:any;subtitle?:string}){
 return <View style={st.topBar}>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={onBack} style={st.iconButton}><Ionicons name="chevron-back" size={22} color={T.text}/></Pressable>
  <View style={{flex:1,alignItems:'center'}}>{title?<Text numberOfLines={1} style={st.topTitle}>{title}</Text>:<Wordmark/>}{subtitle?<Text numberOfLines={1} style={st.topSub}>{subtitle}</Text>:null}</View>
  <View style={{minWidth:36,alignItems:'flex-end'}}>{right}</View>
 </View>;
}
function Wordmark(){return <View accessible accessibilityLabel="Ticket Master" style={{flexDirection:'row',alignItems:'center',gap:6}}><Image source={IMG.apps.ticketmaster} style={{width:22,height:22,borderRadius:6}}/><Text style={st.wordmark}>ticket<Text style={{color:T.blue}}>master</Text></Text></View>;}
function WalletButton({game,go}:{game:any;go:P['go']}){
 const n=A.ticketWallet(game).filter((t:any)=>t.status!=='attended').length;
 return <Pressable accessibilityRole="button" accessibilityLabel={`My tickets${n?`, ${n} upcoming`:''}`} hitSlop={8} onPress={()=>go({name:'tmTickets'})} style={st.iconButton}>
  <Ionicons name="ticket-outline" size={22} color={T.text}/>{n?<View style={st.badge}><Text style={st.badgeText}>{n}</Text></View>:null}
 </Pressable>;
}

// ---------- Home: discover ----------
type Sort='trending'|'grossing'|'fast'|'new';
const SORTS:{id:Sort;label:string}[]=[{id:'trending',label:'Trending'},{id:'grossing',label:'Top grossing'},{id:'fast',label:'Selling fast'},{id:'new',label:'Just announced'}];
export function TicketMasterApp({game,go,back}:P){
 const events=useEvents(game),{width}=useWindowDimensions(),w=Math.min(width,760);
 const [query,setQuery]=useState(''),[region,setRegion]=useState('All'),[sort,setSort]=useState<Sort>('trending');
 const regions=['All',...Array.from(new Set(events.flatMap((e:any)=>e.shows.filter((x:any)=>x.status!=='played').map((x:any)=>x.region)))).sort() as string[]];
 const q=query.trim().toLowerCase();
 const matches=(e:any)=>(!q||[e.name,e.artist,...e.shows.map((x:any)=>x.venue)].some(t=>String(t).toLowerCase().includes(q)))&&(region==='All'||e.shows.some((x:any)=>x.region===region&&x.status!=='played'));
 const open=events.filter((e:any)=>!e.finished&&matches(e));
 const list=sort==='grossing'?events.filter(matches).sort((a:any,b:any)=>b.gross-a.gross):sort==='fast'?[...open].sort((a:any,b:any)=>b.selling-a.selling):sort==='new'?[...open].reverse():[...open].sort((a:any,b:any)=>b.lastWeek-a.lastWeek);
 const featured=!q&&region==='All'?[...events].filter((e:any)=>!e.finished&&!e.isPlayer).sort((a:any,b:any)=>b.lastWeek-a.lastWeek)[0]:null;
 const mine=events.filter((e:any)=>e.isPlayer).reverse();
 return <View style={st.screen}>
  <TopBar onBack={back} right={<WalletButton game={game} go={go}/>}/>
  <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:40}} keyboardShouldPersistTaps="handled">
   <View style={st.search}><Ionicons name="search" size={18} color={T.sub}/><TextInput accessibilityLabel="Search artists, tours and venues" value={query} onChangeText={setQuery} placeholder="Search artists, tours, venues" placeholderTextColor={T.dim} style={st.searchInput}/>{query?<Pressable accessibilityLabel="Clear search" onPress={()=>setQuery('')}><Ionicons name="close-circle" size={18} color={T.sub}/></Pressable>:null}</View>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chipRow}>{regions.map(r=><Pressable key={r} accessibilityRole="button" accessibilityState={{selected:region===r}} onPress={()=>{tapHaptic('selection');setRegion(r);}} style={[st.chip,region===r&&st.chipOn]}>{r==='All'?<Ionicons name="earth" size={13} color={region===r?'#fff':T.sub} style={{marginRight:4}}/>:null}<Text style={[st.chipText,region===r&&{color:'#fff'}]}>{r==='All'?'All regions':r}</Text></Pressable>)}</ScrollView>
   {featured?<Pressable accessibilityRole="button" accessibilityLabel={`Featured: ${featured.name} by ${featured.artist}`} onPress={()=>go({name:'tmEvent',id:featured.id})} style={st.hero}>
    <Image source={tourArt(featured)} style={{width:w-32,height:220}} resizeMode="cover"/>
    <LinearGradient colors={['rgba(10,16,32,0)','rgba(10,16,32,.95)']} style={StyleSheet.absoluteFill}/>
    <View style={st.heroBody}>
     <View style={st.heroTag}><Ionicons name="flame" size={12} color="#fff"/><Text style={st.heroTagText}>#1 THIS WEEK</Text></View>
     <Text numberOfLines={2} style={st.heroTitle}>{featured.name}</Text>
     <Text style={st.heroArtist}>{featured.artist} · {featured.shows.filter((x:any)=>x.status!=='played').length} dates left</Text>
     <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:12}}>
      <Text style={st.heroFrom}>{featured.from!=null?`From ${money(featured.from)}`:'Sold out'}</Text>
      <View style={st.primarySmall}><Text style={st.primaryText}>Find tickets</Text></View>
     </View>
    </View>
   </Pressable>:null}
   {mine.length&&!q?<>
    <Text style={st.section}>Your tours</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:12}}>{mine.map((e:any)=><Pressable key={e.id} accessibilityRole="button" accessibilityLabel={`${e.name}, ${fmt(e.sold)} of ${fmt(e.capacity)} tickets sold`} onPress={()=>go({name:'tmEvent',id:e.id})} style={st.mineCard}>
     <Image source={tourArt(e)} style={{width:'100%',height:90}} resizeMode="cover"/>
     <View style={{padding:12,gap:6}}><Text numberOfLines={1} style={st.cardTitle}>{e.name}</Text><Bar value={e.capacity?e.sold/e.capacity:0} color={e.finished?T.dim:T.blue}/><Text style={st.small}>{fmt(e.sold)} / {fmt(e.capacity)} sold · {money(e.gross)}</Text></View>
    </Pressable>)}</ScrollView>
   </>:null}
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[st.chipRow,{marginTop:20}]}>{SORTS.map(t=><Pressable key={t.id} accessibilityRole="tab" accessibilityState={{selected:sort===t.id}} onPress={()=>{tapHaptic('selection');setSort(t.id);}} style={[st.tab,sort===t.id&&st.tabOn]}><Text style={[st.tabText,sort===t.id&&{color:T.text}]}>{t.label}</Text></Pressable>)}</ScrollView>
   <View style={{paddingHorizontal:16,gap:10,marginTop:6}}>
    {list.slice(0,25).map((e:any,i:number)=><EventRow key={e.id} e={e} rank={sort==='trending'||sort==='grossing'?i+1:undefined} onPress={()=>go({name:'tmEvent',id:e.id})}/>)}
    {!list.length?<View style={st.empty}><Ionicons name="calendar-outline" size={34} color={T.dim}/><Text style={st.emptyTitle}>{q||region!=='All'?'No events match':'No tours on sale yet'}</Text><Text style={st.emptyBody}>{q||region!=='All'?'Try another search or region.':'Tours from you and other artists show up here once they launch.'}</Text></View>:null}
   </View>
  </ScrollView>
 </View>;
}
function EventRow({e,rank,onPress}:{e:any;rank?:number;onPress:()=>void}){
 const next=e.next||e.shows[e.shows.length-1],status=eventStatus(e);
 return <Pressable accessibilityRole="button" accessibilityLabel={`${e.name} by ${e.artist}. ${status.label}`} onPress={onPress} style={({pressed})=>[st.row,pressed&&{backgroundColor:T.raised}]}>
  {next?<DateBlock iso={next.date} dim={e.finished}/>:null}
  <View style={{flex:1,gap:3}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:6}}>{rank?<Text style={st.rank}>#{rank}</Text>:null}<Text numberOfLines={1} style={[st.cardTitle,{flex:1}]}>{e.name}</Text></View>
   <Text numberOfLines={1} style={st.rowArtist}>{e.artist}{e.isPlayer?' · You':''}</Text>
   {next?<Text numberOfLines={1} style={st.small}>{next.venue} · {next.region}</Text>:null}
   <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:4}}><Pill {...status}/><Text style={st.small}>{e.shows.length} dates{e.from!=null?` · from ${money(e.from)}`:` · ${money(e.gross)} gross`}</Text></View>
  </View>
  <Image source={tourArt(e)} style={st.rowThumb}/>
 </Pressable>;
}

// ---------- Event page: a tour and its dates ----------
const REVIEWS=[(n:string)=>`It was an amazing experience! ${n} brought so much energy.`,(n:string)=>`Absolutely loved the vibe that ${n} brought to the show!`,(n:string)=>`A memorable night made even better by ${n}'s charm.`,(n:string)=>`I can't thank ${n} enough for such a great time!`,(n:string)=>`${n} truly knows how to create an unforgettable atmosphere.`];
export function TicketEvent({game,go,back,id}:P&{id:string}){
 const events=useEvents(game),e=events.find((x:any)=>x.id===id),{width}=useWindowDimensions();
 const [showPast,setShowPast]=useState(false),[mine,setMine]=useState<any[]>([]),[text,setText]=useState(''),[liked,setLiked]=useState(false);
 if(!e)return <View style={st.screen}><TopBar title="Event" onBack={back}/><View style={st.empty}><Text style={st.emptyTitle}>This event is gone.</Text></View></View>;
 const upcoming=e.shows.filter((x:any)=>x.status!=='played'),past=e.shows.filter((x:any)=>x.status==='played');
 const pool=game.npcs.filter((n:any)=>n.fans<3e6&&n.name!==e.artist);
 const reviews=past.length?Array.from({length:3},(_,i)=>({id:`${id}r${i}`,author:pickSeed<any>(`${id}a${i}`,pool.length?pool:game.npcs)?.name||'Fan',content:pickSeed(`${id}c${i}`,REVIEWS)(e.artist),rating:Math.floor(seed(`${id}s${i}`)*2)+4,time:`${Math.floor(seed(`${id}t${i}`)*7)+1}d ago`})):[];
 const avatar=e.isPlayer?playerAvatar(game):null;
 return <View style={st.screen}>
  <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:40}} keyboardShouldPersistTaps="handled">
   <View>
    <Image source={tourArt(e)} style={{width:Math.min(width,760),height:260}} resizeMode="cover"/>
    <LinearGradient colors={['rgba(10,16,32,.55)','rgba(10,16,32,0)','rgba(10,16,32,1)']} style={StyleSheet.absoluteFill}/>
    <View style={[st.topBar,{position:'absolute',top:0,left:0,right:0}]}>
     <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={back} style={st.glassButton}><Ionicons name="chevron-back" size={22} color="#fff"/></Pressable>
     <View style={{flex:1}}/>
     <Pressable accessibilityRole="button" accessibilityLabel={liked?'Remove from favorites':'Add to favorites'} hitSlop={10} onPress={()=>{tapHaptic('selection');setLiked(!liked);}} style={st.glassButton}><Ionicons name={liked?'heart':'heart-outline'} size={20} color={liked?T.red:'#fff'}/></Pressable>
    </View>
    <View style={{position:'absolute',left:16,right:16,bottom:12}}>
     <View style={{flexDirection:'row',gap:6,marginBottom:8}}><Pill {...eventStatus(e)}/>{e.genre?<View style={st.genre}><Text style={st.genreText}>{e.genre}</Text></View>:null}</View>
     <Text style={st.eventTitle}>{e.name}</Text>
    </View>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel={`Artist: ${e.artist}`} onPress={()=>go({name:'tmArtist',id:e.artistId})} style={st.artistRow}>
    <Avatar name={e.artist} uri={avatar} size={40}/>
    <View style={{flex:1}}><Text style={st.cardTitle}>{e.artist}</Text><Text style={st.small}>{e.isPlayer?'Your tour':'Headliner'}</Text></View>
    <Ionicons name="chevron-forward" size={18} color={T.sub}/>
   </Pressable>
   <View style={st.stats}>
    {[['Dates',String(e.shows.length)],['Tickets sold',fmt(e.sold)],['Gross',`$${fmt(e.gross)}`]].map(([l,v])=><View key={l} style={st.stat}><Text style={st.statValue}>{v}</Text><Text style={st.statLabel}>{l}</Text></View>)}
   </View>
   {e.isPlayer?<View style={st.notice}><Ionicons name="mic" size={18} color={T.blue}/><Text style={st.noticeText}>You're headlining. Fans buy tickets every week until each show night. Tap a date to see how each section is selling.</Text></View>:null}
   <Text style={st.section}>{upcoming.length?'Upcoming dates':'All dates have been played'}</Text>
   <View style={{paddingHorizontal:16,gap:10}}>
    {upcoming.map((x:any)=><ShowRow key={x.id} x={x} owner={e.isPlayer} onPress={()=>go({name:'tmSeats',id:`${e.id}~${x.id}`})}/>)}
   </View>
   {past.length?<>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:showPast}} onPress={()=>setShowPast(!showPast)} style={st.expander}><Text style={st.expanderText}>{showPast?'Hide':'Show'} {past.length} past {past.length===1?'date':'dates'}</Text><Ionicons name={showPast?'chevron-up':'chevron-down'} size={16} color={T.blue}/></Pressable>
    {showPast?<View style={{paddingHorizontal:16,gap:10}}>{past.map((x:any)=><ShowRow key={x.id} x={x} owner={e.isPlayer} onPress={()=>go({name:'tmSeats',id:`${e.id}~${x.id}`})}/>)}</View>:null}
   </>:null}
   <Text style={st.section}>Fan reviews</Text>
   <View style={{paddingHorizontal:16,gap:12}}>
    <View style={st.reviewBox}><Avatar name={game.player.name} uri={playerAvatar(game)} size={30}/><TextInput accessibilityLabel="Write a review" style={st.reviewInput} placeholder="How was the show?" placeholderTextColor={T.dim} value={text} onChangeText={setText}/><Pressable accessibilityLabel="Post review" hitSlop={8} onPress={()=>{if(!text.trim())return;setMine([{id:`m${mine.length}`,author:game.player.name,content:text.trim(),rating:5,time:'Just now',player:true},...mine]);setText('');}}><Ionicons name="send" size={20} color={text.trim()?T.blue:T.dim}/></Pressable></View>
    {[...mine,...reviews].map((r:any)=><View key={r.id} style={st.review}>
     <Avatar name={r.author} uri={r.player?playerAvatar(game):null} size={30}/>
     <View style={{flex:1,gap:3}}><View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={st.reviewAuthor}>{r.author}</Text><Text style={st.small}>{r.time}</Text></View><View style={{flexDirection:'row'}}>{[0,1,2,3,4].map(i=><Ionicons key={i} name={i<r.rating?'star':'star-outline'} size={13} color={T.gold}/>)}</View><Text style={st.reviewText}>{r.content}</Text></View>
    </View>)}
    {!mine.length&&!reviews.length?<Text style={st.small}>Reviews open after the first show.</Text>:null}
   </View>
  </ScrollView>
 </View>;
}
function ShowRow({x,owner,onPress}:{x:any;owner:boolean;onPress:()=>void}){
 const status=showStatus(x),played=x.status==='played';
 return <Pressable accessibilityRole="button" accessibilityLabel={`${day(x.date).long}, ${x.venue}. ${status.label}`} onPress={onPress} style={({pressed})=>[st.row,pressed&&{backgroundColor:T.raised}]}>
  <DateBlock iso={x.date} dim={played}/>
  <View style={{flex:1,gap:4}}>
   <Text numberOfLines={1} style={st.cardTitle}>{x.venue}</Text>
   <Text numberOfLines={1} style={st.small}>{x.region} · {fmt(x.capacity)} capacity</Text>
   {owner||played?<View style={{gap:4,marginTop:2}}><Bar value={fill(x)} color={played?T.dim:status.color}/><Text style={st.small}>{fmt(x.sold)} sold{played?` · ${money(x.sold*x.price)} gross`:` · ${Math.round(fill(x)*100)}%`}</Text></View>:<Pill {...status}/>}
  </View>
  <View style={{alignItems:'flex-end',gap:4}}>
   {!played&&!owner&&status.label!=='Sold out'?<><Text style={st.small}>from</Text><Text style={st.price}>{money(A.cheapestSeat(x))}</Text></>:null}
   <Ionicons name="chevron-forward" size={18} color={T.sub}/>
  </View>
 </Pressable>;
}

// ---------- Seats: venue map, tiers, quantity and checkout ----------
const TIER_COLORS=['#E8C46A','#FF4F9A','#2B6CFF','#7B5CFF','#22B8CF'];
export function TicketSeats({game,act,go,back,id}:P&{id:string}){
 const events=useEvents(game),{e,show}=findShow(events,id);
 const [tierId,setTierId]=useState<string|null>(null),[qty,setQty]=useState(2),[step,setStep]=useState<'seats'|'checkout'|'done'>('seats'),[ticket,setTicket]=useState<any>(null);
 if(!e||!show)return <View style={st.screen}><TopBar title="Tickets" onBack={back}/><View style={st.empty}><Text style={st.emptyTitle}>This date is gone.</Text></View></View>;
 const {layout,tiers}=A.showTiers(show),played=show.status==='played',canBuy=!e.isPlayer&&!played;
 const tier=tiers.find((t:any)=>t.id===tierId)||null,maxQty=Math.min(A.TICKET_FEE.limit,tier?.left||A.TICKET_FEE.limit),n=Math.min(qty,Math.max(1,maxQty));
 const bill=tier?A.ticketTotal(tier.price,n):null,d=day(show.date);
 if(step==='done'&&ticket)return <View style={st.screen}>
  <TopBar title="You're in!" onBack={()=>{setStep('seats');setTicket(null);}}/>
  <ScrollView contentContainerStyle={{padding:16,gap:16}}>
   <View style={{alignItems:'center',gap:6,paddingVertical:8}}><View style={st.check}><Ionicons name="checkmark" size={34} color="#fff"/></View><Text style={st.eventTitle}>Order confirmed</Text><Text style={st.small}>Order #{ticket.order} · {money(ticket.total)} paid</Text></View>
   <TicketStub t={{...ticket,status:'upcoming'}}/>
   <Pressable accessibilityRole="button" onPress={()=>go({name:'tmTickets'})} style={st.primary}><Text style={st.primaryText}>View My Tickets</Text></Pressable>
   <Pressable accessibilityRole="button" onPress={back} style={st.secondary}><Text style={st.secondaryText}>Back to event</Text></Pressable>
  </ScrollView>
 </View>;
 if(step==='checkout'&&tier&&bill)return <View style={st.screen}>
  <TopBar title="Checkout" subtitle={e.name} onBack={()=>setStep('seats')}/>
  <ScrollView contentContainerStyle={{padding:16,gap:14,paddingBottom:120}}>
   <View style={st.panel}>
    <View style={{flexDirection:'row',gap:12,alignItems:'center'}}><Image source={tourArt(e)} style={{width:56,height:56,borderRadius:10}}/><View style={{flex:1}}><Text numberOfLines={1} style={st.cardTitle}>{e.name}</Text><Text style={st.rowArtist}>{e.artist}</Text><Text style={st.small}>{d.long} · {show.venue}</Text></View></View>
    <View style={st.divider}/>
    <Line label={`${tier.name} × ${n}`} value={money(bill.sub)}/>
    <Line label={`Service fees (${Math.round(A.TICKET_FEE.service*100)}%) and facility charge`} value={money(bill.fees)}/>
    <View style={st.divider}/>
    <Line label="Total" value={money(bill.total)} strong/>
   </View>
   <View style={st.panel}>
    <Text style={st.panelLabel}>PAY WITH</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={st.payIcon}><Ionicons name="wallet" size={18} color="#fff"/></View><View style={{flex:1}}><Text style={st.cardTitle}>Your balance</Text><Text style={[st.small,game.player.money<bill.total&&{color:T.red}]}>{money(game.player.money)} available</Text></View><Ionicons name="checkmark-circle" size={20} color={T.green}/></View>
   </View>
   <View style={st.panel}>
    <Text style={st.panelLabel}>DELIVERY</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={[st.payIcon,{backgroundColor:T.blueSoft}]}><Ionicons name="phone-portrait-outline" size={18} color={T.blue}/></View><View style={{flex:1}}><Text style={st.cardTitle}>Mobile tickets</Text><Text style={st.small}>Saved to My Tickets right away</Text></View></View>
   </View>
   <Text style={[st.small,{textAlign:'center'}]}>All sales final. Tickets are for your own night out and don't change the show's sales.</Text>
  </ScrollView>
  <View style={st.footer}>
   <View style={{flex:1}}><Text style={st.small}>Total</Text><Text style={st.footerPrice}>{money(bill.total)}</Text></View>
   <Pressable accessibilityRole="button" accessibilityLabel={`Place order for ${money(bill.total)}`} onPress={()=>{const t=act(g=>A.buyTickets(g,{tourId:e.id,showId:show.id,tierId:tier.id,qty:n}));if(t&&t!==true){tapHaptic('action');setTicket(t);setStep('done');}}} style={[st.primary,{paddingHorizontal:28}]}><Text style={st.primaryText}>Place order</Text></Pressable>
  </View>
 </View>;
 return <View style={st.screen}>
  <TopBar title={show.venue} subtitle={`${d.long} · ${show.region}`} onBack={back}/>
  <ScrollView contentContainerStyle={{paddingBottom:120}}>
   <View style={st.eventStrip}><Image source={tourArt(e)} style={{width:44,height:44,borderRadius:8}}/><View style={{flex:1}}><Text numberOfLines={1} style={st.cardTitle}>{e.name}</Text><Text style={st.rowArtist}>{e.artist}</Text></View><Pill {...showStatus(show)}/></View>
   <VenueMap layout={layout} tiers={tiers} selected={tierId} onSelect={canBuy?(t:string)=>{tapHaptic('selection');setTierId(t);}:undefined}/>
   {e.isPlayer?<View style={st.notice}><Ionicons name="stats-chart" size={18} color={T.blue}/><Text style={st.noticeText}>{played?`Played to ${fmt(show.sold)} fans out of ${fmt(show.capacity)}.`:`${fmt(show.sold)} of ${fmt(show.capacity)} sold so far. Front sections sell first.`}</Text></View>:played?<View style={st.notice}><Ionicons name="time-outline" size={18} color={T.sub}/><Text style={st.noticeText}>This show already happened. {fmt(show.sold)} fans were there.</Text></View>:null}
   <Text style={st.section}>{canBuy?'Choose your seats':'Sections'}</Text>
   <View style={{paddingHorizontal:16,gap:10}}>
    {tiers.map((t:any,i:number)=>{const out=t.left<=0,on=tierId===t.id,few=!out&&t.left<=Math.max(8,t.seats*.08);return <Pressable key={t.id} disabled={!canBuy||out} accessibilityRole="radio" accessibilityState={{selected:on,disabled:!canBuy||out}} accessibilityLabel={`${t.name}, ${money(t.price)}, ${out?'sold out':`${t.left} left`}`} onPress={()=>{tapHaptic('selection');setTierId(t.id);}} style={[st.tier,on&&{borderColor:T.blue,backgroundColor:T.blueSoft},(out&&canBuy)&&{opacity:.45}]}>
     <View style={[st.swatch,{backgroundColor:TIER_COLORS[i%TIER_COLORS.length]}]}/>
     <View style={{flex:1,gap:4}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text style={st.cardTitle}>{t.name}</Text>{t.vip?<Ionicons name="star" size={12} color={T.gold}/>:null}</View>
      <Text style={st.small}>{t.vip?'Best seats, early entry and a merch bundle':canBuy?(out?'Sold out':few?`Only ${t.left} left`:`${fmt(t.left)} available`):`${fmt(t.seats-t.left)} / ${fmt(t.seats)} sold`}</Text>
      {!canBuy?<Bar value={t.seats?(t.seats-t.left)/t.seats:0} color={TIER_COLORS[i%TIER_COLORS.length]} height={4}/>:null}
     </View>
     <Text style={st.price}>{money(t.price)}</Text>
    </Pressable>;})}
   </View>
   {canBuy?<View style={st.qtyRow}>
    <Text style={st.cardTitle}>Tickets</Text>
    <View style={st.stepper}>
     <Pressable accessibilityRole="button" accessibilityLabel="Fewer tickets" disabled={n<=1} onPress={()=>setQty(Math.max(1,n-1))} style={[st.stepButton,n<=1&&{opacity:.35}]}><Ionicons name="remove" size={18} color={T.text}/></Pressable>
     <Text accessibilityLiveRegion="polite" style={st.qty}>{n}</Text>
     <Pressable accessibilityRole="button" accessibilityLabel="More tickets" disabled={n>=maxQty} onPress={()=>setQty(Math.min(maxQty,n+1))} style={[st.stepButton,n>=maxQty&&{opacity:.35}]}><Ionicons name="add" size={18} color={T.text}/></Pressable>
    </View>
   </View>:null}
  </ScrollView>
  {canBuy?<View style={st.footer}>
   <View style={{flex:1}}><Text style={st.small}>{tier?`${n} × ${tier.name}`:'Pick a section'}</Text><Text style={st.footerPrice}>{bill?money(bill.total):'—'}</Text>{bill?<Text style={st.small}>incl. {money(bill.fees)} fees</Text>:null}</View>
   <Pressable accessibilityRole="button" accessibilityState={{disabled:!tier}} disabled={!tier} onPress={()=>setStep('checkout')} style={[st.primary,{paddingHorizontal:28},!tier&&{opacity:.4}]}><Text style={st.primaryText}>Continue</Text></Pressable>
  </View>:null}
 </View>;
}
function Line({label,value,strong}:{label:string;value:string;strong?:boolean}){return <View style={{flexDirection:'row',justifyContent:'space-between',gap:12,paddingVertical:4}}><Text style={[strong?st.cardTitle:st.small,{flex:1}]}>{label}</Text><Text style={strong?st.footerPrice:[st.small,{color:T.text}]}>{value}</Text></View>;}

// A stage with the room's sections fanning out behind it, each tinted by how full it is.
function VenueMap({layout,tiers,selected,onSelect}:{layout:string;tiers:any[];selected:string|null;onSelect?:(id:string)=>void}){
 const {width}=useWindowDimensions(),w=Math.min(width,760)-32,rings=tiers.filter((t:any)=>!t.vip),vip=tiers.find((t:any)=>t.vip);
 const area=(t:any,i:number)=>{const color=TIER_COLORS[(i+1)%TIER_COLORS.length],out=t.left<=0,on=selected===t.id,inner=.34+i*(.66/Math.max(1,rings.length));
  return <Pressable key={t.id} disabled={!onSelect||out} accessibilityRole="button" accessibilityLabel={`${t.name} on the map`} onPress={()=>onSelect?.(t.id)} style={{alignItems:'center'}}>
   <View style={[st.ring,{width:w*Math.min(1,inner+.2),borderColor:on?'#fff':color,backgroundColor:out?'#1E2740':`${color}${on?'66':'33'}`}]}>
    <Text style={[st.ringText,out&&{color:T.dim}]}>{t.name}{out?' · sold out':''}</Text>
   </View>
  </Pressable>;};
 return <View style={st.map}>
  <Text style={st.mapLabel}>{layout.toUpperCase()}</Text>
  <View style={[st.stage,{width:w*.42}]}><Text style={st.stageText}>STAGE</Text></View>
  {vip?<Pressable disabled={!onSelect||vip.left<=0} accessibilityRole="button" accessibilityLabel="VIP package on the map" onPress={()=>onSelect?.(vip.id)} style={[st.vipPad,selected==='vip'&&{borderColor:'#fff'},vip.left<=0&&{opacity:.4}]}><Ionicons name="star" size={10} color="#1a1300"/><Text style={st.vipText}>VIP</Text></Pressable>:null}
  <View style={{gap:6,alignItems:'center',marginTop:6}}>{rings.map(area)}</View>
 </View>;
}

// ---------- My tickets ----------
function Barcode({code}:{code:string}){
 const bars=Array.from({length:44},(_,i)=>1+Math.floor(seed(`${code}${i}`)*3));
 return <View accessible accessibilityLabel={`Ticket code ${code}`} style={{flexDirection:'row',height:44,alignItems:'stretch',justifyContent:'center',gap:2}}>{bars.map((b,i)=><View key={i} style={{width:b,backgroundColor:i%7===3?'transparent':'#0A1020'}}/>)}</View>;
}
function TicketStub({t}:{t:any}){
 const d=day(t.date),past=t.status==='attended';
 return <View style={[st.stub,past&&{opacity:.6}]}>
  <LinearGradient colors={past?['#3A4560','#262F48']:['#2B6CFF','#7B3CFF']} start={{x:0,y:0}} end={{x:1,y:1}} style={st.stubTop}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'}}>
    <View style={{flex:1}}><Text style={st.stubArtist}>{t.artist.toUpperCase()}</Text><Text numberOfLines={2} style={st.stubTour}>{t.tour}</Text></View>
    <View style={st.stubQty}><Text style={st.stubQtyText}>×{t.qty}</Text></View>
   </View>
   <View style={{flexDirection:'row',gap:18,marginTop:14}}>
    <View><Text style={st.stubLabel}>DATE</Text><Text style={st.stubValue}>{d.weekday}, {d.month} {d.date}</Text></View>
    <View style={{flex:1}}><Text style={st.stubLabel}>VENUE</Text><Text numberOfLines={1} style={st.stubValue}>{t.venue}</Text></View>
   </View>
  </LinearGradient>
  <View style={st.perforation}><View style={[st.notch,{left:-10}]}/><View style={st.dash}/><View style={[st.notch,{right:-10}]}/></View>
  <View style={st.stubBottom}>
   <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:12}}>
    <View><Text style={st.stubLabelDark}>SECTION</Text><Text style={st.stubValueDark}>{t.tier}</Text></View>
    <View style={{alignItems:'flex-end'}}><Text style={st.stubLabelDark}>{past?'STATUS':'REGION'}</Text><Text style={st.stubValueDark}>{past?'Attended':t.region}</Text></View>
   </View>
   <Barcode code={t.order}/>
   <Text style={st.stubCode}>#{t.order}</Text>
  </View>
 </View>;
}
export function MyTickets({game,go,back}:P){
 const wallet=A.ticketWallet(game),[tab,setTab]=useState<'upcoming'|'past'>('upcoming');
 const list=wallet.filter((t:any)=>tab==='past'?t.status==='attended':t.status!=='attended').sort((a:any,b:any)=>tab==='past'?b.week-a.week:a.week-b.week);
 const spent=wallet.reduce((n:number,t:any)=>n+t.total,0);
 return <View style={st.screen}>
  <TopBar title="My Tickets" onBack={back}/>
  <View style={[st.chipRow,{paddingTop:4}]}>{(['upcoming','past'] as const).map(k=><Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:tab===k}} onPress={()=>setTab(k)} style={[st.tab,tab===k&&st.tabOn]}><Text style={[st.tabText,tab===k&&{color:T.text}]}>{k==='upcoming'?'Upcoming':'Past'} ({wallet.filter((t:any)=>k==='past'?t.status==='attended':t.status!=='attended').length})</Text></Pressable>)}</View>
  <ScrollView contentContainerStyle={{padding:16,gap:16,paddingBottom:40}}>
   {list.map((t:any)=><TicketStub key={t.id} t={t}/>)}
   {!list.length?<View style={st.empty}><Ionicons name="ticket-outline" size={38} color={T.dim}/><Text style={st.emptyTitle}>{tab==='past'?'No past shows yet':'No upcoming tickets'}</Text><Text style={st.emptyBody}>{tab==='past'?'Shows you go to land here after the night.':'Catch another artist live. Tickets you buy show up here.'}</Text>{tab==='upcoming'?<Pressable accessibilityRole="button" onPress={back} style={[st.primary,{marginTop:12,paddingHorizontal:24}]}><Text style={st.primaryText}>Browse events</Text></Pressable>:null}</View>:null}
   {wallet.length?<Text style={[st.small,{textAlign:'center'}]}>{wallet.reduce((n:number,t:any)=>n+t.qty,0)} tickets bought · {money(spent)} spent</Text>:null}
  </ScrollView>
 </View>;
}

// ---------- Artist page: their tours ----------
export function TicketArtist({game,go,back,id}:P&{id:string}){
 const events=useEvents(game),isPlayer=id==='player',npc=isPlayer?null:game.npcs.find((n:any)=>String(n.id)===id);
 const tours=events.filter((e:any)=>e.artistId===id).sort((a:any,b:any)=>Number(a.finished)-Number(b.finished)||b.gross-a.gross);
 const name=isPlayer?game.player.name:npc?.name||tours[0]?.artist||'Artist',gross=tours.reduce((n:number,e:any)=>n+e.gross,0),fans=tours.reduce((n:number,e:any)=>n+e.sold,0);
 return <View style={st.screen}>
  <TopBar title={name} onBack={back}/>
  <ScrollView contentContainerStyle={{paddingBottom:40}}>
   <View style={{alignItems:'center',gap:8,paddingVertical:18}}>
    <Avatar name={name} uri={isPlayer?playerAvatar(game):null} size={92}/>
    <Text style={st.eventTitle}>{name}</Text>
    <Text style={st.small}>{[npc?.genre||(isPlayer?game.genre?.last:''),npc?.fans?`${fmt(npc.fans)} fans`:''].filter(Boolean).join(' · ')}</Text>
   </View>
   <View style={st.stats}>
    {[['Tours',String(tours.length)],['Tickets sold',fmt(fans)],['Gross',`$${fmt(gross)}`]].map(([l,v])=><View key={l} style={st.stat}><Text style={st.statValue}>{v}</Text><Text style={st.statLabel}>{l}</Text></View>)}
   </View>
   <Text style={st.section}>Tours</Text>
   <View style={{paddingHorizontal:16,gap:10}}>
    {tours.map((e:any)=><EventRow key={e.id} e={e} onPress={()=>go({name:'tmEvent',id:e.id})}/>)}
    {!tours.length?<Text style={st.small}>No tours yet.</Text>:null}
   </View>
  </ScrollView>
 </View>;
}

const st=StyleSheet.create({
 screen:{flex:1,backgroundColor:T.bg},
 topBar:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:10,gap:8},
 iconButton:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:T.card},
 glassButton:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(10,16,32,.55)'},
 topTitle:{color:T.text,fontSize:16,fontWeight:'800'},topSub:{color:T.sub,fontSize:11,marginTop:1},
 wordmark:{color:T.text,fontSize:19,fontWeight:'900',fontStyle:'italic',letterSpacing:-.5},
 badge:{position:'absolute',top:-2,right:-2,minWidth:16,height:16,borderRadius:8,backgroundColor:T.red,alignItems:'center',justifyContent:'center',paddingHorizontal:3},badgeText:{color:'#fff',fontSize:10,fontWeight:'800'},
 search:{flexDirection:'row',alignItems:'center',gap:8,marginHorizontal:16,marginTop:4,paddingHorizontal:14,height:44,borderRadius:12,backgroundColor:T.card,borderWidth:1,borderColor:T.line},
 searchInput:{flex:1,color:T.text,fontSize:15,paddingVertical:0},
 chipRow:{flexDirection:'row',gap:8,paddingHorizontal:16,paddingVertical:12},
 chip:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,height:32,borderRadius:16,borderWidth:1,borderColor:T.line,backgroundColor:T.card},chipOn:{backgroundColor:T.blue,borderColor:T.blue},chipText:{color:T.sub,fontSize:13,fontWeight:'600'},
 tab:{paddingHorizontal:4,paddingVertical:8,marginRight:12,borderBottomWidth:2,borderBottomColor:'transparent'},tabOn:{borderBottomColor:T.blue},tabText:{color:T.dim,fontSize:15,fontWeight:'800'},
 hero:{marginHorizontal:16,marginTop:4,borderRadius:18,overflow:'hidden',backgroundColor:T.card},
 heroBody:{position:'absolute',left:16,right:16,bottom:16},
 heroTag:{flexDirection:'row',alignItems:'center',gap:4,alignSelf:'flex-start',backgroundColor:T.red,paddingHorizontal:8,paddingVertical:3,borderRadius:6,marginBottom:8},heroTagText:{color:'#fff',fontSize:10,fontWeight:'900',letterSpacing:.6},
 heroTitle:{color:'#fff',fontSize:24,fontWeight:'900',lineHeight:28},heroArtist:{color:'#D5DCEE',fontSize:14,marginTop:4},heroFrom:{color:'#fff',fontSize:16,fontWeight:'800'},
 primarySmall:{backgroundColor:T.blue,paddingHorizontal:16,paddingVertical:9,borderRadius:10},
 section:{color:T.text,fontSize:19,fontWeight:'900',marginTop:24,marginBottom:12,paddingHorizontal:16},
 mineCard:{width:200,borderRadius:14,overflow:'hidden',backgroundColor:T.card,borderWidth:1,borderColor:T.line},
 cardTitle:{color:T.text,fontSize:15,fontWeight:'800'},small:{color:T.sub,fontSize:12},rowArtist:{color:'#C9D2E8',fontSize:13,fontWeight:'600'},
 rank:{color:T.blue,fontSize:13,fontWeight:'900'},
 row:{flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:14,backgroundColor:T.card,borderWidth:1,borderColor:T.line},
 rowThumb:{width:64,height:64,borderRadius:10},
 dateBlock:{width:52,paddingVertical:6,borderRadius:10,backgroundColor:T.blueSoft,alignItems:'center'},dateMonth:{color:T.blue,fontSize:11,fontWeight:'900',letterSpacing:.5},dateDay:{color:T.text,fontSize:21,fontWeight:'900',lineHeight:24},dateWeekday:{color:T.sub,fontSize:10,fontWeight:'700'},
 pill:{flexDirection:'row',alignItems:'center',gap:4,alignSelf:'flex-start',paddingHorizontal:7,paddingVertical:2,borderRadius:10,borderWidth:1},pillDot:{width:6,height:6,borderRadius:3},pillText:{fontSize:11,fontWeight:'800'},
 empty:{alignItems:'center',gap:6,paddingVertical:40,paddingHorizontal:24},emptyTitle:{color:T.text,fontSize:16,fontWeight:'800'},emptyBody:{color:T.sub,fontSize:13,textAlign:'center'},
 eventTitle:{color:'#fff',fontSize:26,fontWeight:'900',lineHeight:30},
 genre:{paddingHorizontal:8,paddingVertical:2,borderRadius:10,backgroundColor:'rgba(255,255,255,.15)'},genreText:{color:'#fff',fontSize:11,fontWeight:'700'},
 artistRow:{flexDirection:'row',alignItems:'center',gap:12,marginHorizontal:16,marginTop:8,padding:12,borderRadius:14,backgroundColor:T.card},
 stats:{flexDirection:'row',marginHorizontal:16,marginTop:12,borderRadius:14,backgroundColor:T.card,paddingVertical:14},
 stat:{flex:1,alignItems:'center',gap:2},statValue:{color:T.text,fontSize:18,fontWeight:'900'},statLabel:{color:T.sub,fontSize:11,fontWeight:'600'},
 notice:{flexDirection:'row',gap:10,alignItems:'flex-start',marginHorizontal:16,marginTop:12,padding:12,borderRadius:12,backgroundColor:T.blueSoft},noticeText:{flex:1,color:'#C9D2E8',fontSize:13,lineHeight:18},
 price:{color:T.text,fontSize:16,fontWeight:'900'},
 expander:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,paddingVertical:14},expanderText:{color:T.blue,fontSize:14,fontWeight:'700'},
 reviewBox:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderRadius:14,backgroundColor:T.card},reviewInput:{flex:1,color:T.text,fontSize:14,paddingVertical:4},
 review:{flexDirection:'row',gap:10},reviewAuthor:{color:T.text,fontSize:13,fontWeight:'800'},reviewText:{color:'#C9D2E8',fontSize:13,lineHeight:18},
 eventStrip:{flexDirection:'row',alignItems:'center',gap:10,marginHorizontal:16,padding:10,borderRadius:12,backgroundColor:T.card},
 map:{marginHorizontal:16,marginTop:12,paddingVertical:16,borderRadius:16,backgroundColor:'#0F1730',borderWidth:1,borderColor:T.line,alignItems:'center'},
 mapLabel:{position:'absolute',top:8,left:12,color:T.dim,fontSize:10,fontWeight:'900',letterSpacing:1},
 stage:{height:26,borderRadius:6,backgroundColor:'#F2F4FA',alignItems:'center',justifyContent:'center',marginTop:8},stageText:{color:'#0A1020',fontSize:11,fontWeight:'900',letterSpacing:2},
 vipPad:{flexDirection:'row',alignItems:'center',gap:3,marginTop:6,paddingHorizontal:10,paddingVertical:3,borderRadius:8,backgroundColor:T.gold,borderWidth:2,borderColor:'transparent'},vipText:{color:'#1a1300',fontSize:10,fontWeight:'900'},
 ring:{height:40,borderRadius:20,borderWidth:2,alignItems:'center',justifyContent:'center'},ringText:{color:'#fff',fontSize:12,fontWeight:'800'},
 tier:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:14,backgroundColor:T.card,borderWidth:1.5,borderColor:T.line},
 swatch:{width:12,height:36,borderRadius:4},
 qtyRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginHorizontal:16,marginTop:16,padding:14,borderRadius:14,backgroundColor:T.card},
 stepper:{flexDirection:'row',alignItems:'center',gap:14},stepButton:{width:34,height:34,borderRadius:17,borderWidth:1,borderColor:T.line,alignItems:'center',justifyContent:'center'},qty:{color:T.text,fontSize:18,fontWeight:'900',minWidth:20,textAlign:'center'},
 footer:{position:'absolute',left:0,right:0,bottom:0,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:12,paddingBottom:22,backgroundColor:'#0D1428',borderTopWidth:1,borderTopColor:T.line},
 footerPrice:{color:T.text,fontSize:20,fontWeight:'900'},
 primary:{backgroundColor:T.blue,paddingVertical:14,borderRadius:12,alignItems:'center',justifyContent:'center'},primaryText:{color:'#fff',fontSize:15,fontWeight:'800'},
 secondary:{paddingVertical:14,borderRadius:12,alignItems:'center',borderWidth:1,borderColor:T.line},secondaryText:{color:T.text,fontSize:15,fontWeight:'700'},
 panel:{padding:14,borderRadius:14,backgroundColor:T.card,gap:8},panelLabel:{color:T.dim,fontSize:11,fontWeight:'900',letterSpacing:1},
 divider:{height:1,backgroundColor:T.line,marginVertical:4},
 payIcon:{width:36,height:36,borderRadius:10,backgroundColor:T.green,alignItems:'center',justifyContent:'center'},
 check:{width:64,height:64,borderRadius:32,backgroundColor:T.green,alignItems:'center',justifyContent:'center'},
 stub:{borderRadius:18,overflow:'hidden',backgroundColor:'#F4F6FB'},
 stubTop:{padding:16},stubArtist:{color:'rgba(255,255,255,.8)',fontSize:11,fontWeight:'900',letterSpacing:1.2},stubTour:{color:'#fff',fontSize:20,fontWeight:'900',lineHeight:24,marginTop:2},
 stubQty:{backgroundColor:'rgba(255,255,255,.2)',borderRadius:10,paddingHorizontal:10,paddingVertical:4},stubQtyText:{color:'#fff',fontSize:14,fontWeight:'900'},
 stubLabel:{color:'rgba(255,255,255,.7)',fontSize:10,fontWeight:'800',letterSpacing:1},stubValue:{color:'#fff',fontSize:14,fontWeight:'800',marginTop:2},
 perforation:{height:20,justifyContent:'center',backgroundColor:'#F4F6FB'},notch:{position:'absolute',top:0,width:20,height:20,borderRadius:10,backgroundColor:T.bg},dash:{marginHorizontal:16,borderTopWidth:1.5,borderStyle:'dashed',borderColor:'#C5CCDD'},
 stubBottom:{paddingHorizontal:16,paddingBottom:14},stubLabelDark:{color:'#7A849C',fontSize:10,fontWeight:'800',letterSpacing:1},stubValueDark:{color:'#0A1020',fontSize:14,fontWeight:'800',marginTop:2},
 stubCode:{color:'#7A849C',fontSize:11,textAlign:'center',marginTop:6,letterSpacing:2},
});
