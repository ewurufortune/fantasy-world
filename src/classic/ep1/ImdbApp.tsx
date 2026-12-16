import {useMemo,useState,type ReactNode} from 'react';
import {Pressable,ScrollView,StyleSheet,TextInput,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../../CampaignText';
import {Avatar,Ionicons,Tap,money,playerAvatar,seed} from './kit';
import {tapHaptic} from '../../haptics';
import * as Imdb from '../../../strategy/classic-imdb.js';
import type {P} from '../ui';
import {CastStill,TemplatePoster,drawableCast} from './PosterArt';

// The IMDb app, laid out like imdb.com and its phone app: black pages, the yellow wordmark, a search bar,
// yellow-ruled section headers, poster rows with star ratings, title pages with cast and box office,
// and name pages with STARmeter, Known for and credits. You're in it too.
const I:any=Imdb;
const GOLD='#F5C518',BG='#000',CARD='#1A1A1A',LINE='#2B2B2B',GREY='#A8A8A8',BLUE='#5799EF';
const GENRE_TONES:Record<string,[string,string]>={
 Documentary:['#2c3e50','#0b0f14'],Action:['#7a1f1f','#120606'],Comedy:['#b9771f','#2a1606'],Drama:['#3b2f5c','#0d0a17'],Romance:['#8a2c57','#1c0711'],
 Thriller:['#1f4a4a','#050f10'],Horror:['#3a0d0d','#000'],'Sci-Fi':['#14456b','#030b14'],Adventure:['#2f5e2b','#081306'],Fantasy:['#4b2a72','#0e0618'],Crime:['#3d3d3d','#0a0a0a'],
};
const toneOf=(t:any):[string,string]=>GENRE_TONES[t.genre]||(t.type==='TV Series'?['#24476b','#060d16']:['#444','#0c0c0c']);
const GLYPHS:Record<string,string>={Documentary:'🎬',Action:'💥',Comedy:'🎭',Drama:'🎻',Romance:'🌹',Thriller:'🔪',Horror:'🕯️','Sci-Fi':'🛰️',Adventure:'🧭',Fantasy:'🐉',Crime:'🕵️'};
const runtimeText=(t:any)=>!t.runtime?null:t.type==='TV Series'?`${t.runtime}m episodes`:`${Math.floor(t.runtime/60)}h ${t.runtime%60}m`;
// Your screen roles have no runtime or certificate in the game, so their lines leave those out.
const titleFacts=(t:any)=>[t.releaseYear,t.type==='Movie'?runtimeText(t):t.type,t.certificate].filter(Boolean).join(' · ');
const ratingText=(r:number)=>r.toFixed(1);
const rankText=(n:number)=>n.toLocaleString('en-US');

// ---------- shared chrome ----------
function Wordmark({size=1}:{size?:number}){
 return <View accessible accessibilityLabel="IMDb" style={{backgroundColor:GOLD,borderRadius:4*size,paddingHorizontal:7*size,paddingVertical:2*size}}>
  <Text translate={false} style={{color:'#000',fontWeight:'900',fontSize:18*size,letterSpacing:-.6*size,lineHeight:22*size}}>IMDb</Text>
 </View>;
}
function TopRow({back,children}:{back:()=>void;children?:ReactNode}){
 return <View style={st.top}>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={()=>{tapHaptic();back();}} style={{paddingRight:2}}><Ionicons name="chevron-back" size={26} color="#fff"/></Pressable>
  <Wordmark/>
  {children}
 </View>;
}
function SectionHead({title,sub,onPress}:{title:string;sub?:string;onPress?:()=>void}){
 return <Pressable disabled={!onPress} onPress={onPress?()=>{tapHaptic();onPress();}:undefined} style={st.head}>
  <View style={st.headBar}/>
  <View style={{flex:1}}><Text style={st.headTitle}>{title}{onPress?<Text style={st.headTitle}>  ›</Text>:null}</Text>{sub?<Text style={st.headSub}>{sub}</Text>:null}</View>
 </Pressable>;
}
function Star({rating,votes,size=13}:{rating:number|null;votes?:number;size?:number}){
 if(rating==null)return <Text style={[st.muted,{fontSize:size}]}>Not yet rated</Text>;
 return <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
  <Ionicons name="star" size={size} color={GOLD}/><Text style={{color:'#fff',fontSize:size,fontWeight:'600'}}>{ratingText(rating)}</Text>
  {votes!=null?<Text style={[st.muted,{fontSize:size-1}]}>({I.votesText(votes)})</Text>:null}
 </View>;
}

// Posters are drawn, not copied: a genre-toned sheet with a template's arrangement and the film's own cast in its
// poses (PosterArt), or, for a film nobody drawable is in, the genre glyph with the title set in heavy type.
function Poster({t,width,rank}:{t:any;width:number;rank?:number}){
 const h=width*1.48,[a,b]=toneOf(t),tilt=seed(t.id)>.5,cast=drawableCast(t.cast||[]).length>0;
 return <View style={{width,height:h,borderRadius:4,overflow:'hidden',backgroundColor:b}}>
  <LinearGradient colors={[a,b]} start={{x:tilt?0:1,y:0}} end={{x:tilt?1:0,y:1}} style={StyleSheet.absoluteFill}/>
  {cast?<TemplatePoster t={t} width={width} tones={[a,b]} inset={rank?Math.max(22,width*.2)+2:0}/>:<>
   <Text style={{position:'absolute',top:width>=70?h*.2:h*.3,alignSelf:'center',fontSize:width*.34}}>{GLYPHS[t.genre]||'🎞️'}</Text>
   {width>=70?<View style={{position:'absolute',left:6,right:6,bottom:8}}>
    <Text numberOfLines={3} translate={false} style={{color:'#fff',fontWeight:'900',fontSize:Math.max(10,width*.12),lineHeight:Math.max(12,width*.135),textTransform:'uppercase',letterSpacing:.4}}>{t.title}</Text>
    {t.mine||t.role?<Text style={{color:GOLD,fontSize:Math.max(8,width*.075),fontWeight:'800',marginTop:3}}>{t.mine?'YOUR DOCUMENTARY':'YOUR ROLE'}</Text>:null}
   </View>:null}
  </>}
  {/* IMDb's corner ribbon, carrying the Top 10 rank */}
  {rank?<View style={[st.ribbon,{width:Math.max(22,width*.2),height:Math.max(30,width*.27)}]}><Text style={{color:'#fff',fontWeight:'800',fontSize:Math.max(11,width*.1)}}>{rank}</Text></View>:null}
 </View>;
}
function PosterCard({t,go,rank,width=128}:{t:any;go:P['go'];rank?:number;width?:number}){
 return <Tap label={`${t.title}${t.rating?`, rated ${ratingText(t.rating)}`:''}`} onPress={()=>go({name:'imdbTitle',id:t.id})} style={[st.card,{width}]}>
  <Poster t={t} width={width} rank={rank}/>
  <View style={{padding:8,gap:4,minHeight:74}}>
   <Star rating={t.rating}/>
   <Text numberOfLines={2} style={st.cardTitle}>{t.title}</Text>
   <Text numberOfLines={1} style={st.mutedSmall}>{[t.releaseYear,t.genre].filter(Boolean).join(' · ')}</Text>
  </View>
 </Tap>;
}
function PosterRow({titles,go,ranked}:{titles:any[];go:P['go'];ranked?:boolean}){
 return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:14,gap:10}}>
  {titles.map((t,i)=><PosterCard key={t.id} t={t} go={go} rank={ranked?i+1:undefined}/>)}
 </ScrollView>;
}
function Face({p,game,size,square}:{p:any;game:any;size:number;square?:boolean}){
 return <Avatar name={p.name} celebId={p.celebId} uri={p.you?playerAvatar(game):null} size={size} square={square} style={square?{borderRadius:6}:undefined}/>;
}
function SearchField({q,setQ}:{q:string;setQ:(v:string)=>void}){
 return <View style={st.search}>
  <Ionicons name="search" size={17} color="#555"/>
  <TextInput value={q} onChangeText={setQ} placeholder="Search IMDb" placeholderTextColor="#777" autoCorrect={false} returnKeyType="search" style={st.searchInput}/>
  {q?<Pressable accessibilityLabel="Clear search" hitSlop={8} onPress={()=>setQ('')}><Ionicons name="close-circle" size={17} color="#777"/></Pressable>:null}
 </View>;
}
function TitleRow({t,go,right}:{t:any;go:P['go'];right?:ReactNode}){
 return <Tap label={t.title} onPress={()=>go({name:'imdbTitle',id:t.id})} style={st.row}>
  <Poster t={t} width={46}/>
  <View style={{flex:1,gap:3}}>
   <Text numberOfLines={1} style={st.rowTitle}>{t.title}</Text>
   <Text numberOfLines={1} style={st.mutedSmall}>{titleFacts(t)}</Text>
   {right}
  </View>
  <Ionicons name="chevron-forward" size={18} color="#555"/>
 </Tap>;
}

