import {useState,type ComponentType,type ReactNode} from 'react';
import {Platform,Pressable,StyleSheet,View} from 'react-native';
import {Modal} from '../NoticeModal';
import {Ionicons} from '@expo/vector-icons';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';
import {GuestListModal} from '../LoveScreens';
import {usd} from '../ui';
import {ActionGrid,DramaPanel,Opportunities,PlaceFrame,Poster,Section,StayList,ST,TR,LV,WhosHere,useMoves,type PlaceProps} from './kit';
import {themeFor} from './theme';
import {F} from '../vice/theme';
import {EventStage} from './event';
import {Beef} from './beef';
import {Conquest} from './conquest';
import {TalentCard} from '../TalentShow';
import * as Talent from '../../../strategy/classic-talent.js';
import type {Shotlist} from './snap';
import * as Imprint from '../../../strategy/classic-imprint.js';
import * as Producing from '../../../strategy/classic-producing.js';
import PlayerCustomization,{type CustomizerCopy} from '../../PlayerCustomization';
import * as Restyle from '../../../strategy/classic-restyle.js';
import {cityLocked,imprintLocked} from '../../../strategy/classic-premium.js';

// One screen per place. Each is built from the same blocks (./kit) but in its own order, with its own art and
// whatever only happens there: the studio's bookings, the jet's departures board, home's lease, the court's cases.
// The map routes to PLACE_SCREENS[place id]; a city's own landmarks share LandmarkScreen.

function usePlace(props:PlaceProps){
 const {game,pl,run}=props,p=ST.place(pl),theme=themeFor(p);
 const people=ST.presentAt(game,pl),on=ST.happeningAt(game,pl),mv=useMoves(game,pl,run);
 return {p,theme,people,on,...mv};
}
/** The guest list a party action asks for first. */
function Party({game,mv,run,pl}:{game:any;mv:ReturnType<typeof useMoves>;run:PlaceProps['run'];pl:string}){
 return <GuestListModal game={game} move={mv.party} onClose={()=>mv.setParty(null)} onSend={ids=>{const m=mv.party;mv.setParty(null);run(g=>LV.throwParty(g,m.id,ids),pl);}}/>;
}
/** The usual run of blocks; screens pass `top` for what comes first there. */
function Standard({props,top,after,feature,frame}:{props:PlaceProps;top?:ReactNode;after?:ReactNode;feature?:(x:any)=>boolean;frame?:{title?:string;subtitle?:string}}){
 const {game,act,pl,run,setToast,onClose}=props,u=usePlace(props);
 const lead=!!feature&&u.moves.some((x:any)=>!x.locked&&!x.wait&&feature(x));
 return <PlaceFrame theme={u.theme} p={u.p} game={game} on={u.on} onClose={onClose} {...frame}>
  <Beef theme={u.theme} game={game} pl={pl} run={run} act={act} setToast={setToast}/>
  {top}
  <Opportunities theme={u.theme} game={game} act={act} pl={pl} run={run} setToast={setToast}/>
  {/* The big landscape card leads, then who's here, then the rest of the actions. */}
  {lead?<ActionGrid theme={u.theme} moves={u.moves} onDo={u.onDo} shot={u.shot} feature={feature} part="feature"/>:null}
  <WhosHere theme={u.theme} game={game} people={u.people} pl={pl} run={run}/>
  <ActionGrid theme={u.theme} moves={u.moves} onDo={u.onDo} shot={u.shot} feature={feature} part={lead?'rest':undefined} title={lead?'More to do':undefined}/>
  <DramaPanel theme={u.theme} game={game} act={act} pl={pl} setToast={setToast}/>
  {after}
  <Party game={game} mv={u} run={run} pl={pl}/>
 </PlaceFrame>;
}
const has=(re:RegExp)=>(x:any)=>re.test(x.title);

