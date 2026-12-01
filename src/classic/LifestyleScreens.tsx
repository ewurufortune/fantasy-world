import {useState} from 'react';
import {ScrollView,View} from 'react-native';
import Text from '../CampaignText';
import {GameButton} from '../GameUI';
import * as Lifestyle from '../../strategy/classic-lifestyle.js';
import {BackArrow,num,usd,dateLabel,s,Chip,Chips,Section,Card,Empty,type P} from './ui';

// Classic phase 5 screens. Shopping, Your Brands and IMDb are apps on the Apps tab; the Lifestyle tab is a dashboard of them (./LifestyleDashboard.tsx).
// This file keeps the tour sponsor and documentary panels and the award-show outfit fitting.
const L:any=Lifestyle;
const pct=(n:number)=>`${Math.round(n*100)}%`;

// ---------- Shopping app (the Aurelle luxury house): ./LuxuryStore.tsx ----------
export {LuxuryStore} from './LuxuryStore';

// ---------- Your Brands app (the player's own labels): ./BrandsSite.tsx ----------
export {BrandsSite} from './BrandsSite';

// IMDb lives in ./ep1/ImdbApp.tsx, drawn like the real site.

// ---------- tour sponsors and documentary (tourActions/[id].tsx) ----------
export function TourSponsors({game,act,setToast,tour}:P&{tour:any}){
 const [tier,setTier]=useState<string|null>(null);
 const mine=tour.sponsors||[];
 if(tour.isReleased)return mine.length?<Section title="Sponsors">{mine.map((x:any)=><Card key={x.id} title={x.name} detail={`${x.type} sponsor`} meta={usd(x.amount)}/>)}</Section>:null;
 return <Section title="Sponsors">
  <Text style={s.caption}>Sponsors pay when the tour launches. Matches depend on your audience (Fame × Momentum) and your brand image.</Text>
  {L.SPONSOR_TIERS.map((t:string)=>{const have=mine.find((x:any)=>x.type===t);return have
   ?<Card key={t} title={`${t[0].toUpperCase()+t.slice(1)}: ${have.name}`} detail={have.isConfirmed?'Confirmed':`Deciding by ${dateLabel(have.pendingUntil)}`} meta={usd(have.amount)}/>
   :<Card key={t} title={`${t[0].toUpperCase()+t.slice(1)} sponsor`} detail="Find a sponsor" onPress={()=>setTier(tier===t?null:t)}/>;})}
  {tier?<View style={s.place}>{L.sponsorsForTier(game,tour.id,tier).map((x:any)=><Card key={x.name} title={x.name} disabled={!x.isAvailable} detail={x.isAvailable?`${usd(x.finalAmount)} · ${Math.round(Math.min(.9,.4+x.compatibilityScore*.1)*100)}% chance to say yes now`:x.unavailableReason} meta={`Likes: ${x.preferredBrands.slice(0,3).join(', ')}`} onPress={x.isAvailable?()=>{const r=act(g=>L.requestSponsor(g,tour.id,tier,x.name));if(r){setTier(null);setToast(r.isConfirmed?`${r.name} confirmed ${usd(r.amount)}.`:`${r.name} is considering your proposal.`);}}:undefined}/>)}</View>:null}
 </Section>;
}
export function TourDocumentary({game,act,setToast,tour}:P&{tour:any}){
 const [step,setStep]=useState(-1),[choices,setChoices]=useState<Record<string,string>>({});
 const doc=game.lifestyle.documentaries.find((d:any)=>d.id===tour.documentaryId);
 if(doc)return <Section title="Documentary"><Card title={doc.title} detail={doc.status==='released'?'Released':`Costs ${usd(doc.productionCost)}${tour.isReleased?' (paid)':' at launch'} · releases ${dateLabel(doc.releaseDate)}`} meta={doc.impact?[doc.impact.fans&&'Momentum and Fame up',doc.impact.money&&`+${usd(doc.impact.money)}`,doc.impact.brands.length&&doc.impact.brands.join(', ')].filter(Boolean).join(' · '):`Estimated revenue ${usd(doc.estimatedRevenue)}`}/></Section>;
 if(step<0)return <Section title="Documentary"><Card title="Create a Documentary" detail={`${L.DOCUMENTARY_ENERGY} energy · once per tour · pays off when the tour ends`} onPress={()=>setStep(0)}/></Section>;
 const opts=L.documentaryChoices(game),keys=L.DOCUMENTARY_STEPS[step],ready=keys.every((k:string)=>choices[k]),last=step===L.DOCUMENTARY_STEPS.length-1;
 return <Section title={`Documentary · step ${step+1} of ${L.DOCUMENTARY_STEPS.length}`}>
  {keys.map((k:string)=><View key={k} style={{gap:6}}><Text style={s.cardTitle}>{L.DOCUMENTARY_LABELS[k]}</Text>{opts[k].map((o:any)=><Card key={o.option} title={`${choices[k]===o.option?'☑ ':''}${o.option}`} detail={o.consequences.map((c:any)=>c.description).join(' · ')} onPress={()=>setChoices({...choices,[k]:o.option})}/>)}</View>)}
  <Text style={s.caption}>Production cost so far: {usd(L.documentaryCost(choices))}</Text>
  <View style={s.row}>
   <GameButton compact label={step?'‹ Back':'Cancel'} onPress={()=>setStep(step-1)}/>
   <GameButton compact selected disabled={!ready} label={last?'Create documentary':'Next ›'} onPress={()=>{if(!last){setStep(step+1);return;}const r=act(g=>L.createDocumentary(g,tour.id,choices));if(r){setToast(`${r.title}: ${usd(r.productionCost)} production cost, estimated ${usd(r.estimatedRevenue)} revenue.`);setStep(-1);}}}/>
  </View>
 </Section>;
}