// ---------- home ----------
export function ImdbHome({game,go,back}:P){
 const [q,setQ]=useState('');
 const home=useMemo(()=>I.imdbHome(game),[game]);
 const me=useMemo(()=>I.imdbPerson(game,'me'),[game]);
 const found=useMemo(()=>I.imdbSearch(game,q),[game,q]);
 const celebs=useMemo(()=>game.npcs.filter((n:any)=>n.role==='Actor').sort((a:any,b:any)=>b.fans-a.fans).slice(0,12),[game]);
 const [slide,setSlide]=useState(0),[heroW,setHeroW]=useState(0);
 return <View style={{flex:1,backgroundColor:BG}}>
  <TopRow back={back}><SearchField q={q} setQ={setQ}/></TopRow>
  {q.trim()?<ScrollView contentContainerStyle={{paddingBottom:40}}>
   <SectionHead title="Titles" sub={found.titles.length?undefined:'No titles match.'}/>
   {found.titles.map((t:any)=><TitleRow key={t.id} t={t} go={go} right={<Star rating={t.rating}/>}/>)}
   <SectionHead title="People" sub={found.people.length?undefined:'No one matches.'}/>
   {found.people.map((p:any)=><Tap key={p.id} label={p.name} onPress={()=>go({name:'imdbName',id:String(p.id)})} style={st.row}>
    <Face p={p} game={game} size={46}/><View style={{flex:1}}><Text style={st.rowTitle}>{p.name}</Text><Text style={st.mutedSmall}>{p.you?'You · STARmeter '+rankText(me.starmeter):'Actor'}</Text></View>
    <Ionicons name="chevron-forward" size={18} color="#555"/>
   </Tap>)}
  </ScrollView>:<ScrollView contentContainerStyle={{paddingBottom:40}}>
   {/* Featured: the films in theaters this month, a swipeable hero like the top of imdb.com */}
   <View onLayout={e=>setHeroW(e.nativeEvent.layout.width)}>
    {heroW?<ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e=>setSlide(Math.round(e.nativeEvent.contentOffset.x/heroW))}>
     {home.featured.map((t:any)=>{const [a,b]=toneOf(t);return <Tap key={t.id} label={t.title} onPress={()=>go({name:'imdbTitle',id:t.id})} style={{width:heroW}}>
      <LinearGradient colors={[a,b,'#000']} style={{height:190,justifyContent:'center',alignItems:'center'}}>
       {drawableCast(t.cast||[]).length?<CastStill t={t} width={heroW} height={190} offsetX={heroW*.14}/>:<Text style={{fontSize:64,opacity:.85}}>{GLYPHS[t.genre]||'🎞️'}</Text>}
       <View style={st.play}><Ionicons name="play" size={22} color="#fff"/></View>
      </LinearGradient>
      <View style={{flexDirection:'row',gap:12,paddingHorizontal:14,marginTop:-58,alignItems:'flex-end'}}>
       <Poster t={t} width={92}/>
       <View style={{flex:1,paddingBottom:4,gap:3}}>
        <Text numberOfLines={2} style={{color:'#fff',fontSize:19,fontWeight:'700'}}>{t.title}</Text>
        <Text numberOfLines={2} style={st.mutedSmall}>{t.description}</Text>
        <View style={{flexDirection:'row',alignItems:'center',gap:10}}><Star rating={t.rating} votes={t.votes}/><Text style={st.mutedSmall}>{t.mine?'Your documentary':'In theaters'}</Text></View>
       </View>
      </View>
     </Tap>;})}
    </ScrollView>:<View style={{height:250}}/>}
    <View style={st.dots}>{home.featured.map((t:any,i:number)=><View key={t.id} style={[st.dot,i===slide&&{backgroundColor:GOLD,width:16}]}/>)}</View>
   </View>

   <SectionHead title="Top 10 on IMDb this week" sub="Ranked by how many people are looking them up"/>
   <PosterRow titles={home.top10} go={go} ranked/>

   <SectionHead title="In theaters" sub="Showing this month"/>
   <PosterRow titles={home.showing} go={go}/>

   {/* Your own name page, the way IMDb shows a signed-in actor their profile */}
   <SectionHead title="Your IMDb page" onPress={()=>go({name:'imdbName',id:'me'})}/>
   <Tap label="Your IMDb page" onPress={()=>go({name:'imdbName',id:'me'})} style={st.youCard}>
    <Face p={me} game={game} size={64} square/>
    <View style={{flex:1,gap:3}}>
     <Text style={st.rowTitle}>{me.name}</Text>
     <Text style={st.mutedSmall}>{me.professions.join(' · ')}</Text>
     <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:2}}><View style={st.meterTag}><Text style={st.meterTagText}>STARmeter</Text></View><Text style={{color:'#fff',fontWeight:'700'}}>{rankText(me.starmeter)}</Text></View>
     <Text style={st.mutedSmall}>{me.credits.length?`${me.credits.length} credit${me.credits.length===1?'':'s'}${me.average?` · average ★ ${ratingText(me.average)}`:''}`:'No credits yet. A screen role or a tour documentary will list you here.'}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color="#555"/>
   </Tap>

   <SectionHead title="Fan favorites" sub="This week's top-rated picks"/>
   <PosterRow titles={home.fanFavorites} go={go}/>

   <SectionHead title="Most popular celebrities" sub="By STARmeter"/>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:14,gap:14}}>
    {celebs.map((c:any,i:number)=><Tap key={c.id} label={c.name} onPress={()=>go({name:'imdbName',id:String(c.id)})} style={{width:96,alignItems:'center',gap:6}}>
     <Face p={c} game={game} size={92}/>
     <Text style={{color:GREY,fontSize:12,fontWeight:'700'}}>{i+1}</Text>
     <Text numberOfLines={2} style={[st.cardTitle,{textAlign:'center'}]}>{c.name}</Text>
    </Tap>)}
   </ScrollView>
  </ScrollView>}
 </View>;
}

