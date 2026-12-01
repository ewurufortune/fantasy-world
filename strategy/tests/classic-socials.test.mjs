import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as A from '../classic-apps.js';
import * as T from '../classic-travel.js';
import * as So from '../classic-socials.js';
import {setPremiumAccess} from '../classic-premium.js';
import {SOCIAL_OPPS,SERIES_OPPS,CITY_TILT,FIXED_CITY} from '../classic-data/social-posts.js';
import {popstarCity} from './popstar-city.mjs';

const game=(seed=7)=>{
 const s=popstarCity(C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'}));
 s.player.money=1e7;s.energy.current=999;s.tiktok.profile={username:'@nova',displayName:'Nova'};
 return s;
};
const song=s=>{const p=C.createTrack?C.createTrack(s,'Glow'):null;return p;};
/** Puts a social offer in the game the way a post would, without rolling for it. */
function offerOf(s,id,tier=0,extra={}){
 const o=S.opportunity(id),made=S.starInternals.makeOffer(s,o,tier,'post:test',{extra:{viaApp:o.app,...extra}});
 S.starInternals.offerNow(s,made);made.medium=o.app;return made;
}

test('every post type leads to real opportunities, and every social opportunity has five tiers that lead somewhere real',()=>{
 for(const t of So.POST_TYPES){
  assert.ok(['instagram','tiktok'].includes(t.app),t.id);
  assert.ok(t.opportunities.length>=4,t.id);
  for(const x of t.opportunities)assert.ok(S.opportunity(x.id),`${t.id} → ${x.id}`);
  const total=t.opportunities.reduce((n,x)=>n+x.chance,0);
  // A live pays gifts on the spot, so it rolls a little less often.
  assert.ok(total>=(t.gifts?.2:.29)&&total<=.5,`${t.id} rolls ${total}`);
 }
 assert.equal(So.POST_TYPES.filter(t=>t.app==='instagram').length,7);
 assert.equal(So.POST_TYPES.filter(t=>t.app==='tiktok').length,7);
 for(const o of [...SOCIAL_OPPS,...SERIES_OPPS]){
  assert.equal(o.tiers.length,5,o.id);
  for(const l of o.leadsTo)assert.ok(S.opportunity(l.id),`${o.id} → ${l.id}`);
  assert.equal(typeof o.did(),'string');
 }
 for(const o of SERIES_OPPS)for(const k of ['weeks','weekly'])assert.equal(o.series[k].length,5,`${o.id} ${k}`);
 for(const [c,t] of Object.entries(CITY_TILT))for(const id of [...t.instagram,...t.tiktok])assert.ok(S.opportunity(id),`${c} tilts ${id}`);
});

test('Instagram leans fashion and lifestyle, TikTok leans creator work',()=>{
 const FASHION=new Set(['modelling-gig','campaign-shoot','stylist-offer','designer-dress','fashion-ambassador','ambassador-contract','fashion-event','front-row','magazine-cover','cover-story','sponsored-post','sponsored-package','brand-endorsement','brand-trip','luxury-partnership','lifestyle-brand']);
 const share=app=>{const list=So.POST_TYPES.filter(t=>t.app===app).flatMap(t=>t.opportunities);return list.filter(x=>FASHION.has(x.id)).reduce((n,x)=>n+x.chance,0)/list.reduce((n,x)=>n+x.chance,0);};
 assert.ok(share('instagram')>.6,`instagram fashion share ${share('instagram')}`);
 assert.ok(share('tiktok')<.25,`tiktok fashion share ${share('tiktok')}`);
});

test('an Instagram post is an action: energy, XP in its stat, a week of rest, and the post keeps its type',()=>{
 const s=game(),e=s.energy.current,xp=s.star.xp.starQuality||0;
 const r=So.socialPost(s,'instagram','ig.ootd',{caption:'fit check'});
 assert.equal(s.energy.current,e-So.IG_POST_ENERGY);
 assert.equal(r.xp,So.postXp(s,So.postType('ig.ootd')));
 assert.equal((s.star.xp.starQuality||0)-xp,r.xp);
 assert.equal(s.packages.released.find(p=>p.id===r.postId).postType,'ig.ootd');
 assert.throws(()=>So.socialPost(s,'instagram','ig.ootd',{}),/this week/);
 assert.ok(So.postTypes(s,'instagram').find(t=>t.id==='ig.ootd').wait>0);
 C.nextWeek(s);s.energy.current=999;
 assert.doesNotThrow(()=>So.socialPost(s,'instagram','ig.ootd',{}));
 assert.throws(()=>So.socialPost(s,'tiktok','ig.shoot',{}),/TikTok post/);
});

test('a TikTok with your song runs its campaign; one without a song is an organic clip',()=>{
 const s=game();
 assert.match(So.postTypes(s,'tiktok').find(t=>t.id==='tt.dance').locked,/song/);
 const p=C.createTrack(s,'Glow');
 const money=s.player.money,r=So.socialPost(s,'tiktok','tt.dance',{songId:p.id,campaignId:'ugc'});
 assert.equal(s.player.money,money-10000);assert.ok(r.views>0);
 assert.equal(s.tiktok.posts[0].kind,'tt.dance');assert.equal(s.tiktok.posts[0].packageId,p.id);
 const c=So.socialPost(s,'tiktok','tt.storytime',{caption:'storytime'});
 assert.equal(s.tiktok.posts[0].id,c.postId);assert.equal(s.tiktok.posts[0].packageId,null);assert.equal(s.tiktok.posts[0].caption,'storytime');
});

test('going live pays gifts on the spot, within the cap for your tier',()=>{
 const s=game();s.tiktok.followers=5e6;
 const money=s.player.money,r=So.socialPost(s,'tiktok','tt.live',{});
 assert.ok(r.gifts>0&&r.gifts<=So.GIFT_CAP[S.playTier(s,'celebrity')]);
 assert.equal(s.player.money,money+r.gifts);
});

test('what a post brings lands in that app\'s DMs now, saying what made them reach out',()=>{
 let found=null;
 for(let seed=1;seed<40&&!found;seed++){
  const s=game(seed);
  for(const t of So.POST_TYPES.filter(x=>!x.song)){const r=So.socialPost(s,t.app,t.id,{});if(r.offer){found={s,r,t};break;}}
 }
 assert.ok(found,'a post brought something');
 const {s,r,t}=found,o=s.star.offers.find(x=>x.key===r.offer.key);
 assert.equal(o.medium,t.app);assert.equal(o.viaApp,t.app);
 assert.ok(o.said.includes(t.why),o.said.join(' / '));
 assert.ok(S.dmThreads(s,t.app).some(x=>x.key===o.key));
});

test('with nothing lined up someone always reaches out; an offer already waiting never comes twice',()=>{
 const s=game();
 const r=So.socialPost(s,'instagram','ig.shoot',{});
 assert.ok(r.offer,'the first post of a quiet career brings something');
 const ids=new Set(So.postType('ig.grwm').opportunities.map(x=>x.id));
 for(const id of ids)offerOf(s,id);
 for(let i=0;i<5;i++){s.star.cooldowns['post:ig.grwm']=0;const x=So.socialPost(s,'instagram','ig.grwm',{});assert.equal(x.offer,null);}
});

test('the city you post from tilts the odds, and fashion week invitations are in their own city with the trip paid',()=>{
 assert.equal(So.cityLean('paris','instagram')['fashion-event'],1.6);
 assert.equal(So.cityLean('paris','tiktok')['fashion-event'],undefined);
 assert.equal(So.cityLean('seoul','tiktok')['brand-challenge'],1.6);
 setPremiumAccess(true);
 try{
  const s=game();
  assert.equal(So.socialCity(s,S.opportunity('fashion-event'),3,.9,.5),FIXED_CITY['fashion-event'][3]);
  assert.equal(So.socialCity(s,S.opportunity('modelling-gig'),0,.9,.5),'poppywood');
  assert.notEqual(So.socialCity(s,S.opportunity('modelling-gig'),0,.1,.5),'poppywood');
  assert.equal(So.socialCity(s,S.opportunity('sponsored-post'),0,.1,.5),null,'a post from home goes wherever you are');
  // Away offers go to the cities known for them most often.
  const n={};for(let i=0;i<400;i++){const c=So.socialCity(s,S.opportunity('front-row'),0,.1,i/400);n[c]=(n[c]||0)+1;}
  assert.ok(n.paris>n.lagos,JSON.stringify(n));
 }finally{setPremiumAccess(false);}
});

test('a trip in another city pays for one flight there, in the class your tier gets, and the first hotel week',()=>{
 setPremiumAccess(true);
 try{
  const s=game();
  const o=offerOf(s,'fashion-event',3,{city:'paris',travelPaid:true});
  assert.equal(T.flightOptions(s,'paris').some(x=>x.comped),false,'not until you say yes');
  S.book(s,o.key);
  const opts=T.flightOptions(s,'paris'),first=opts.find(x=>x.id==='first');
  assert.equal(first.comped,true);assert.equal(first.price,0);assert.equal(opts[0].id,'first');
  assert.ok(opts.find(x=>x.id==='economy').price>0);
  const money=s.player.money,r=T.fly(s,'paris','first','hotel');
  assert.equal(r.flight.price,0);assert.ok(r.hotelPaid>0);assert.equal(s.player.money,money);
  assert.match(T.flightSummary(r),/paid by/);
  assert.equal(T.flightOptions(s,'vicecity').some(x=>x.comped),false);
  assert.equal(S.offerDeal(o).travelPaid,true);
 }finally{setPremiumAccess(false);}
});

test('saying yes to a series deal signs it: it pays every week you keep to it, and only one of each at a time',()=>{
 const s=game();
 const o=offerOf(s,'podcast-deal',1);
 const terms=So.seriesTerms(o);
 assert.ok(terms.weekly>0&&terms.weeks===10);
 assert.match(S.offerWhen(s,o),/from anywhere/);
 assert.match(S.offerDeal(o).pay,/a week/);
 assert.ok(S.callLines(s,o).some(l=>/a week for 10 weeks/.test(l)));
 assert.equal(S.offersAt(s,'home').some(x=>x.key===o.key),false,'you sign it, you don\'t show up for it');
 const d=S.book(s,o.key);
 assert.equal(d.opp,'podcast-deal');assert.equal(s.star.offers.some(x=>x.key===o.key),false);
 assert.throws(()=>S.book(s,offerOf(s,'podcast-deal',0).key),/already/);
 // Week one: record the episode and get paid (the sponsor read grows with Fame).
 const e=s.energy.current,r=So.deliver(s,d.id);
 assert.equal(r.kind,'episode');assert.equal(s.energy.current,e-15);
 assert.throws(()=>So.deliver(s,d.id),/Done for this week/);
 const money=s.player.money,res=C.nextWeek(s);
 assert.ok(res.deals.paid.some(p=>p.id===d.id&&p.amount>=d.weekly));
 assert.ok(s.player.money>=money);
 assert.equal(s.socials.deals[0].weeksLeft,terms.weeks-1);
});

test('missed weeks: a retainer or nothing, and two in a row ends the deal in public',()=>{
 const s=game();s.star.xp.celebrity=2000;
 const d=S.book(s,offerOf(s,'ambassador-contract',2).key);
 assert.throws(()=>S.book(s,offerOf(s,'ambassador-contract',1).key),/already|second house/);
 C.nextWeek(s); // the week you signed is free
 assert.equal(s.socials.deals[0].missed,0);
 const r1=C.nextWeek(s);
 assert.equal(r1.deals.paid[0].amount,Math.round(d.weekly*.5/10)*10||r1.deals.paid[0].amount);
 assert.equal(s.socials.deals[0].missed,1);
 assert.equal(So.deals(s).active[0].lastChance,true);
 const celeb=s.star.xp.celebrity,tweets=s.social.tweets.length;
 const r2=C.nextWeek(s);
 assert.equal(r2.deals.ended[0].how,'lapsed');
 assert.equal(So.deals(s).active.length,0);
 assert.ok(s.star.xp.celebrity<celeb);assert.ok(s.social.tweets.length>tweets);
 assert.equal(So.deals(s).past[0].how,'lapsed');
});

test('any post counts for a deal that asks for one, and a deal runs its course',()=>{
 const s=game();
 const d=S.book(s,offerOf(s,'sponsored-package',0).key);
 for(let w=0;w<3;w++){
  s.energy.current=999;
  const type=['ig.grwm','ig.travel','ig.carpet'][w];
  const r=So.socialPost(s,'instagram',type,{});
  assert.ok(r.kept.includes(d.title),`week ${w}`);
  C.nextWeek(s);
 }
 assert.equal(So.deals(s).active.length,0);
 assert.equal(So.deals(s).past[0].how,'done');
 assert.equal(So.deals(s).past[0].paid,d.weekly*3);
});

test('the Creator Fund pays for the week\'s views, between its floor and ceiling, and every TikTok counts for it',()=>{
 const s=game();
 const d=S.book(s,offerOf(s,'creator-fund',2).key);
 const shop=S.book(s,offerOf(s,'tiktok-shop',0).key);
 const r=So.socialPost(s,'tiktok','tt.haul',{});
 assert.ok(r.kept.includes(d.title)&&r.kept.includes(shop.title));
 s.tiktok.posts[0].views=1e12;
 const res=C.nextWeek(s);
 assert.equal(res.deals.paid.find(p=>p.id===d.id).amount,d.weekly*2);
 So.socialPost(s,'tiktok','tt.storytime',{});s.tiktok.posts[0].views=1;
 const res2=C.nextWeek(s);
 assert.equal(res2.deals.paid.find(p=>p.id===d.id).amount,Math.max(5,Math.round(d.weekly*.25/10)*10)||res2.deals.paid.find(p=>p.id===d.id).amount);
});

test('a deal\'s Deliver button makes the post it asks for, without resting that post type',()=>{
 const s=game();
 const d=S.book(s,offerOf(s,'ambassador-contract',0).key);
 const r=So.deliver(s,d.id);
 assert.equal(r.kind,'post');assert.equal(r.offer,null);assert.ok(r.kept.includes(d.title));
 assert.match(r.caption,/#ad/);
 assert.equal(So.postTypes(s,'instagram').find(t=>t.id==='ig.product').wait,0);
});
