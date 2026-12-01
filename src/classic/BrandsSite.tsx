import {useEffect,useRef,useState} from 'react';
import {KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from './NoticeModal';
import Text from '../CampaignText';
import TextInput from '../LocalizedTextInput';
import ProductDesigner,{ProductPreview,defaultDesign} from '../ProductDesigner';
import {InsetView} from '../SafeInsets';
import {sound} from '../audio';
import {tapHaptic} from '../haptics';
import * as Lifestyle from '../../strategy/classic-lifestyle.js';
import {usd,num,SegmentedTabs,type P} from './ui';
import {F} from './vice/theme';

// Going Live's Your Brands app: the streamer's own merch store (create a brand, design a drop, choose how many to make,
// and it sells to your audience when production finishes), plus the original lifestyle line.
// Drawn as a creator's official store on the day side of the studio look: off-white paper, ink type in DM Sans, DM Mono
// for numbers and labels, red for a drop that's live or coming, green for what's selling. It never reads as Shopping
// (./LuxuryStore.tsx, the graphite marketplace). Shown full screen; the ✕ in the browser bar closes it.
// Nothing here buys or sells cars, aircraft, yachts or homes.
const L:any=Lifestyle;
const slug=(t:string)=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const pad=(n:number)=>String(n).padStart(2,'0');

// The store's palette (names kept from the old site, roles swapped to paper): NOIR is the page, BONE the ink,
// PANEL a white card, PAPER the product shot's backdrop, CLAY the red tally, SAGE the green "selling".
const NOIR='#F4F2ED',PANEL='#FFFFFF',RAISED='#ECE9E2',LINE='#E3DFD6',BONE='#141416',PAPER='#EFECE6',MUTE='#6E6C68',CLAY='#E8402F',SAGE='#1E9E6A';
// The workroom (the create and design flow) is the same paper, one step lighter.
const ROOM='#FAF9F6',INK='#141416',INK_MUTE='#6E6C68',ROOM_LINE='#E3DFD6',CLAY_DEEP='#E8402F';

type Page={name:'labels'}|{name:'label';id:string}|{name:'piece';label:string;id:string}|{name:'original'};
type Type={display:any;script:any;serif:any};

export function BrandsSite({game,act,setToast,onClose}:P&{onClose:()=>void}){
 // display = labels and buttons, serif = names and figures, script = the mono label line. One family, no script faces.
 const type:Type={display:{fontFamily:F.caps},script:{fontFamily:F.mono},serif:{fontFamily:F.heavy}};
 const who=game.player?.name||'Your';
 const [history,setHistory]=useState<Page[]>([{name:'labels'}]);
 const [studio,setStudio]=useState<{label?:string}|null>(null);
 const scroll=useRef<any>(null);
 const view=history[history.length-1];
 const open=(v:Page,replace=false)=>{tapHaptic('selection');setHistory(h=>replace?[v]:[...h,v].slice(-12));scroll.current?.scrollTo({y:0,animated:false});};
 const back=()=>{tapHaptic('selection');setHistory(h=>h.length>1?h.slice(0,-1):h);scroll.current?.scrollTo({y:0,animated:false});};
 const labels:any[]=game.lifestyle.labels||[],original=game.lifestyle.brand;
 const labelOf=(id:string)=>labels.find(b=>b.id===id);
 const path=view.name==='labels'?'':view.name==='label'?`${slug(labelOf(view.id)?.name||'')}`:view.name==='piece'?`${slug(labelOf(view.label)?.name||'')}/${slug(labelOf(view.label)?.collections.find((c:any)=>c.id===view.id)?.name||'')}`
  :slug(original?.name||'original');
 const activeLabel=view.name==='label'?view.id:view.name==='piece'?view.label:'';
 const count=labels.length+(original?1:0);
 const home=<Labels game={game} type={type} onLabel={id=>open({name:'label',id})} onOriginal={()=>open({name:'original'})} onCreate={()=>setStudio({})}/>;
 return <View style={st.window}>
  <View style={st.browser}>
   <Pressable accessibilityRole="button" accessibilityLabel="Close Brands" hitSlop={10} onPress={()=>{tapHaptic();onClose();}} style={({pressed})=>[st.close,pressed&&{transform:[{scale:.92}]}]}><Text style={st.closeX}>✕</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Back" accessibilityState={{disabled:history.length<2}} disabled={history.length<2} hitSlop={8} onPress={back} style={st.navArrow}><Text style={[st.navArrowText,history.length<2&&{opacity:.3}]}>‹</Text></Pressable>
   <View style={st.address}><View style={st.secure}/><Text numberOfLines={1} style={st.url}>{slug(who)||'your'}.shop{path?`/${path}`:''}</Text></View>
  </View>
  <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{paddingBottom:28}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
   <View style={st.masthead}>
    <View style={{flex:1}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:6}}><View style={st.secureRed}/><Text style={[st.tagline,type.script]}>OFFICIAL STORE</Text></View>
     <Text numberOfLines={1} adjustsFontSizeToFit style={[st.wordmark,type.serif]}>{who}</Text>
     <Text style={st.wordScript}>Merch and brands, made for your chat</Text>
    </View>
    <Pressable accessibilityRole="link" accessibilityLabel={`Your brands, ${count}`} onPress={()=>open({name:'labels'},true)} style={st.countBox}>
     <Text style={[st.countNum,type.serif]}>{pad(count)}</Text>
     <Text style={[st.countLabel,type.script]}>{count===1?'BRAND':'BRANDS'}</Text>
    </Pressable>
   </View>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.navBar} contentContainerStyle={st.nav}>
    <NavItem label="Home" on={view.name==='labels'} type={type} onPress={()=>open({name:'labels'},true)}/>
    {labels.map(b=><NavItem key={b.id} label={b.name} on={activeLabel===b.id} type={type} onPress={()=>open({name:'label',id:b.id},true)}/>)}
    {original?<NavItem label="Original line" on={view.name==='original'} type={type} onPress={()=>open({name:'original'},true)}/>:null}
    <NavItem label="+ New brand" accent type={type} onPress={()=>{tapHaptic();setStudio({});}}/>
   </ScrollView>
   {view.name==='labels'?home
    :view.name==='label'&&labelOf(view.id)?<LabelPage game={game} label={labelOf(view.id)} index={labels.indexOf(labelOf(view.id))} type={type} onPiece={id=>open({name:'piece',label:view.id,id})} onDesign={()=>setStudio({label:view.id})}/>
    :view.name==='piece'&&labelOf(view.label)?<PiecePage game={game} act={act} setToast={setToast} label={labelOf(view.label)} id={view.id} type={type}/>
    :view.name==='original'&&original?<OriginalLine game={game} act={act} setToast={setToast} type={type}/>
    :home}
   <View style={st.footer}>
    <Text style={[st.footWord,type.serif]}>{who}</Text>
    <Text style={[st.footScript,type.script]}>OFFICIAL STORE</Text>
    <Text style={st.footText}>Ships from Miami · Sold to your audience</Text>
   </View>
  </ScrollView>
  <Studio game={game} act={act} setToast={setToast} open={studio} type={type} onClose={()=>setStudio(null)} onMade={(labelId,collection)=>{setStudio(null);setHistory(h=>[...h.filter(p=>!(p.name==='label'&&p.id===labelId)),{name:'label',id:labelId}]);if(collection)setToast(`“${collection}” is in production.`);}}/>
 </View>;
}

