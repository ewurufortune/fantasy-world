import {useState} from 'react';
import {ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import * as SP from '../../../strategy/classic-spotlight.js';
import {GOLD,Screen,easeOut,span,useContentWidth,useTimeline} from './shared';
import {DEFAULT_STYLE,POSTER_STYLES} from './PosterArt';

const S:any=SP;
// Names never break across lines on a poster.
const keep=(name:string)=>name.toUpperCase().replace(/ /g,'\u00a0');
const DURATION=4200;

// Festival poster: the lineup in billing order, set over the festival's own artwork. Your name grows into its slot.
export default function FestivalPoster({poster:p,onClose,at}:{poster:any;onClose?:()=>void;at?:number}){
 const {height:winH}=useWindowDimensions(),[run,setRun]=useState(0),width=useContentWidth(20),t=useTimeline(DURATION,run,at);
 const look=POSTER_STYLES[p.festival.id]||DEFAULT_STYLE,base=Math.min(34,width/10.5);
 const sizeOf=(id:string)=>S.BILLING.find((b:any)=>b.id===id)?.size||.3;
 // Your name starts at last year's slot (or one below) and grows into this year's.
 const from=p.previous||S.BILLING[S.BILLING.findIndex((b:any)=>b.id===p.position)+1]?.id||'opening';
 const grow=easeOut(span(t,.45,.8)),youSize=base*(sizeOf(from)+(sizeOf(p.position)-sizeOf(from))*grow);
 const glow=span(t,.75,1),posterH=Math.max(width*1.42,Math.min(width*1.9,winH-120));
 const words=p.festival.name.toUpperCase().split(' '),lines=p.festival.name.length>12&&words.length>1?[words.slice(0,Math.ceil(words.length/2)).join(' '),words.slice(Math.ceil(words.length/2)).join(' ')]:[words.join(' ')];
 const longest=Math.max(...lines.map(l=>l.length)),titleSize=Math.min(base*1.9,(width-44-look.title.spacing*longest)/(longest*.8));
 return <Screen eyebrow="FESTIVAL LINEUP" onClose={onClose} onReplay={()=>setRun(r=>r+1)}>
  <ScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:28,gap:14}}>
   <View style={[st.poster,{width,minHeight:posterH}]}>
    <LinearGradient colors={look.sky as any} style={StyleSheet.absoluteFill}/>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>{look.art(width,posterH,t)}</View>
    <LinearGradient colors={[look.fade+'00',look.fade+'dd',look.fade]} locations={[0,.35,1]} style={[StyleSheet.absoluteFill,{top:posterH*.42}]}/>
    <View style={{padding:18,gap:4,alignItems:'center'}}>
     <Text style={[st.branding,{color:look.accent}]}>{p.festival.branding.toUpperCase()}</Text>
     {lines.map(l=><Text key={l} translate={false} numberOfLines={1} style={[st.fest,{color:look.accent,letterSpacing:look.title.spacing,fontStyle:look.title.italic?'italic':'normal',fontWeight:look.title.weight||'900',fontSize:titleSize,lineHeight:titleSize*1.05,textShadowColor:look.ink+'99'}]}>{l}</Text>)}
     <Text translate={false} style={[st.dates,{color:look.accent}]}>{p.dates.toUpperCase()} · {p.year} · {p.festival.location.toUpperCase()}</Text>
    </View>
    <View style={{marginTop:'auto',paddingHorizontal:14,paddingBottom:18,gap:10,alignItems:'center'}}>
     {p.tiers.map((b:any,i:number)=>{const k=easeOut(span(t,.05+i*.08,.3+i*.08));if(!b.names.length)return null;
      return <View key={b.id} style={{opacity:k,transform:[{translateY:14*(1-k)}],alignItems:'center',gap:2}}>
       <Text style={[st.tierLabel,{color:'#ffffffbb'}]}>{b.label.toUpperCase()}</Text>
       <Text style={[st.line,{fontSize:base*b.size,lineHeight:base*b.size*1.18,color:'#fff',fontStyle:look.title.italic?'italic':'normal'}]}>
        {b.names.map((n:any,j:number)=><Text key={n.name+j} translate={false}>
         {j?b.id==='headliner'?'\n':<Text translate={false} style={{color:'#ffffff88'}}>{'  •  '}</Text>:null}
         {n.you?<Text translate={false} style={{color:GOLD,fontSize:youSize,lineHeight:youSize*1.18,textShadowColor:`rgba(255,211,110,${.35+glow*.55})`,textShadowRadius:6+glow*12}}>{keep(n.name)}</Text>:keep(n.name)}
        </Text>)}
       </Text>
      </View>;})}
    </View>
   </View>
  </ScrollView>
 </Screen>;
}

const st=StyleSheet.create({
 poster:{borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:'#ffffff30'},
 sunWrap:{position:'absolute',overflow:'hidden',opacity:.92},
 branding:{fontSize:10,fontWeight:'900',letterSpacing:2.5},fest:{fontWeight:'900',letterSpacing:2,textShadowRadius:10,textAlign:'center'},dates:{fontSize:11,fontWeight:'900',letterSpacing:1.6,textAlign:'center'},
 tierLabel:{fontSize:9,fontWeight:'900',letterSpacing:3},line:{fontWeight:'900',textAlign:'center',letterSpacing:.5},
});
