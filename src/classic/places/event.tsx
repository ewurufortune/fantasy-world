import {View} from 'react-native';
import Text from '../../CampaignText';
import {ActionGrid,Poster,Section,ST,useMoves,type PlaceProps} from './kit';
import type {PlaceTheme} from './theme';
import type {Shotlist} from './snap';

// The arena's event this week (strategy/classic-event.js). Showing up is free and shows nothing about pay; once
// you're there, what you can do inside it opens: performing, and the stage outfit. The fee is paid with the first one.
const COLORS:Record<string,[string,string]>={concert:['#e0456f','#3a0a2a'],game:['#f08a24','#3a1a05'],fight:['#d8323a','#200608'],family:['#3aa8e0','#0b2e4a']};
const SHOT:Record<string,Shotlist>={
 concert:{backdrop:'concert',seated:false,pose:{action:42,at:.6},frame:'crowd',seed:'event-concert'},
 game:{backdrop:'arena-crowd',seated:false,pose:{action:34,at:.6},seed:'event-game'},
 fight:{backdrop:'arena-wing',seated:false,pose:{action:43,at:.6},seed:'event-fight'},
 family:{backdrop:'concert',seated:false,pose:{action:14,at:.6},frame:'crowd',seed:'event-family'},
};
export function EventStage({props,theme,mv}:{props:PlaceProps;theme:PlaceTheme;mv:ReturnType<typeof useMoves>}){
 const {game,act,pl}=props,ev=ST.eventAt(game,pl);
 if(!ev)return null;
 if(!ev.attending)return <Section theme={theme} title="Tonight’s great event">
  <Poster colors={COLORS[ev.kind]||COLORS.concert} shot={SHOT[ev.kind]||SHOT.concert} title={ev.name} detail={ev.blurb} cta="Show up" onPress={()=>act(g=>ST.attendEvent(g,pl))}/>
 </Section>;
 const moves=ST.eventMoves(game,pl),perform=moves.filter((m:any)=>m.group!=='look'),look=moves.filter((m:any)=>m.group==='look');
 return <View style={{gap:14}}>
  <Section theme={theme} title={`You're at ${ev.name}`}>
   <Text style={{color:theme.soft,fontSize:13,lineHeight:18,fontWeight:'700'}}>{ev.acts?'The night is still going. Do more while you\'re here.':'You\'re in. Pick what you do tonight.'}</Text>
  </Section>
  <ActionGrid theme={theme} moves={perform} onDo={mv.onDo} shot={mv.shot} title="Perform"/>
  <ActionGrid theme={theme} moves={look} onDo={mv.onDo} shot={mv.shot} title="The look"/>
 </View>;
}