function NavItem({label,on,accent,type,onPress}:{label:string;on?:boolean;accent?:boolean;type:Type;onPress:()=>void}){
 return <Pressable accessibilityRole="tab" accessibilityState={{selected:!!on}} onPress={onPress} style={st.navItem}>
  <Text numberOfLines={1} style={[st.navText,type.display,on&&{color:BONE},accent&&{color:CLAY}]}>{label}</Text>
  <View style={[st.navDot,on&&{backgroundColor:CLAY}]}/>
 </Pressable>;
}

// ---------- your brands ----------
const statusOf=(c:any,week:number)=>c.status==='preparing'?(c.readyWeek-week<=1?'In the shops next week':`In the shops in ${c.readyWeek-week} weeks`):c.status==='selling'?'In the shops now':c.status==='sold out'?'Sold out':c.status==='cancelled'?'Cancelled':'Past collection';
const liveOf=(c:any)=>c.status==='preparing'||c.status==='selling';
const soldOf=(b:any)=>b.collections.reduce((n:number,c:any)=>n+(c.sold||0),0);

function Labels({game,type,onLabel,onOriginal,onCreate}:{game:any;type:Type;onLabel:(id:string)=>void;onOriginal:()=>void;onCreate:()=>void}){
 const labels:any[]=game.lifestyle.labels||[],original=game.lifestyle.brand,live=L.liveCollections(game);
 const sales=labels.reduce((n,b)=>n+(b.totalRevenue||0),0)+(original?.totalRevenue||0);
 const sold=labels.reduce((n,b)=>n+soldOf(b),0);
 return <View>
  <Moodboard game={game} type={type}/>
  <View style={st.stats}>
   <Stat label="TOTAL SALES" value={usd(sales)} type={type}/>
   <View style={st.statRule}/>
   <Stat label="SOLD" value={num(sold)} type={type}/>
   <View style={st.statRule}/>
   <Stat label="LIVE DROPS" value={`${live}/${L.MAX_LIVE_COLLECTIONS}`} type={type}/>
  </View>
  <View style={{paddingHorizontal:16,gap:14}}>
   <SectionHead title="Your brands" note={labels.length||original?`${labels.length+(original?1:0)} in your name`:'None yet'} type={type}/>
   {labels.length||original?<View style={st.grid}>
    {labels.map((b,i)=>{const last=b.collections[b.collections.length-1],now=b.collections.filter(liveOf).length;return <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Visit ${b.name}`} onPress={()=>onLabel(b.id)} style={({pressed})=>[st.card,{transform:[{scale:pressed?.98:1}]}]}>
     <View style={st.print}><ProductPreview type={b.type} name={b.name} design={last?.design} displayHeight={118}/></View>
     <View style={st.cardText}>
      <Text style={[st.cardEyebrow,type.script]}>{pad(i+1)} · {b.type.toUpperCase()}</Text>
      <Text numberOfLines={2} style={[st.cardName,type.serif]}>{b.name}</Text>
      <Text style={[st.fine,now?{color:SAGE}:null]}>{b.collections.length?now?`${now} live or coming`:`${b.collections.length} past ${b.collections.length===1?'collection':'collections'}`:'Design your first drop'}</Text>
     </View>
    </Pressable>;})}
    {original?<Pressable accessibilityRole="button" accessibilityLabel={`Visit ${original.name}, your original line`} onPress={onOriginal} style={({pressed})=>[st.card,{transform:[{scale:pressed?.98:1}]}]}>
     <View style={[st.print,{height:134,alignItems:'center',justifyContent:'center',backgroundColor:RAISED}]}><Monogram letter={original.name[0]?.toUpperCase()||'B'} size={72}/></View>
     <View style={st.cardText}>
      <Text style={[st.cardEyebrow,type.script]}>ORIGINAL LINE</Text>
      <Text numberOfLines={2} style={[st.cardName,type.serif]}>{original.name}</Text>
      <Text style={st.fine}>{original.products.length} {original.products.length===1?'product':'products'} · {usd(original.weeklyRevenue)} last week</Text>
     </View>
    </Pressable>:null}
   </View>:<View style={st.empty}><Text style={[st.emptyLine,type.serif]}>No brands yet</Text><Text style={[st.fine,{textAlign:'center'}]}>Hoodies, makeup, skincare, a fragrance or anything else your audience would buy with your name on it.</Text></View>}
   <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onCreate();}} style={({pressed})=>[st.cta,{transform:[{scale:pressed?.98:1}]}]}><Text style={[st.ctaText,type.display]}>Create a brand</Text></Pressable>
  </View>
 </View>;
}

// The home page's hero: the latest drop (or what you could sell) laid out flat like a store's front page.
function Moodboard({game,type}:{game:any;type:Type}){
 const labels:any[]=game.lifestyle.labels||[];
 const pieces=labels.flatMap(b=>b.collections.map((c:any)=>({type:b.type,name:b.name,design:c.design}))).reverse().slice(0,3);
 const pins=pieces.length?pieces:labels.length?labels.slice(0,3).map(b=>({type:b.type,name:b.name,design:undefined})):[{type:'Clothing',name:'',design:undefined},{type:'Makeup',name:'',design:undefined},{type:'Fragrance',name:'',design:undefined}];
 const live=L.liveCollections(game);
 return <View style={st.board}>
  <View style={{flexDirection:'row',alignItems:'center',gap:7}}>
   <View style={[st.dot,{backgroundColor:live?CLAY:MUTE}]}/>
   <Text style={[st.boardEyebrow,type.script]}>{live?`${live} DROP${live===1?'':'S'} LIVE`:`WEEK ${game.week} · NOTHING LIVE`}</Text>
  </View>
  <Text style={[st.boardLine1,type.serif]}>{pieces.length?'Your latest drops':'Your chat is your first customer'}</Text>
  <Text style={st.boardLine2}>{pieces.length?'What your audience is buying right now.':'Put your name on something and sell it to the people who watch you.'}</Text>
  <View style={st.shelf}>{pins.map((p,i)=><View key={i} style={st.shelfItem}>
   <View style={st.shelfShot}><ProductPreview type={p.type} name={p.name} design={p.design} displayHeight={92}/></View>
   <Text numberOfLines={1} style={[st.shelfText,type.script]}>{(p.name||p.type).toUpperCase()}</Text>
  </View>)}</View>
 </View>;
}

function Stat({label,value,type}:{label:string;value:string;type:Type}){
 return <View style={st.stat}><Text numberOfLines={1} adjustsFontSizeToFit style={[st.statValue,type.serif]}>{value}</Text><Text style={[st.statLabel,type.script]}>{label}</Text></View>;
}
function SectionHead({title,note,type}:{title:string;note?:string;type:Type}){
 return <View style={st.sectionHead}><Text style={[st.sectionTitle,type.display]}>{title}</Text>{note?<Text style={st.fine}>{note}</Text>:null}</View>;
}

function LabelPage({game,label,index,type,onPiece,onDesign}:{game:any;label:any;index:number;type:Type;onPiece:(id:string)=>void;onDesign:()=>void}){
 const [filter,setFilter]=useState('all');
 const full=L.liveCollections(game)>=L.MAX_LIVE_COLLECTIONS;
 const all=label.collections.slice().reverse();
 const list=all.filter((c:any)=>filter==='all'||(filter==='now'?liveOf(c):!liveOf(c)));
 return <View style={{gap:16,paddingTop:22}}>
  <View style={{alignItems:'center',paddingHorizontal:16}}>
   <Text style={[st.eyebrow,type.script]}>BRAND {pad(index+1)} · {label.type.toUpperCase()}</Text>
   <Text style={[st.pageTitle,type.serif]}>{label.name}</Text>
   <Text numberOfLines={1} style={[st.signature,type.script]}>{slug(label.name)}.shop</Text>
  </View>
  <View style={[st.stats,{marginTop:0}]}>
   <Stat label="SALES SO FAR" value={usd(label.totalRevenue||0)} type={type}/>
   <View style={st.statRule}/>
   <Stat label="SOLD" value={num(soldOf(label))} type={type}/>
   <View style={st.statRule}/>
   <Stat label="DROPS" value={String(label.collections.length)} type={type}/>
  </View>
  <View style={{paddingHorizontal:16,gap:14}}>
   <SectionHead title="Drops" note={label.collections.length?`${label.collections.filter(liveOf).length} live or coming`:undefined} type={type}/>
   {label.collections.length?<SegmentedTabs tone="ink" items={[{id:'all',label:'All'},{id:'now',label:'Live'},{id:'past',label:'Past'}]} value={filter} onChange={setFilter}/>:null}
   {list.length?<View style={st.grid}>{list.map((c:any)=><Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`View ${c.name}`} onPress={()=>onPiece(c.id)} style={({pressed})=>[st.card,{transform:[{scale:pressed?.98:1}]}]}>
    <View style={st.print}><ProductPreview type={label.type} name={label.name} design={c.design} displayHeight={132}/></View>
    <View style={st.cardText}>
     <Text style={[st.cardEyebrow,type.script]}>DROP {pad(label.collections.indexOf(c)+1)}</Text>
     <Text numberOfLines={2} style={[st.cardName,type.serif]}>{c.name}</Text>
     <View style={st.cardFoot}><Text style={[st.cardPrice,type.script]}>{usd(c.unitPrice)}</Text><Text numberOfLines={1} style={[st.cardStatus,liveOf(c)&&{color:SAGE}]}>{statusOf(c,game.week)}</Text></View>
    </View>
   </Pressable>)}</View>:label.collections.length?<Text style={[st.fine,{textAlign:'center'}]}>Nothing here yet.</Text>:<View style={st.empty}><Text style={[st.emptyLine,type.serif]}>Your first drop starts here</Text><Text style={[st.fine,{textAlign:'center'}]}>Design it, choose how many to make, and it goes on sale to your audience when production finishes.</Text></View>}
   <Pressable accessibilityRole="button" accessibilityState={{disabled:full}} disabled={full} onPress={()=>{tapHaptic();onDesign();}} style={[st.cta,full&&st.ctaOff]}><Text style={[st.ctaText,type.display,full&&{color:MUTE}]}>{full?'Too many drops live':'Design a new drop'}</Text></Pressable>
   {full?<Text style={[st.fine,{textAlign:'center'}]}>You can have {L.MAX_LIVE_COLLECTIONS} drops live at once across your brands. A space opens when one sells out or finishes selling.</Text>:null}
  </View>
 </View>;
}

function PiecePage({game,act,setToast,label,id,type}:{game:any;act:P['act'];setToast:(t:string)=>void;label:any;id:string;type:Type}){
 const c=label.collections.find((x:any)=>x.id===id);
 if(!c)return null;
 const share=c.stock?Math.min(1,c.sold/c.stock):0;
 const figures:[string,string][]=[['Sales',usd(c.revenue)],['Profit',usd(c.revenue-c.cost)],['Cost to make',usd(c.cost)],['Reviews',c.rating?`${c.rating}/10`:'Not yet']];
 return <View>
  <View style={st.stage}>
   <View style={[st.tape,{left:'40%',top:-6}]}/>
   <ProductPreview type={label.type} name={label.name} design={c.design} displayHeight={260}/>
   <View style={st.stageTag}><Text style={[st.stageTagText,type.script]}>{label.name.toUpperCase()} · DROP {pad(label.collections.indexOf(c)+1)}</Text></View>
  </View>
  <View style={st.itemBody}>
   <Text style={[st.eyebrow,{textAlign:'left'},type.script,liveOf(c)&&{color:SAGE}]}>{statusOf(c,game.week).toUpperCase()}</Text>
   <Text style={[st.itemName,type.serif]}>{c.name}</Text>
   <Text style={[st.itemPrice,type.script]}>{usd(c.unitPrice)} each</Text>
   <Text style={st.itemCopy}>{c.status==='selling'?`${num(Math.max(0,c.stock-c.sold))} left of a ${num(c.stock)} piece run.`:c.status==='preparing'?`A ${num(c.stock)} piece run, in production now.`:`A ${num(c.stock)} piece run by ${label.name}.`}</Text>
   <View style={st.meterHead}><Text style={[st.statLabel,type.script]}>SELL-THROUGH</Text><Text style={st.meterValue}>{num(c.sold)} of {num(c.stock)} · {Math.round(share*100)}%</Text></View>
   <View style={st.meter}><View style={[st.meterFill,{width:`${share*100}%`}]}/></View>
   <View style={st.figures}>{figures.map(([k,v])=><View key={k} style={st.figure}><Text style={[st.statLabel,type.script]}>{k.toUpperCase()}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={[st.figureValue,type.serif,k==='Profit'&&c.revenue-c.cost<0&&{color:CLAY}]}>{v}</Text></View>)}</View>
   {c.status==='preparing'?<Pressable accessibilityRole="button" onPress={()=>{if(act(g=>L.cancelCollection(g,label.id,c.id)))setToast(`“${c.name}” was cancelled. What you spent making it is gone.`);}} style={st.ghost}><Text style={[st.ghostText,type.display]}>Cancel production</Text></Pressable>:null}
  </View>
 </View>;
}

function OriginalLine({game,act,setToast,type}:{game:any;act:P['act'];setToast:(t:string)=>void;type:Type}){
 const b=game.lifestyle.brand;
 return <View style={{gap:14,paddingTop:22}}>
  <View style={{alignItems:'center',paddingHorizontal:16}}>
   <Text style={[st.eyebrow,type.script]}>ORIGINAL LINE · {b.category.toUpperCase()}</Text>
   <Text style={[st.pageTitle,type.serif]}>{b.name}</Text>
   <Text numberOfLines={1} style={[st.signature,type.script]}>{slug(b.name)}.shop</Text>
  </View>
  <View style={[st.stats,{marginTop:0}]}>
   <Stat label="LAST WEEK" value={usd(b.weeklyRevenue)} type={type}/>
   <View style={st.statRule}/>
   <Stat label="SALES SO FAR" value={usd(b.totalRevenue)} type={type}/>
   <View style={st.statRule}/>
   <Stat label="PRODUCTS" value={String(b.products.length)} type={type}/>
  </View>
  <View style={{paddingHorizontal:16}}>
   <Text style={[st.fine,{textAlign:'center',marginBottom:6}]}>These products keep selling every week. New collections are made under your brands.</Text>
   <SectionHead title="Products" type={type}/>
   {b.products.map((x:any,i:number)=><View key={x.id} style={st.row}>
    <Text style={[st.rowIndex,type.serif]}>{pad(i+1)}</Text>
    <View style={{flex:1,gap:2}}><Text style={[st.rowName,type.serif]}>{x.name}</Text><Text style={st.fine}>{x.quality} · {usd(x.price)} · {num(x.weeklySales?.at(-1)||0)} sold last week</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel={`Stop selling ${x.name}`} hitSlop={8} onPress={()=>{if(act(g=>L.deleteProduct(g,x.id)))setToast(`${x.name} is no longer sold.`);}}><Text style={[st.link,type.display]}>RETIRE</Text></Pressable>
   </View>)}
   {!b.products.length?<Text style={[st.fine,{textAlign:'center',marginTop:10}]}>No products left in this line.</Text>:null}
  </View>
 </View>;
}

// ---------- the workroom: create a brand, then design a collection (the campaign's Brands flow) ----------
const STEPS=['Design','How many','Review'];
function Studio({game,act,setToast,open,type,onClose,onMade}:{game:any;act:P['act'];setToast:(t:string)=>void;open:{label?:string}|null;type:Type;onClose:()=>void;onMade:(labelId:string,collection?:string)=>void}){
 const [labelId,setLabelId]=useState<string|null>(null),[name,setName]=useState(''),[kind,setKind]=useState('Clothing');
 const [draft,setDraft]=useState<any>(null),[step,setStep]=useState(0);
 useEffect(()=>{if(!open)return;setLabelId(open.label||null);setName('');setKind('Clothing');setStep(0);setDraft(open.label?{name:'',batch:'small',design:{...defaultDesign}}:null);},[open]);
 const label=(game.lifestyle.labels||[]).find((b:any)=>b.id===labelId);
 const f=label&&draft?L.collectionForecast(game,label.id,draft):null;
 const patch=(v:any)=>setDraft((d:any)=>({...d,...v}));
 function goBack(){if(!label||!draft){onClose();return;}if(step)setStep(step-1);else if(open?.label||label.collections.length)onClose();else onMade(label.id);}
 function create(){const b=act(g=>L.createLabel(g,name,kind));if(!b)return;sound('reward');setLabelId(b.id);setDraft({name:'',batch:'small',design:{...defaultDesign}});setStep(0);setToast(`${b.name} is open for business.`);}
 function next(){if(step<2){setStep(step+1);return;}const c=act(g=>L.launchCollection(g,label.id,draft));if(c){sound('reward');tapHaptic('action');onMade(label.id,c.name);}}
 return <Modal visible={!!open} animationType="slide" presentationStyle="fullScreen" onRequestClose={goBack}>
  <InsetView style={{flex:1,backgroundColor:ROOM}}>
   <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <View style={st.roomBar}>
     <Pressable accessibilityRole="button" accessibilityLabel={step||(!label&&!open?.label)?'Back':'Close'} hitSlop={10} onPress={goBack} style={st.roomIcon}><Text style={st.roomIconText}>{label&&draft&&step?'‹':'✕'}</Text></Pressable>
     <View style={{flex:1,alignItems:'center'}}>
      <Text style={[st.roomEyebrow,type.display]}>{!label?'NEW BRAND':`${label.name.toUpperCase()} · STEP ${step+1} OF ${STEPS.length}`}</Text>
      <Text numberOfLines={1} style={[st.roomTitle,type.serif]}>{!label?'Create your brand':STEPS[step]}</Text>
     </View>
     <View style={{width:36}}/>
    </View>
    {label&&draft?<View style={st.progress}>{STEPS.map((s,i)=><View key={s} style={{flex:1,gap:4}}><View style={[st.progressLine,{backgroundColor:i<=step?CLAY_DEEP:ROOM_LINE}]}/><Text style={[st.progressText,type.display,i===step&&{color:INK}]}>{s.toUpperCase()}</Text></View>)}</View>:null}
    {!label?<>
     <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={st.roomBody}>
      <Text style={[st.roomLabel,type.script]}>BRAND NAME</Text>
      <TextInput accessibilityLabel="Brand name" placeholder="Name your brand" placeholderTextColor="#aaa196" selectionColor={CLAY_DEEP} value={name} maxLength={60} onChangeText={setName} returnKeyType="done" style={[st.nameInput,type.serif]}/>
      {name.trim()?<Text numberOfLines={1} style={[st.roomSignature,type.script]}>{slug(name)}.shop</Text>:null}
      <Text style={[st.roomLabel,type.script,{marginTop:8}]}>WHAT WILL IT SELL?</Text>
      <View style={st.grid}>{L.BRAND_TYPES.map((t:string)=><Pressable key={t} accessibilityRole="radio" accessibilityState={{checked:kind===t}} onPress={()=>{tapHaptic('selection');setKind(t);}} style={[st.typeTile,kind===t&&st.typeOn]}><ProductPreview type={t} name="" compact/><Text style={[st.typeName,type.display]}>{t==='Other'?'SOMETHING ELSE':t.toUpperCase()}</Text></Pressable>)}</View>
     </ScrollView>
     <View style={st.roomFoot}><Pressable accessibilityRole="button" accessibilityState={{disabled:!name.trim()}} disabled={!name.trim()} onPress={create} style={[st.roomCta,!name.trim()&&st.roomCtaOff]}><Text style={[st.roomCtaText,type.display,!name.trim()&&{color:INK_MUTE}]}>Create brand</Text></Pressable></View>
    </>:draft&&f?<>
     {step===0?<View style={{flex:1,paddingHorizontal:16}}><ProductDesigner type={label.type} name={label.name} value={draft.design} onChange={design=>patch({design})} productionCost={f.productionCost} unitPrice={f.unitPrice} format={usd}/></View>
     :<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={st.roomBody}>
      {step===1?<>
       <Text style={[st.roomHeading,type.serif]}>How many are we making?</Text>
       {Object.entries(L.LABEL_BATCHES).map(([id,t]:any)=>{const cost=Math.round(t.units*f.unitCost*t.discount),on=draft.batch===id;return <Pressable key={id} accessibilityRole="radio" accessibilityState={{checked:on}} onPress={()=>{tapHaptic('selection');patch({batch:id});}} style={[st.batch,on&&st.typeOn]}>
        <View style={{flex:1,gap:3}}><Text style={[st.roomLabel,type.script]}>{t.name.toUpperCase()} RUN</Text><Text style={[st.batchUnits,type.serif]}>{num(t.units)} pieces</Text><Text style={st.roomFine}>Ready in {t.weeks===1?'a week':`${t.weeks} weeks`}</Text></View>
        <Text style={[st.batchCost,type.script,cost>game.player.money&&{color:'#a14c3c'}]}>{usd(cost)}</Text>
       </Pressable>;})}
       <Text style={st.roomFine}>Selling price {usd(f.unitPrice)} each, set by your design. You have {usd(game.player.money)}.</Text>
      </>:<>
       <View style={st.roomStage}><ProductPreview type={label.type} name={label.name} design={draft.design} displayHeight={200}/></View>
       <Text style={[st.roomLabel,type.script]}>NAME THIS DROP</Text>
       <TextInput accessibilityLabel="Drop name" placeholder="Name this drop" placeholderTextColor="#aaa196" selectionColor={CLAY_DEEP} value={draft.name} maxLength={60} onChangeText={v=>patch({name:v})} returnKeyType="done" style={[st.nameInput,type.serif,{fontSize:24}]}/>
       <View>
        {([['Cost to make',usd(f.cost)],['Selling price',`${usd(f.unitPrice)} each`],['Ready',f.weeks===1?'Next week':`In ${f.weeks} weeks`],['Likely sales',`About ${num(f.units)} of ${num(L.LABEL_BATCHES[draft.batch].units)}`],['Likely profit',usd(f.profit)]] as [string,string][]).map(([k,v])=><View key={k} style={st.specRow}><Text style={[st.specKey,type.script]}>{k.toUpperCase()}</Text><Text style={[st.specValue,type.serif]}>{v}</Text></View>)}
       </View>
       {f.error&&draft.name.trim()?<Text accessibilityRole="alert" style={st.alert}>{f.error}</Text>:null}
      </>}
     </ScrollView>}
     <View style={st.roomFoot}>{(()=>{const off=step===2&&!!f.error;return <Pressable accessibilityRole="button" accessibilityState={{disabled:off}} disabled={off} onPress={next} style={[st.roomCta,off&&st.roomCtaOff]}><Text style={[st.roomCtaText,type.display,off&&{color:INK_MUTE}]}>{step===2?`Start production · ${usd(f.cost)}`:'Continue'}</Text></Pressable>;})()}</View>
    </>:null}
   </KeyboardAvoidingView>
  </InsetView>
 </Modal>;
}

// ---------- the monogram: an initial in a plain ink circle ----------
function Monogram({letter,size}:{letter:string;size:number}){
 return <View style={{width:size,height:size,borderRadius:size/2,borderWidth:1.5,borderColor:BONE,alignItems:'center',justifyContent:'center'}}>
  <Text style={{fontFamily:F.heavy,fontSize:size*.46,color:BONE}}>{letter}</Text>
 </View>;
}

const st=StyleSheet.create({
 window:{flex:1,backgroundColor:NOIR},
 browser:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,paddingVertical:8,backgroundColor:'#ECE9E2',borderBottomWidth:1,borderColor:LINE},
 close:{width:28,height:28,borderRadius:14,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:LINE},
 closeX:{color:BONE,fontSize:13,fontWeight:'900',lineHeight:15},
 navArrow:{width:24,alignItems:'center'},navArrowText:{fontSize:28,lineHeight:30,color:BONE,fontWeight:'300'},
 address:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,backgroundColor:'#FFFFFF',paddingVertical:6,paddingHorizontal:10,borderRadius:9},
 secure:{width:6,height:6,borderRadius:3,backgroundColor:SAGE},url:{fontFamily:F.mono,fontSize:11,color:MUTE},
 secureRed:{width:7,height:7,borderRadius:4,backgroundColor:CLAY},
 masthead:{flexDirection:'row',alignItems:'flex-end',gap:12,paddingHorizontal:16,paddingTop:20,paddingBottom:16},
 tagline:{fontSize:10.5,letterSpacing:1.4,color:BONE},
 wordRow:{flexDirection:'row',alignItems:'flex-end'},
 wordmark:{fontSize:34,lineHeight:40,color:BONE,marginTop:4},
 wordScript:{fontFamily:F.body,fontSize:13,color:MUTE,marginTop:2},
 countBox:{alignItems:'center',borderLeftWidth:1,borderColor:LINE,paddingLeft:14,paddingBottom:4},
 countNum:{fontSize:28,lineHeight:32,color:BONE},countLabel:{fontSize:10,letterSpacing:1.2,color:MUTE},
 navBar:{flexGrow:0,borderTopWidth:1,borderBottomWidth:1,borderColor:LINE,backgroundColor:'#FFFFFF'},nav:{paddingHorizontal:10,gap:4},
 navItem:{paddingHorizontal:8,paddingTop:12,paddingBottom:8,alignItems:'center',gap:6,maxWidth:170},
 navText:{fontSize:14,color:MUTE},
 navDot:{width:16,height:2,borderRadius:1,backgroundColor:'transparent'},
 board:{margin:16,marginBottom:0,backgroundColor:PANEL,borderRadius:16,borderWidth:1,borderColor:LINE,padding:16,gap:6},
 dot:{width:7,height:7,borderRadius:4},
 boardEyebrow:{fontSize:10.5,letterSpacing:1.2,color:BONE},
 boardLine1:{fontSize:24,lineHeight:29,color:BONE,marginTop:4},
 boardLine2:{fontFamily:F.body,fontSize:13,lineHeight:19,color:MUTE},
 shelf:{flexDirection:'row',gap:8,marginTop:10},
 shelfItem:{flex:1,gap:6},
 shelfShot:{backgroundColor:PAPER,borderRadius:10,padding:6,alignItems:'center'},
 shelfText:{fontSize:9.5,letterSpacing:.8,color:MUTE,textAlign:'center'},
 stats:{flexDirection:'row',alignItems:'stretch',marginHorizontal:16,marginTop:14,marginBottom:18,backgroundColor:PANEL,borderRadius:14,borderWidth:1,borderColor:LINE,paddingVertical:12},
 stat:{flex:1,alignItems:'center',gap:3,paddingHorizontal:4},statRule:{width:1,backgroundColor:LINE},
 statValue:{fontSize:20,color:BONE},statLabel:{fontSize:9.5,letterSpacing:1.2,color:MUTE},
 sectionHead:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',paddingBottom:2},
 sectionTitle:{fontSize:19,color:BONE},
 grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:12,marginBottom:6},
 card:{width:'48.5%',backgroundColor:PANEL,borderRadius:14,borderWidth:1,borderColor:LINE,overflow:'hidden'},
 print:{margin:6,marginBottom:0,padding:5,borderRadius:10,backgroundColor:PAPER},
 cardText:{padding:10,paddingTop:9,gap:4},
 cardEyebrow:{fontSize:9.5,letterSpacing:1,color:MUTE},
 cardName:{fontSize:16,lineHeight:20,color:BONE},
 cardFoot:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',gap:6,marginTop:2},
 cardPrice:{fontSize:12,color:BONE},cardStatus:{flexShrink:1,fontFamily:F.semi,fontSize:10.5,color:MUTE,textAlign:'right'},
 cta:{marginTop:6,backgroundColor:BONE,paddingVertical:15,borderRadius:12,alignItems:'center'},ctaOff:{backgroundColor:RAISED},
 ctaText:{color:'#FFFFFF',fontSize:15},
 ghost:{marginTop:10,borderWidth:1,borderColor:'#CFCAC0',borderRadius:12,paddingVertical:13,alignItems:'center'},
 ghostText:{color:BONE,fontSize:15},
 fine:{fontFamily:F.body,fontSize:12,lineHeight:17,color:MUTE},
 eyebrow:{fontSize:10.5,letterSpacing:1.2,color:MUTE,textAlign:'center'},
 pageTitle:{fontSize:30,lineHeight:36,color:BONE,textAlign:'center',marginTop:6},
 signature:{fontSize:11,color:MUTE,marginTop:4},
 empty:{alignItems:'center',gap:6,paddingVertical:22,paddingHorizontal:14,borderRadius:14,borderWidth:1,borderStyle:'dashed',borderColor:'#CFCAC0'},
 emptyLine:{fontSize:17,color:BONE},
 stage:{marginHorizontal:16,marginTop:16,padding:10,borderRadius:16,backgroundColor:PAPER,overflow:'hidden'},
 stageTag:{position:'absolute',left:10,bottom:10,backgroundColor:BONE,borderRadius:6,paddingVertical:4,paddingHorizontal:8},
 stageTagText:{fontSize:10,letterSpacing:1,color:'#FFFFFF'},
 tape:{width:0,height:0},
 itemBody:{paddingHorizontal:18,paddingTop:16,gap:8},
 itemName:{fontSize:28,lineHeight:34,color:BONE},itemPrice:{fontSize:14,color:BONE},
 itemCopy:{fontFamily:F.body,fontSize:14,lineHeight:21,color:'#4A4946'},
 meterHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',marginTop:10},
 meterValue:{fontFamily:F.mono,fontSize:11,color:BONE},
 meter:{height:6,borderRadius:3,backgroundColor:RAISED,overflow:'hidden'},meterFill:{height:6,borderRadius:3,backgroundColor:SAGE},
 figures:{flexDirection:'row',flexWrap:'wrap',marginTop:10,backgroundColor:PANEL,borderRadius:14,borderWidth:1,borderColor:LINE,overflow:'hidden'},
 figure:{width:'50%',padding:12,gap:4,borderRightWidth:1,borderBottomWidth:1,borderColor:LINE},
 figureValue:{fontSize:20,color:BONE},
 row:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,borderBottomWidth:1,borderColor:LINE},
 rowIndex:{fontSize:16,color:MUTE,width:28},
 rowName:{fontSize:16,color:BONE},
 link:{fontSize:13,color:CLAY},
 footer:{alignItems:'center',gap:3,marginTop:28,paddingTop:18,borderTopWidth:1,borderColor:LINE,marginHorizontal:16},
 footWord:{fontSize:18,color:BONE},footScript:{fontSize:10,letterSpacing:1.2,color:MUTE},footText:{fontFamily:F.body,fontSize:11,color:MUTE,textAlign:'center',marginTop:2},
 // the workroom
 roomBar:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:14,paddingVertical:10,borderBottomWidth:1,borderColor:ROOM_LINE},
 roomIcon:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:ROOM_LINE,backgroundColor:'#FFFFFF'},
 roomIconText:{fontSize:22,lineHeight:26,color:INK,fontWeight:'300'},
 roomEyebrow:{fontFamily:F.mono,fontSize:10,letterSpacing:1.2,color:INK_MUTE},
 roomTitle:{fontSize:19,color:INK},
 roomBody:{padding:16,gap:12,paddingBottom:24},roomFoot:{paddingHorizontal:16,paddingBottom:10},
 progress:{flexDirection:'row',gap:6,paddingHorizontal:16,paddingTop:10,paddingBottom:4},progressLine:{height:3,borderRadius:2},
 progressText:{fontSize:11,color:INK_MUTE},
 roomLabel:{fontSize:10.5,letterSpacing:1.2,color:INK_MUTE},
 roomSignature:{fontSize:12,color:INK_MUTE,marginTop:-4},
 roomHeading:{fontSize:22,color:INK,marginTop:4},
 roomFine:{fontFamily:F.body,fontSize:12,lineHeight:17,color:INK_MUTE},
 roomStage:{padding:10,borderRadius:14,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:ROOM_LINE},
 nameInput:{borderWidth:1,borderColor:'#CFCAC0',borderRadius:12,backgroundColor:'#FFFFFF',paddingVertical:12,paddingHorizontal:14,fontSize:22,color:INK},
 typeTile:{width:'48.5%',borderWidth:1,borderColor:ROOM_LINE,borderRadius:14,backgroundColor:'#FFFFFF',padding:10,gap:8,alignItems:'center'},
 typeOn:{borderColor:SAGE,borderWidth:1.5,backgroundColor:'#F0F8F3'},
 typeName:{fontSize:13,color:INK,textAlign:'center'},
 batch:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderWidth:1,borderColor:ROOM_LINE,borderRadius:14,backgroundColor:'#FFFFFF'},
 batchUnits:{fontSize:22,color:INK},batchCost:{fontSize:15,color:INK},
 specRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',gap:12,paddingVertical:9,borderBottomWidth:1,borderColor:ROOM_LINE},
 specKey:{fontSize:10.5,letterSpacing:1,color:INK_MUTE},specValue:{fontFamily:F.semi,fontSize:15,color:INK,flexShrink:1,textAlign:'right'},
 roomCta:{marginTop:8,backgroundColor:CLAY_DEEP,paddingVertical:15,borderRadius:12,alignItems:'center'},roomCtaOff:{backgroundColor:'#E6E2DA'},
 roomCtaText:{color:'#FFFFFF',fontSize:15},
 alert:{color:'#9E2A1E',backgroundColor:'#FBE3DF',padding:12,borderRadius:10,fontFamily:F.semi,fontSize:13},
});
