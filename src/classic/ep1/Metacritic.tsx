import {useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {A,Art,Ionicons,Tap,fmt,pkgById} from './kit';
import type {P} from '../ui';
import * as MC from '../../../strategy/classic-metacritic.js';

// EP1 metacritic/page.tsx, metacritic/list and metacritic/[id].tsx, redrawn after today's Metacritic: album covers
// up front, the coloured Metascore square, the user score in a circle, and a page of critic reviews per album.
// Scores come from strategy/classic-metacritic.js.

const C={bg:'#0d0d0d',surface:'#181818',raised:'#222',line:'#2b2b2b',text:'#fff',muted:'#9b9b9b',faint:'#6b6b6b',
 good:'#00ce7a',mixed:'#ffbd3f',bad:'#ff6874',tbd:'#3a3a3a'};
const toneColor=(t:string)=>t==='good'?C.good:t==='mixed'?C.mixed:t==='bad'?C.bad:C.tbd;
const dateText=(iso?:string)=>iso?new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';

const LISTS:Record<string,{title:string;key:string;ranked?:boolean;blurb?:string}>={
 newReleases:{title:'New Releases',key:'newReleases',blurb:'Albums from the last eight weeks.'},
 bestOfYear:{title:'Best Albums of the Year',key:'bestOfYear',ranked:true,blurb:'Highest Metascores this year, among albums with at least 7 reviews.'},
 mustHear:{title:'Must-Hear',key:'mustHear',ranked:true,blurb:'A Metascore of 81 or more from at least 15 critics.'},
 myAlbums:{title:'Your Albums',key:'myAlbums',ranked:true},
 mySongs:{title:'Your Tracks',key:'mySongs',ranked:true,blurb:'Metacritic scores albums. These are the reviews your singles got.'},
};
const listTitle=(id:string,year?:number)=>id==='bestOfYear'&&year?`Best Albums of ${year}`:(LISTS[id]||LISTS.newReleases).title;

const cover=(game:any,r:any,width:number,height=width,radius=6)=>{const p=pkgById(game,r.id);return <Art item={{id:r.id,name:r.name,kind:r.type==='Album'?'album':'track',cover:p?.cover}} width={width} height={height} radius={radius}/>;};

/** The Metascore: a rounded square in Metacritic's green, yellow or red. */
export function ScoreBox({score,size=36}:{score:number;size?:number}){
 const tone=MC.toneOf(score);
 return <View accessibilityLabel={score?`Metascore ${Math.round(score)}`:'No score yet'} style={{width:size,height:size,borderRadius:size*.18,backgroundColor:toneColor(tone),alignItems:'center',justifyContent:'center'}}>
  <Text translate={false} style={{color:tone==='tbd'?'#ddd':'#0d0d0d',fontWeight:'800',fontSize:score?size*.46:size*.3,letterSpacing:-.5}}>{score?Math.round(score):'tbd'}</Text>
 </View>;
}
/** The user score: a circle, out of 10. */
function UserCircle({score,size=36}:{score:number;size?:number}){
 const tone=MC.userTone(score);
 return <View accessibilityLabel={`User score ${MC.userScoreText(score)}`} style={{width:size,height:size,borderRadius:size/2,borderWidth:Math.max(2,size*.07),borderColor:toneColor(tone),alignItems:'center',justifyContent:'center'}}>
  <Text translate={false} style={{color:C.text,fontWeight:'800',fontSize:size*.34}}>{MC.userScoreText(score)}</Text>
 </View>;
}

function Header({back,title,onSearch}:{back:()=>void;title?:string;onSearch?:()=>void}){
 return <View style={s.header}>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={back} style={{paddingRight:10}}><Ionicons name="chevron-back" size={26} color={C.text}/></Pressable>
  {title?<Text numberOfLines={1} style={s.headerTitle}>{title}</Text>:<View style={{flexDirection:'row',alignItems:'center',gap:8}}>
   <View style={s.logoMark}><Text translate={false} style={s.logoMarkText}>m</Text></View>
   <Text translate={false} style={s.logo}>metacritic</Text>
   <View style={s.tag}><Text style={s.tagText}>MUSIC</Text></View>
  </View>}
  {onSearch?<Pressable accessibilityRole="button" accessibilityLabel="Search albums" hitSlop={10} onPress={onSearch} style={{marginLeft:'auto'}}><Ionicons name="search" size={22} color={C.text}/></Pressable>:null}
 </View>;
}
function SectionHead({title,onMore,note}:{title:string;onMore?:()=>void;note?:string}){
 return <View style={s.sectionHead}>
  <View style={{flex:1}}><Text style={s.sectionTitle}>{title}</Text>{note?<Text style={s.sectionNote}>{note}</Text>:null}</View>
  {onMore?<Text accessibilityRole="button" style={s.seeAll} onPress={onMore}>See all</Text>:null}
 </View>;
}

// ---------- home ----------
export function MetacriticHome({game,go,back}:P){
 const m=A.metacritic(game),{width}=useWindowDimensions(),heroW=Math.min(width,520);
 const f=m.featured,open=(id:string)=>go({name:'release',id}),list=(id:string)=>go({name:'mcList',id});
 const Shelf=({rows}:{rows:any[]})=><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:14}}>
  {rows.map(r=><Tap key={r.id} label={r.name} style={{width:148}} onPress={()=>open(r.id)}>
   {cover(game,r,148)}
   <View style={{flexDirection:'row',gap:8,marginTop:8,alignItems:'flex-start'}}>
    <ScoreBox score={r.critic} size={32}/>
    <View style={{flex:1}}><Text numberOfLines={2} style={s.cardTitle}>{r.name}</Text><Text numberOfLines={1} style={s.muted}>{r.artists}</Text></View>
   </View>
  </Tap>)}
 </ScrollView>;
 const best=m.bestOfYear.slice(0,5);
 return <View style={{flex:1,backgroundColor:C.bg}}>
  <Header back={back} onSearch={()=>list('newReleases')}/>
  <ScrollView contentContainerStyle={{paddingBottom:40}}>
   {f?<Tap label={f.name} onPress={()=>open(f.id)} style={{alignSelf:'center',width:heroW,height:heroW*.92}}>
    {cover(game,f,heroW,heroW*.92,0)}
    <LinearGradient colors={['transparent','rgba(13,13,13,.55)',C.bg]} locations={[.35,.65,1]} style={StyleSheet.absoluteFill}/>
    <View style={s.heroBody}>
     <Text style={s.kicker}>TOP NEW ALBUM</Text>
     <View style={{flexDirection:'row',alignItems:'flex-end',gap:14}}>
      <View style={{flex:1}}>
       <Text numberOfLines={2} style={s.heroTitle}>{f.name}</Text>
       <Text numberOfLines={1} style={s.heroArtist}>{f.artists}</Text>
       <Text style={s.muted}>{f.verdict} · {f.criticCount} critic reviews</Text>
      </View>
      <ScoreBox score={f.critic} size={64}/>
     </View>
    </View>
   </Tap>:null}

   <SectionHead title="New Releases" onMore={m.newReleases.length?()=>list('newReleases'):undefined}/>
   {m.newReleases.length?<Shelf rows={m.newReleases.slice(0,12)}/>:<Text style={s.empty}>No new albums this month.</Text>}

   <SectionHead title={`Best Albums of ${m.year}`} note="At least 7 critic reviews" onMore={m.bestOfYear.length>5?()=>list('bestOfYear'):undefined}/>
   {best.length?<View style={s.panel}>{best.map((r:any,i:number)=><RankRow key={r.id} game={game} r={r} rank={i+1} last={i===best.length-1} onPress={()=>open(r.id)}/>)}</View>:<Text style={s.empty}>No album has enough reviews yet this year.</Text>}

   {m.mustHear.length?<><SectionHead title="Must-Hear" note="81+ from at least 15 critics" onMore={()=>list('mustHear')}/><Shelf rows={m.mustHear}/></>:null}

   <SectionHead title="Your Albums" onMore={m.myAlbums.length?()=>list('myAlbums'):undefined}/>
   {m.myAlbums.length?<Shelf rows={m.myAlbums}/>:<Text style={s.empty}>Release an album to get a Metascore. Metacritic scores albums, not singles.</Text>}

   {m.mySongs.length?<><SectionHead title="Your Tracks" note="Track reviews for your singles" onMore={m.mySongs.length>3?()=>list('mySongs'):undefined}/>
    <View style={s.panel}>{m.mySongs.slice(0,3).map((r:any,i:number,a:any[])=><RankRow key={r.id} game={game} r={r} last={i===a.length-1} onPress={()=>open(r.id)}/>)}</View></>:null}
  </ScrollView>
 </View>;
}