// ---------- title page ----------
export function ImdbTitle({game,go,back,id}:P&{id:string}){
 const t=useMemo(()=>I.imdbTitle(game,id),[game,id]);
 const pop=useMemo(()=>t?I.popularityRank(game,t.id):null,[game,t]);
 const more=useMemo(()=>t?I.imdbTitles(game).filter((x:any)=>x.id!==t.id&&x.genre===t.genre&&x.rating).slice(0,8):[],[game,t]);
 const [backW,setBackW]=useState(0);
 if(!t)return <View style={{flex:1,backgroundColor:BG}}><TopRow back={back}/><Text style={[st.muted,{padding:16}]}>This title is no longer listed.</Text></View>;
 const [a,b]=toneOf(t),stars=t.cast.slice(0,3).map((c:any)=>c.name).join(' · '),bo=t.boxOffice;
 return <View style={{flex:1,backgroundColor:BG}}>
  <TopRow back={back}><Text numberOfLines={1} style={[st.muted,{flex:1,textAlign:'right'}]}>{t.type}</Text></TopRow>
  <ScrollView contentContainerStyle={{paddingBottom:40}}>
   <View style={{paddingHorizontal:14,paddingTop:10,gap:4}}>
    <Text style={{color:'#fff',fontSize:28,fontWeight:'700'}}>{t.title}</Text>
    <Text style={st.muted}>{[t.type!=='Movie'?t.type:null,t.releaseYear,t.certificate,runtimeText(t)].filter(Boolean).join(' · ')||t.type}</Text>
   </View>
   <LinearGradient onLayout={e=>setBackW(e.nativeEvent.layout.width)} colors={[a,b]} start={{x:0,y:0}} end={{x:1,y:1}} style={st.backdrop}>
    {drawableCast(t.cast||[]).length?<CastStill t={t} width={backW} height={200}/>:<Text style={{fontSize:70,opacity:.8}}>{GLYPHS[t.genre]||'🎞️'}</Text>}
    {t.status!=='Released'?<View style={st.statusPill}><Text style={{color:'#000',fontWeight:'800',fontSize:12}}>{t.status}</Text></View>:null}
   </LinearGradient>
   <View style={{flexDirection:'row',gap:12,paddingHorizontal:14,marginTop:12}}>
    <Poster t={t} width={104}/>
    <View style={{flex:1,gap:8}}>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{[t.genre,...(t.mine?['Your documentary']:[]),...(t.role?['Your role']:[])].map((g:string)=><View key={g} style={st.chip}><Text style={st.chipText}>{g}</Text></View>)}</View>
     <Text style={{color:'#ddd',fontSize:14,lineHeight:20}}>{/[.!?]$/.test(t.description)?t.description:`${t.description}.`}</Text>
    </View>
   </View>
   {/* IMDb's rating strip: the score out of 10, a place to rate, and the popularity rank */}
   <View style={st.ratingStrip}>
    <View style={st.ratingCell}><Text style={st.stripLabel}>IMDb RATING</Text>{t.rating!=null?<View style={{flexDirection:'row',alignItems:'center',gap:5}}><Ionicons name="star" size={22} color={GOLD}/><View><Text style={{color:'#fff',fontSize:16,fontWeight:'700'}}>{ratingText(t.rating)}<Text style={st.mutedSmall}>/10</Text></Text><Text style={st.mutedSmall}>{I.votesText(t.votes)}</Text></View></View>:<Text style={st.mutedSmall}>{t.role?'Not rated':'Not yet released'}</Text>}</View>
    {t.role?<View style={st.ratingCell}><Text style={st.stripLabel}>YOUR FEE</Text><Text style={{color:'#fff',fontSize:16,fontWeight:'700'}}>{t.fee!=null?I.moneyShort(t.fee):'—'}</Text></View>
    :<View style={st.ratingCell}><Text style={st.stripLabel}>BOX OFFICE</Text><Text style={{color:'#fff',fontSize:16,fontWeight:'700'}}>{bo.gross?I.moneyShort(bo.gross):'—'}</Text></View>}
    <View style={st.ratingCell}><Text style={st.stripLabel}>POPULARITY</Text>{pop?<View style={{flexDirection:'row',alignItems:'center',gap:5}}><Ionicons name="trending-up" size={18} color="#61C25E"/><Text style={{color:'#fff',fontSize:16,fontWeight:'700'}}>{pop}</Text></View>:<Text style={st.mutedSmall}>—</Text>}</View>
   </View>

   <View style={st.credits}>
    {t.director?<CreditLine label="Director" value={t.director}/>:null}
    {t.studio?<CreditLine label="Studio" value={t.studio}/>:null}
    {stars?<CreditLine label="Stars" value={stars}/>:null}
   </View>

   <SectionHead title="Top cast"/>
   <View style={{paddingHorizontal:14,gap:12}}>
    {t.cast.map((c:any)=><Tap key={c.you?'me':c.id} label={c.name} onPress={()=>go({name:'imdbName',id:c.you?'me':String(c.id)})} style={{flexDirection:'row',alignItems:'center',gap:12}}>
     <Face p={c} game={game} size={56}/>
     <View style={{flex:1}}>
      <Text style={st.rowTitle}>{c.name}{c.you?<Text style={{color:GOLD,fontSize:12,fontWeight:'800'}}>  YOU</Text>:null}</Text>
      <Text style={st.mutedSmall}>{c.character}</Text>
     </View>
     <Ionicons name="chevron-forward" size={18} color="#555"/>
    </Tap>)}
   </View>

   {t.role?<><SectionHead title="Your part"/>
   <View style={st.credits}>
    <CreditLine label="Role" value={t.part}/>
    <CreditLine label="Shot" value={t.shotLabel||'Before your page kept dates'}/>
    <CreditLine label="Your fee" value={t.fee!=null?money(t.fee):'Not recorded'}/>
   </View></>:<><SectionHead title="Box office"/>
   <View style={st.credits}>
    {bo.budget?<CreditLine label={t.mine?'Production cost':'Budget'} value={t.mine?money(bo.budget):`${money(bo.budget)} (estimated)`}/>:null}
    <CreditLine label="Opening weekend" value={bo.opening?money(bo.opening):t.mine?'Streaming release':'Not yet released'}/>
    <CreditLine label="Gross worldwide" value={bo.gross?money(bo.gross):t.mine?'Earnings arrive when the tour ends':'Not yet released'}/>
   </View></>}

   {more.length?<><SectionHead title="More like this"/><PosterRow titles={more} go={go}/></>:null}
  </ScrollView>
 </View>;
}
function CreditLine({label,value}:{label:string;value:string}){
 return <View style={st.creditLine}><Text style={st.creditLabel}>{label}</Text><Text style={{color:BLUE,fontSize:15,flex:1}}>{value}</Text></View>;
}

