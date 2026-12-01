import {preloadLocation} from './preload-location';
import {outcomeHaptic} from './haptics';
import ChartMoment from './ChartMoment';
import TabloidCover from './TabloidCover';
import {AwardCeremony,CollabRequest,DressingRoom,MerchDrop,PlaqueMoment,VoiceNote} from './LifeMoments';
import {Messages,YearReview} from './CareerSocial';
import {recordQuote,quotable} from './strategy/quotes.mjs';
import {answerCollab} from './strategy/collabs.mjs';
import {answerMessage} from './strategy/inbox.mjs';
import {answerPremiumPitch} from './strategy/premium-pitch.mjs';
import {locationAssets} from './location-assets';
import CampaignSocialScreen from './CampaignSocialScreen';
import {establishmentAllegiance} from './strategy/allegiance-scenes.mjs';
import {weeklyAccountPresentation} from './strategy/weekly-account-presentation.mjs';
import StorySocialScreen from './StorySocialScreen';
import MusicCover from './MusicCover';
import ScheduledShow from './ScheduledShow';
import TicketPresale from './TicketPresale';
import {cafeMeetingSeated} from './strategy/direct-scenes.mjs';
import AchievementScene from './AchievementScene';
import {achievementPresentation} from './strategy/achievement-scenes.mjs';
import {runtime as E} from './strategy/engine-runtime';
import {sceneAddress} from './strategy/dialogue-wording.mjs';
import Text from './CampaignText';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {AccessibilityInfo,ActivityIndicator,Animated,Easing,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LocationScene from './LocationScene';
import {GameDialog} from './GameUI';
import {generateRandomCharacter} from './random-character.mjs';
import {defaultAppearance} from './character.mjs';
import type {Appearance} from './character-types';
import type {LocationId} from './location-assets';
import looks from '../strategy/assets/circle-appearances.json';
function fallbackLook(name:string):Appearance{let seed=1;for(const letter of name)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;return generateRandomCharacter(()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}) as Appearance;}
function pages(text:string){const words=text.split(/\s+/),out:string[]=[];let line='';for(const word of words){if(line.length+word.length>230){out.push(line);line='';}line+=(line?' ':'')+word;}if(line)out.push(line);return out.length?out:['There are no additional details for this update.'];}
type UpdateProps={game:any;name:string;appearance?:Appearance;onIndex:(index:number)=>void;onClose:()=>void;onReport:()=>void;onAdvice:()=>void;onAct:(change:(s:any)=>void)=>void;onPremium?:(done:(bought:boolean)=>void)=>void};
export default function CampaignUpdates(props:UpdateProps){
 const recap=props.game.sceneUpdates;
 useEffect(()=>{const next=recap.cards.slice(recap.index+1).find((entry:any)=>entry.location in locationAssets);if(next)void preloadLocation(next.location);},[recap.cards,recap.index]);
 const card=recap.cards[recap.index],event=props.game.log.find((e:any)=>e.id===card.id);
 const advance=()=>recap.index===recap.cards.length-1?props.onClose():props.onIndex(recap.index+1);
 const who=(id:string)=>props.game.characters.find((c:any)=>c.id===id);
 if(card.voiceNote)return <VoiceNote key={String(card.id)} note={card.voiceNote} character={who(card.voiceNote.fromId)} onContinue={advance}/>;
 if(card.ceremony)return <AwardCeremony key={String(card.id)} ceremony={card.ceremony} onQuote={text=>props.onAct(s=>{recordQuote(s,{id:card.id,text,kind:'award',place:card.ceremony.honor});})} onContinue={advance}/>;
 if(card.dressingRoom)return <DressingRoom key={String(card.id)} room={card.dressingRoom} speaker={who(card.dressingRoom.speakerId)} onQuote={text=>props.onAct(s=>{recordQuote(s,{id:card.id,text,kind:'show',place:card.dressingRoom.venue});})} onContinue={advance}/>;
 if(card.merchDrop)return <MerchDrop key={String(card.id)} drop={card.merchDrop} onContinue={advance}/>;
 if(card.plaque)return <PlaqueMoment key={String(card.id)} plaque={card.plaque} artist={props.name} onContinue={advance}/>;
 if(card.collab){const offer=props.game.collabs?.offers.find((o:any)=>o.id===card.collab.id)||card.collab;return <CollabRequest key={String(card.id)} offer={offer} artist={who(offer.artistId)} onAnswer={accept=>props.onAct(s=>{answerCollab(s,offer.id,accept);})} onContinue={advance}/>;}
 if(card.dms)return <Messages key={String(card.id)} game={props.game} ids={card.dms} onAnswer={(id,index)=>props.onAct(s=>{answerMessage(s,id,index);})} onBack={props.onClose} onContinue={advance}/>;
 if(card.yearReview)return <YearReview key={String(card.id)} review={card.yearReview} record={card.yearReview.topSong?.record} onContinue={advance}/>;
 if(card.chartMoment)return <ChartMoment key={String(card.id)} moment={card.chartMoment} artist={props.name} onContinue={advance}/>;
 if(card.presale)return <TicketPresale key={String(card.id)} presale={card.presale} artist={props.name} onContinue={advance}/>;
 if(card.tabloid)return <TabloidCover key={String(card.id)} cover={card.tabloid} character={props.game.characters.find((c:any)=>c.id==='ivan')} onContinue={advance}/>;
 if(card.social?.campaign)return <CampaignSocialScreen social={card.social} onBack={props.onClose} onContinue={()=>recap.index===recap.cards.length-1?props.onClose():props.onIndex(recap.index+1)}/>;
 if(card.social)return <StorySocialScreen social={{...card.social,id:String(card.id)}} appearance={props.appearance} context={card.category} busy={false} label="Continue" onBack={props.onClose} onContinue={()=>recap.index===recap.cards.length-1?props.onClose():props.onIndex(recap.index+1)}/>;
 if(event?.show)return <ScheduledShow key={String(card.id)} show={event.show} appearance={props.appearance} onContinue={()=>recap.index===recap.cards.length-1?props.onClose():props.onIndex(recap.index+1)}/>;
 const honor=card.achievement||achievementPresentation(event,E.OBJECTIVES);
 if(honor)return <AchievementScene key={String(card.id)} honor={honor} character={props.game.characters.find((c:any)=>c.id==='ivan')} name={props.name} appearance={props.appearance} onClose={props.onClose} onContinue={()=>recap.index===recap.cards.length-1?props.onClose():props.onIndex(recap.index+1)}/>;
 return <CampaignReportUpdates {...props}/>;
}
function CampaignReportUpdates({game,name,appearance,onIndex,onClose,onReport,onAdvice,onAct,onPremium}:UpdateProps){
 const recap=game.sceneUpdates,index=recap.index,last=index===recap.cards.length-1;
 const savedCard=recap.cards[index];
 const weeklyReport=(game.weeklySummaries||[]).find((r:any)=>savedCard.id===`week-${r.day}`);
 const allegianceEvent=(game.log||[]).find((e:any)=>e.id===savedCard.id&&e.type==='alliance');
 const allegiance=allegianceEvent?establishmentAllegiance(game,allegianceEvent):null;
 const addressedCard=weeklyReport?{...savedCard,...weeklyAccountPresentation(weeklyReport)}:allegiance?{...savedCard,...allegiance}:savedCard;
 const card=sceneAddress(game,addressedCard,name);
 const insets=useSafeAreaInsets();
 const [speakerPosition,setSpeakerPosition]=useState(.5);
 // Answers given on a podcast or to a rival are public; later tabloids and feeds quote them back.
 const quote=(text:string)=>{const q=quotable(savedCard);if(q)onAct(s=>{recordQuote(s,{id:savedCard.id,text,kind:q.kind,about:q.about});});};
 useEffect(()=>{const kind=savedCard.outcome||(savedCard.urgent?'warning':null);if(kind)outcomeHaptic(kind);},[savedCard.id]);
 const [reactionReply,setReactionReply]=useState(''),[accepted,setAccepted]=useState(false),[reaction,setReaction]=useState(''),[setupSeen,setSetupSeen]=useState(-1),[introStep,setIntroStep]=useState(0);
 const intro=card.dialogue||[{speaker:'player',text:card.setup,action:card.setupAction||4,performance:card.performance}];
 const showSetup=!!(card.dialogue?.length||card.setup)&&setupSeen!==index;
 const introBeat=intro[introStep]||intro[0];
 const [phase,setPhase]=useState('report'),[page,setPage]=useState(0),[ready,setReady]=useState(false);
 const loaded=useCallback((value:boolean)=>setReady(value),[]);
 // Keep the entire cast of this continuous room visit mounted from its first update.
 let sceneStart=index;while(sceneStart>0&&recap.cards[sceneStart-1].location===card.location&&recap.cards[sceneStart-1].sceneKey===card.sceneKey)sceneStart--;
 let sceneEnd=index+1;while(sceneEnd<recap.cards.length&&recap.cards[sceneEnd].location===card.location&&recap.cards[sceneEnd].sceneKey===card.sceneKey)sceneEnd++;
 const speakerKey=(entry:any)=>entry.speaker||entry.speakerName;
 const roster=useMemo(()=>Array.from(new Map(recap.cards.slice(sceneStart,sceneEnd).map((entry:any)=>[speakerKey(entry),entry])).values()) as any[],[recap.cards,sceneStart,sceneEnd]);
 const participants=useMemo(()=>roster.map((entry:any,i:number)=>{const c=game.characters.find((c:any)=>c.id===entry.speaker);return {id:`report-${i}` as const,appearance:c?.appearance||(looks as Record<string,Appearance>)[c?.portraitKey]||fallbackLook(entry.speakerName)};}),[roster,game.characters]);
 const focus=participants[roster.findIndex((entry:any)=>speakerKey(entry)===speakerKey(card))].id;
 const npc=participants[0].appearance;
 const narrated=showSetup&&introBeat.speaker==='narrator';
 const playerTurn=showSetup?introBeat.speaker==='player':(phase==='report'&&card.finalSpeaker==='player')||phase==='reaction'||phase==='question'||phase==='adviceQuestion',detailPages=card.scrollDetails?[card.details]:pages(card.flavor?`${card.outcome} ${card.details}`:card.details),advicePages=pages(card.followup),location=card.location as LocationId;
 const message=showSetup?introBeat.text:phase==='responses'?card.line:phase==='reaction'?reaction:phase==='reactionAnswer'?reactionReply:phase==='report'?card.line:phase==='question'?card.reply:phase==='adviceQuestion'?'What should we do next?':phase==='advice'?advicePages[page]:detailPages[page];
 function next(){if(!last&&(recap.cards[index+1].location!==location||recap.cards[index+1].sceneKey!==card.sceneKey))setReady(false);setPhase('report');setPage(0);setIntroStep(0);if(last)onClose();else onIndex(index+1);}
 const options=showSetup?undefined:phase==='responses'?card.reactions.map((text:string,i:number)=>({id:`tone-${i}`,label:text,onPress:()=>{setReaction(text);quote(text);setReactionReply(card.reactionReplies?.[i]||'');setPhase('reaction');}})):phase==='report'&&card.encounter?card.reactions.map((text:string,i:number)=>({id:`reaction-${i}`,label:text,onPress:()=>{setReaction(text);if(card.premiumPitch){setAccepted(i===0);onAct(s=>{answerPremiumPitch(s,i===0);});}quote(text);setReactionReply(card.reactionReplies?.[i]||'');setPhase('reaction');}})):phase==='report'?[{id:'next',label:card.nextLabel||(last?'That’s everything. Let’s get back to it.':'Got it. What else?'),onPress:next},{id:'details',label:card.flavor?'Result':card.reply,onPress:()=>{setPhase(card.flavor?'details':'question');setPage(0);}},...(!card.flavor?[{id:'advice',label:'What should we do next?',onPress:()=>{setPhase('adviceQuestion');setPage(0);}}]:[]),...(card.reactions?[{id:'respond',label:'Say something',onPress:()=>setPhase('responses')}]:[])]:undefined;
 function proceed(){if(phase==='reaction'&&accepted&&onPremium){setAccepted(false);onPremium(bought=>{if(bought){setReactionReply(card.premiumPitch.celebration);setPhase('reactionAnswer');}else next();});return;}if(showSetup){if(introStep+1<intro.length)setIntroStep(introStep+1);else setSetupSeen(index);return;}if(phase==='reaction'){if(reactionReply)setPhase('reactionAnswer');else next();return;}if(phase==='reactionAnswer'){next();return;}if(phase==='question')setPhase('details');else if(phase==='adviceQuestion')setPhase('advice');else if(page+1<(phase==='advice'?advicePages:detailPages).length)setPage(page+1);else{setPage(0);setPhase('report');}}
 return <View style={s.root}><LocationScene key={`${location}-${sceneStart}`} initialLocation={location} storyMode sceneActions={<></>} cameraZoom={card.cameraZoom||1.3} onBack={onClose} player={{name,appearance:appearance||defaultAppearance}} scripted={{emotion:showSetup?introBeat.emotion:playerTurn?'confident':card.emotion,onSpeakerPosition:setSpeakerPosition,npc,participants,focus:playerTurn?'maya':focus,focusTarget:playerTurn?focus:'maya',speaker:playerTurn?'player':'npc',target:playerTurn?'npc':'player',seated:location==='office'||location==='recording'||(location==='cafe'&&participants.length===1&&cafeMeetingSeated(card.sceneKey??recap.cards[sceneStart].id)),talking:ready&&!narrated&&!(card.flavor&&phase==='details')&&!(showSetup&&introBeat.performance),action:showSetup?(introBeat.action||4):playerTurn?4:card.action,sequence:index*100+(showSetup?50+introStep:0)+page+(['report','question','details','adviceQuestion','advice','reaction','reactionAnswer'].indexOf(phase)*3),onReady:loaded}}/>
 <View style={[s.top,{top:Math.max(50,insets.top+8)}]}>{card.showcase?<SceneShowcase key={String(savedCard.id)} showcase={card.showcase}/>:null}{card.atmosphere?.kind==='world'&&card.atmosphere.record?<View style={{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderRadius:16,backgroundColor:'#241d35ee'}}><MusicCover item={card.atmosphere.record} size={48}/><View style={{flex:1}}><Text style={{fontSize:10,color:'#d7c8e9',letterSpacing:1}}>PLAYING IN THE CAFÉ</Text><Text numberOfLines={2} style={{fontWeight:'800',color:'white',fontSize:15}}>{card.atmosphere.record.name}</Text></View><Text style={{color:'#d7c8e9',fontSize:22}}>♫</Text></View>:null}{card.attribution?<Text style={s.counter}>{card.attribution}</Text>:null}<Text style={s.counter}>{card.urgent?'⚠ ':''}{card.category} · {index+1}/{recap.cards.length} · Day {card.day}</Text><View style={s.row}><Pressable accessibilityRole="button" onPress={onReport} style={s.pill}><Text style={s.label}>Written report</Text></Pressable><Pressable accessibilityRole="button" onPress={onClose} style={s.pill}><Text style={s.label}>Skip updates</Text></Pressable></View></View>
 {!ready?<View pointerEvents="none" style={s.loading}><ActivityIndicator color="#8753a2"/></View>:null}
 <ScrollView key={`${index}-${phase}`} nestedScrollEnabled showsVerticalScrollIndicator pointerEvents={ready?'auto':'none'} style={[s.dialogue,{bottom:(narrated?80:0)+insets.bottom},!ready&&{opacity:0}]} contentContainerStyle={{paddingBottom:20}}>{phase==='responses'?<Text style={[s.counter,{alignSelf:'center'}]}>Choose your response · no stat change</Text>:null}{card.impact?<Text style={[s.counter,{alignSelf:'center',marginHorizontal:16}]}>{card.impact}</Text>:null}<GameDialog narration={narrated} character={game.characters.find((c:any)=>c.id===(playerTurn?'ivan':card.speaker))} side={speakerPosition} speaker={narrated?'':card.flavor&&phase==='details'?'Result':playerTurn?name:card.speakerName} message={message} disabled={!ready} options={options} onContinue={proceed} label={showSetup?'Continue':(phase==='reaction'||phase==='reactionAnswer')?(card.nextLabel||(card.encounter?'Leave the encounter':'Continue')):playerTurn?'Hear the answer':page+1<(phase==='advice'?advicePages:detailPages).length?'Continue':'Back to the update'}/>{phase==='advice'&&page===advicePages.length-1?<Pressable accessibilityRole="button" style={s.manager} onPress={onAdvice}><Text style={s.label}>Help me plan my next move</Text></Pressable>:null}</ScrollView></View>;
}
// The title card that opens a finished-action scene. Its wording, colors and entrance vary per scene.
function SceneShowcase({showcase}:{showcase:{title:string;kicker:string;tag?:string|null;icon:string;colors:[string,string];ink:string}}){
 const enter=useRef(new Animated.Value(0)).current;
 useEffect(()=>{let active=true;AccessibilityInfo.isReduceMotionEnabled().then(reduced=>{if(!active)return;if(reduced)enter.setValue(1);else Animated.timing(enter,{toValue:1,duration:520,easing:Easing.out(Easing.back(1.6)),useNativeDriver:true}).start();}).catch(()=>enter.setValue(1));return()=>{active=false;enter.stopAnimation();};},[enter]);
 return <Animated.View accessibilityRole="header" accessibilityLabel={`${showcase.tag?showcase.tag+'. ':''}${showcase.title}. ${showcase.kicker}`} style={{alignSelf:'flex-start',maxWidth:'92%',opacity:enter,transform:[{translateX:enter.interpolate({inputRange:[0,1],outputRange:[-40,0]})},{rotate:enter.interpolate({inputRange:[0,1],outputRange:['-4deg','-1.5deg']})}]}}>
  <LinearGradient colors={showcase.colors} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:16,paddingVertical:9,paddingHorizontal:14,borderWidth:2,borderColor:'#ffffffcc'}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text style={{color:showcase.ink,fontSize:10,fontWeight:'800',letterSpacing:1.2,opacity:.85}}>{showcase.icon} {showcase.kicker.toUpperCase()}</Text>{showcase.tag?<Text style={{color:showcase.colors[1],backgroundColor:showcase.ink,fontSize:9,fontWeight:'900',letterSpacing:1,paddingHorizontal:6,paddingVertical:2,borderRadius:8,overflow:'hidden'}}>{showcase.tag.toUpperCase()}</Text>:null}</View>
   <Text numberOfLines={2} style={{color:showcase.ink,fontSize:18,fontWeight:'900',marginTop:2}}>{showcase.title}</Text>
  </LinearGradient>
 </Animated.View>;
}
const s=StyleSheet.create({root:{flex:1},top:{position:'absolute',top:50,left:12,right:12,gap:8},row:{flexDirection:'row',gap:8},counter:{alignSelf:'flex-start',backgroundColor:'#fff8ffee',padding:8,borderRadius:12,fontSize:12,fontWeight:'700',color:'#553663'},pill:{backgroundColor:'#fff8ffee',paddingVertical:8,paddingHorizontal:12,borderRadius:16},label:{color:'#674076',fontWeight:'700',fontSize:12},dialogue:{position:'absolute',bottom:0,left:0,right:0,maxHeight:'58%',flexGrow:0},loading:{position:'absolute',top:'45%',alignSelf:'center'},manager:{alignSelf:'center',padding:12,backgroundColor:'#fff2d7',borderRadius:16}});