function RankRow({game,r,rank,last,onPress}:{game:any;r:any;rank?:number;last?:boolean;onPress:()=>void}){
 return <Tap label={r.name} onPress={onPress} style={[s.rankRow,!last&&s.rowLine]}>
  {rank?<Text translate={false} style={s.rank}>{rank}</Text>:null}
  {cover(game,r,56,56,4)}
  <View style={{flex:1,marginHorizontal:12}}>
   <Text numberOfLines={1} style={s.cardTitle}>{r.name}</Text>
   <Text numberOfLines={1} style={s.muted}>{r.artists}</Text>
   <Text numberOfLines={1} style={s.faint}>{dateText(r.releaseDate)}{r.criticCount?` · ${r.criticCount} reviews`:''}</Text>
  </View>
  <View style={{alignItems:'center',gap:6}}><ScoreBox score={r.critic} size={42}/>{r.audience?<Text translate={false} style={s.userSmall}>User {MC.userScoreText(r.audience)}</Text>:null}</View>
 </Tap>;
}

// ---------- list ----------
export function MetacriticList({game,go,back,id}:P&{id:string}){
 const m=A.metacritic(game),l=LISTS[id]||LISTS.newReleases,rows=(m[l.key] as any[])||[],[q,setQ]=useState('');
 const shown=rows.filter(r=>`${r.name} ${r.artists}`.toLowerCase().includes(q.trim().toLowerCase()));
 return <View style={{flex:1,backgroundColor:C.bg}}>
  <Header back={back} title={listTitle(id,m.year)}/>
  <View style={{paddingHorizontal:16,paddingTop:12}}>
   {l.blurb?<Text style={[s.muted,{marginBottom:12}]}>{l.blurb}</Text>:null}
   <View style={s.search}><Ionicons name="search" size={18} color={C.faint}/><TextInput accessibilityLabel="Search" style={s.searchInput} value={q} onChangeText={setQ} placeholder="Search albums or artists" placeholderTextColor={C.faint}/></View>
  </View>
  <ScrollView contentContainerStyle={{paddingHorizontal:16,paddingBottom:40}}>
   {shown.length?shown.map((r,i)=><RankRow key={r.id} game={game} r={r} rank={l.ranked?rows.indexOf(r)+1:undefined} last={i===shown.length-1} onPress={()=>go({name:'release',id:r.id})}/>)
    :<Text style={[s.empty,{paddingHorizontal:0}]}>{q?'No matches.':'Nothing here yet.'}</Text>}
  </ScrollView>
 </View>;
}