// ---------- name page ----------
const plural=(n:number,word:string)=>`${n} ${word}${n===1?'':'s'}`;
/** " with 2 screen roles and 1 documentary credit so far", or nothing. */
function creditCount(credits:any[]){
 const roles=credits.filter(c=>c.title.role).length,docs=credits.filter(c=>c.title.mine).length;
 const parts=[roles?plural(roles,'screen role'):null,docs?plural(docs,'documentary credit'):null].filter(Boolean);
 return parts.length?` with ${parts.join(' and ')} so far`:'';
}
export function ImdbName({game,go,back,id}:P&{id:string}){
 const p=useMemo(()=>I.imdbPerson(game,id),[game,id]);
 if(!p)return <View style={{flex:1,backgroundColor:BG}}><TopRow back={back}/><Text style={[st.muted,{padding:16}]}>This person is no longer listed.</Text></View>;
 const bio=p.you
  ?`${p.name} is a ${p.country?`${p.country} `:''}singer and songwriter${creditCount(p.credits)}. STARmeter here follows the audience that Renown and Momentum bring.`
  :`${p.name}${p.age?`, ${p.age},`:''}${p.country?` is from ${/^(United|Netherlands|Philippines)/.test(p.country)?'the ':''}${p.country}`:' is an actor'}. ${p.credits.length?`Appears in ${p.credits.length} title${p.credits.length===1?'':'s'} listed here.`:'No titles listed here yet.'}`;
 return <View style={{flex:1,backgroundColor:BG}}>
  <TopRow back={back}/>
  <ScrollView contentContainerStyle={{paddingBottom:40}}>
   <View style={{paddingHorizontal:14,paddingTop:10,gap:4}}>
    <Text style={{color:'#fff',fontSize:28,fontWeight:'700'}}>{p.name}</Text>
    <Text style={st.muted}>{p.professions.join(' · ')}</Text>
   </View>
   <View style={{flexDirection:'row',gap:12,paddingHorizontal:14,marginTop:12}}>
    <Face p={p} game={game} size={116} square/>
    <View style={{flex:1,gap:8}}><Text style={{color:'#ddd',fontSize:14,lineHeight:20}}>{bio}</Text></View>
   </View>
   <View style={st.ratingStrip}>
    <View style={st.ratingCell}><Text style={st.stripLabel}>STARMETER</Text><View style={{flexDirection:'row',alignItems:'center',gap:5}}><Ionicons name="trending-up" size={18} color="#61C25E"/><Text style={{color:'#fff',fontSize:16,fontWeight:'700'}}>{rankText(p.starmeter)}</Text></View></View>
    <View style={st.ratingCell}><Text style={st.stripLabel}>AVG RATING</Text>{p.average?<Star rating={p.average} size={16}/>:<Text style={st.mutedSmall}>—</Text>}</View>
    <View style={st.ratingCell}><Text style={st.stripLabel}>AWARDS</Text><Text style={{color:'#fff',fontSize:13,fontWeight:'600'}}>{p.awards} win{p.awards===1?'':'s'} · {p.nominations} nom{p.nominations===1?'':'s'}</Text></View>
   </View>

   {p.knownFor.length?<><SectionHead title="Known for"/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:14,gap:10}}>
     {p.knownFor.map((k:any)=><View key={k.title.id}><PosterCard t={k.title} go={go}/><Text numberOfLines={1} style={[st.mutedSmall,{width:128,marginTop:4}]}>{k.character}</Text></View>)}
    </ScrollView></>:null}

   <SectionHead title="Credits" sub={`${p.professions[0]} · ${p.credits.length}`}/>
   {p.credits.length?p.credits.map((c:any)=><TitleRow key={c.title.id} t={c.title} go={go} right={<View style={{flexDirection:'row',alignItems:'center',gap:8}}><Text numberOfLines={1} style={[st.mutedSmall,{flexShrink:1}]}>{c.character}</Text>{c.title.rating!=null?<Star rating={c.title.rating}/>:<Text style={{color:GOLD,fontSize:12,fontWeight:'700'}}>{c.title.status}</Text>}</View>}/>)
    :<Text style={[st.muted,{paddingHorizontal:14}]}>{p.you?'Take an acting or voice role, or make a documentary of one of your tours, and it will be listed here.':'No credits yet.'}</Text>}
  </ScrollView>
 </View>;
}

