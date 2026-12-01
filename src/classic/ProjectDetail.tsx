import {type ReactNode,useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from '../RoundedLinearGradient';
import Text from '../CampaignText';
import {GlossyIcon,type GlossyIconName} from '../GlossyIcon';
import Cover from '../MusicCover';
import {tapHaptic} from '../haptics';
import {sound} from '../audio';
import {BackArrow,C,short,usd,dateLabel,type Act} from './ui';
import {weekLabel} from '../../strategy/classic-dates.js';
import * as RD from '../../strategy/classic-review-dates.js';
import * as PR from '../../strategy/classic-promo.js';
import {GameButton} from '../GameUI';
import {pickCover,coverShapeOf} from './CoverPicker';

// Song, album, video and tour detail screens: a hero with the cover and key facts, a credits row,
// one primary action, secondary actions as tiles, and quiet rename/delete rows at the bottom.

const KIND:Record<string,string>={'Studio Recording':'Song',Album:'Album','Video Shoots':'Music video','Promotional Tours':'Tour'};
export const kindLabel=(p:any)=>KIND[p.type]||'Project';

/** Back arrow, what you're looking at, and the money and energy the actions spend. Replaces the header row. */
export function ProjectTopBar({p,game,back}:{p:any;game:any;back:()=>void}){
 return <View style={d.topBar}>
  <BackArrow onPress={back}/>
  <Text style={d.kind}>{kindLabel(p).toUpperCase()}</Text>
  <View style={{flex:1}}/>
  <View style={d.pill} accessible accessibilityLabel={game.player.money<0?`In debt by ${usd(-game.player.money)}`:`Money ${usd(game.player.money)}`}><GlossyIcon name="cash" size={15}/><Text style={[d.pillText,game.player.money<0&&{color:'#a14c4c'}]}>{game.player.money<0?`-${short(-game.player.money)}`:short(game.player.money)}</Text></View>
  <View style={d.pill} accessible accessibilityLabel={`Energy ${game.energy.current}`}><GlossyIcon name="energy" size={15}/><Text style={d.pillText}>{game.energy.current}</Text></View>
 </View>;
}

export function projectStatus(game:any,p:any):{label:string;tone:'live'|'wait'|'ready'|'done'}{
 const wait=C.weeksLeft(game,p);
 if(wait)return {label:`${p.type==='Video Shoots'?'Shooting':'Recording'} · ready in ${wait} week${wait>1?'s':''}`,tone:'wait'};
 if(p.type==='Promotional Tours')return p.isFinished?{label:'Tour finished',tone:'done'}:p.isReleased?{label:'On tour',tone:'live'}:{label:'Not launched',tone:'ready'};
 if(p.isReleased)return {label:`Out since ${dateLabel(p.releaseDate)}`,tone:'live'};
 return {label:'Unreleased',tone:'ready'};
}
const TONE={live:{bg:'#d9f7e3',fg:'#1f6b3d'},wait:{bg:'#fff0c9',fg:'#82560c'},ready:{bg:'#f3e6ff',fg:'#6a3f8a'},done:{bg:'#ece7ef',fg:'#6e6176'}};

export type Fact={label:string;value:string;icon?:string};
/** The dark plum hero: cover, title, status badge and a grid of facts. */
export function ProjectHero({p,game,subtitle,facts,art,note,onCover}:{p:any;game:any;subtitle:string;facts:Fact[];art?:ReactNode;note?:ReactNode;onCover?:(cover:string|null)=>void}){
 const status=projectStatus(game,p),tone=TONE[status.tone];
 const [coverError,setCoverError]=useState(''),[picking,setPicking]=useState(false);
 async function changeCover(){
  if(picking||!onCover)return;tapHaptic();setCoverError('');setPicking(true);
  try{const uri=await pickCover(coverShapeOf(p.type));if(uri)onCover(uri);}
  catch(e:any){setCoverError(String(e?.message||'Could not open your photos. Please try again.'));}
  finally{setPicking(false);}
 }
 return <LinearGradient colors={['#4a2a5e','#6c3f82','#8e5aa3']} start={{x:0,y:0}} end={{x:1,y:1}} style={d.hero}>
  <View style={d.heroTop}>
   <View style={{gap:6,alignItems:'center'}}>
    <View style={d.coverWrap}>{p.cover?<Image accessibilityLabel={`${p.name} cover`} source={{uri:p.cover}} resizeMode="cover" style={{width:118,height:118,borderRadius:14}}/>:art??<Cover item={{id:p.id,name:p.name,kind:p.type==='Album'?'album':'track'}} size={118}/>}</View>
    {onCover?<View style={d.coverActions}>
     <Pressable accessibilityRole="button" accessibilityLabel={p.cover?'Change cover photo':'Choose a cover from your photos'} hitSlop={6} disabled={picking} onPress={changeCover} style={({pressed})=>[d.coverButton,(pressed||picking)&&{opacity:.6}]}><Ionicons name="image-outline" size={13} color="#fff"/><Text style={d.coverButtonText}>{picking?'Opening…':p.cover?'Change':'Your photo'}</Text></Pressable>
     {p.cover?<Pressable accessibilityRole="button" accessibilityLabel="Use the default cover" hitSlop={6} onPress={()=>{tapHaptic();setCoverError('');onCover(null);}} style={({pressed})=>[d.coverButton,pressed&&{opacity:.6}]}><Text style={d.coverButtonText}>Default</Text></Pressable>:null}
    </View>:null}
   </View>
   <View style={{flex:1,gap:6,justifyContent:'center'}}>
    <Text numberOfLines={3} style={d.title}>{p.name}</Text>
    <Text style={d.subtitle}>{subtitle}</Text>
    <View style={[d.badge,{backgroundColor:tone.bg}]}><View style={[d.dot,{backgroundColor:tone.fg}]}/><Text style={[d.badgeText,{color:tone.fg}]}>{status.label}</Text></View>
   </View>
  </View>
  {coverError?<Text accessibilityRole="alert" style={d.coverError}>{coverError}</Text>:null}
  {facts.length?<View style={d.facts}>{facts.map(f=><View key={f.label} style={d.fact} accessible accessibilityLabel={`${f.label} ${f.value}`}>
   <Text style={d.factLabel}>{f.icon?`${f.icon} `:''}{f.label.toUpperCase()}</Text>
   <Text numberOfLines={2} style={d.factValue}>{f.value}</Text>
  </View>)}</View>:null}
  {note}
 </LinearGradient>;
}

/** The facts every music project shares: where it was made, marketing lift, chart run and reviews. */
export function musicFacts(game:any,p:any):Fact[]{
 const out:Fact[]=[];
 if(p.studio)out.push({label:'Studio',value:`${p.studio.room} · ${p.studio.name}`,icon:'🎙'});
 if(!p.isReleased){const when=PR.releaseLabel(game,p),lift=C.launchLift(p);if(when)out.push({label:'Comes out',value:when,icon:'🗓'});out.push({label:'Promo',value:lift>0?`+${lift}% release week`:'None yet',icon:'📣'});}
 if(p.isReleased){
  out.push({label:'Total sales',value:short(p.totalSales),icon:'💿'});
  if(p.currentPosition<=200)out.push({label:'Chart',value:`#${p.currentPosition} · peak #${p.peakPosition}`,icon:'📈'});
  else if(p.peakPosition&&p.peakPosition<=200)out.push({label:'Chart peak',value:`#${p.peakPosition}`,icon:'📈'});
 }
 if(p.criticScore&&!RD.reviewOut(game,p,'metacritic'))out.push({label:'Metascore',value:`Awaiting reviews · ${RD.weeksUntilReview(game,p,'metacritic')<=1?'next week':`in about ${RD.weeksUntilReview(game,p,'metacritic')} weeks`}`,icon:'⭐'});
 else if(p.criticScore)out.push({label:p.type==='Album'?'Metascore':'Critics',value:`${p.criticScore}${p.criticCount?` from ${p.criticCount} review${p.criticCount===1?'':'s'}`:''} · users ${(p.audienceScore/10).toFixed(1)}`,icon:'⭐'});
 // A sold catalogue (strategy/classic-legacy.js): the song pays its new owner. Placements: where it's been heard.
 if(p.catalog)out.push({label:'Owned by',value:`${p.catalog.buyer} · sold ${weekLabel(game,p.catalog.week,{year:true})}`,icon:'🔏'});
 else out.push({label:'Your share',value:`${p.playerPercentage}% of revenue`,icon:'💰'});
 const placed=(game.legacy?.placements||[]).filter((x:any)=>x.song===p.id);
 if(placed.length)out.push({label:placed.length===1?'Placement':'Placements',value:placed.map((x:any)=>x.production).join(', '),icon:'🎬'});
 return out;
}

const ROLE:Record<string,string>={'Music Producer':'Producer',Writer:'Writer',Artiste:'Feature','Creative and Artistic Director':'Director',Actor:'Actor'};
const SWATCH=['#e9a5c4','#9fc3ef','#f2c77a','#a9dcb8','#c8a8ef','#f0a58d'];
function initials(name:string){return String(name||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();}
/** Collaborators as a credits row. An empty row offers to add some when that's still possible. */
export function Credits({p,act,onAdd,addDetail,canRemove}:{p:any;act:Act;onAdd?:()=>void;addDetail?:string;canRemove?:boolean}){
 const list=p.collaborators||[],editable=!p.isReleased;
 return <View style={{gap:8}}>
  <View style={d.sectionRow}><Text style={d.section}>Credits</Text><Text style={d.sectionNote}>You keep {p.playerPercentage}%</Text></View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingRight:4}}>
   {list.map((c:any,i:number)=><View key={c.id} style={d.credit} accessible accessibilityLabel={`${c.name}, ${ROLE[c.role]||c.role}${p.royalties?.[c.id]?`, ${p.royalties[c.id]}% royalty`:''}`}>
    <View style={[d.avatar,{backgroundColor:SWATCH[i%SWATCH.length]}]}><Text style={d.avatarText}>{initials(c.name)}</Text></View>
    <Text numberOfLines={1} style={d.creditName}>{c.name}</Text>
    <Text numberOfLines={1} style={d.creditRole}>{ROLE[c.role]||c.role}{p.royalties?.[c.id]?` · ${p.royalties[c.id]}%`:''}</Text>
    <Text numberOfLines={1} style={d.creditRole}>{short(c.fans)} fans</Text>
    {canRemove&&editable?<Pressable accessibilityRole="button" accessibilityLabel={`Remove ${c.name}`} hitSlop={8} onPress={()=>{tapHaptic();act(g=>C.removeCollaborator(g,p.id,c.id),`Removed ${c.name}.`);}} style={d.remove}><Ionicons name="close" size={13} color="#7b5a8e"/></Pressable>:null}
   </View>)}
   {onAdd&&editable?<Pressable accessibilityRole="button" accessibilityLabel="Add collaborators" onPress={()=>{tapHaptic();onAdd();}} style={({pressed})=>[d.credit,d.addCredit,{opacity:pressed?.7:1}]}>
    <View style={[d.avatar,{backgroundColor:'#f4eafa',borderWidth:1.5,borderColor:'#c5a4d4',borderStyle:'dashed'}]}><Ionicons name="add" size={22} color="#8a5fa3"/></View>
    <Text style={d.creditName}>{list.length?'Add more':'Add collaborators'}</Text>
    <Text numberOfLines={4} style={d.creditRole}>{addDetail||'Pay them with a royalty'}</Text>
   </Pressable>:null}
   {!list.length&&!(onAdd&&editable)?<Text style={d.sectionNote}>No collaborators on this one.</Text>:null}
  </ScrollView>
 </View>;
}

