import {useState} from 'react';
import {Image,Pressable,ScrollView,View} from 'react-native';
import Text from '../CampaignText';
import {GameButton} from '../GameUI';
import Cover from '../MusicCover';
import * as Career from '../../strategy/classic-career.js';
import {PlaqueWall} from './charts/Plaques';
import {Avatar} from './ep1/kit';
import {PathTrophies} from './CareerPaths';
import {BackArrow,C,clone,num,usd,short,dateLabel,s,Chips,Section,Card,Field,Empty,type P} from './ui';

// Classic phase 2 screens: EP1's achievements, deluxe albums, mail and the Grammys.
const K:any=Career;
const title=(t:string)=>t.replace('-',' ').replace(/\b\w/g,c=>c.toUpperCase());

// ---------- Achievements (EP1 app/package/achievements.tsx) ----------
export function Achievements({game,back,go}:P){
 const [tab,setTab]=useState('plaques');
 return <View style={{flex:1,gap:8}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:4}}><BackArrow onPress={back}/><Chips items={[{id:'plaques',label:'Plaque Wall'},{id:'records',label:'Records'},{id:'awards',label:'Awards'},{id:'paths',label:'Challenges'}]} value={tab} onChange={setTab}/></View>
  {/* Your certifications hang on the plaque wall: gold, platinum and diamond records. */}
  {tab==='plaques'?<View style={{flex:1,borderRadius:14,overflow:'hidden'}}><PlaqueWall game={game}/></View>:<ScrollView contentContainerStyle={s.list}>
   {tab==='records'?K.worldRecords(game).map((r:any)=>{const f=(v:number)=>r.format==='count'?num(v):r.format==='money'?usd(v):short(v);return <View key={r.title} style={s.place}>
    <Text style={s.cardTitle}>{r.title}</Text><Text style={s.caption}>{r.description}</Text>
    <Text style={s.caption}>{r.broken?`You hold the record · ${f(r.value)}`:`Record: ${r.holder} · ${f(r.record)}`}</Text>
    <Text style={[s.caption,{fontWeight:'800',color:'#7b5a8e'}]}>You: {f(r.value)}{r.name?` · ${r.name}`:''}</Text>
    <View style={s.bar}><View style={[s.barFill,{width:`${Math.min(100,r.record?r.value/r.record*100:0)}%`}]}/></View>
   </View>;}):null}
   {tab==='awards'?<GrammyBoard game={game} go={go}/>:null}
   {tab==='paths'?<PathTrophies game={game} go={go}/>:null}
  </ScrollView>}
 </View>;
}

// The Awards tab: the real artists with the most Grammy wins, with you ranked among them once you've won one.
const GOLD='#b98a2e',TROPHY=require('../../assets/ui/career/award.webp');
const Monogram=({name,size}:{name:string;size:number})=><View style={{width:size,height:size,borderRadius:size/2,backgroundColor:'#f4ead6',borderWidth:1,borderColor:'#e3cf9f',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:size*.36,fontWeight:'900',color:'#9a7a3c'}}>{name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()}</Text></View>;
export function GrammyBoard({game,go}:{game:any;go:P['go']}){
 const {asOf,rows,playerWins}=K.grammyLeaderboard(game),me=rows.find((r:any)=>r.isPlayer);
 const others=game.player.awards.filter((a:string)=>!K.isGrammy(a));
 return <>
  <View style={[s.profile,{borderColor:'#e2c27f',backgroundColor:'#fffaf0'}]}>
   <Image source={TROPHY} style={{width:58,height:58,borderRadius:12}} resizeMode="cover"/>
   <View style={{flex:1,gap:2}}>
    <Text style={s.heading}>Most Grammy wins</Text>
    <Text style={s.caption}>Career wins through the {asOf}. Stars in the game also count the Grammys they win during your career.</Text>
    <Text style={[s.caption,{fontWeight:'800',color:'#7a5320'}]}>{me?`You: ${num(playerWins)} Grammy${playerWins===1?'':'s'} · #${me.rank}`:'Win a Grammy to join the board.'}</Text>
   </View>
  </View>
  {rows.map((r:any)=>{
   const top=r.rank<=3,open=r.npcId?()=>go({name:'igProfile',id:r.npcId}):undefined;
   const body=<View style={[s.listCard,{paddingVertical:8},r.isPlayer&&{backgroundColor:'#fff3d6',borderColor:'#d7b06e',borderWidth:1.5}]}>
    <Text style={{width:30,textAlign:'center',fontSize:top?18:14,fontWeight:'900',color:top?GOLD:'#9a86a4'}}>{r.rank}</Text>
    <Avatar name={r.name} celebId={r.celebId} size={40} fallback={<Monogram name={r.name} size={40}/>}/>
    <View style={{flex:1}}><Text style={s.cardTitle} numberOfLines={1}>{r.name}{r.isPlayer?' (you)':''}</Text>{r.npcId?<Text style={s.caption}>In the game · view profile</Text>:null}</View>
    <View style={{alignItems:'flex-end'}}><Text style={{fontSize:17,fontWeight:'900',color:'#604275'}}>{num(r.wins)}</Text><Text style={[s.caption,{fontSize:9,marginTop:-2}]}>{r.wins===1?'WIN':'WINS'}</Text></View>
   </View>;
   return open?<Pressable key={r.name} accessibilityRole="button" accessibilityLabel={`${r.rank}. ${r.name}, ${r.wins} Grammys`} onPress={open} style={({pressed})=>({opacity:pressed?.7:1})}>{body}</Pressable>:<View key={(r.isPlayer?'you:':'')+r.name} accessible accessibilityLabel={`${r.rank}. ${r.name}, ${r.wins} Grammys`}>{body}</View>;
  })}
  {game.player.awards.length?<Section title="Your trophies">{[...game.player.awards.filter(K.isGrammy),...others].map((a:string,i:number)=><Text key={i} style={s.caption}>{a}</Text>)}</Section>:null}
 </>;
}

