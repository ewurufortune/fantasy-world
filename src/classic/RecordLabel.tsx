import {useState} from 'react';
import {Image,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import {GameButton} from '../GameUI';
import {LinearGradient} from '../RoundedLinearGradient';
import Cover from '../MusicCover';
import * as Label from '../../strategy/classic-label.js';
import * as LegacyMod from '../../strategy/classic-legacy.js';
import {C,usd,s,SegmentedTabs,type P} from './ui';
import {WeekLabel} from '../../strategy/classic-dates.js';
import {ImprintCard} from './Imprint';

// The Record Label page (Career tab): your contract and how it's going, offers on the table, and past deals.
const L:any=Label,Legacy:any=LegacyMod;
const ART:Record<string,any>={
 free:require('../../assets/classic-label/free.webp'),
 distribution:require('../../assets/classic-label/distribution.webp'),
 indie:require('../../assets/classic-label/indie.webp'),
 major:require('../../assets/classic-label/major.webp'),
};
const INK:Record<string,string>={distribution:'#1f9fb0',indie:'#e2673b',major:'#b08425',free:'#d9468a'};
const pct=(n:number)=>`${Math.round(n*100)}%`;
const plural=(n:number,w:string)=>`${n} ${w}${n===1?'':'s'}`;
const OUTCOME:Record<string,string>={completed:'Completed',dropped:'Dropped',bought:'Bought out',left:'Left',declined:'Turned down'};

function Hero({type,title,subtitle,badge}:{type:string;title:string;subtitle:string;badge?:string}){
 return <View style={x.hero}>
  <Image source={ART[type]} resizeMode="cover" style={x.heroArt}/>
  <LinearGradient colors={['#00000000','#000000b3']} start={{x:0,y:0}} end={{x:0,y:1}} style={x.heroShade}>
   {badge?<View style={[x.badge,{backgroundColor:INK[type]}]}><Text style={x.badgeText}>{badge}</Text></View>:null}
   <Text style={x.heroTitle} numberOfLines={2}>{title}</Text>
   <Text style={x.heroSub} numberOfLines={2}>{subtitle}</Text>
  </LinearGradient>
 </View>;
}
function Term({label,value}:{label:string;value:string}){
 return <View style={x.term}><Text style={x.termLabel}>{label}</Text><Text style={x.termValue}>{value}</Text></View>;
}
function Progress({label,done,total,color,detail}:{label:string;done:number;total:number;color:string;detail?:string}){
 const w=total?Math.min(100,done/total*100):100;
 return <View style={{gap:5}}>
  <View style={[s.row,{justifyContent:'space-between'}]}><Text style={x.progLabel}>{label}</Text><Text style={x.progValue}>{detail||`${done} of ${total}`}</Text></View>
  <View style={x.track}><View style={[x.fill,{width:`${w}%`,backgroundColor:color}]}/></View>
 </View>;
}
function Heading({children}:{children:string}){return <Text style={x.section}>{children.toUpperCase()}</Text>;}

function Contract({game,act,setToast,c}:P&{c:any}){
 const [confirm,setConfirm]=useState(false),ink=INK[c.type];
 const releases=c.releases.map((id:string)=>C.findPackage(game,id)).filter(Boolean);
 const owesSomething=c.singles+c.albums>0;
 const status=c.shelved?`Shelved. Release something within ${plural(c.dropIn,'week')} or they’ll drop you.`
  :c.weeksLeft!=null?`${plural(c.weeksLeft,'week')} left on the deal`:'No end date. Leave whenever you like.';
 return <View style={{gap:16}}>
  <Hero type={c.type} badge={c.typeName} title={c.label} subtitle={`Signed ${WeekLabel(game,c.signedWeek)}`}/>
  {c.shelved?<View style={x.warn}><Text style={x.warnText}>{status}</Text></View>:null}
  <View style={x.terms}>
   <Term label="Advance" value={c.advance?usd(c.advance):'None'}/>
   <Term label="Your share" value={pct(c.royalty)}/>
   <Term label="Masters" value={c.masters==='label'?'Label owns':'You own'}/>
   <Term label={c.threeSixty?'Tour cut (360)':'Marketing'} value={c.threeSixty?pct(c.threeSixty):`+${c.marketing} hype`}/>
  </View>
  <View style={x.card}>
   <Heading>Progress</Heading>
   {owesSomething?<>
    {c.singles?<Progress label="Singles delivered" done={c.delivered.singles} total={c.singles} color={ink}/>:null}
    {c.albums?<Progress label="Albums delivered" done={c.delivered.albums} total={c.albums} color={ink}/>:null}
   </>:<Text style={s.caption}>You don’t owe any releases.</Text>}
   {c.advance?<Progress label="Advance recouped" done={c.recouped} total={c.advance} color="#3fa36b" detail={`${usd(c.recouped)} of ${usd(c.advance)}`}/>:null}
   {!c.shelved?<Text style={s.caption}>{status}</Text>:null}
   <Text style={s.caption}>{c.advance&&c.unrecouped?'Your share of songs released under this deal pays back the advance first. ':''}An album needs {L.ALBUM_SONGS} songs; anything shorter counts as a single.</Text>
  </View>
  {releases.length?<View style={{gap:8}}>
   <Heading>Released under this deal</Heading>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10}}>
    {releases.map((p:any)=><View key={p.id} style={{width:92,gap:4}}><Cover item={p} size={92}/><Text style={x.coverName} numberOfLines={1}>{p.name}</Text></View>)}
   </ScrollView>
  </View>:null}
  <View style={x.card}>
   <Heading>Manage</Heading>
   <View style={{gap:4}}>
    <GameButton compact label="Renegotiate your share" disabled={!!c.renegotiateBlock} onPress={()=>{const r=act(g=>L.renegotiate(g));if(r)setToast(r.text);}}/>
    <Text style={s.caption}>{c.renegotiateBlock||'Ask for a bigger share. A no costs some goodwill.'}</Text>
   </View>
   <View style={{gap:4}}>
    {confirm?<View style={[s.row,{gap:8}]}>
     <GameButton compact label="Keep the deal" onPress={()=>setConfirm(false)}/>
     <GameButton compact selected label={c.buyoutCost?`Pay ${usd(c.buyoutCost)}`:'Leave'} onPress={()=>{const r=act(g=>L.buyOut(g));setConfirm(false);if(r)setToast(r.text);}}/>
    </View>:<GameButton compact label={c.buyoutCost?`Buy out · ${usd(c.buyoutCost)}`:'Leave the deal'} onPress={()=>setConfirm(true)}/>}
    <Text style={s.caption}>{c.buyoutCost?`What’s left of the advance${c.length==='off'?'':', with a penalty and a fee for each release you still owe'}.`:'Nothing is owed, so you can walk away.'}{c.masters==='label'&&releases.length?' The label keeps the masters you made with them.':''}</Text>
   </View>
  </View>
 </View>;
}

