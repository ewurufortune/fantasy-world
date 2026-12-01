// Classic mode: record label deals, a lighter return of labels as a contract you can see and manage.
// Offers come through opportunities (a label or distributor calls, you take the meeting, a term sheet lands on the
// Record Label page). Signing makes a running contract: a recoupable advance, a royalty split, who owns the masters,
// releases owed over a term, and a marketing push on every release. Money is in dollars; weeks are game weeks.
import {logPath} from './classic-path-log.js';
import {internals as I} from './classic.js';
import {STAR} from './classic-data/star.js';
import {mail} from './classic-career.js';
import {starInternals,artistTier,level} from './classic-star.js';
import {producingWeek} from './classic-producing.js';
import {imprintWeek} from './classic-imprint.js';
import {featuresWeek} from './classic-features.js';

/** The opportunities that are label or distribution meetings. Showing up for one puts a term sheet on the table. */
export const LABEL_OPPS={'label-offer':'label','distribution-deal':'distribution'};
export const isLabelOpp=id=>!!LABEL_OPPS[id];

// Who's offering, by the opportunity's tier (D to S), matching the names in the opportunity titles.
const LABEL_NAMES=['Secretly Canadian','Fader Label','Atlantic Records','Interscope Records','Universal Music Group'];
const DISTRIBUTOR_NAMES=['Spin City Records','AWAL','ADA','The Orchard','Universal Music'];

export const TYPES={
 distribution:{name:'Distribution deal',short:'Distribution',
  about:'They get your music into stores and onto streaming. No advance, you keep most of the money and your masters, and you owe them nothing.'},
 indie:{name:'Independent label',short:'Indie label',
  about:'A small advance and a 50/50 split. You keep your masters. They want a few releases, and push each one a little.'},
 major:{name:'Major label',short:'Major label',
  about:'A big advance and a real marketing machine, but you keep a small share and the label owns the masters of everything you release with them.'},
};
// The advance by tier, and how much of the money from a release under the deal is yours.
const ADVANCE={indie:[2500,8000],major:[0,0,40000,150000,600000]};
const ROYALTY={distribution:.85,indie:.5,major:.2};
const ROYALTY_CAP={distribution:.95,indie:.65,major:.4};
const MARKETING={distribution:10,indie:40,major:120};// hype added to each single or album you release under the deal
const RELEASE_FEE={distribution:0,indie:2000,major:15000};// buyout fee for each release you still owe
export const LENGTHS={
 realistic:{name:'Realistic',about:'Multi-year deals with several releases owed.'},
 short:{name:'Short',about:'One album or two singles, then you’re free.'},
 off:{name:'Off',about:'Nothing owed and no end date. Leave whenever you like by paying back what’s left of the advance.'},
};
// What each kind of deal asks for, by contract length: singles, albums and term in weeks.
const TERMS={
 realistic:{distribution:{singles:0,albums:0,weeks:52},indie:{singles:2,albums:1,weeks:78},major:{singles:3,albums:2,weeks:156}},
 short:{distribution:{singles:0,albums:0,weeks:26},indie:{singles:2,albums:0,weeks:39},major:{singles:0,albums:1,weeks:52}},
 off:{distribution:{singles:0,albums:0,weeks:0},indie:{singles:0,albums:0,weeks:0},major:{singles:0,albums:0,weeks:0}},
};
export const ALBUM_SONGS=8;// an album needs this many songs to count as one; fewer counts as a single (an EP)
const OFFER_WEEKS=4,SHELVE_WEEKS=26,DROP_WEEKS=39,RENEGOTIATE_WEEKS=26,SCOUT_GAP=6;
const DEAL_TYPES=['Studio Recording','Album'];