// ---------- Release Deluxe (EP1 app/package/DeluxeAlbum.tsx) ----------
export function DeluxeAlbum({game,act}:P){
 const albums=[...game.packages.released,...game.packages.unreleased].filter((x:any)=>x.type==='Album'&&x.isReleased);
 const [album,setAlbum]=useState<any>(null),[type,setType]=useState('Deluxe'),[edition,setEdition]=useState('Deluxe'),[suffix,setSuffix]=useState(''),[picked,setPicked]=useState<string[]>([]);
 const tracks=game.packages.unreleased.filter((x:any)=>x.type==='Studio Recording');
 if(!album)return <ScrollView contentContainerStyle={s.list}><Text style={s.caption}>Pick a released album to give it a deluxe or anniversary edition with new songs.</Text>{albums.length?albums.map((a:any)=><Card key={a.id} title={a.name} detail={`${a.childPackageIds.length} tracks · released ${dateLabel(a.releaseDate)}`} left={<Cover item={{id:a.id,name:a.name,kind:'album'}} size={48}/>} onPress={()=>{setAlbum(a);setType('Deluxe');setEdition('Deluxe');setPicked([]);setSuffix('');}}/>):<Empty text="Release an album first."/>}</ScrollView>;
 const types=K.deluxeTypes(game,album.id);
 return <ScrollView contentContainerStyle={s.list}>
  <Text style={s.heading}>{album.name}</Text>
  <Chips items={types.map((t:string)=>({id:t,label:t}))} value={type} onChange={t=>{setType(t);setEdition(t);}}/>
  <Field label="Edition name" value={edition} onChange={setEdition}/>
  <Field label="Suffix for new track names (optional)" value={suffix} onChange={setSuffix} placeholder="(Deluxe)"/>
  <Section title="Add unreleased tracks">{tracks.length?tracks.map((t:any)=><Card key={t.id} title={t.name} detail={t.collaborators.map((c:any)=>c.name).join(', ')||'Solo'} right={<Text style={s.statValue}>{picked.includes(t.id)?'✓':''}</Text>} onPress={()=>setPicked(picked.includes(t.id)?picked.filter(x=>x!==t.id):[...picked,t.id])}/>):<Empty text="Record new songs first."/>}</Section>
  <View style={s.row}><GameButton compact label="Cancel" onPress={()=>setAlbum(null)}/><GameButton selected label={`Release ${album.name} (${edition.trim()||type})`} disabled={!picked.length} onPress={()=>{if(act(g=>K.releaseDeluxe(g,album.id,{type,edition,trackIds:picked,suffix}),'Deluxe edition released!'))setAlbum(null);}}/></View>
 </ScrollView>;
}