/** The one big gold button for the move that matters most on this screen. */
export function PrimaryAction({label,detail,icon='rocket',disabled,onPress}:{label:string;detail?:string;icon?:keyof typeof Ionicons.glyphMap;disabled?:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled:!!disabled}} disabled={disabled} accessibilityLabel={[label,detail].filter(Boolean).join('. ')} onPressIn={()=>sound('ui-click')} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[d.primaryOuter,disabled&&{opacity:.55},{transform:[{scale:pressed?.98:1}]}]}>
  <LinearGradient colors={['#ffe9a8','#f5bf4f','#d9901f']} style={d.primary}>
   <View style={d.primaryIcon}><Ionicons name={icon} size={20} color="#6b4100"/></View>
   <View style={{flex:1}}><Text style={d.primaryLabel}>{label}</Text>{detail?<Text style={d.primaryDetail}>{detail}</Text>:null}</View>
   <Ionicons name="chevron-forward" size={20} color="#6b4100"/>
  </LinearGradient>
 </Pressable>;
}

/** Release now, or pick a week for it to come out so you can promote it around the city first (classic-promo.js). */
export function ReleasePlanner({game,act,p,label,detail,icon,block,onRelease}:{game:any;act:Act;p:any;label:string;detail:string;icon?:keyof typeof Ionicons.glyphMap;block?:string|null;onRelease:()=>void}){
 const [open,setOpen]=useState(false);
 if(p.isReleased)return null;
 const when=PR.releaseLabel(game,p),focus=PR.promoFocus(game),mine=focus?.id===p.id,lift=C.launchLift(p);
 const weeks=PR.scheduleWeeks(game).map((w:any)=>({...w,block:PR.scheduleBlock(game,p,w.weeks)}));
 const picker=open?<View style={d.weeks}>{weeks.map((w:any)=><Pressable key={w.weeks} accessibilityRole="button" accessibilityState={{disabled:!!w.block,selected:p.releaseOn===w.week}} accessibilityLabel={`${w.label}${w.block?`. ${w.block}`:''}`} disabled={!!w.block}
  onPress={()=>{tapHaptic();if(act(g=>PR.scheduleRelease(g,p.id,w.weeks),`“${p.name}” comes out ${w.label}.${w.announce&&!p.announced?' Announced early: fans are counting down.':''}`))setOpen(false);}}
  style={({pressed})=>[d.week,p.releaseOn===w.week&&d.weekOn,w.block?{opacity:.45}:null,{transform:[{scale:pressed?.97:1}]}]}>
  <Text style={d.weekLabel}>{w.label[0].toUpperCase()+w.label.slice(1)}</Text>
  <Text style={d.weekNote}>{w.block||`In ${w.weeks} week${w.weeks===1?'':'s'}${w.announce&&!p.announced?' · counts as an announcement':''}`}</Text>
 </Pressable>)}</View>:null;
 if(when)return <View style={d.plan}>
  <Text style={d.planHead}>🗓 Comes out {when}</Text>
  <Text style={d.planBody}>{mine?`You're promoting it. Talk shows, radio, the club, posts and other promo around the city add to its release week${lift>0?`: +${lift}% so far`:''}.`:`Promo around the city goes to “${focus?.name}” first.`} It comes out by itself at Next Week of that week.</Text>
  <View style={d.planRow}>
   {!mine?<GameButton compact selected label="Promote this" onPress={()=>act(g=>PR.setPromoFocus(g,p.id),`You're promoting “${p.name}” now.`)}/>:null}
   <GameButton compact label="Change week" onPress={()=>setOpen(!open)}/>
   <GameButton compact label="Release now" disabled={!!block} onPress={onRelease}/>
   <GameButton compact label="Cancel date" onPress={()=>act(g=>PR.unscheduleRelease(g,p.id),`“${p.name}” is off the calendar.`)}/>
  </View>
  {picker}
 </View>;
 return <View style={{gap:8}}>
  <PrimaryAction label={label} icon={block?'lock-closed':icon} disabled={!!block} detail={block||detail} onPress={onRelease}/>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>{tapHaptic();setOpen(!open);}} style={({pressed})=>[d.plan,{opacity:pressed?.7:1}]}>
   <Text style={d.planHead}>🗓 Schedule it instead</Text>
   <Text style={d.planBody}>Pick a week 1 to 6 weeks out. Until then, promo around the city (talk shows, radio, the club, posts) builds its release week.</Text>
  </Pressable>
  {picker}
 </View>;
}

