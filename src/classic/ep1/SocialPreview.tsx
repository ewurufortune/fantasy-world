import {useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../../random-character.mjs';
import type {Appearance} from '../../character-types';
import {PlayerFaceProvider} from './kit';
import {C,clone} from '../ui';
import * as Star from '../../../strategy/classic-star.js';
import * as Socials from '../../../strategy/classic-socials.js';
import {setPremiumAccess} from '../../../strategy/classic-premium.js';
import {InstagramApp,openInstagramOn} from './InstagramApp';
import {TikTokApp} from './TikTokApp';
import {OfferDMs} from './OfferDMs';
import {PostedCard,SocialDeals,THEMES} from './SocialPosting';
import {TikTokPicture} from './TikTokPicture';
import {POST_SHOTS} from './post-shots';
import {FlightSheet} from '../CityScreens';

// Development on the web only (App.tsx ?social=…): posting on Instagram and TikTok as actions, on a real Classic save
// of a B-list career in Paris.
//  ig-types  ig-compose  ig-posted  ig-banner  ig-dm  ig-deal  ig-profile
//        Instagram: what you're posting, its pictures and caption, the card after a post, the message notification that
//        follows, the DMs it brings (a trip with travel paid, a weekly deal), your profile
//  tt-types  tt-compose  tt-posted  tt-banner  tt-profile    TikTok: the same, for a live
//  deals-ig  deals-tt  deals-empty                           the deals screens
//  flight                                                    the flight sheet with a paid trip
//  vice-…                                                    any of these in Vice City (its own kinds of post), e.g. vice-ig-types
const ST:any=Star,SO:any=Socials;
function seeded(text:string){let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
/** A social offer, made the way a post makes one, so each screen shows the one it's about. */
function offerOf(s:any,id:string,tier:number,extra:any={}){
 const o=ST.opportunity(id),SI=ST.starInternals,made=SI.makeOffer(s,o,tier,`post:${extra.type||'ig.carpet'}`,{extra:{viaApp:o.app,why:extra.why,...extra}});
 if(!o.series){const Cal=ST.calendar;Cal.dateOffer(made,s.week+1,5);}
 SI.offerNow(s,made);made.medium=o.app||((extra.type||'ig').startsWith('tt')?'tiktok':'instagram');made.said=ST.callLines(s,made);return made;
}
function sampleGame(state:string,vice=false){
 setPremiumAccess(true);
 const s=(C as any).createClassicGame({name:'Nova',seed:11});s.player.money=4.2e6;ST.ensureStar(s);
 s.instagram={...s.instagram,username:'nova.official',name:'Nova'};s.tiktok.profile={username:'@nova',displayName:'Nova',following:212,bio:'new music every friday 🎧'};
 s.star.xp={fame:3200,celebrity:3000,starQuality:2600};s.tiktok.followers=840000;s.tiktok.likes=9.1e6;
 s.star.city=vice?'vicecity':'paris';
 const song=(C as any).createTrack(s,'Velvet Hours');try{(C as any).nextWeek(s);}catch{}
 for(let w=0;w<3;w++){s.energy.current=999;for(const id of ['ig.shoot','ig.travel']){try{SO.socialPost(s,'instagram',id,{});}catch{}}try{SO.socialPost(s,'tiktok','tt.storytime',{});}catch{}(C as any).nextWeek(s);}
 s.star.offers=s.star.offers.filter((o:any)=>o.booked);
 s.energy.current=95;
 // Deals for the deals screens and profiles: a podcast, an ambassador contract and the Creator Fund, a few weeks in.
 if(state!=='deals-empty'&&state!=='ig-deal'){
  for(const [id,tier] of [['ambassador-contract',2],['podcast-deal',2],['creator-fund',2]] as const)ST.book(s,offerOf(s,id,tier).key);
  for(let w=0;w<3;w++){s.energy.current=999;for(const d of SO.deals(s).active){if(!(w===2&&d.opp==='creator-fund'))try{SO.deliver(s,d.id);}catch{}}(C as any).nextWeek(s);}
  const pod=s.socials.deals.find((d:any)=>d.opp==='podcast-deal');if(pod)pod.doneWeek=s.week;
  const fund=s.socials.deals.find((d:any)=>d.opp==='creator-fund');if(fund)fund.missed=1;
  s.socials.history.unshift({id:'old1',title:'Three paid posts for Dyson',how:'done',paid:21000,weeks:3,end:s.week-4});
  s.energy.current=95;
 }
 (s as any).__song=song?.id;
 return s;
}
export default function SocialPreview({state:asked}:{state:string}){
 const vice=asked.startsWith('vice-'),state=vice?asked.slice(5):asked;
 const [game,setGame]=useState(()=>sampleGame(state,vice));
 const act=(change:(g:any)=>any)=>{const g=clone(game);try{const r=change(g);setGame(g);return r??true;}catch(e){console.warn(e);return undefined;}};
 const p={game,act,go:()=>{},back:()=>{},setToast:()=>{}} as any;
 const you=generateRandomCharacter(seeded('player-3')) as Appearance;
 const [made]=useState(()=>{
  const g=game;
  if(state==='ig-dm'||state==='ig-banner'){const o=offerOf(g,'fashion-event',2,{city:'london',travelPaid:true,why:'Everyone is still talking about last night’s look.'});return o.key;}
  if(state==='ig-deal'){const o=offerOf(g,'ambassador-contract',2,{why:'People bought everything you tagged in that post.',type:'ig.product'});return o.key;}
  if(state==='tt-banner'){const o=offerOf(g,'creator-fund',2,{why:'I caught your live. The chat was unreal.',type:'tt.live'});o.medium='tiktok';return o.key;}
  if(state==='flight'){const o=offerOf(g,'fashion-event',2,{city:'london',travelPaid:true});ST.book(g,o.key);return o.key;}
  return null;
 });
 const offer=made!=null?game.star.offers.find((o:any)=>o.key===made):null;
 const shade=(app:'instagram'|'tiktok',card:any)=><View style={{flex:1,backgroundColor:app==='instagram'?'#0C1014':'#fff'}}><View style={{flex:1,backgroundColor:'rgba(0,0,0,.6)',alignItems:'center',justifyContent:'center',padding:20}}>{card}</View></View>;
 const pic=(type:string,i=0)=><TikTokPicture template={POST_SHOTS[type][i]} look={null} song="" name="Nova" stickers={false} small/>;
 let body:any=null;
 if(state==='ig-types')body=<InstagramApp {...p} startCompose/>;
 else if(state.startsWith('ig-compose'))body=<InstagramApp {...p} startCompose startType={state.slice(11)||'ig.carpet'}/>;
 else if(state==='ig-profile'){openInstagramOn('profile');body=<InstagramApp {...p}/>;}
 else if(state==='ig-banner'&&offer)body=<InstagramApp {...p} startBanner={offer}/>;
 else if(state==='ig-posted')body=shade('instagram',<PostedCard app="instagram" onDone={()=>{}} picture={pic('ig.carpet')} result={{kind:'post',app:'instagram',type:'ig.carpet',title:'Carpet look',stat:'celebrity',xp:SO.postXp(game,SO.postType('ig.carpet')),energy:10,levelUps:{},kept:['Coach signs you as an ambassador']}}/>);
 else if((state==='ig-dm'||state==='ig-deal')&&offer)body=<OfferDMs {...p} id={`instagram:${offer.key}`}/>;
 else if(state==='tt-types')body=<TikTokApp {...p} start={{types:true}}/>;
 else if(state.startsWith('tt-compose'))body=<TikTokApp {...p} start={{compose:state.slice(11)||'tt.live'}}/>;
 else if(state==='tt-profile')body=<TikTokApp {...p} start={{profile:true}}/>;
 else if(state==='tt-banner'&&offer)body=<TikTokApp {...p} start={{profile:true,banner:offer}}/>;
 else if(state==='tt-posted')body=shade('tiktok',<PostedCard app="tiktok" onDone={()=>{}} picture={pic('tt.live')} result={{kind:'post',app:'tiktok',type:'tt.live',title:'Go live',stat:'celebrity',xp:SO.postXp(game,SO.postType('tt.live')),energy:10,levelUps:{},gifts:8400,kept:['A TikTok-funded creator deal']}}/>);
 else if(state==='deals-ig'||state==='deals-empty')body=<SocialDeals {...p} id="instagram"/>;
 else if(state==='deals-tt')body=<SocialDeals {...p} id="tiktok"/>;
 else if(state==='flight')body=<View style={{flex:1,backgroundColor:'#d6c4ed',justifyContent:'flex-end'}}><FlightSheet game={game} to="london" onPick={()=>{}} onClose={()=>{}}/></View>;
 return <PlayerFaceProvider name="Nova" appearance={you}><View style={{flex:1,backgroundColor:THEMES[state.startsWith('tt')||state==='deals-tt'?'tiktok':'instagram'].bg}}>{body}</View></PlayerFaceProvider>;
}