// ---------- album page ----------
export function MetacriticDetail({game,back,go,id}:P&{id:string}){
 const r=A.releaseDetail(game,id),{width}=useWindowDimensions();
 if(!r)return <View style={{flex:1,backgroundColor:C.bg}}><Header back={back}/><Text style={s.empty}>Release not found.</Text></View>;
 const album=r.type==='Album',art=Math.min(width-96,240),split=r.split,total=split.total||1;
 return <View style={{flex:1,backgroundColor:C.bg}}>
  <Header back={back}/>
  <ScrollView contentContainerStyle={{paddingBottom:48}}>
   <View style={{alignItems:'center',paddingTop:20,paddingHorizontal:16}}>
    <View style={s.artShadow}>{cover(game,r,art,art,8)}</View>
    <Text style={s.title}>{r.name}</Text>
    <Text style={s.artist}>{r.artists||r.creator?.name}</Text>
    <Text style={[s.muted,{marginTop:4,textAlign:'center'}]}>{album?'Album':'Single'}{r.genre?` · ${r.genre}`:''}{r.releaseDate?` · ${dateText(r.releaseDate)}`:''}</Text>
   </View>

   <View style={[s.panel,{marginTop:24,padding:16,gap:18}]}>
    <View style={s.scoreRow}>
     <ScoreBox score={r.critic} size={68}/>
     <View style={{flex:1}}>
      <Text style={s.scoreLabel}>{album?'METASCORE':'CRITIC SCORE'}</Text>
      <Text style={s.verdict}>{r.verdict}</Text>
      <Text style={s.muted}>{r.criticCount?`Based on ${r.criticCount} critic review${r.criticCount===1?'':'s'}`:r.pending?`Reviews are coming in. Metascore ${r.dueIn<=1?'next week':`in about ${r.dueIn} weeks`}.`:'No reviews yet'}</Text>
     </View>
    </View>
    {split.total?<View>
     <View style={s.splitBar}>{(['positive','mixed','negative'] as const).map(k=>split[k]?<View key={k} style={{flex:split[k]/total,backgroundColor:k==='positive'?C.good:k==='mixed'?C.mixed:C.bad}}/>:null)}</View>
     <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:6}}>
      <Text style={s.faint}>{split.positive} positive</Text><Text style={s.faint}>{split.mixed} mixed</Text><Text style={s.faint}>{split.negative} negative</Text>
     </View>
    </View>:null}
    <View style={[s.scoreRow,{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:C.line,paddingTop:16}]}>
     <View style={{width:68,alignItems:'center'}}><UserCircle score={r.audience} size={60}/></View>
     <View style={{flex:1}}>
      <Text style={s.scoreLabel}>USER SCORE</Text>
      <Text style={s.verdict}>{r.pending?'Awaiting ratings':MC.verdict(r.audience).label}</Text>
      <Text style={s.muted}>{r.userRatings?`Based on ${fmt(r.userRatings)} user rating${r.userRatings===1?'':'s'}`:r.pending?'Opens with the Metascore':'No ratings yet'}</Text>
     </View>
    </View>
   </View>
   {!album?<Text style={[s.faint,{paddingHorizontal:16,marginTop:10}]}>Metacritic gives Metascores to albums. This is how critics reviewed the single.</Text>:null}

   {r.reviews.length?<>
    <SectionHead title="Critic Reviews" note={r.criticCount>r.reviews.length?`Showing ${r.reviews.length} of ${r.criticCount}`:undefined}/>
    <View style={s.panel}>{r.reviews.map((v:any,i:number)=><View key={v.outlet} style={[s.review,i<r.reviews.length-1&&s.rowLine]}>
     <ScoreBox score={v.score} size={40}/>
     <View style={{flex:1,marginLeft:12}}>
      <View style={{flexDirection:'row',alignItems:'baseline',gap:8}}><Text translate={false} style={s.outlet}>{v.outlet}</Text><Text translate={false} style={s.faint}>{v.shown}</Text></View>
      <Text style={s.quote}>{v.quote}</Text>
     </View>
    </View>)}</View>
   </>:null}

   {r.tracks.length?<>
    <SectionHead title="Tracklist"/>
    <View style={s.panel}>{r.tracks.map((t:any,i:number)=><Tap key={t.id} label={t.name} onPress={t.critic?()=>go({name:'release',id:t.id}):undefined} style={[s.track,i<r.tracks.length-1&&s.rowLine]}>
     <Text translate={false} style={s.trackNo}>{i+1}</Text>
     <Text numberOfLines={1} style={[s.cardTitle,{flex:1}]}>{t.name}</Text>
     {t.critic?<ScoreBox score={t.critic} size={28}/>:null}
    </Tap>)}</View>
   </>:null}

   <SectionHead title="Details"/>
   <View style={[s.panel,{paddingHorizontal:16}]}>
    {[[album?'Album sales':'Sales',fmt(r.totalSales)],r.peak?['Chart peak',`#${r.peak}`]:null,r.collaborators.length>1?['Credits',r.collaborators.join(', ')]:null].filter(Boolean).map((x:any,i:number,a:any[])=><View key={x[0]} style={[s.fact,i<a.length-1&&s.rowLine]}>
     <Text style={s.muted}>{x[0]}</Text><Text numberOfLines={2} style={[s.cardTitle,{flex:1,textAlign:'right',marginLeft:16}]}>{x[1]}</Text>
    </View>)}
   </View>
  </ScrollView>
 </View>;
}