export type Tile={key:string;title:string;detail?:string;icon:GlossyIconName|keyof typeof Ionicons.glyphMap;glossy?:boolean;onPress:()=>void;active?:boolean};
/** Secondary actions as a two-column grid of compact tiles. */
export function ActionTiles({tiles}:{tiles:Tile[]}){
 if(!tiles.length)return null;
 return <View style={d.tiles}>{tiles.map(t=><Pressable key={t.key} accessibilityRole="button" accessibilityState={{expanded:t.active}} accessibilityLabel={[t.title,t.detail].filter(Boolean).join('. ')} onPress={()=>{tapHaptic();t.onPress();}} style={({pressed})=>[d.tile,t.active&&d.tileActive,{transform:[{scale:pressed?.97:1}]}]}>
  <View style={d.tileIcon}>{t.glossy?<GlossyIcon name={t.icon as GlossyIconName} size={26}/>:<Ionicons name={t.icon as any} size={20} color="#7a4c96"/>}</View>
  <Text numberOfLines={1} style={d.tileTitle}>{t.title}</Text>
  {t.detail?<Text numberOfLines={2} style={d.tileDetail}>{t.detail}</Text>:null}
 </Pressable>)}</View>;
}

/** Low-key rows at the bottom of the screen for rename and delete. */
export function QuietRow({label,detail,icon,danger,onPress}:{label:string;detail?:string;icon:keyof typeof Ionicons.glyphMap;danger?:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={[label,detail].filter(Boolean).join('. ')} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[d.quiet,{opacity:pressed?.6:1}]}>
  <Ionicons name={icon} size={17} color={danger?'#b2445e':'#8a6f99'}/>
  <Text style={[d.quietLabel,danger&&{color:'#b2445e'}]}>{label}</Text>
  <View style={{flex:1}}/>
  {detail?<Text style={d.quietDetail}>{detail}</Text>:null}
 </Pressable>;
}
export function QuietGroup({children}:{children:ReactNode}){return <View style={d.quietGroup}>{children}</View>;}
export function SectionTitle({title,note}:{title:string;note?:string}){return <View style={d.sectionRow}><Text style={d.section}>{title}</Text>{note?<Text style={d.sectionNote}>{note}</Text>:null}</View>;}

