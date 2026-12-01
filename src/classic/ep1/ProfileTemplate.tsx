import {memo,useMemo} from 'react';
import {StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {defaultAppearance} from '../../character.mjs';
import {Stage,type Spot} from '../frames/Stage';
import {Snap,fromTile} from '../places/snap';
import type {TileShot} from '../places/tile-shots';
import {Avatar,PlayerFaceProvider,seed} from './kit';
import {creatorLook} from './TikTokPicture';

// Profile pictures for X accounts that aren't a celebrity or you, drawn the way TikTok covers and place tiles are:
// templates in the painted rooms, filled at render time. Most people don't post their face, so an account's picture
// is one of two kinds of template:
//   PERSON   someone (their own look, from the handle) caught in a room: a selfie on the bed, a mirror shot, the club,
//            the yacht, the red carpet, a studio session…
//   PLACE    a photo with nobody in it, or only silhouettes: the crowd at a show, the view from a rooftop, the
//            dancefloor, a jet window, a cafe table…
// Stan accounts use their idol's face, the way real fan pages do. News outlets keep a wordmark.
export type AccountKind='person'|'fan'|'press'|'critic'|'gossip';

type Pic={id:string;shot:TileShot;person:boolean};
const at=(x:number,d=4.52,flip?:boolean):Spot=>({x,feet:Math.round(500+2304/d),scale:+(4.52/d).toFixed(3),...(flip?{flip}:{})});
const P=(id:string,shot:TileShot):Pic=>({id,shot,person:true});
const E=(id:string,shot:Omit<TileShot,'pose'>):Pic=>({id,shot:{...shot,pose:{action:38}},person:false});

/** Pictures of someone. `frame` is close (chest) or a little wider, the way people crop a profile photo. */
export const PERSON_PICS:Pic[]=[
 P('bed-selfie',{room:'bedroom',pose:{action:38},spot:at(1300,4.8,true),frame:'chest'}),
 P('mirror',{room:'livingroom',pose:{action:39},spot:at(900,4.7),frame:'waist'}),
 P('cafe',{room:'cafe',pose:{action:46},spot:at(1250,5.2,true),frame:'chest'}),
 P('street',{room:'street',pose:{action:19},spot:at(960,4.8),frame:'chest'}),
 P('club',{room:'velour-floor',pose:{action:33},frame:'chest',people:[['cheer-0',700,7]]}),
 P('vip',{room:'velour-vip',pose:{action:47},spot:at(780),frame:'chest'}),
 P('rooftop',{room:'rooftop',pose:{action:38},spot:at(900,4.9),frame:'chest'}),
 P('yacht',{room:'yacht-deck',pose:{action:39},frame:'chest'}),
 P('jet',{room:'jet-cabin',pose:{action:19,talking:true},seated:true,frame:'chest'}),
 P('carpet',{room:'redcarpet',pose:{action:43},frame:'chest'}),
 P('studio',{room:'studio-live',pose:{action:41,musicMode:7},spot:at(470,4.7),frame:'waist'}),
 P('hotel',{room:'hotel',pose:{action:38},spot:at(900,4.8),frame:'chest'}),
 P('thinking',{room:'office',pose:{action:41},spot:at(1060),frame:'chest',hide:['Visitor chair 1','Visitor chair 2']}),
 P('flirty',{room:'events-afterparty',pose:{action:19},frame:'chest'}),
 P('dance',{room:'rehearsal',pose:{action:35},frame:'waist'}),
];
/** Pictures with nobody in them (or only a crowd in silhouette). frameX picks which part of the room. */
export const PLACE_PICS:Pic[]=[
 E('crowd',{room:'concert',frame:'crowd'}),
 E('rooftop-view',{room:'rooftop',frame:'full',frameX:.15}),
 E('dancefloor',{room:'velour-floor',frame:'full',frameX:.5,people:[['cheer-0',820,6.2],['cheer-1',1100,6.8,true],['clap-0',960,7.6]]}),
 E('yacht-deck',{room:'yacht-deck',frame:'full',frameX:.8}),
 E('cafe-table',{room:'cafe',frame:'full',frameX:.7}),
 E('street-night',{room:'street',frame:'full',frameX:.5,people:[['stand-2',900,7.2]]}),
 E('red-carpet',{room:'redcarpet',frame:'full',frameX:.5,people:[['film-0',800,6.5],['film-1',1150,7,true]]}),
 E('tour-bus',{room:'tourbus',frame:'full',frameX:.5}),
 E('awards',{room:'awards',frame:'full',frameX:.5}),
 E('afterparty',{room:'events-afterparty',frame:'full',frameX:.4,people:[['stand-1',760,6.6],['stand-3',1180,7.1,true]]}),
];

/** What an account is, from its post (the reaction feed says) or else its name. */
export function kindOf(t:{author?:string;handle?:string;role?:string}):AccountKind{
 const r=t.role,a=String(t.author||'');
 if(r==='press')return /Weekly|Spy|Daily|News|Times|Mag/.test(a)?'press':'person';
 if(r==='critic'||r==='gossip'||r==='fan')return r;
 if(r==='rival')return 'fan';
 if(r==='person')return 'person';
 if(/\b(News|Stats|Data|Weekly|Daily|Central|Times|Post|Mag|Magazine|Charts?|Spy|Report)\b/i.test(a))return 'press';
 if(/\b(Stan|Defender|Army|Nation|Squad|Hive|Base|Fans?|Updates|HQ|Angels|SZN)\b/i.test(a))return 'fan';
 if(/\b(Tea|Spill|Gossip|Messy|Receipts)\b/i.test(a))return 'gossip';
 return 'person';
}
/** Which template an account uses: people post themselves a bit more often than not; gossip pages post places. */
export function picFor(key:string,kind:AccountKind):Pic{
 const r=seed(`pfp:${key}`),own=kind==='critic'?r<.8:kind==='gossip'?r<.25:kind==='fan'?r<.15:r<.55;
 const list=own?PERSON_PICS:PLACE_PICS;
 return list[Math.floor(seed(`pfp-pick:${key}`)*list.length)%list.length];
}

const PicView=memo(function PicView({pic,look}:{pic:Pic;look:string}){
 const shot=useMemo(()=>fromTile(pic.shot,'starter',`pfp-${pic.id}`),[pic]);
 const action=useMemo(()=>({id:shot.pose.action,sequence:0}),[shot.pose.action]);
 if(pic.person)return <PlayerFaceProvider name={look} appearance={creatorLook(`pfp-look:${look}`)}><Snap shot={shot} frame={pic.shot.frame||'chest'}/></PlayerFaceProvider>;
 return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
  <Stage backdrop={shot.backdrop} appearance={defaultAppearance as any} action={action} shot={pic.shot.frame||'full'} paused still={null} frameX={shot.frameX??.5} props={shot.props} seed={shot.seed}/>
 </View>;
});

function Wordmark({name,size}:{name:string;size:number}){
 const words=String(name||'?').replace(/[^\p{L}\p{N}\s]/gu,'').trim().split(/\s+/).filter(Boolean);
 const mark=(words.length>1?words.slice(0,2).map(w=>w[0]).join(''):words[0]?.slice(0,2)||'?').toUpperCase();
 const hue=Math.floor(seed(`mark:${name}`)*360);
 return <View style={{flex:1,backgroundColor:`hsl(${hue},65%,42%)`,alignItems:'center',justifyContent:'center'}}><Text translate={false} style={{color:'#fff',fontWeight:'900',fontSize:size*(mark.length>1?.36:.46),letterSpacing:-1}}>{mark}</Text></View>;
}

/** An X account's profile picture: a template picture for the handle, their idol's face for a stan account, or an outlet's wordmark. */
export function TemplateAvatar({name,handle,kind,idol,size=40}:{name:string;handle?:string;kind:AccountKind;idol?:string|null;size?:number}){
 const key=handle||name,pic=picFor(key,kind);
 const body=kind==='press'?<Wordmark name={name} size={size}/>:<PicView pic={pic} look={key}/>;
 const circle={width:size,height:size,borderRadius:size/2,overflow:'hidden' as const,backgroundColor:'#16181C'};
 // A stan account's picture is the artist they stan, when the game has a face for them; else a picture like anyone's.
 if(kind==='fan'&&idol)return <Avatar name={idol} size={size} fallback={<View accessible accessibilityLabel={name} style={circle}>{body}</View>}/>;
 return <View accessible accessibilityLabel={name} style={circle}>{body}</View>;
}