// ---------- the eleven Poppywood places ----------
function ClubScreen(props:PlaceProps){return <Standard props={props} feature={has(/release party|surprise set/i)}/>;}
// The arena: whatever is on this week is the event. Show up for free, then perform or wear the stage outfit inside it.
function ArenaScreen(props:PlaceProps){
 const {game,act,pl,run,setToast,onClose}=props,u=usePlace(props);
 return <PlaceFrame theme={u.theme} p={u.p} game={game} on={u.on} onClose={onClose}>
  <Beef theme={u.theme} game={game} pl={pl} run={run} act={act} setToast={setToast}/>
  {/* The Golden Mic's final takes over the arena for its week (TalentShow.tsx). */}
  <TalentCard game={game} act={act} pl={pl} theme={u.theme} setToast={setToast} onGo={props.onGo} onFly={props.onFly}/>
  {Talent.talentAt(game,pl)?.state==='due'?null:<EventStage props={props} theme={u.theme} mv={u}/>}
  <Opportunities theme={u.theme} game={game} act={act} pl={pl} run={run} setToast={setToast}/>
  <WhosHere theme={u.theme} game={game} people={u.people} pl={pl} run={run}/>
  <ActionGrid theme={u.theme} moves={u.moves} onDo={u.onDo} shot={u.shot}/>
  <DramaPanel theme={u.theme} game={game} act={act} pl={pl} setToast={setToast}/>
  <Party game={game} mv={u} run={run} pl={pl}/>
 </PlaceFrame>;
}
function EventsScreen(props:PlaceProps){return <Standard props={props} feature={has(/red carpet$|walk the red carpet/i)}/>;}
// The backlot: The Golden Mic's auditions and live shows tape in Studio 4 (TalentShow.tsx).
function BacklotScreen(props:PlaceProps){
 const t=themeFor(ST.place('backlot'));
 return <Standard props={props} top={<TalentCard game={props.game} act={props.act} pl={props.pl} theme={t} setToast={props.setToast} onGo={props.onGo} onFly={props.onFly}/>} feature={has(/screen test/i)}/>;
}
function YachtScreen(props:PlaceProps){return <Standard props={props}/>;}

// The label: deals and demos, with your pitch up front, and the label you run out of the same building.
function LabelScreen(props:PlaceProps){
 const t=themeFor(ST.place('label')),v=(Imprint as any).imprintView(props.game),locked=imprintLocked(props.game);
 const detail=v.isFounded?`${v.artists.length} of ${(Imprint as any).ROSTER_MAX} artists signed${v.best?`, best chart peak #${v.best}`:''}. Sign, fund and scout from your office upstairs.`
  :`Found an imprint that ${(Imprint as any).DISTRIBUTOR} distributes, then sign unknown artists and fund their singles.${locked?' Part of Premium.':''}`;
 return <Standard props={props} feature={has(/pitch your demo/i)} top={<Section theme={t} title="Your own label">
  <Poster colors={[v.isFounded?v.ink:'#e2558f','#3a1030']} shot={{backdrop:'office',seated:true,pose:{action:41,seated:true,at:.5}}} title={v.isFounded?v.name:'Start your own label'} detail={detail} cta={v.isFounded?'Open':locked?'👑 Premium · See it':'Look into it'} onPress={()=>props.onMake('imprint')}/>
 </Section>}/>;
}

