import {formatFunds} from './strategy/currency.mjs';
import {useCallback,useEffect,useMemo,useState,type ReactNode} from 'react';
import {Modal,View} from 'react-native';
import {InsetView} from './SafeInsets';
import {useCampaignAppearance} from './CampaignPortrait';
import LocationScene from './LocationScene';
import {GameDialog} from './GameUI';
import {defaultAppearance} from './character.mjs';
import looks from '../strategy/assets/circle-appearances.json';
export default function ProductionStudio({game,item,stage,producer,features,budget,forecast,summarizing,onRestart,onConfirm,onBack,children}:{game:any;item:any;stage:string;producer?:any;features:string[];budget:string;forecast:any;summarizing:boolean;onRestart:()=>void;onConfirm:()=>void;onBack:()=>void;children:ReactNode}){
 const appearance=useCampaignAppearance()||defaultAppearance;
 const [open,setOpen]=useState(false),[ready,setReady]=useState(false),[side,setSide]=useState(.5);
 const loaded=useCallback((v:boolean)=>setReady(v),[]);
 const [approval,setApproval]=useState(false);
 useEffect(()=>{if(summarizing){setOpen(false);setApproval(false);}},[summarizing]);
 const team=game.characters.filter((c:any)=>c.side==='movement'&&c.id!=='ivan');
 const host=team.find((c:any)=>c.id==='playerCrew0')||team[0];
 // Only the player and host are rendered; collaborators stay in the selection tray.
 const participants=useMemo(()=>[{id:'report-0' as const,appearance:host?.appearance||(looks as any)[host?.portraitKey]||defaultAppearance}],[host]);
 const playerName=game.characters.find((c:any)=>c.id==='ivan')?.name||'You';
 const playerTurn=summarizing&&!approval;
 const featured=features.map(id=>game.characters.find((c:any)=>c.id===id)?.name).filter(Boolean);
 const summary=`For “${item.name}”, I want ${producer?.name||'the producer'} producing${featured.length?`, with ${featured.join(' and ')} featured`:item.kind==='track'?', with no featured artists':''}. Let’s use the ${budget.toLowerCase()} budget${forecast.backing?` and get ${forecast.backing.name} from ${forecast.backing.groupName}`:''}. That comes to ${formatFunds(forecast.cost)} and ${forecast.days} days.`;
 const restart=()=>{onRestart();setApproval(false);setOpen(true);};
 return <Modal visible animationType="fade" onRequestClose={onBack}><View style={{flex:1,backgroundColor:'#21182e'}}>
 <LocationScene active={!open} initialLocation="recording" storyMode onBack={onBack} sceneActions={<></>} player={{name:game.characters.find((c:any)=>c.id==='ivan')?.name||'You',appearance}} scripted={{onSpeakerPosition:setSide,npc:participants[0]?.appearance||defaultAppearance,participants,focus:playerTurn?'maya':'report-0',focusTarget:playerTurn?'report-0':'maya',speaker:playerTurn?'player':'npc',seated:true,talking:ready&&!open,action:5,sequence:summarizing?(approval?2:1):0,onReady:loaded}}/>
 {ready?<InsetView edges={['bottom']} pointerEvents="box-none" style={{position:'absolute',bottom:0,left:0,right:0}}><GameDialog side={side} speaker={playerTurn?playerName:host?.name||'Manager'} message={playerTurn?summary:approval?'That’s a good lineup. Shall we get started?':`Let’s get “${item.name}” ready. Choose who you want involved and how much you want to spend, then we’ll go through your plan.`} options={playerTurn?undefined:approval?[{id:'restart',label:'Start over',onPress:restart},{id:'confirm',label:'Confirm & start production',onPress:onConfirm}]:[{id:'choose',label:'Plan the recording',onPress:()=>setOpen(true)}]} onContinue={()=>playerTurn?setApproval(true):setOpen(true)} label="Continue"/></InsetView>:null}
 <Modal visible={open} transparent animationType="slide" onRequestClose={()=>setOpen(false)}><InsetView style={{flex:1,backgroundColor:'#21182e88',justifyContent:'flex-end'}}><View style={{height:'85%',backgroundColor:'#fff8ff',borderTopLeftRadius:24,borderTopRightRadius:24,padding:16}}>{children}</View></InsetView></Modal>
 </View></Modal>;
}