function Offer({act,setToast,o,signed}:{act:P['act'];setToast:P['setToast'];o:any;signed?:string}){
 const owes=[o.singles?plural(o.singles,'single'):'',o.albums?plural(o.albums,'album'):''].filter(Boolean).join(' and ');
 return <View style={x.offer}>
  <Image source={ART[o.type]} style={x.offerArt}/>
  <View style={{padding:14,gap:10}}>
   <View style={{gap:2}}>
    <Text style={[x.offerKind,{color:INK[o.type]}]}>{o.renewal?'RENEWAL · ':''}{o.typeName.toUpperCase()}</Text>
    <Text style={x.offerName}>{o.label}</Text>
    <Text style={s.caption}>{o.weeksLeft?`Answer within ${plural(o.weeksLeft,'week')}.`:'Answer this week.'}</Text>
   </View>
   <View style={x.terms}>
    <Term label="Advance" value={o.advance?usd(o.advance):'None'}/>
    <Term label="Your share" value={pct(o.royalty)}/>
    <Term label="Masters" value={o.masters==='label'?'Label owns':'You own'}/>
    <Term label="You owe" value={owes||'Nothing'}/>
   </View>
   <Text style={s.caption}>{o.weeks?`Runs ${plural(o.weeks,'week')}. `:'No end date. '}{o.threeSixty?`A 360 deal: they also take ${pct(o.threeSixty)} of tour income. `:''}Every single and album gets a +{o.marketing} hype push.</Text>
   {!o.countered&&!signed?<View style={[s.row,{gap:8,flexWrap:'wrap'}]}>
    {o.advance?<GameButton compact label="Ask for more money" onPress={()=>{const r=act(g=>L.counterOffer(g,o.id,'advance'));if(r)setToast(r.text);}}/>:null}
    <GameButton compact label="Ask for a bigger share" onPress={()=>{const r=act(g=>L.counterOffer(g,o.id,'royalty'));if(r)setToast(r.text);}}/>
   </View>:<Text style={s.caption}>You’ve countered once. Sign or decline.</Text>}
   <View style={[s.row,{gap:8}]}>
    <GameButton compact label="Decline" onPress={()=>{const r=act(g=>L.declineOffer(g,o.id));if(r)setToast(r.text);}}/>
    <GameButton compact selected label="Sign" disabled={!!signed} onPress={()=>act(g=>L.signOffer(g,o.id),`You signed with ${o.label}.`)}/>
   </View>
   {signed?<Text style={s.caption}>You’re signed to {signed}. Buy out that deal before signing another.</Text>:null}
  </View>
 </View>;
}