// ---------- Mail (EP1 MailComponent) ----------
export function Mail({game,act,back}:P){
 const [open,setOpen]=useState<string|null>(null),m=game.mail.find((x:any)=>x.id===open);
 if(m)return <ScrollView contentContainerStyle={s.list}><View style={{flexDirection:'row',alignItems:'center',gap:4}}><BackArrow onPress={()=>setOpen(null)}/><Text style={[s.heading,{flex:1}]}>{m.subject}</Text></View><Text style={s.caption}>{m.from} · {dateLabel(m.date)}</Text><Text style={s.body}>{m.body}</Text></ScrollView>;
 return <ScrollView contentContainerStyle={s.list}><View style={{flexDirection:'row',alignItems:'center',gap:4}}><BackArrow onPress={back}/><Text style={s.heading}>Inbox</Text></View>{game.mail.length?game.mail.map((x:any)=><Card key={x.id} title={`${x.read?'':'● '}${x.subject}`} detail={`${x.from} · ${dateLabel(x.date)}`} onPress={()=>{act(g=>{const e=g.mail.find((y:any)=>y.id===x.id);if(e)e.read=true;});setOpen(x.id);}}/>):<Empty text="No mail yet."/>}</ScrollView>;
}

// ---------- Award ceremony (EP1 app/package/GrammyAwards.tsx), for the Grammys and every other show ----------
export function AwardCeremony({game,act,setToast,onClose,id}:{game:any;act:P['act'];setToast:(t:string)=>void;onClose:()=>void;id:string}){
 const g=K.ceremonyView(game,id),[i,setI]=useState(0),[reveal,setReveal]=useState(false);
 const trophy=id==='grammys'?'Grammy':id==='pelicans'?'Tourney crown':'award',pelican=id==='pelicans';
 const mine=g.categories.filter((c:any)=>c.nominees.some((n:any)=>n.isPlayer));
 const slides=g.categories.length+2,cat=i>=1&&i<=g.categories.length?g.categories[i-1]:null;
 const finish=()=>{const won=act(x=>K.finishCeremony(x,id));if(won)setToast(won.length?`You won ${won.length} ${trophy}${won.length>1?'s':''}!${pelican?'':' Give your speech at The Grand Hall.'}`:'Better luck next year.');onClose();};
 return <View style={{flexShrink:1,gap:10}}><ScrollView style={{flexShrink:1}} contentContainerStyle={{gap:10}}>
  {i===0?<><Text style={s.heading}>The {g.year} {g.name}</Text><Text style={s.body}>Hosted by {g.host||'a mystery guest'}.</Text><Text style={s.caption}>{mine.length?(mine.length===1?`You're nominated in 1 category: ${mine.map((c:any)=>c.title).join(', ')}.`:`You're nominated in ${mine.length} categories: ${mine.map((c:any)=>c.title).join(', ')}.`):"You weren't nominated this year."}</Text></>:null}
  {cat?<><Text style={s.caption}>Category {i} of {g.categories.length}</Text><Text style={s.heading}>{cat.title}</Text>
   {cat.nominees.map((n:any,k:number)=><Card key={`${n.id}${k}`} title={n.name} detail={n.type||pelican?n.artist:n.isPlayer?'You':'Artist'} meta={reveal&&k===cat.winner?'🏆 Winner':n.isPlayer?'You':undefined} left={n.type?<Cover item={{id:n.id,name:n.name,kind:n.type==='Album'?'album':'track'}} size={40}/>:<Avatar name={n.name} size={40}/>}/>)}
  </>:null}
  {i===slides-1?<><Text style={s.heading}>Big winners</Text>{g.summary.slice(0,5).map((w:any)=><Card key={String(w.id)} title={w.name} detail={`${w.wins} wins · ${w.nominations} nominations`}/>)}</>:null}
 </ScrollView>
  {/* Next, the reveal and Finish stay anchored under the list of nominees, never scrolled away. */}
  <View style={[s.row,{justifyContent:'center',flexWrap:'wrap'}]}>
   {cat&&!reveal?<GameButton selected label={`And the ${trophy==='award'?'award':trophy} goes to…`} onPress={()=>setReveal(true)}/>
    :i<slides-1?<GameButton selected label="Next" onPress={()=>{setReveal(false);setI(i+1);}}/>:<GameButton selected label="Finish" onPress={finish}/>}
   {i<slides-1?<GameButton compact label="Skip to the end" onPress={finish}/>:null}
  </View>
 </View>;
}
