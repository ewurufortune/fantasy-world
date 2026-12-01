import {preloadLocation} from './preload-location';
import {careerSceneAssets} from './career-scenery';
import {storyWardrobe} from './story-mode/career/wardrobe.mjs';
import StorySocialScreen from './StorySocialScreen';
import {resolveStorySocial} from './story-mode/social.mjs';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {ScrollView,StyleSheet,View} from 'react-native';
import Text from './CampaignText';
import StoryDialogueText from './StoryDialogueText';
import {GameDialog} from './GameUI';
import LocationScene from './LocationScene';
import ConcertScene from './ConcertScene';
import type {Appearance} from './character-types';
import type {CastId} from './location-layouts';
import type {LocationId} from './location-assets';
import {questById,storyLine,resolveStoryCharacter} from './story-mode/engine.mjs';
import looks from '../strategy/assets/circle-appearances.json';
const appearanceOf=(c:any):Appearance=>c.appearance||(looks as Record<string,Appearance>)[c.portraitKey];
export function QuestScene({game,id,busy,onNext,onBack}:{game:any;id:string;busy:boolean;onNext:(choiceId?:string)=>void;onBack:()=>void}){
 const q:any=questById(id),p=game.progress[id],block=q.blocks[p.block],line=storyLine(game,id);
 const [ready,setReady]=useState(false),[side,setSide]=useState(.5);const loaded=useCallback((v:boolean)=>setReady(v),[]);
 useEffect(()=>{const next=q.blocks.slice(p.block+1).find((b:any)=>b.type==='scene'&&!b.performance);if(next)void preloadLocation(next.location,careerSceneAssets(next.location,next.scenery));},[id,p.block]);
 const player=game.roster.find((c:any)=>c.id==='player');
 const sceneAppearance=storyWardrobe(game,q,p,block);
 const members=useMemo(()=>[...new Set<string>((block.cast||Object.keys(p.cast).filter(k=>k!=='player')).map((k:string)=>resolveStoryCharacter(game,p,k)?.id))].map(id=>game.roster.find((c:any)=>c.id===id)).filter(Boolean),[game.roster,p.cast,block]);
 const participants=useMemo(()=>members.map((c:any,i:number)=>({id:`report-${i}` as CastId,appearance:appearanceOf(c)})),[members]);
 const narrated=line.speaker==='narrator',playerTurn=narrated||line.character?.id==='player';
 const focusCharacter=narrated?resolveStoryCharacter(game,p,Object.keys(line.performers||{})[0]||'player'):line.character;
 const focus=focusCharacter?.id==='player'?'maya':participants[members.findIndex(c=>c.id===focusCharacter?.id)]?.id||'maya';
 const addressed=line.target?resolveStoryCharacter(game,p,line.target):null;
 const reactions=Object.fromEntries(Object.entries(line.reactions||{}).map(([key,action])=>{const actor=resolveStoryCharacter(game,p,key);return [actor?.id==='player'?'maya':participants[members.findIndex(c=>c.id===actor?.id)]?.id,action];}).filter(([id])=>!!id));
 const performers=Object.fromEntries(Object.entries(line.performers||{}).map(([key,mode])=>{const actor=resolveStoryCharacter(game,p,key);return [actor?.id==='player'?'maya':participants[members.findIndex(c=>c.id===actor?.id)]?.id,mode];}).filter(([id])=>!!id));
 const shot=line.camera||block.camera||(p.block===0&&p.line===0&&narrated?{shot:'wide'}:undefined);
 const shotCharacter=shot?.target?resolveStoryCharacter(game,p,shot.target):focusCharacter;
 const shotTarget=shotCharacter?.id==='player'?'maya':participants[members.findIndex(c=>c.id===shotCharacter?.id)]?.id;
 const social=resolveStorySocial(game,p,line.social);
 const target=addressed?.id==='player'?'maya':addressed?participants[members.findIndex(c=>c.id===addressed.id)]?.id:playerTurn?participants[0]?.id:'maya';
 return <View style={{flex:1}}>{block.performance?<ConcertScene onBack={onBack} playerAppearance={sceneAppearance} performing hidePerformanceControls performanceDensity={block.performanceDensity} guestPerformers={(block.performanceGuests||[]).map((key:string)=>resolveStoryCharacter(game,p,key)).filter(Boolean).map((c:any)=>({id:c.id,appearance:appearanceOf(c)}))} onReady={loaded} sceneActions={<></>}/>:<LocationScene initialLocation={block.location as LocationId} storyMode cameraZoom={1.3} onBack={onBack} sceneActions={<></>} player={{name:player.name,appearance:sceneAppearance}} scripted={{camera:shot?{shot:shot.shot,target:shotTarget}:undefined,reactions,performers,musicMode:line.musicMode??0,scenery:block.scenery,roomTier:block.roomTier,emotion:line.emotion,eyebrows:line.eyebrows,setup:block.setup,participants,npc:participants[0]?.appearance||sceneAppearance,focus,focusTarget:target,speaker:playerTurn?'player':'npc',seated:!!block.seated,talking:ready&&!narrated&&!social,action:line.action,sequence:p.block*100+p.line,onReady:loaded,onSpeakerPosition:setSide}}/>}
 <View pointerEvents="none" style={s.sceneTitle}><Text style={s.pill}>{q.chapter?`${q.chapter}. `:''}{q.title}</Text>{q.careerTime?<Text style={[s.pill,{fontSize:10}]}>{q.careerTime}{block.venue?' · '+block.venue:''}</Text>:null}</View>
 {ready&&!social?<ScrollView style={[s.dialogue,narrated&&s.narration]} contentContainerStyle={{paddingBottom:20}}><GameDialog character={line.character} speaker={narrated?'':line.character.name} narration={narrated} formattedMessage={<StoryDialogueText text={line.text}/>} message={line.text} side={block.performance?.5:side} disabled={busy} label={p.line===block.lines.length-1&&block.end?(q.arc==='romance'?'Finish date':'Finish quest'):'Continue'} options={p.line===block.lines.length-1?block.choices?.map((choice:any)=>({id:choice.id,label:choice.label,onPress:()=>onNext(choice.id)})):undefined} onContinue={()=>onNext()}/></ScrollView>:null}{social&&<StorySocialScreen social={social} appearance={sceneAppearance} context={line.text} busy={busy} label={p.line===block.lines.length-1&&block.end?'Finish chapter':'Continue story'} onBack={onBack} onContinue={()=>onNext()}/>}</View>;
}
const s=StyleSheet.create({sceneTitle:{position:'absolute',top:65,right:14,left:90,alignItems:'flex-end'},pill:{backgroundColor:'#fff8ffee',padding:9,borderRadius:12,color:'#553663',fontWeight:'800'},narration:{bottom:44,maxHeight:'52%'},dialogue:{position:'absolute',bottom:0,left:0,right:0,maxHeight:'56%',flexGrow:0}});