export function ensureLabel(s){
 const r=s.recordLabel||(s.recordLabel={});
 r.length=LENGTHS[r.length]?r.length:'realistic';
 r.contract=r.contract||null;r.offers=r.offers||[];r.history=r.history||[];r.nextId=r.nextId||1;
 r.lastScout=r.lastScout??-99;
 return r;
}
const contractOf=s=>ensureLabel(s).contract;
// Rolls on a side stream, so label deals never change the rest of a seeded game (like classic-calendar).
function side(s){const r=ensureLabel(s);if(!Number.isFinite(r.rng))r.rng=((s.rng??1)^0x2c1b3c6d)>>>0;return r;}
const roll=s=>I.rng(side(s));
/** Runs `fn` with the game's random numbers drawn from the label's side stream. */
function onSide(s,fn){const r=side(s),main=s.rng;s.rng=r.rng;try{return fn();}finally{r.rng=s.rng;s.rng=main;}}
export const isSigned=s=>!!contractOf(s);

// ---- term sheets ----
function typeFor(oppId,tier){return LABEL_OPPS[oppId]==='distribution'?'distribution':tier>=2?'major':'indie';}
function makeTerms(s,type,tier,label){
 const r=ensureLabel(s),t=TERMS[r.length][type];
 const base=type==='indie'?ADVANCE.indie[Math.min(1,tier)]:type==='major'?ADVANCE.major[Math.max(2,Math.min(4,tier))]:0;
 // A little give either way so two offers from the same tier don't read the same.
 const advance=base?Math.round(base*(.85+roll(s)*.3)/100)*100:0;
 return {id:r.nextId++,label,type,tier,advance,royalty:ROYALTY[type]+(type==='major'&&tier>=4?.05:0),
  masters:type==='major'?'label':'artist',threeSixty:type==='major'&&tier>=3?.15:0,marketing:MARKETING[type],
  singles:t.singles,albums:t.albums,weeks:t.weeks,length:r.length,expires:s.week+OFFER_WEEKS,countered:false,week:s.week};
}
/** Showing up for a label meeting: their term sheet goes on the Record Label page. */
export function termSheet(s,oppId,tier){
 const r=ensureLabel(s),type=typeFor(oppId,tier);
 const label=(type==='distribution'?DISTRIBUTOR_NAMES:LABEL_NAMES)[Math.max(0,Math.min(4,tier))];
 r.offers=r.offers.filter(o=>o.label!==label);
 const o=makeTerms(s,type,tier,label);r.offers.push(o);
 return o;
}
const getOffer=(s,id)=>ensureLabel(s).offers.find(o=>o.id===id)||I.fail('That offer is gone.');

export function declineOffer(s,id){
 const r=ensureLabel(s),o=getOffer(s,id);
 r.offers=r.offers.filter(x=>x!==o);
 r.history.unshift({label:o.label,type:o.type,outcome:'declined',week:s.week});
 return {text:`You turned down ${o.label}. Another offer will come along.`};
}
/** One counter per offer: ask for more money up front or a bigger share. They agree or hold firm; they never walk. */
export function counterOffer(s,id,ask){
 const o=getOffer(s,id);
 if(o.countered)I.fail('You already countered. Sign or decline.');
 logPath(s,'label.countered',{label:o.label});
 if(ask==='advance'&&!o.advance)I.fail('Distribution deals don’t pay an advance.');
 if(ask!=='advance'&&ask!=='royalty')I.fail('Ask for a bigger advance or a bigger share.');
 o.countered=true;
 const chance=.45+.1*Math.max(0,artistTier(s)-o.tier);
 if(roll(s)>=chance)return {agreed:false,text:`${o.label} holds firm. The offer stands as it was.`};
 if(ask==='advance')o.advance=Math.round(o.advance*1.25/100)*100;
 else o.royalty=Math.min(ROYALTY_CAP[o.type],+(o.royalty+.05).toFixed(2));
 return {agreed:true,text:ask==='advance'?`${o.label} agreed to a ${I.money(o.advance)} advance.`:`${o.label} agreed to give you ${Math.round(o.royalty*100)}%.`};
}
export function signOffer(s,id){
 I.active(s);const r=ensureLabel(s),o=getOffer(s,id);
 if(r.contract)I.fail(`You’re signed to ${r.contract.label}. Buy out that deal first.`);
 r.contract={...o,signedWeek:s.week,endsWeek:o.weeks?s.week+o.weeks:null,recouped:0,delivered:{singles:0,albums:0},
  lastRelease:s.week,shelved:false,goodwill:60,lastRenegotiation:null,earned:0};
 // Signed on the strength of your name rather than your music (Career Paths: Actor turned musician).
 if(level(s,'celebrity')>level(s,'fame'))logPath(s,'label.signed-on-name',{label:o.label});
 delete r.contract.expires;delete r.contract.countered;
 s.player.money+=o.advance;
 // Exclusivity: the other offers go, and so do label meetings you hadn't said yes to.
 r.offers=[];
 if(s.star?.offers)s.star.offers=s.star.offers.filter(x=>!isLabelOpp(x.id)||x.booked||x.story);
 I.note(s,`Signed to ${o.label}${o.advance?` with a ${I.money(o.advance)} advance`:''}.`);
 return r.contract;
}