const st=StyleSheet.create({
 top:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:10,paddingVertical:8,backgroundColor:'#121212',borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:LINE},
 search:{flex:1,flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#fff',borderRadius:6,paddingHorizontal:9,height:36},
 searchInput:{flex:1,color:'#000',fontSize:15,paddingVertical:0},
 head:{flexDirection:'row',alignItems:'flex-start',gap:10,paddingHorizontal:14,marginTop:26,marginBottom:12},
 headBar:{width:4,alignSelf:'stretch',minHeight:24,borderRadius:2,backgroundColor:GOLD},
 headTitle:{color:'#fff',fontSize:20,fontWeight:'700'},
 headSub:{color:GREY,fontSize:13,marginTop:2},
 card:{backgroundColor:CARD,borderRadius:6,overflow:'hidden'},
 cardTitle:{color:'#fff',fontSize:14,lineHeight:18},
 muted:{color:GREY,fontSize:14},
 mutedSmall:{color:GREY,fontSize:12.5},
 ribbon:{position:'absolute',top:0,left:0,backgroundColor:'rgba(31,31,31,.82)',alignItems:'center',justifyContent:'center',paddingBottom:2,borderBottomRightRadius:3},
 play:{position:'absolute',width:48,height:48,borderRadius:24,borderWidth:2,borderColor:'#fff',alignItems:'center',justifyContent:'center',backgroundColor:'rgba(0,0,0,.35)',paddingLeft:3},
 dots:{flexDirection:'row',justifyContent:'center',gap:6,marginTop:12},
 dot:{width:6,height:6,borderRadius:3,backgroundColor:'#444'},
 row:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:14,paddingVertical:8},
 rowTitle:{color:'#fff',fontSize:16,fontWeight:'600'},
 youCard:{flexDirection:'row',alignItems:'center',gap:12,marginHorizontal:14,padding:12,borderRadius:8,backgroundColor:CARD,borderWidth:1,borderColor:'#3a3214'},
 meterTag:{backgroundColor:GOLD,borderRadius:3,paddingHorizontal:5,paddingVertical:1},
 meterTagText:{color:'#000',fontSize:10.5,fontWeight:'900'},
 backdrop:{height:200,marginTop:12,alignItems:'center',justifyContent:'center'},
 statusPill:{position:'absolute',top:10,left:10,backgroundColor:GOLD,borderRadius:4,paddingHorizontal:8,paddingVertical:3},
 chip:{borderWidth:1,borderColor:'#555',borderRadius:16,paddingHorizontal:10,paddingVertical:4},
 chipText:{color:'#fff',fontSize:13},
 ratingStrip:{flexDirection:'row',marginTop:16,marginHorizontal:14,paddingVertical:12,borderTopWidth:StyleSheet.hairlineWidth,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:LINE},
 ratingCell:{flex:1,alignItems:'center',gap:6},
 stripLabel:{color:GREY,fontSize:11,fontWeight:'700',letterSpacing:1},
 credits:{marginHorizontal:14,marginTop:8},
 creditLine:{flexDirection:'row',gap:12,paddingVertical:11,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:LINE},
 creditLabel:{color:'#fff',fontSize:15,fontWeight:'700',width:126},
});