// The studio opens the same song, album and video bookings as the Career tab.
const MAKE:[string,string,string,[string,string],Shotlist][]=[
 ['createTrack','Record a song','Book a room, a producer and a feature',['#1b7fd6','#0b3a6e'],{backdrop:'recording',seated:true,pose:{action:1,musicMode:2,talking:true,seated:true,at:.7}}],
 ['createAlbum','Make an album','Tracklist, lead single and rollout',['#7a4fd6','#2c1466'],{backdrop:'office',seated:false,pose:{action:41,at:.45}}],
 ['createVideo','Shoot a music video','Concept, budget, director and co-star',['#e0722f','#7a2a0a'],{backdrop:'musicvideo',seated:false,pose:{action:48,at:.45}}],
];
function StudioScreen(props:PlaceProps){
 const t=themeFor(ST.place('studio'));
 const asking=(Producing as any).producingView(props.game).briefs.length;
 return <Standard props={props} top={<>
  <Section theme={t} title="Book a session">
   {MAKE.map(([route,title,detail,colors,shot])=><Poster key={route} colors={colors} shot={shot} title={title} detail={detail} cta="Book" onPress={()=>props.onMake(route)}/>)}
  </Section>
  <Section theme={t} title="Work for other artists">
   <Poster colors={['#16a3a0','#0b4746']} shot={{backdrop:'recording',seated:true,pose:{action:1,musicMode:2,seated:true,at:.55}}} title="Produce for someone else"
    detail={asking?`${asking} ${asking===1?'artist wants':'artists want'} a beat or a song from you. They pay on delivery, and you keep a share of what it earns.`:'Make beats and write songs for other artists. They pay on delivery, and you keep a share of what it earns.'}
    cta={asking?'See who’s asking':'Open'} onPress={()=>props.onMake('produce')}/>
  </Section>
 </>}/>;
}