// Your catalogue: what your released songs earn you in a year, what a buyer would pay for them, and putting them up for
// sale (strategy/classic-legacy.js). The offer comes as a card at Next Week, and you sign at the label.
function Catalogue({game,act,setToast}:P){
 const v=Legacy.catalogueView(game),last=v.lastSale;
 if(!v.songs&&!v.albums&&!v.sold)return null;
 return <View style={x.card}>
  <Heading>Your catalogue</Heading>
  <View style={x.terms}>
   <Term label="Songs you own" value={String(v.songs)}/>
   <Term label="Albums" value={String(v.albums)}/>
   <Term label="Earns a year" value={v.weeks?usd(v.yearly):'—'}/>
   <Term label="Worth about" value={v.value?usd(v.value):'—'}/>
  </View>
  <Text style={s.caption}>Buyers pay about {v.multiple} times what your songs earn in a year{v.hits?`, a little more for ${v.hits===1?'your big hit':`your ${v.hits} big hits`}`:''}. Sell, and every song in the sale stops paying you for good. Anything you release afterwards is still yours.</Text>
  {v.labelOwned?<Text style={s.caption}>{plural(v.labelOwned,'release')} {v.labelOwned===1?'isn’t':'aren’t'} yours to sell: a label owns {v.labelOwned===1?'its master':'their masters'}.</Text>:null}
  {last?<Text style={s.caption}>{plural(last.count,'release')} already belong{last.count===1?'s':''} to {last.buyer}, sold {WeekLabel(game,last.week)} for {usd(last.price)}.</Text>:null}
  <View style={{gap:4}}>
   <GameButton compact label={v.listed!=null?'Out to buyers':`Put it up for sale · ${v.buyer}`} disabled={!v.canList} onPress={()=>{const r=act(g=>Legacy.listCatalogue(g));if(r)setToast(r.text);}}/>
   <Text style={s.caption}>{v.block||'Once it is out to buyers, their offer should reach you within a week or two, and you can still say no.'}</Text>
  </View>
 </View>;
}

export function RecordLabel(props:P){
 const {game,act}=props,v=L.labelView(game);
 return <ScrollView contentContainerStyle={[s.list,{gap:18,paddingBottom:32}]}>
  {v.contract?<Contract {...props} c={v.contract}/>:<Hero type="free" title="Free agent" subtitle="No label. Everything your songs make is yours, minus collaborators."/>}
  {v.offers.length?<View style={{gap:10}}><Heading>{v.contract?'Offers':'Offers on the table'}</Heading>{v.offers.map((o:any)=><Offer key={o.id} act={act} setToast={props.setToast} o={o} signed={v.contract?.label}/>)}</View>
   :!v.contract?<View style={x.card}><Heading>How offers come</Heading><Text style={s.body}>{v.hint}</Text><Text style={s.caption}>Label and distributor calls come in as opportunities. Take the meeting and their offer lands here. Turning one down costs nothing.</Text></View>:null}
  <Catalogue {...props}/>
  <View style={{gap:8}}>
   <Heading>Your own label</Heading>
   <ImprintCard game={game} onOpen={()=>props.go({name:'imprint'})}/>
  </View>
  <View style={x.card}>
   <Heading>Contract length</Heading>
   <SegmentedTabs items={Object.entries(L.LENGTHS).map(([id,l]:any)=>({id,label:l.name}))} value={v.length} onChange={id=>act(g=>L.setContractLength(g,id))}/>
   <Text style={s.caption}>{L.LENGTHS[v.length].about} Applies to new offers.</Text>
  </View>
  {!v.contract?<View style={{gap:10}}>
   <Heading>Kinds of deal</Heading>
   {Object.entries(L.TYPES).map(([id,t]:any)=><View key={id} style={x.kind}><Image source={ART[id]} style={x.kindArt}/><View style={{flex:1,gap:2}}><Text style={s.cardTitle}>{t.name}</Text><Text style={s.caption}>{t.about}</Text></View></View>)}
  </View>:null}
  {v.history.length?<View style={{gap:8}}>
   <Heading>History</Heading>
   {v.history.slice(0,12).map((h:any,i:number)=><View key={i} style={x.history}>
    <View style={[x.dot,{backgroundColor:INK[h.type]}]}/>
    <View style={{flex:1}}><Text style={s.cardTitle}>{h.label}</Text><Text style={s.caption}>{L.TYPES[h.type]?.short} · {WeekLabel(game,h.week)}{h.delivered?` · ${plural(h.delivered.singles,'single')}, ${plural(h.delivered.albums,'album')}`:''}</Text></View>
    <Text style={x.outcome}>{OUTCOME[h.outcome]||h.outcome}</Text>
   </View>)}
  </View>:null}
 </ScrollView>;
}