// ---- the running contract ----
const owedOf=c=>({singles:Math.max(0,c.singles-c.delivered.singles),albums:Math.max(0,c.albums-c.delivered.albums)});
const owedCount=c=>{const o=owedOf(c);return o.singles+o.albums;};
const unrecouped=c=>Math.max(0,c.advance-c.recouped);
export function buyoutCost(s){
 const c=contractOf(s);if(!c)return 0;
 if(c.length==='off')return unrecouped(c);
 return Math.ceil(unrecouped(c)*1.5+owedCount(c)*RELEASE_FEE[c.type]);
}
function endContract(s,outcome,text){
 const r=ensureLabel(s),c=r.contract;if(!c)return;
 r.history.unshift({label:c.label,type:c.type,outcome,week:s.week,signedWeek:c.signedWeek,advance:c.advance,royalty:c.royalty,masters:c.masters,delivered:{...c.delivered},earned:c.earned});
 r.contract=null;
 if(text)mail(s,c.label,{completed:'Contract complete',dropped:'You’ve been dropped',bought:'Contract bought out',left:'You’ve left'}[outcome]||'Your contract',text);
}
export function buyOut(s){
 I.active(s);const c=contractOf(s)||I.fail('You aren’t signed to anyone.'),cost=buyoutCost(s);
 if(cost>s.player.money)I.fail(`You need ${I.money(cost)} to buy out your ${c.label} deal.`);
 s.player.money-=cost;
 const kept=c.masters==='label'&&dealReleases(s,c).length;
 endContract(s,cost?'bought':'left',null);
 I.note(s,cost?`Bought out of your ${c.label} deal for ${I.money(cost)}.`:`You left ${c.label}.`);
 return {cost,text:cost?`You paid ${I.money(cost)} and you’re a free agent.${kept?` ${c.label} still owns the masters you made with them.`:''}`:`You left ${c.label}. You’re a free agent.`};
}
const charted=(c,p,top)=>p.peakPosition&&p.peakPosition<=top;
export function dealReleases(s,c=contractOf(s)){return c?s.packages.released.filter(p=>p.deal?.id===c.id&&(p.type==='Album'||p.isSingle)):[];}
export function renegotiateBlock(s){
 const c=contractOf(s);if(!c)return 'You aren’t signed to anyone.';
 if(c.royalty>=ROYALTY_CAP[c.type])return `${c.label} won’t go higher than ${Math.round(c.royalty*100)}%.`;
 if(c.lastRenegotiation!=null&&s.week-c.lastRenegotiation<RENEGOTIATE_WEEKS)return `You can ask again in ${RENEGOTIATE_WEEKS-(s.week-c.lastRenegotiation)} weeks.`;
 const hit=dealReleases(s,c).some(p=>charted(c,p,40));
 if(c.advance&&unrecouped(c)>0&&!hit)return 'Recoup your advance or land a top-40 hit first.';
 return '';
}
/** Asks for a bigger share. The odds rest on goodwill and on how your releases with them did; a no costs goodwill. */
export function renegotiate(s){
 I.active(s);const c=contractOf(s)||I.fail('You aren’t signed to anyone.'),block=renegotiateBlock(s);if(block)I.fail(block);
 c.lastRenegotiation=s.week;
 const top10=dealReleases(s,c).some(p=>charted(c,p,10));
 const chance=Math.min(.9,c.goodwill/100*.7+(top10?.25:0)+(unrecouped(c)===0?.1:0));
 if(roll(s)>=chance){c.goodwill=Math.max(0,c.goodwill-15);return {agreed:false,text:`${c.label} said no, and they didn’t love being asked.`};}
 c.royalty=Math.min(ROYALTY_CAP[c.type],+(c.royalty+.08).toFixed(2));
 return {agreed:true,text:`${c.label} agreed. You now get ${Math.round(c.royalty*100)}%.`};
}
export function setContractLength(s,length){
 if(!LENGTHS[length])I.fail('Pick Realistic, Short or Off.');
 ensureLabel(s).length=length;
}