// The jet's departures board: every other city, its flight time, the fare and who's calling from there.
function JetScreen(props:PlaceProps){
 const {game,onFly}=props,t=themeFor(ST.place('jet')),here=ST.cityOf(game).id,calls=ST.allOffers(game);
 const board=ST.CITIES.length>1?<Section theme={t} title="Departures">
  <View style={a.board}>
   <View style={a.boardHead}><Text style={[a.boardCell,a.boardHeadText,{flex:1}]}>DESTINATION</Text><Text style={[a.boardCell,a.boardHeadText,{width:44}]}>TIME</Text><Text style={[a.boardCell,a.boardHeadText,{width:74,textAlign:'right'}]}>FROM</Text></View>
   {ST.CITIES.filter((c:any)=>c.id!==here).map((c:any)=>{const f=TR.routeFares(here,c.id),n=calls.filter((o:any)=>o.city===c.id).length,own=(c.unique||[]).map((u:any)=>u.name).filter(Boolean).join(', '),lock=cityLocked(c.id);
    return <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${lock?'Premium city. ':''}Fly to ${c.name}, ${f.hours} hours, from ${usd(f.economy)}${n?`, ${n} calls waiting`:''}`} onPress={()=>{tapHaptic();onFly(c.id);}} style={({pressed})=>[a.boardRow,pressed&&{backgroundColor:'#ffffff14'}]}>
     <View style={{flex:1}}>
      <Text style={a.boardCity}>{lock?'👑 ':''}{c.name.toUpperCase()}{n?<Text style={a.boardCalls}>  {n} {n===1?'CALL':'CALLS'}</Text>:null}</Text>
      {lock?<Text numberOfLines={1} style={[a.boardOwn,{color:'#ffc94a'}]}>Premium city · tap to see what Premium adds</Text>:own?<Text numberOfLines={1} style={a.boardOwn}>Only here: {own}</Text>:null}
     </View>
     <Text style={[a.boardCell,{width:44}]}>{f.hours}H</Text>
     <Text style={[a.boardCell,{width:74,textAlign:'right'}]}>{usd(f.economy)}</Text>
    </Pressable>;})}
  </View>
 </Section>:null;
 return <Standard props={props} top={board}/>;
}

// The precinct and the courthouse: what you're there for comes first.
function PoliceScreen(props:PlaceProps){
 const {game,act,pl,run,setToast,onClose}=props,u=usePlace(props);
 return <PlaceFrame theme={u.theme} p={u.p} game={game} on={u.on} onClose={onClose}>
  <Beef theme={u.theme} game={game} pl={pl} run={run} act={act} setToast={setToast}/>
  <DramaPanel theme={u.theme} game={game} act={act} pl={pl} setToast={setToast} title="Your record"/>
  <Opportunities theme={u.theme} game={game} act={act} pl={pl} run={run} setToast={setToast}/>
  <ActionGrid theme={u.theme} moves={u.moves} onDo={u.onDo} shot={u.shot} feature={has(/mugshot/i)}/>
  <WhosHere theme={u.theme} game={game} people={u.people} pl={pl} run={run}/>
  <Party game={game} mv={u} run={run} pl={pl}/>
 </PlaceFrame>;
}
function CourtScreen(props:PlaceProps){
 const {game,act,pl,run,setToast,onClose}=props,u=usePlace(props);
 return <PlaceFrame theme={u.theme} p={u.p} game={game} on={u.on} onClose={onClose}>
  <Beef theme={u.theme} game={game} pl={pl} run={run} act={act} setToast={setToast}/>
  <DramaPanel theme={u.theme} game={game} act={act} pl={pl} setToast={setToast} title="Case file"/>
  <Opportunities theme={u.theme} game={game} act={act} pl={pl} run={run} setToast={setToast}/>
  <ActionGrid theme={u.theme} moves={u.moves} onDo={u.onDo} shot={u.shot}/>
  <WhosHere theme={u.theme} game={game} people={u.people} pl={pl} run={run}/>
  <Party game={game} mv={u} run={run} pl={pl}/>
 </PlaceFrame>;
}

// The looking glass: the character creator again, for a new look. Build, skin tone and nose stay yours.
const GLAM_COPY:CustomizerCopy={eyebrow:'THE LOOKING GLASS',title:'A new look',cancel:'Leave',save:'Wear this look',
 unchanged:'Change your hair, face paint, garb or trinkets for a new look. Your build, skin tone and nose stay as they are.'};
const agoWords=(n:number)=>n===0?'this week':n===1?'last week':`${n} weeks ago`;
function GlamRoom({game,act,setToast,t}:{game:any;act:PlaceProps['act'];setToast:(t:string)=>void;t:ReturnType<typeof themeFor>}){
 const [open,setOpen]=useState(false),look=game.playerIdentity?.appearance,g=Restyle.glamStatus(game);
 const line=g.last?`Your last new look was ${agoWords(g.weeksAgo??0)}: you ${Restyle.listChanges(g.last.changes)}.`:'Bree’s barber and the tailor on the East Road can turn you out in a new look whenever you want one.';
 return <Section theme={t} title="The looking glass">
  <View style={[a.lease,{backgroundColor:t.card,borderColor:t.cardEdge}]}>
   <View style={[a.leaseIcon,{backgroundColor:t.accent+'22'}]}><Ionicons name="sparkles" size={22} color={t.accent}/></View>
   <View style={{flex:1,gap:2}}>
    <Text style={[a.leaseTitle,{color:t.ink}]}>Change your look</Text>
    <Text style={[a.leaseSmall,{color:t.soft}]}>{line}</Text>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel="Sit at the looking glass" disabled={!look} onPress={()=>{tapHaptic();setOpen(true);}} style={({pressed})=>[a.leaseBtn,{backgroundColor:t.accent,opacity:!look?.4:pressed?.8:1}]}><Text style={[a.leaseBtnText,{color:t.accentInk}]}>Sit down</Text></Pressable>
  </View>
  {open&&look?<Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>setOpen(false)}>
   <PlayerCustomization appearance={look} copy={GLAM_COPY} locked={Restyle.GLAM_LOCKED} onCancel={()=>setOpen(false)}
    onSave={next=>{const r=act(s=>Restyle.saveLook(s,next));if(r){setOpen(false);setToast(r.line);}}}/>
  </Modal>:null}
 </Section>;
}

// Home: your room, the looking glass, and the option to move.
function HomeScreen(props:PlaceProps){
 const {game,act,setToast}=props,t=themeFor(ST.place('home')),home=ST.homeOf(game),res=TR.residenceOf(game),[moving,setMoving]=useState(false);
 const lease=<Section theme={t} title="Where you live">
  <View style={[a.lease,{backgroundColor:t.card,borderColor:t.cardEdge}]}>
   <View style={[a.leaseIcon,{backgroundColor:t.accent+'22'}]}><Ionicons name="home" size={22} color={t.accent}/></View>
   <View style={{flex:1,gap:2}}>
    <Text style={[a.leaseTitle,{color:t.ink}]}>{res.name.replace(/^Rent/,'Renting')}</Text>
    <Text style={[a.leaseSmall,{color:t.soft}]}>{ST.cityOf(game).name} · {res.rate?`${usd(res.rate)} a week`:'no rent'}</Text>
   </View>
   <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();setMoving(!moving);}} style={({pressed})=>[a.leaseBtn,{backgroundColor:moving?t.cardEdge:t.accent,opacity:pressed?.8:1}]}><Text style={[a.leaseBtnText,{color:moving?t.ink:t.accentInk}]}>{moving?'Cancel':'Move'}</Text></Pressable>
  </View>
  {moving?<StayList game={game} cityId={ST.cityOf(game).id} label="Move" onPick={key=>{const r=act(g=>TR.moveHome(g,key));if(r){setMoving(false);setToast(TR.moveSummary(r));}}}/>:null}
 </Section>;
 const top=<>{lease}<GlamRoom game={game} act={act} setToast={setToast} t={t}/></>;
 return <Standard props={props} top={top} frame={{title:home.name,subtitle:home.blurb}} feature={has(/house party|festival|pool party/i)}/>;
}

// A city's own landmark (the West End, the Shrine, Copacabana…) in its own colours.
// In the Realms every landmark has a ruler, a champion and an army, and you can attack it (./conquest).
function LandmarkScreen(props:PlaceProps){
 const p=ST.place(props.pl);
 return <Standard props={props} frame={{subtitle:p?.blurb}} top={<Conquest theme={themeFor(p)} game={props.game} pl={props.pl} act={props.act} setToast={props.setToast}/>}/>;
}

export const PLACE_SCREENS:Record<string,ComponentType<PlaceProps>>={
 club:ClubScreen,studio:StudioScreen,arena:ArenaScreen,label:LabelScreen,events:EventsScreen,backlot:BacklotScreen,
 yacht:YachtScreen,jet:JetScreen,police:PoliceScreen,court:CourtScreen,home:HomeScreen,
};
/** Routes a place to its own screen. */
export function PlaceScreen(props:PlaceProps){
 const Screen=PLACE_SCREENS[props.pl]||LandmarkScreen;
 return <Screen key={props.pl} {...props}/>;
}

const mono=Platform.select({ios:'Menlo',android:'monospace',default:'monospace'});
const a=StyleSheet.create({
 board:{borderRadius:16,backgroundColor:'#05070d',borderWidth:2,borderColor:'#1d2740',overflow:'hidden'},
 boardHead:{flexDirection:'row',paddingHorizontal:12,paddingVertical:8,backgroundColor:'#111a2e'},
 boardHeadText:{fontSize:10,color:'#8899bb'},
 boardRow:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:11,borderTopWidth:1,borderTopColor:'#1a2236'},
 boardCell:{fontFamily:mono,fontSize:13,fontWeight:'700',color:'#ffc94a'},
 boardCity:{fontFamily:mono,fontSize:14,fontWeight:'900',color:'#ffc94a',letterSpacing:1},
 boardCalls:{fontSize:12,color:'#7ff0ac'},
 boardOwn:{fontSize:11,color:'#8899bb',marginTop:2},
 lease:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:20,borderWidth:1.5},
 leaseIcon:{width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center'},
 leaseTitle:{fontSize:15,fontFamily:F.caps},
 leaseSmall:{fontSize:12,fontFamily:F.body},
 leaseBtn:{paddingHorizontal:12,paddingVertical:8,borderRadius:12},
 leaseBtnText:{fontSize:12,fontFamily:F.caps},
});