const x=StyleSheet.create({
 hero:{aspectRatio:2,minHeight:170,borderRadius:22,overflow:'hidden',backgroundColor:'#2a1530'},
 heroArt:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},
 heroShade:{flex:1,justifyContent:'flex-end',padding:16,gap:3},
 badge:{alignSelf:'flex-start',paddingHorizontal:9,paddingVertical:4,borderRadius:9,marginBottom:4},
 badgeText:{fontSize:11,fontWeight:'900',color:'#fff',letterSpacing:.4},
 heroTitle:{fontSize:26,lineHeight:30,fontWeight:'900',color:'#fff'},
 heroSub:{fontSize:13,lineHeight:18,fontWeight:'700',color:'#ffffffd9'},
 section:{fontSize:12,fontWeight:'900',letterSpacing:1.1,color:'#6a4a7a'},
 terms:{flexDirection:'row',flexWrap:'wrap',gap:8},
 term:{flexGrow:1,flexBasis:'45%',padding:10,borderRadius:14,backgroundColor:'#f7effa',gap:2},
 termLabel:{fontSize:11,fontWeight:'800',color:'#8a6a98'},
 termValue:{fontSize:16,fontWeight:'900',color:'#3b1f48'},
 card:{padding:14,gap:12,borderRadius:20,backgroundColor:'#fff',borderWidth:1,borderColor:'#ecdcf2'},
 progLabel:{fontSize:13,fontWeight:'800',color:'#3b1f48'},
 progValue:{fontSize:12,fontWeight:'800',color:'#7b5a8e'},
 track:{height:9,borderRadius:5,backgroundColor:'#efe3f4',overflow:'hidden'},
 fill:{height:9,borderRadius:5},
 warn:{padding:12,borderRadius:14,backgroundColor:'#fff1f3',borderWidth:1,borderColor:'#f1b8c3'},
 warnText:{fontSize:13,fontWeight:'800',color:'#9b2c43'},
 coverName:{fontSize:11,fontWeight:'800',color:'#3b1f48'},
 offer:{borderRadius:20,overflow:'hidden',backgroundColor:'#fff',borderWidth:1,borderColor:'#ecdcf2'},
 offerArt:{width:'100%',height:120},
 offerKind:{fontSize:11,fontWeight:'900',letterSpacing:.6},
 offerName:{fontSize:20,fontWeight:'900',color:'#3b1f48'},
 kind:{flexDirection:'row',alignItems:'center',gap:12,padding:10,borderRadius:16,backgroundColor:'#fff',borderWidth:1,borderColor:'#ecdcf2'},
 kindArt:{width:84,height:56,borderRadius:10},
 history:{flexDirection:'row',alignItems:'center',gap:10,padding:12,borderRadius:14,backgroundColor:'#fff',borderWidth:1,borderColor:'#ecdcf2'},
 dot:{width:10,height:10,borderRadius:5},
 outcome:{fontSize:12,fontWeight:'900',color:'#7b5a8e'},
});