// ---- hooks into releases and income (classic.js) ----
/** A single or album released while signed: it's a deal release, gets the label's marketing push and counts toward
 * what you owe. Songs released as part of the album are deal releases too, but don't count as singles. */
export function labelOnRelease(s,p){
 const c=contractOf(s);if(!c||!DEAL_TYPES.includes(p.type))return;
 p.deal={id:c.id,label:c.label,royalty:c.royalty,masters:c.masters};
 const album=p.type==='Album',single=p.type==='Studio Recording'&&p.isSingle;
 if(!album&&!single)return;
 p.hype=(p.hype||0)+c.marketing;
 if(album&&(p.childPackageIds?.length||0)>=ALBUM_SONGS)c.delivered.albums++;else c.delivered.singles++;
 c.lastRelease=s.week;c.shelved=false;
}
/** Your share of a release's money this week, after the label. Until the advance is recouped, your royalty on deal
 * releases pays it back. A label that owns the masters keeps its cut after the deal ends. On a 360 deal it also
 * takes a slice of tour income. */
export function labelShare(s,p,share,result){
 if(share<=0)return share;
 // A release in a catalogue you sold (classic-legacy) pays its new owner, not you.
 if(p.catalog){result.catalogueSold=(result.catalogueSold||0)+share;return 0;}
 const c=contractOf(s);
 if(p.type==='Promotional Tours'&&c?.threeSixty){const cut=Math.floor(share*c.threeSixty);result.labelCut=(result.labelCut||0)+cut;return share-cut;}
 const d=p.deal;if(!d||!DEAL_TYPES.includes(p.type))return share;
 const live=c&&c.id===d.id;
 if(!live&&d.masters!=='label')return share;
 const rate=live?c.royalty:d.royalty,mine=Math.floor(share*rate);
 result.labelCut=(result.labelCut||0)+(share-mine);
 if(!live)return mine;
 c.earned+=share;
 const owe=unrecouped(c);
 if(owe>0){const take=Math.min(owe,mine);c.recouped+=take;result.recouped=(result.recouped||0)+take;return mine-take;}
 return mine;
}

// ---- Next Week ----
const opp=id=>STAR.opportunities.find(o=>o.id===id);
function labelCallWaiting(s){
 const st=s.star||{};
 return ensureLabel(s).offers.length>0||[...(st.offers||[]),...(st.pending||[])].some(o=>isLabelOpp(o.id));
}
/** Who's calling, if anyone, based on how you're doing: a distributor after any release, an indie A&R after one that
 * charts (or a few releases), majors once you're B-tier or have a top-40 hit. */