const s=StyleSheet.create({
 header:{flexDirection:'row',alignItems:'center',backgroundColor:'#000',paddingHorizontal:12,paddingVertical:12,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},
 headerTitle:{color:C.text,fontSize:17,fontWeight:'700',flex:1},
 logoMark:{width:26,height:26,borderRadius:13,backgroundColor:C.mixed,alignItems:'center',justifyContent:'center'},
 logoMarkText:{color:'#000',fontWeight:'900',fontSize:17,marginTop:-2},
 logo:{color:C.text,fontSize:22,fontWeight:'800',letterSpacing:-1},
 tag:{borderWidth:1,borderColor:'#444',borderRadius:4,paddingHorizontal:5,paddingVertical:1},
 tagText:{color:C.muted,fontSize:10,fontWeight:'700',letterSpacing:1},
 heroBody:{position:'absolute',left:16,right:16,bottom:14},
 kicker:{color:C.mixed,fontSize:11,fontWeight:'800',letterSpacing:1.4,marginBottom:6},
 heroTitle:{color:C.text,fontSize:28,fontWeight:'800',letterSpacing:-.6},
 heroArtist:{color:'#e6e6e6',fontSize:16,fontWeight:'600',marginBottom:4},
 sectionHead:{flexDirection:'row',alignItems:'flex-end',paddingHorizontal:16,marginTop:28,marginBottom:12},
 sectionTitle:{color:C.text,fontSize:20,fontWeight:'800',letterSpacing:-.4},
 sectionNote:{color:C.faint,fontSize:12,marginTop:2},
 seeAll:{color:C.text,fontSize:13,fontWeight:'700',textDecorationLine:'underline'},
 cardTitle:{color:C.text,fontSize:14,fontWeight:'700'},
 muted:{color:C.muted,fontSize:13,marginTop:1},
 faint:{color:C.faint,fontSize:12,marginTop:1},
 empty:{color:C.muted,fontSize:14,paddingHorizontal:16,lineHeight:20},
 panel:{marginHorizontal:16,backgroundColor:C.surface,borderRadius:10,overflow:'hidden'},
 rankRow:{flexDirection:'row',alignItems:'center',paddingVertical:10,paddingHorizontal:12},
 rowLine:{borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},
 rank:{color:C.muted,fontSize:16,fontWeight:'800',width:26},
 userSmall:{color:C.muted,fontSize:11,fontWeight:'700'},
 search:{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:C.raised,borderRadius:8,paddingHorizontal:12,marginBottom:8},
 searchInput:{flex:1,color:C.text,paddingVertical:10,fontSize:15},
 artShadow:{shadowColor:'#000',shadowOpacity:.6,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:10},
 title:{color:C.text,fontSize:26,fontWeight:'800',letterSpacing:-.6,textAlign:'center',marginTop:18},
 artist:{color:'#e0e0e0',fontSize:16,fontWeight:'600',marginTop:4,textAlign:'center'},
 scoreRow:{flexDirection:'row',alignItems:'center',gap:16},
 scoreLabel:{color:C.muted,fontSize:11,fontWeight:'800',letterSpacing:1.2},
 verdict:{color:C.text,fontSize:17,fontWeight:'700',marginTop:2},
 splitBar:{flexDirection:'row',height:8,borderRadius:4,overflow:'hidden',backgroundColor:C.raised,gap:2},
 review:{flexDirection:'row',alignItems:'flex-start',padding:14},
 outlet:{color:C.text,fontSize:14,fontWeight:'800'},
 quote:{color:'#cfcfcf',fontSize:14,lineHeight:20,marginTop:4},
 track:{flexDirection:'row',alignItems:'center',paddingVertical:12,paddingHorizontal:14,gap:12},
 trackNo:{color:C.faint,fontSize:14,fontWeight:'700',width:20},
 fact:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:12},
});