export const d=StyleSheet.create({
 topBar:{flexDirection:'row',alignItems:'center',gap:6,paddingTop:2,paddingBottom:2},
 kind:{fontSize:11,fontWeight:'900',letterSpacing:1.2,color:'#8a6f99'},
 pill:{flexDirection:'row',alignItems:'center',gap:4,backgroundColor:'#fffbff',borderWidth:1,borderColor:'#d1b3df',paddingVertical:3,paddingHorizontal:8,borderRadius:13},
 pillText:{fontSize:12,fontWeight:'900',color:'#604275'},
 hero:{borderRadius:24,padding:14,gap:12,shadowColor:'#3b1f48',shadowOpacity:.28,shadowRadius:10,shadowOffset:{width:0,height:5},elevation:6},
 heroTop:{flexDirection:'row',gap:14,alignItems:'center'},
 coverActions:{flexDirection:'row',gap:6},
 coverButton:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:9,paddingVertical:5,borderRadius:12,backgroundColor:'#ffffff2e',borderWidth:1,borderColor:'#ffffff40'},
 coverButtonText:{color:'#fff',fontSize:11,fontWeight:'800'},
 coverError:{color:'#ffe0e6',fontSize:12,lineHeight:17,marginTop:8},
 coverWrap:{borderRadius:14,shadowColor:'#000',shadowOpacity:.4,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:6},
 title:{fontSize:24,lineHeight:28,fontWeight:'900',color:'#fff'},
 subtitle:{fontSize:12,fontWeight:'700',color:'#e6d3f0'},
 badge:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:9,paddingVertical:4,borderRadius:11},
 dot:{width:6,height:6,borderRadius:3},
 badgeText:{fontSize:11,fontWeight:'900'},
 facts:{flexDirection:'row',flexWrap:'wrap',gap:8},
 fact:{flexGrow:1,flexBasis:'45%',backgroundColor:'rgba(255,255,255,0.12)',borderRadius:13,paddingVertical:8,paddingHorizontal:10,borderWidth:1,borderColor:'rgba(255,255,255,0.16)'},
 factLabel:{fontSize:9,fontWeight:'900',letterSpacing:.6,color:'#d9c2e6'},
 factValue:{fontSize:13,fontWeight:'800',color:'#fff',marginTop:2},
 sectionRow:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',gap:8},
 section:{fontSize:17,fontWeight:'900',color:'#553765'},
 sectionNote:{fontSize:12,fontWeight:'700',color:'#8a6f99'},
 credit:{width:118,padding:10,gap:2,borderRadius:16,backgroundColor:'#fffaff',borderWidth:1,borderColor:'#dbc4e5',alignItems:'center'},
 addCredit:{backgroundColor:'#fbf5fe',borderStyle:'dashed',borderColor:'#c5a4d4'},
 avatar:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',marginBottom:4},
 avatarText:{fontSize:15,fontWeight:'900',color:'#3c2149'},
 creditName:{fontSize:12,fontWeight:'900',color:'#59406a',textAlign:'center'},
 creditRole:{fontSize:10,fontWeight:'700',color:'#8a6f99',textAlign:'center'},
 remove:{position:'absolute',top:5,right:5,width:20,height:20,borderRadius:10,backgroundColor:'#f4eafa',alignItems:'center',justifyContent:'center'},
 plan:{gap:4,padding:12,borderRadius:16,borderWidth:1.5,borderColor:'#e2cfa0',backgroundColor:'#fff8e6'},
 planHead:{fontSize:14,fontWeight:'900',color:'#5b3a00'},
 planBody:{fontSize:12,lineHeight:16,fontWeight:'700',color:'#6b4a12'},
 planRow:{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:6},
 weeks:{gap:6},
 week:{padding:10,borderRadius:12,borderWidth:1.5,borderColor:'#e2cfa0',backgroundColor:'#fffdf6'},
 weekOn:{borderColor:'#d9901f',backgroundColor:'#fff1c9'},
 weekLabel:{fontSize:13,fontWeight:'900',color:'#3d2c48'},
 weekNote:{fontSize:11,fontWeight:'700',color:'#7b5a8e',marginTop:1},
 primaryOuter:{borderRadius:20,borderWidth:1.5,borderColor:'#9b6510',shadowColor:'#5b3a00',shadowOpacity:.3,shadowRadius:5,shadowOffset:{width:0,height:3},elevation:4},
 primary:{borderRadius:19,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,paddingHorizontal:14},
 primaryIcon:{width:36,height:36,borderRadius:18,backgroundColor:'rgba(255,255,255,0.55)',alignItems:'center',justifyContent:'center'},
 primaryLabel:{fontSize:16,fontWeight:'900',color:'#4f3000'},
 primaryDetail:{fontSize:11,lineHeight:15,fontWeight:'700',color:'#6b4a12',marginTop:1},
 tiles:{flexDirection:'row',flexWrap:'wrap',gap:8},
 tile:{flexGrow:1,flexBasis:'46%',minHeight:96,padding:11,gap:3,borderRadius:16,backgroundColor:'#fffaff',borderWidth:1,borderColor:'#dbc4e5'},
 tileActive:{backgroundColor:'#fff6dd',borderColor:'#d7b06e'},
 tileIcon:{width:34,height:34,borderRadius:11,backgroundColor:'#f4eafa',alignItems:'center',justifyContent:'center',marginBottom:3},
 tileTitle:{fontSize:13,fontWeight:'900',color:'#59406a'},
 tileDetail:{fontSize:10.5,lineHeight:14,color:'#887391'},
 quietGroup:{borderRadius:16,backgroundColor:'rgba(255,250,255,0.6)',borderWidth:1,borderColor:'#e2d0ea',overflow:'hidden'},
 quiet:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:12,paddingHorizontal:14,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#e2d0ea'},
 quietLabel:{fontSize:13,fontWeight:'800',color:'#6a5277'},
 quietDetail:{fontSize:12,color:'#9a83a4'},
});