export function scoutFor(s){
 const mine=s.packages.released.filter(p=>p.isPlayerPackage!==false&&DEAL_TYPES.includes(p.type));
 if(!mine.length)return null;
 const tier=artistTier(s),best=Math.min(500,...mine.map(p=>p.peakPosition||500)),bubbling=mine.some(p=>p.sales?.chart?.bubbling);
 if(tier>=2||best<=40)return {opp:'label-offer',tier:Math.max(2,Math.min(4,tier)),chance:.12};
 if(best<=100||bubbling||mine.length>=3)return {opp:'label-offer',tier:Math.min(1,tier),chance:.15};
 return {opp:'distribution-deal',tier:Math.min(1,tier),chance:.1};
}
export function labelWeek(s,result){
 const r=ensureLabel(s),c=r.contract,out={};
 const gone=r.offers.filter(o=>o.expires<=s.week);
 r.offers=r.offers.filter(o=>o.expires>s.week);
 if(gone.length)out.expired=gone.map(o=>o.label);
 if(c){
  const owed=owedCount(c),idle=s.week-c.lastRelease;
  if(c.endsWeek!=null&&s.week>=c.endsWeek){
   if(!owed){
    const good=unrecouped(c)===0||dealReleases(s,c).some(p=>charted(c,p,40));
    endContract(s,'completed',`You delivered everything in your ${c.label} deal. You’re a free agent again.${good?' They’d like to keep working with you: a renewal offer is on the Record Label page.':''}`);
    if(good){const o=makeTerms(s,c.type,c.tier,c.label);o.advance=Math.round(Math.max(c.advance,o.advance)*1.5/100)*100;o.royalty=Math.min(ROYALTY_CAP[c.type],+(c.royalty+.1).toFixed(2));o.renewal=true;r.offers.push(o);}
    out.ended='completed';
   }else{endContract(s,'dropped',`Your ${c.label} deal ran out with releases still owed. They’ve let you go and written off what’s left of the advance.`);out.ended='dropped';}
  }else if(owed&&idle>=DROP_WEEKS){
   endContract(s,'dropped',`Nine months without a release. ${c.label} has dropped you and written off what’s left of the advance.`);out.ended='dropped';
  }else if(owed&&idle>=SHELVE_WEEKS&&!c.shelved){
   c.shelved=true;c.goodwill=Math.max(0,c.goodwill-20);
   mail(s,c.label,'You’ve been shelved',`It’s been six months since your last release, and ${c.label} has stopped promoting you. Put something out in the next three months or they’ll drop you.`);
   out.shelved=true;
  }
 }else if(!labelCallWaiting(s)&&s.week-r.lastScout>=SCOUT_GAP){
  // A call comes in at Next Week like any other opportunity, with a deadline.
  const scout=scoutFor(s),o=scout&&opp(scout.opp);
  if(o&&roll(s)<scout.chance){
   r.lastScout=s.week;
   starInternals.callLater(s,onSide(s,()=>starInternals.makeOffer(s,o,scout.tier,'label:scout')));
   out.call=scout.opp;
  }
 }
 if(Object.keys(out).length)result.label=out;
 // Records you made for other artists, and your own label's artists, after the week's charts are in.
 producingWeek(s,result);
 imprintWeek(s,result);
 featuresWeek(s,result);
}

// ---- for the Record Label page ----
export function labelView(s){
 const r=ensureLabel(s),c=r.contract;
 const contract=c?{...c,typeName:TYPES[c.type].name,owed:owedOf(c),owedCount:owedCount(c),unrecouped:unrecouped(c),
  weeksLeft:c.endsWeek!=null?Math.max(0,c.endsWeek-s.week):null,weeksIdle:s.week-c.lastRelease,buyoutCost:buyoutCost(s),
  renegotiateBlock:renegotiateBlock(s),releases:dealReleases(s,c).map(p=>p.id),
  dropIn:owedCount(c)?Math.max(0,DROP_WEEKS-(s.week-c.lastRelease)):null}:null;
 const scout=c?null:scoutFor(s);
 const hint=c?null:!scout?'Release a song. Distributors notice anyone who puts music out.'
  :scout.opp==='distribution-deal'?'A distributor may call. Chart a song, or put out a few, and indie labels start calling.'
  :scout.tier<2?'Indie labels are watching. Reach B tier or land a top-40 hit and the majors call.'
  :'Majors are interested. Expect a call when you press Next Week.';
 return {contract,offers:r.offers.map(o=>({...o,typeName:TYPES[o.type].name,weeksLeft:Math.max(0,o.expires-s.week)})),history:r.history,length:r.length,hint};
}