// ---------- award show outfit fitting (AnnualAwardShow.tsx) ----------
export function OutfitFitting({game,act,setToast,ev}:P&{ev:any}){
 const [tier,setTier]=useState(ev.outfitOffers?.tier||1);
 if(ev.outfit)return <Section title="Outfit fitting"><Card title={`Wearing ${ev.outfit.designer}`} detail={ev.outfit.type} meta={ev.outfit.price<0?`They paid you ${usd(-ev.outfit.price)}`:usd(ev.outfit.price)}/></Section>;
 const offers=ev.outfitOffers?.tier===tier?ev.outfitOffers.offers:null;
 return <Section title="Outfit fitting">
  <Text style={s.caption}>Pick a quality tier, then a designer's offer or a custom creation.</Text>
  <View style={[s.row,{flexWrap:'wrap',gap:6}]}>{L.OUTFIT_TIERS.map((t:any)=><Chip key={t.stars} label={`${'★'.repeat(t.stars)} ${t.tier}`} active={tier===t.stars} onPress={()=>setTier(t.stars)}/>)}</View>
  {offers?<View style={{gap:6}}>
   {offers.map((o:any)=><Card key={o.designerId} title={o.designer} detail={`${o.type} · ${o.specialty} · ${'★'.repeat(o.quality)}`} meta={o.price<0?`Pays you ${usd(-o.price)}`:usd(o.price)} onPress={()=>{const r=act(g=>L.wearOutfit(g,ev.id,o.designerId));if(r)setToast(`You're wearing ${o.designer}. +${num(r.followers)} X followers.`);}}/>)}
   {!offers.length?<Text style={s.caption}>No designers will dress you yet. They look for more Fame.</Text>:null}
  </View>:<GameButton compact label="See designer offers" onPress={()=>act(g=>L.outfitOffers(g,ev.id,tier))}/>}
  <Card title="Custom creation" detail="Your own design, no designer ties" meta={usd(L.customOutfitPrice(tier))} onPress={()=>{const r=act(g=>L.wearCustomOutfit(g,ev.id,tier));if(r)setToast(`Your custom look is out. +${num(r.followers)} X followers.`);}}/>
 </Section>;
}
