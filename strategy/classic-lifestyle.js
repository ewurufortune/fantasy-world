// Classic mode, phase 5: lifestyle. The luxury store and property upkeep, the lifestyle brand,
// IMDB, tour documentaries and sponsors, and designer outfits for award shows.
// Each section names the Essential Popstar 1 file it follows.
import {internals as I,findNPC,findPackage} from './classic.js';
import {mail} from './classic-career.js';
import {TIERS,tweet} from './classic-social.js';
import {LUXURY_ITEMS} from './classic-data/luxury.js';
import {VEHICLES_25} from './classic-data/vehicles.js';
import {getDocumentaryChoices} from './classic-data/documentary.js';
import {SPONSOR_DATABASE} from './classic-data/sponsors.js';
import {IMDB_MOVIES} from './classic-data/movies.js';
import {audience,boostAudience} from './classic-market.js';
import {BRAND_TYPES,brandDesignPricing} from './brands.js';
import {CITIES,cityOf} from './classic-cities.js';
export {LUXURY_ITEMS,VEHICLES_25,IMDB_MOVIES};

const DAY=86400000;
const date=s=>new Date(s.date);
const addDays=(iso,n)=>new Date(new Date(iso).getTime()+n*DAY).toISOString();
const between=(s,a,b)=>a+Math.floor(I.rng(s)*(b-a+1));

export function ensureLifestyle(s){
 s.player.properties=s.player.properties||[];
 s.player.brand=s.player.brand||[];
 s.lifestyle={brand:null,documentaries:[],labels:[],...(s.lifestyle||{})};
 s.lifestyle.labels=s.lifestyle.labels||[];
 // Cinematography was removed from the Lifestyle tab; drop its old save data.
 delete s.movies;
 s.designers={relationships:{},outfits:[],...(s.designers||{})};
 return s;
}

// ---- luxury store (app/package/LuxuryStore.tsx, app/utils/luxuryItems.tsx) ----
export const LUXURY_CATEGORIES=['Designer Fashion','Custom Clothing','Jewelry','Custom Jewelry','Cars','Aircrafts','Ships','Real Estate','Art','Collectibles','Personal Staff','Philanthropy'];
// What the store sells: 2.5's vehicles in place of EP1's car makes (cars already bought stay yours), then the rest of
// EP1's list. 2.5's helicopter and jet join EP1's aircraft.
export const STORE_ITEMS=[...VEHICLES_25,...LUXURY_ITEMS.filter(i=>i.type!=='Cars')];
export const luxuryItems=category=>STORE_ITEMS.filter(i=>i.type===category).sort((a,b)=>a.price-b.price);
/**
 * How the store is laid out: each category's department, or null to take it off the shelves (anything already bought
 * stays in your collection). The first four have art; the Fashion department holds the categories without pictures yet, shown as
 * a typeset list. Flip a category here to move or hide it.
 */
export const STORE_LAYOUT={
 'Cars':null,'Aircrafts':null,'Ships':'yachts','Real Estate':'homes',
 'Designer Fashion':'fashion','Jewelry':'fashion','Custom Clothing':'fashion','Custom Jewelry':'fashion',
 'Art':'fashion','Collectibles':'fashion','Personal Staff':'fashion','Philanthropy':'fashion',
};
export const STORE_DEPARTMENTS=[
 // Fantasy World names the departments; ids stay. Cars (cars.riv) and aircraft (jet paintings) are off the shelves:
 // the Realms have no cars or jets, and they come back only with mount and flying-beast art.
 {id:'cars',name:'Cars'},{id:'sky',name:'Brooms & Wings'},{id:'yachts',name:'Ships'},{id:'homes',name:'Homes'},{id:'fashion',name:'Finery'},
].map(d=>({...d,categories:LUXURY_CATEGORIES.filter(c=>STORE_LAYOUT[c]===d.id)})).filter(d=>d.categories.length);
export const departmentOf=type=>STORE_LAYOUT[type]||null;
/** Buy from the store. A home is bought in a city (`cityId`, the city you're in if left out): you can live in it there. */
export function buyLuxury(s,name,cityId){
 I.active(s);const item=STORE_ITEMS.find(i=>i.name===name&&departmentOf(i.type))||I.fail('That is not for sale in the market.');
 const where=item.type==='Real Estate'?(cityId?CITIES.find(c=>c.id===cityId)||I.fail('That place is not on the map of the Realms.'):cityOf(s)).id:null;
 I.spendMoney(s,item.price);
 const p={...item,year:date(s).getUTCFullYear(),id:`lx${s.nextId++}`,...(where?{city:where}:{})};s.player.properties.push(p);return p;
}
const SELL_OPTIONS=[['100% Discount',.1],['80% Discount',.2],['50% Discount',.5],['30% Discount',.7],['20% Discount',.8],['10% Discount',.9],['0% Markup',1],['20% Markup',1.2],['40% Markup',1.4],['60% Markup',1.6],['80% Markup',1.8],['100% Markup',2]];
const TIER_DISCOUNT={S:0,A:.1,B:.2,C:.3,D:.4,E:.5,F:.6},TIER_PROBABILITY={S:.4,A:.5,B:.6,C:.7,D:.8,E:.85,F:.9};
// EP1 lists options that go to zero or below for low tiers; those would sell for nothing, so Classic leaves them out.
export const sellOptions=tier=>SELL_OPTIONS.map(([label,v])=>({label,value:Math.round((v-TIER_DISCOUNT[tier])*100)/100})).filter(o=>o.value>0);
export const SELL_ENERGY=40;
export function sellChance(tier,value){if(value<=.2)return 1;return Math.min(TIER_PROBABILITY[tier]*(value<=1?3-value*2:1/(value*.8)),.98);}
export function sellLuxury(s,propertyId,value){
 I.active(s);const p=s.player.properties.find(x=>x.id===propertyId)||I.fail('You do not own that.');
 if(!sellOptions(p.tier).some(o=>o.value===value))I.fail('Name your asking price.');
 // EP1 checked for 1 energy and then took 40; Classic asks for the 40 it takes.
 I.spendEnergy(s,SELL_ENERGY,'sell');
 const amount=Math.round(p.price*value);
 if(I.rng(s)>sellChance(p.tier,value))return {sold:false,amount:0,name:p.name};
 s.player.properties=s.player.properties.filter(x=>x!==p);s.player.money+=amount;
 // Selling the home you live in moves you out (classic-travel settles you somewhere else, rent-free until Next Week).
 const movedOut=s.travel?.residence?.propertyId===p.id;if(movedOut)s.travel.residence=null;
 return {sold:true,amount,name:p.name,movedOut};
}
// app/utils/propertyMaintainanceUtil.tsx. EP1 aged items by the real-world year; Classic uses the game year.
const UPKEEP={S:[.06,1250],A:[.05,1000],B:[.04,700],C:[.03,500],D:[.02,250],E:[.012,190],F:[.01,150]};
export function upkeep(s,item){const [pct,min]=UPKEEP[item.tier]||[0,0];const age=date(s).getUTCFullYear()-(item.year||date(s).getUTCFullYear());return Math.round(Math.max(min,item.price*pct)*Math.max(1,1+age*.1));}
export const weeklyUpkeep=s=>s.player.properties.reduce((t,p)=>t+upkeep(s,p),0);

// ---- lifestyle brand (store/lifestyleBrandSlice.tsx, app/brand-setup, app/package/brand-website.tsx, store/brandSales/calculateSales.ts) ----
export const BRAND_CATEGORIES={
 Fashion:{description:'Clothing, accessories, and style',products:[['Graphic T-shirts',45],['Custom Sneakers',150],['Embroidered Hoodies',85]],traits:['Party Animal','Glamorous Diva','Trendsetter','Edgy Rockstar'],quality:['Basic','Premium','Luxury'],cost:[5000,15000,50000]},
 Beauty:{description:'Cosmetics and skincare products',products:[['Hydrating Serum',65],['Vitamin C Moisturizer',55],['Luxury Face Mask',45]],traits:['Glamorous Diva','Industry Sweetheart','Icon'],quality:['Standard','Professional','Elite'],cost:[10000,25000,75000]},
 Wellness:{description:'Health and lifestyle products',products:[['Premium Protein Shake',40],['Designer Yoga Mat',95],['Meditation App Subscription',15]],traits:['Inspirational Overcomer','Cultural Hero','Uplifting Icon'],quality:['Standard','Professional','Elite'],cost:[10000,25000,75000]},
 'Home & Lifestyle':{description:'Home decor and lifestyle goods',products:[['Signature Candle Collection',75],['Designer Furniture Piece',1200],['Premium Cookware Set',450]],traits:['Trendsetter','Cultural Pioneer','Icon'],quality:['Basic','Premium','Luxury'],cost:[10000,25000,75000]},
 Technology:{description:'Tech gadgets and accessories',products:[['Artist Series Headphones',299],['Limited Edition DJ Mixer',599],['Custom Vinyl Player',399]],traits:['Innovator','Visionary','Maverick'],quality:['Basic','Premium','Luxury'],cost:[10000,25000,75000]},
};
export const PRODUCT_PROMOTIONS=[
 {id:'social-campaign',name:'Social Media Campaign',description:'Launch a targeted social media campaign to boost product visibility',duration:4,cost:25000,hypeMultiplier:1.3},
 {id:'limited-edition',name:'Limited Edition Release',description:'Create scarcity with a special edition product release',duration:3,cost:50000,hypeMultiplier:1.5},
 {id:'personal-appearance',name:'Personal Appearance',description:'Host meet-and-greets and pop-up events',duration:1,cost:15000,hypeMultiplier:1.2},
 {id:'influencer-partnership',name:'Influencer Partnership',description:'Partner with influencers to create organic buzz',duration:2,cost:35000,hypeMultiplier:1.4},
 {id:'traditional-media',name:'Traditional Media Campaign',description:'Launch magazine, TV, and billboard campaigns',duration:6,cost:100000,hypeMultiplier:1.6},
 {id:'exclusive-launch',name:'Exclusive VIP Launch',description:'Host exclusive events for press and superfans',duration:1,cost:75000,hypeMultiplier:1.4},
];
export const MAX_PROMOTIONS=4,BRAND_BASE_PRICE=100;
const getBrand=s=>s.lifestyle.brand||I.fail('Set up your brand first.');
export function setupBrand(s,name,category){
 I.active(s);const n=String(name||'').trim();if(!n)I.fail('Name your brand.');if(!BRAND_CATEGORIES[category])I.fail('Pick a category.');
 if(s.lifestyle.brand)I.fail('You already have a brand.');
 s.lifestyle.brand={name:n,category,products:[],weeklyRevenue:0,totalRevenue:0,lastSales:[]};return s.lifestyle.brand;
}
export function renameBrand(s,name){const n=String(name||'').trim();if(!n)I.fail('Name your brand.');getBrand(s).name=n;}
// EP1 showed each quality tier's cost but never charged it; Classic charges it.
export function addProduct(s,{name,price,quality}){
 I.active(s);const b=getBrand(s),cat=BRAND_CATEGORIES[b.category],n=String(name||'').trim(),p=Number(price);
 if(!n)I.fail('Name your product.');if(!(p>0))I.fail('Set a price above zero.');
 const qi=cat.quality.indexOf(quality);if(qi<0)I.fail('Pick a quality.');
 I.spendMoney(s,cat.cost[qi]);
 const product={id:`bp${s.nextId++}`,name:n,price:Math.round(p*100)/100,hype:I.rng(s)*1.5,quality,description:`${quality} ${n}`,activePromotions:[],weeklySales:[],totalSales:0,totalRevenue:0,valuation:0};
 b.products.push(product);return product;
}
export function deleteProduct(s,id){const b=getBrand(s);b.products=b.products.filter(p=>p.id!==id);}
export function promoteProduct(s,productId,promotionId){
 I.active(s);const b=getBrand(s),p=b.products.find(x=>x.id===productId)||I.fail('That product is gone.');
 const promo=PRODUCT_PROMOTIONS.find(x=>x.id===promotionId)||I.fail('Pick a promotion.');
 if(p.activePromotions.some(a=>a.id===promo.id))I.fail(`${promo.name} is already running.`);
 // EP1 listed a cost but never took it; Classic charges it.
 I.spendMoney(s,promo.cost);
 if(p.activePromotions.length>=MAX_PROMOTIONS)p.activePromotions.shift();
 p.activePromotions.push({id:promo.id,name:promo.name,hypeMultiplier:promo.hypeMultiplier,endDate:addDays(s.date,promo.duration*7)});
 p.hype*=Math.max(...p.activePromotions.map(a=>a.hypeMultiplier));
 return p;
}
export function brandSales(s,product,count){
 const reachHype=Math.floor(audience(s)*(I.rng(s)*.004+.001)),total=reachHype+(product.hype||0),ratio=product.price/BRAND_BASE_PRICE;
 if(ratio>10)return {sales:0,revenue:0,reachHype};
 const priceM=ratio<=1?Math.min(1.2,1+(1-ratio)*.5):Math.pow(.5,ratio-1);
 const sat=count>6?Math.max(.3,1-(count-6)*.1):1;
 const sales=Math.max(0,Math.floor(Math.floor(total*priceM*sat)*(I.rng(s)*.4+.8)));
 return {sales,revenue:Math.round(sales*product.price*100)/100,reachHype,saturation:sat<1?Math.round((1-sat)*100):0};
}
export const brandValuation=s=>Math.floor((s.lifestyle.brand?.weeklyRevenue||0)*156);
// EP1 paid gross revenue, then 40% of it again scaled by an ownership share that started at 0; Classic pays gross once.
function brandWeek(s,result){
 const b=s.lifestyle.brand;if(!b)return;
 let total=0;const count=b.products.length;
 for(const p of b.products){
  const r=brandSales(s,p,count);
  p.weeklySales=[...(p.weeklySales||[]),r.sales].slice(-26);p.totalSales=(p.totalSales||0)+r.sales;p.totalRevenue=(p.totalRevenue||0)+r.revenue;
  if(r.revenue>0)p.valuation=Math.floor(r.revenue*156);
  p.hype=(p.hype||0)+r.reachHype/10000;
  p.activePromotions=p.activePromotions.filter(a=>new Date(a.endDate)>date(s));
  total+=r.revenue;
 }
 total=Math.round(total);
 b.weeklyRevenue=total;b.totalRevenue=(b.totalRevenue||0)+total;
 if(total>0){s.player.money+=total;result.brand=total;}
}

// app/package/imdb.tsx: the year's titles that are showing this month, plus your documentaries.
export function imdbMovies(s){
 const d=date(s),m=d.getUTCMonth()+1,day=d.getUTCDate();
 const inWindow=({availableFrom:f,availableTo:t})=>f.month<=t.month?(m>f.month||(m===f.month&&day>=f.day))&&(m<t.month||(m===t.month&&day<=t.day)):m>=f.month||m<=t.month;
 const docs=s.lifestyle.documentaries.filter(x=>new Date(x.releaseDate)<=d).map(x=>({id:x.id,title:x.title,releaseYear:new Date(x.releaseDate).getUTCFullYear(),genre:'Documentary',rating:x.rating,description:x.description,poster:'🎬',isPlayerDocumentary:true}));
 return [...docs,...IMDB_MOVIES.filter(inWindow)];
}

// ---- tour sponsors (app/utils/sponsorMatching.tsx, app/tourActions/[id].tsx) ----
export const BRAND_TRAITS={sassy:['Party Animal','Pop Royalty','Glamorous Diva','Edgy Rockstar','Trendsetter'],forceful:['Industry Mogul','Trendsetter','Cultural Disruptor','Rebel'],humble:['Fan Favorite','Rising Star','Industry Sweetheart'],proud:['Icon','Superstar','Living Legend','Cultural Pioneer'],emotional:['Inspirational Overcomer','Melancholy Muse','Poet'],mysterious:['Enigma','Visionary','Avant-Garde Artist','Elusive Icon'],playful:['Quirky Innovator','Genius','Party Animal'],thoughtful:['Activist','Poet','Philosophical Artist','Genius'],experimental:['Innovator','Visionary','Maverick'],nostalgic:['Retro','Old-School','Vintage','Classical'],confident:['Powerhouse Performer','Showstopper'],inspirational:['Empowering Voice','Uplifting Icon','Activist','Motivational Leader','Cultural Hero']};
export const SPONSOR_TIERS=['title','presenting','supporting','gear'];
const mostCommonBrand=brands=>{if(!brands.length)return '';const c={};for(const b of brands)c[b]=(c[b]||0)+1;return Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0];};
const playerTraits=brands=>Object.entries(BRAND_TRAITS).filter(([,list])=>list.some(b=>brands.includes(b))).map(([t])=>t);
export const reachMultiplier=r=>r<100000?.01:r<500000?.05:r<1000000?.15:r<5000000?.4:r<10000000?.7:r<25000000?1:r<50000000?1.4:r<100000000?1.8:2.2;
export function sponsorsForTier(s,tourId,tier){
 const tour=findPackage(s,tourId),brands=s.player.brand,traits=playerTraits(brands),top=mostCommonBrand(brands),reach=audience(s),taken=(tour?.sponsors||[]).map(x=>x.name);
 return (SPONSOR_DATABASE[tier]||[]).filter(x=>!taken.includes(x.name)).map(x=>{
  const preferred=x.preferredBrands.includes(top),matches=x.brandCompatibility.filter(t=>traits.includes(t)).length;
  const reasons=[];if(reach<x.minReach)reasons.push(`Needs an audience of ${x.minReach.toLocaleString('en-US')}`);if(!matches&&!preferred)reasons.push('Your brand is not a fit');
  return {name:x.name,tier,minReach:x.minReach,preferredBrands:x.preferredBrands,brandCompatibility:x.brandCompatibility,finalAmount:Math.floor(x.baseAmount[1]*reachMultiplier(reach)*(preferred?1.2:1)),compatibilityScore:(preferred?2:0)+matches,isAvailable:!reasons.length,unavailableReason:reasons.join('. ')};
 }).sort((a,b)=>Number(b.isAvailable)-Number(a.isAvailable)||b.compatibilityScore-a.compatibilityScore);
}
export function requestSponsor(s,tourId,tier,name){
 I.active(s);const tour=I.unreleased(s,tourId);if(tour.type!=='Promotional Tours')I.fail('Not a tour.');
 tour.sponsors=tour.sponsors||[];if(tour.sponsors.some(x=>x.type===tier))I.fail(`You already have a ${tier} sponsor.`);
 const x=sponsorsForTier(s,tourId,tier).find(o=>o.name===name)||I.fail('Unknown sponsor.');
 if(!x.isAvailable)I.fail(`${x.name} is not available: ${x.unavailableReason}.`);
 const confirmed=I.rng(s)<Math.min(.9,.4+x.compatibilityScore*.1);
 const sp={id:`sp${s.nextId++}`,name:x.name,type:tier,amount:x.finalAmount,compatibilityScore:x.compatibilityScore,isConfirmed:confirmed,pendingUntil:confirmed?null:addDays(s.date,between(s,7,14))};
 tour.sponsors.push(sp);return sp;
}
// Pending sponsors answer after 1-2 weeks. EP1 paid a confirmed pending sponsor right away and again at launch; Classic pays once, at launch.
function sponsorsWeek(s){
 for(const tour of s.packages.unreleased){
  if(tour.type!=='Promotional Tours'||!tour.sponsors)continue;
  tour.sponsors=tour.sponsors.filter(sp=>{
   if(sp.isConfirmed||new Date(sp.pendingUntil)>date(s))return true;
   if(I.rng(s)<Math.min(.85,.3+sp.compatibilityScore*.1)){sp.isConfirmed=true;sp.pendingUntil=null;mail(s,sp.name,`${sp.name} is in`,`${sp.name} confirmed a ${I.money(sp.amount)} ${sp.type} sponsorship for ${tour.name}. It pays when the tour launches.`);return true;}
   mail(s,sp.name,`${sp.name} passed`,`${sp.name} decided not to sponsor ${tour.name}.`);return false;
  });
 }
}

// ---- tour documentaries (app/tourActions/[id].tsx, app/utils/documentaryConsequences.tsx, packageManager.tsx) ----
export const DOCUMENTARY_ENERGY=25;
export const DOCUMENTARY_STEPS=[['storyAngle','targetAudience'],['director','budget'],['filmingStyle','distributionPlatform'],['marketingApproach']];
export const DOCUMENTARY_LABELS={storyAngle:'Story angle',targetAudience:'Target audience',director:'Director',budget:'Budget',filmingStyle:'Filming style',distributionPlatform:'Distribution',marketingApproach:'Marketing'};
const DOC_COSTS={budget:{'Low-budget fan focus':50000,'Mid-range professional':150000,'High-budget cinematic':400000,'Premium streaming quality':800000},director:{'Established documentary filmmaker':100000,'Music video director':75000,'Independent filmmaker':30000,'Close friend/collaborator':10000},marketingApproach:{'Fan community focus':20000,'Industry awards campaign':150000,'Mainstream media push':200000,'Cross-promotion with tour':50000},filmingStyle:{'Raw handheld footage':10000,'Cinematic professional shots':80000,'Mix of intimate and polished':50000,'Artistic experimental approach':120000}};
// EP1 wrote the rewards as fans, hype and relationships; Classic says what each does now.
const why=d=>(String(d||'').match(/\(([^)]*)\)/)||[])[1];
function consequenceText(c){
 const r=why(c.description),tail=r?` (${r})`:'';
 if(c.type==='fans')return `Lifts your Momentum and Renown${tail}`;
 if(c.type==='songHype')return `Setlist songs get a better chance to catch on${tail}`;
 if(c.type==='relationships')return `+${c.value} industry connection${c.value===1?'':'s'}${tail}`;
 return c.description;
}
export const documentaryChoices=s=>{const all=getDocumentaryChoices(audience(s));for(const list of Object.values(all))for(const o of list)o.consequences=o.consequences.map(c=>({...c,description:consequenceText(c)}));return all;};
export const documentaryCost=choices=>Object.entries(DOC_COSTS).reduce((t,[k,table])=>t+(table[choices?.[k]]||0),0);
export function createDocumentary(s,tourId,choices){
 I.active(s);const tour=I.getPackage(s,tourId);if(tour.type!=='Promotional Tours')I.fail('Not a tour.');
 if(tour.documentaryGenerated)I.fail('This tour already has a documentary.');
 const options=documentaryChoices(s);
 for(const k of Object.keys(DOCUMENTARY_LABELS))if(!options[k].some(o=>o.option===choices?.[k]))I.fail(`Pick a ${DOCUMENTARY_LABELS[k].toLowerCase()}.`);
 I.spendEnergy(s,DOCUMENTARY_ENERGY,'start a documentary');
 const cost=documentaryCost(choices),release=new Date(s.date);release.setUTCMonth(release.getUTCMonth()+between(s,3,5));
 const doc={id:`doc${s.nextId++}`,title:`${tour.name}: Behind the Scenes`,tourId:tour.id,productionCost:cost,estimatedRevenue:Math.floor(cost*1.8),releaseDate:release.toISOString(),choices:{...choices},status:'in-production',rating:Math.round((6+I.rng(s)*3)*10)/10,description:`An intimate look behind the scenes of the ${tour.name}, showcasing the dedication, passion, and hard work that goes into creating an unforgettable live music experience.`};
 s.lifestyle.documentaries.push(doc);
 Object.assign(tour,{documentaryGenerated:true,documentaryChoices:{...choices},documentaryProductionCost:cost,documentaryId:doc.id});
 mail(s,'Documentary Distribution Team',`${doc.title} is in production`,`Production costs ${I.money(cost)}, charged when the tour launches. Estimated revenue is ${I.money(doc.estimatedRevenue)}. Release is planned for ${release.toDateString()}.`);
 return doc;
}
// tourActions launch: pay sponsors, charge the documentary, +100 hype.
export function launchExtras(s,tour){
 const confirmed=(tour.sponsors||[]).filter(x=>x.isConfirmed),paid=confirmed.reduce((t,x)=>t+x.amount,0);
 s.player.money+=paid;tour.sponsorIncome=paid;
 // Pending sponsors are dropped when the tour launches.
 tour.sponsors=confirmed;
 let docCost=0;if(tour.documentaryGenerated&&tour.documentaryProductionCost){docCost=tour.documentaryProductionCost;s.player.money-=docCost;}
 tour.hype=(tour.hype||0)+100;
 return {sponsors:confirmed.length,paid,docCost};
}
// EP1 left the relationship reward as a TODO; Classic applies it to random NPCs.
function finishDocumentary(s,tour){
 tour.documentaryReleased=true;
 const options=documentaryChoices(s);let fans=0,money=0,hype=0,rel=0;const brands=[];
 for(const [k,v] of Object.entries(tour.documentaryChoices||{})){
  const c=(options[k]||[]).find(o=>o.option===v);if(!c)continue;
  for(const q of c.consequences){if(q.type==='fans')fans+=q.value;else if(q.type==='money')money+=q.value;else if(q.type==='songHype')hype+=q.value;else if(q.type==='relationships')rel+=q.value;else if(q.type==='brand')brands.push(q.value);}
 }
 boostAudience(s,fans,'Your tour documentary');s.player.money+=money;
 if(hype)for(const id of tour.setList||[]){const p=findPackage(s,id);if(p)p.hype=(p.hype||0)+hype;}
 for(const b of brands)if(!s.player.brand.includes(b)){s.player.brand.push(b);if(s.player.brand.length>10)s.player.brand.shift();}
 const picked=I.shuffle(s,[...s.npcs]).slice(0,rel);for(const n of picked)n.relationship=[...(n.relationship||[]),{text:'Loved your documentary',change:'positive'}];
 const doc=s.lifestyle.documentaries.find(d=>d.id===tour.documentaryId);if(doc){doc.status='released';doc.impact={fans,money,hype,relationships:picked.length,brands};}
 const lines=[fans&&'Your Momentum and Renown went up',money&&`+${I.money(money)} revenue`,hype&&'Setlist songs have a better chance to catch on',brands.length&&`New brands: ${brands.join(', ')}`,picked.length&&`+${picked.length} industry connections`].filter(Boolean);
 mail(s,'Documentary Distribution Team',`"${tour.name}: Behind the Scenes" documentary released!`,`Documentary impact:\n${lines.map(l=>'• '+l).join('\n')}`);
 // Three live tracks from the setlist, ready to release as videos.
 const venue=tour.venues[0]?.name||'Tour';
 for(const id of (tour.setList||[]).slice(0,3)){
  const o=findPackage(s,id);if(!o)continue;
  s.packages.unreleased.push({...structuredClone(o),id:`p${s.nextId++}`,name:`${o.name} (Live at ${venue})`,type:'Video Shoots',isReleased:false,releaseDate:null,releaseWeek:undefined,salesMultiplier:o.salesMultiplier*.7,priceMultiplier:o.priceMultiplier*1.2,totalFutureSales:Math.floor((o.totalFutureSales||0)*.6),weeksOut:0,weeklySales:[],totalSales:0,hype:0,currentPosition:500,lastPosition:null,peakPosition:500,weeksAtPeak:0,weeksOnChart:0,movement:'new'});
 }
 return {fans,money,hype,brands};
}

// ---- award show outfits (app/package/AnnualAwardShow.tsx, store/designerSlice.tsx) ----
export const DESIGNERS=[
 {id:'giorgio-armani',name:'Giorgio Armani',prestige:6,specialty:'Timeless Elegance',country:'Italy',signature:'Minimalist sophistication with impeccable tailoring',minReach:40000000,basePrice:500000,isUnlocked:false},
 {id:'donatella-versace',name:'Donatella Versace',prestige:6,specialty:'Bold Glamour',country:'Italy',signature:'Dramatic silhouettes with gold Medusa detailing',minReach:35000000,basePrice:450000,isUnlocked:false},
 {id:'maria-grazia-chiuri',name:'Maria Grazia Chiuri (Dior)',prestige:6,specialty:'Haute Couture',country:'France',signature:'Feminist empowerment through feminine luxury',minReach:30000000,basePrice:400000,isUnlocked:false},
 {id:'valentino',name:'Valentino',prestige:5,specialty:'Red Carpet Royalty',country:'Italy',signature:'Romantic drama with signature Valentino Red',minReach:15000000,basePrice:250000,isUnlocked:false},
 {id:'tom-ford',name:'Tom Ford',prestige:5,specialty:'Modern Masculinity',country:'USA',signature:'Sharp, sensual tailoring with dark luxury',minReach:12000000,basePrice:220000,isUnlocked:false},
 {id:'alexander-mcqueen',name:'Alexander McQueen',prestige:5,specialty:'Avant-Garde Drama',country:'UK',signature:'Theatrical storytelling through fashion',minReach:10000000,basePrice:280000,isUnlocked:false},
 {id:'bottega-veneta',name:'Bottega Veneta',prestige:5,specialty:'Quiet Luxury',country:'Italy',signature:'Understated opulence with signature intrecciato weave',minReach:8000000,basePrice:200000,isUnlocked:false},
 {id:'zac-posen',name:'Zac Posen',prestige:4,specialty:'Sculptural Gowns',country:'USA',signature:'3D-printed couture with architectural elements',minReach:5000000,basePrice:120000,isUnlocked:true},
 {id:'brandon-maxwell',name:'Brandon Maxwell',prestige:4,specialty:'American Glamour',country:'USA',signature:'Clean lines with unexpected details',minReach:4000000,basePrice:100000,isUnlocked:true},
 {id:'christopher-john-rogers',name:'Christopher John Rogers',prestige:4,specialty:'Color & Volume',country:'USA',signature:'Bold colors with dramatic proportions',minReach:3000000,basePrice:110000,isUnlocked:true},
 {id:'prabal-gurung',name:'Prabal Gurung',prestige:4,specialty:'Modern Femininity',country:'Nepal/USA',signature:'Cultural fusion with contemporary edge',minReach:2500000,basePrice:95000,isUnlocked:true},
 {id:'michael-kors',name:'Michael Kors',prestige:3,specialty:'American Sportswear',country:'USA',signature:'Jet-set lifestyle with effortless sophistication',minReach:1000000,basePrice:60000,isUnlocked:true},
 {id:'tory-burch',name:'Tory Burch',prestige:3,specialty:'Preppy Chic',country:'USA',signature:'Bohemian luxury with global influences',minReach:800000,basePrice:55000,isUnlocked:true},
 {id:'jason-wu',name:'Jason Wu',prestige:3,specialty:'Political Elegance',country:'Taiwan/USA',signature:'Diplomatic sophistication with modern femininity',minReach:1500000,basePrice:70000,isUnlocked:true},
 {id:'thom-browne',name:'Thom Browne',prestige:3,specialty:'Subversive Suiting',country:'USA',signature:'Shrunken proportions with academic rebellion',minReach:2000000,basePrice:80000,isUnlocked:true},
 {id:'elena-velez',name:'Elena Velez',prestige:2,specialty:'Industrial Romance',country:'USA',signature:'Deconstructed garments with metal hardware',minReach:500000,basePrice:35000,isUnlocked:true},
 {id:'peter-do',name:'Peter Do',prestige:2,specialty:'Minimalist Innovation',country:'Vietnam/USA',signature:'Architectural minimalism with surprising details',minReach:750000,basePrice:40000,isUnlocked:true},
 {id:'christopher-esber',name:'Christopher Esber',prestige:2,specialty:'Cut-Out Mastery',country:'Australia',signature:'Strategic negative space with sculptural form',minReach:400000,basePrice:30000,isUnlocked:true}
];
export const OUTFIT_TIERS=[{min:20000,max:60000,stars:1,tier:'Emerging'},{min:60000,max:300000,stars:2,tier:'Professional'},{min:300000,max:1000000,stars:3,tier:'Luxury'},{min:1000000,max:2000000,stars:4,tier:'Ultra-Luxury'}];
const COMPETITORS={valentino:['versace','armani'],versace:['valentino','dolce-gabbana'],'tom-ford':['giorgio-armani','bottega-veneta'],'michael-kors':['tory-burch','calvin-klein']};
export const designerScore=(s,id)=>s.designers.relationships[id]?.score||0;
function relateDesigner(s,id,change,text){
 const r=s.designers.relationships[id];if(!r)return;
 r.score=Math.max(-100,Math.min(100,r.score+change));r.history.push({text,change,date:s.date});if(r.score<=-75)r.blacklisted=true;
}
// Fashion weeks and stylists had no screens in EP1, so only the designers unlocked from the start can dress you.
export function availableDesigners(s){
 const recent=s.designers.outfits.filter(o=>new Date(o.date)>new Date(date(s).getTime()-91*DAY));
 return DESIGNERS.filter(d=>d.isUnlocked&&audience(s)>=d.minReach&&!s.designers.relationships[d.id]?.blacklisted).filter(d=>{
  const wore=recent.some(o=>(COMPETITORS[d.id]||[]).includes(o.designerId)),r=s.designers.relationships[d.id];
  return !(wore&&r&&r.score<50);
 });
}
const outfitEvent=(s,eventId)=>{const ev=s.council.events.find(e=>e.id===eventId)||I.fail('That event is over.');if(ev.eventType!=='award')I.fail('Designers dress you for award shows.');if(ev.isCompleted)I.fail('You already attended.');return ev;};
export function outfitOffers(s,eventId,tier=1){
 const ev=outfitEvent(s,eventId),t=OUTFIT_TIERS[tier-1]||I.fail('Pick a quality tier.');
 if(ev.outfitOffers?.tier===tier)return ev.outfitOffers.offers;
 const picks=I.shuffle(s,[...availableDesigners(s)]).sort((a,b)=>designerScore(s,b.id)-designerScore(s,a.id)).slice(0,3+Math.floor(I.rng(s)*3));
 const offers=picks.map(d=>{
  if(!s.designers.relationships[d.id])s.designers.relationships[d.id]={score:0,history:[],outfitsWorn:0,blacklisted:false};
  const rel=designerScore(s,d.id),final=Math.floor((t.min+I.rng(s)*(t.max-t.min))*Math.max(.3,1-rel/200)),roll=I.rng(s);
  const base={designer:d.name,designerId:d.id,specialty:d.specialty,signature:d.signature,tier:t.tier};
  if(d.exclusiveCollab&&rel>75&&roll<.15)return {...base,price:final*2,quality:t.stars,type:'exclusive',impact:'Fashion History Made'};
  if(rel>50&&roll<.3)return {...base,price:final,quality:t.stars,type:'custom',impact:'Cultural Influence'};
  if(roll<.5)return {...base,price:-Math.floor(final*(.4+I.rng(s)*.6)),quality:Math.max(1,t.stars-1),type:'partnership',impact:'Industry Recognition'};
  if(rel>60&&I.rng(s)>.6)return {...base,price:Math.floor(final*.3),quality:t.stars,type:'friendship',impact:'Inner Circle Access'};
  return {...base,price:Math.floor(final*.7),quality:Math.max(1,t.stars-1),type:'ready-to-wear',impact:'Fashion Forward'};
 });
 ev.outfitOffers={tier,offers};return offers;
}
const buzz=(s,mentions)=>{const n=Math.floor(Math.min(1e7,audience(s)/10)*mentions/1e7);s.x.followers+=n;return n;};
// EP1 added the offer price to your money, so buying an outfit paid you; Classic charges purchases and pays partnerships.
export function wearOutfit(s,eventId,designerId){
 I.active(s);const ev=outfitEvent(s,eventId);if(ev.outfit)I.fail('You already picked an outfit.');
 const o=(ev.outfitOffers?.offers||[]).find(x=>x.designerId===designerId)||I.fail('Pick an offer.');
 if(o.price>0)I.spendMoney(s,o.price);else s.player.money-=o.price;
 const r=s.designers.relationships[o.designerId];if(r)r.outfitsWorn++;
 relateDesigner(s,o.designerId,5,`Wore their design to ${ev.title}`);
 relateDesigner(s,o.designerId,5,`Wore ${o.type} to ${ev.title}`);
 const competitors=COMPETITORS[o.designerId]||[];
 for(const id of competitors){
  if(!s.designers.relationships[id])continue;
  relateDesigner(s,id,-15,`You wore ${o.designer} instead`);
  const country=DESIGNERS.find(d=>d.id===id)?.country;
  for(const d of DESIGNERS)if(d.id!==id&&d.country===country&&s.designers.relationships[d.id])relateDesigner(s,d.id,-10,`You wore ${o.designer} instead of ${d.name}`);
 }
 s.designers.outfits.push({designerId:o.designerId,designer:o.designer,event:ev.title,type:o.type,price:o.price,date:s.date});
 const followers=buzz(s,500);
 if(o.type==='partnership')for(const t of [`Grateful to be working with ${o.designer} for tonight's ${ev.title}! ✨`,`Behind the scenes with the amazing ${o.designer} team! This collaboration means everything 🙏`,`When ${o.designer} calls, you answer! Honored to represent the brand tonight 👑`])s.social.tweets.unshift({id:`tw${s.nextId++}`,author:s.player.name,handle:`@${s.player.name.toLowerCase().replace(/\s+/g,'')}`,content:t,isPlayer:true,week:s.week,date:s.date,likes:0,retweets:0,replies:0});
 ev.outfit={designer:o.designer,type:o.type,price:o.price};
 return {offer:o,followers};
}
export function customOutfitPrice(tier){const t=OUTFIT_TIERS[tier-1]||I.fail('Pick a quality tier.');return Math.floor((t.min+t.max)/2);}
export function wearCustomOutfit(s,eventId,tier){
 I.active(s);const ev=outfitEvent(s,eventId);if(ev.outfit)I.fail('You already picked an outfit.');
 const price=customOutfitPrice(tier);I.spendMoney(s,price);
 s.designers.outfits.push({designerId:'custom-outfit',designer:'Custom Design',event:ev.title,type:'custom-creation',price,date:s.date});
 const followers=buzz(s,tier*500);
 const lines=[`${s.player.name} designed their own look for the ${ev.title} and it's absolutely stunning! 🔥✨`,`The way ${s.player.name} created their own red carpet moment... ICONIC personal style! 👑`,`${s.player.name} proves that custom design is the future of fashion! This look is everything! 💫`];
 ['Fashion Weekly','Style Guru','Red Carpet Watch'].forEach((a,i)=>tweet(s,a,lines[i],{verified:true,fans:2000000}));
 ev.outfit={designer:'Custom Design',type:'custom-creation',price};
 return {price,followers};
}

// ---- Brands: your own labels, made the way they are in the campaign (Brands.tsx, brands.js) ----
// Create a label, design a collection with the campaign's product designer, pick how many to make,
// and it goes on sale when production finishes. The design sets the shelf price and what each piece costs to make.
export {BRAND_TYPES};
export const MAX_LIVE_COLLECTIONS=3,COLLECTION_SALE_WEEKS=4;
export const LABEL_BATCHES={small:{name:'Small',units:300,weeks:1,discount:1},medium:{name:'Medium',units:1000,weeks:2,discount:.9},large:{name:'Large',units:3000,weeks:2,discount:.8}};
const LABEL_BASE_PRICE={Clothing:60,Makeup:32,Skincare:40,Fragrance:95,Other:50};
const live=c=>c.status==='preparing'||c.status==='selling';
export const liveCollections=s=>(s.lifestyle.labels||[]).reduce((n,b)=>n+b.collections.filter(live).length,0);
export function labelPricing(type,design){
 const d=brandDesignPricing(type,design),base=LABEL_BASE_PRICE[type]||LABEL_BASE_PRICE.Other;
 const unitPrice=Math.max(5,Math.round(base*(.55+.45*d.costMultiplier)));
 return {unitPrice,unitCost:Math.round(unitPrice*.25*100)/100,appeal:d.demand};
}
const getLabel=(s,id)=>(s.lifestyle.labels||[]).find(b=>b.id===id)||I.fail('Those wares are gone.');
export function createLabel(s,name,type){
 I.active(s);ensureLifestyle(s);const n=String(name||'').trim().slice(0,60);
 if(!n)I.fail('Name your wares.');if(!BRAND_TYPES.includes(type))I.fail('Pick what your wares are.');
 if(s.lifestyle.labels.some(b=>b.name.toLowerCase()===n.toLowerCase()))I.fail('You already sell wares under that name.');
 const label={id:`lb${s.nextId++}`,name:n,type,collections:[],totalRevenue:0};
 s.lifestyle.labels.push(label);return label;
}
// Weekly buyers grow with your reach; a pricier design and a crowded shop floor both mean fewer buyers.
const weeklyBuyers=(s,appeal,rating,competition)=>Math.max(1,Math.round((40+audience(s)*.004)*appeal*(rating/7)/Math.sqrt(Math.max(1,competition))));
export function collectionForecast(s,labelId,draft={}){
 ensureLifestyle(s);
 const label=(s.lifestyle.labels||[]).find(b=>b.id===labelId),batch=LABEL_BATCHES[draft.batch],price=labelPricing(label?.type,draft.design);
 const cost=Math.round((batch?.units||0)*price.unitCost*(batch?.discount||1));
 const units=Math.min(batch?.units||0,weeklyBuyers(s,price.appeal,7,liveCollections(s)+1)*COLLECTION_SALE_WEEKS),revenue=units*price.unitPrice;
 const error=!label?'Choose your wares.':liveCollections(s)>=MAX_LIVE_COLLECTIONS?`You already have ${MAX_LIVE_COLLECTIONS} collections on the market stalls. Wait for one to sell through.`:!String(draft.name||'').trim()?'Name your collection.':!batch?'Choose how many to make.':s.player.money<cost?`You need ${I.money(cost)} to make this collection.`:null;
 return {error,cost,unitPrice:price.unitPrice,unitCost:price.unitCost,productionCost:Math.round(price.unitCost*(batch?.units||LABEL_BATCHES.small.units)*(batch?.discount||1)),weeks:batch?.weeks||1,units,revenue,profit:revenue-cost};
}
export function launchCollection(s,labelId,draft){
 I.active(s);const f=collectionForecast(s,labelId,draft);if(f.error)I.fail(f.error);
 const label=getLabel(s,labelId),batch=LABEL_BATCHES[draft.batch],price=labelPricing(label.type,draft.design);
 I.spendMoney(s,f.cost);
 const c={id:`lc${s.nextId++}`,name:String(draft.name).trim().slice(0,60),batch:draft.batch,design:draft.design?JSON.parse(JSON.stringify(draft.design)):null,unitPrice:price.unitPrice,appeal:price.appeal,status:'preparing',readyWeek:s.week+batch.weeks,cost:f.cost,stock:batch.units,sold:0,revenue:0,rating:0,sales:[]};
 label.collections.push(c);return c;
}
export function cancelCollection(s,labelId,id){
 const c=getLabel(s,labelId).collections.find(x=>x.id===id&&x.status==='preparing')||I.fail('You can only call off a collection the craftsmen are still making.');
 c.status='cancelled';return c;
}
function labelWeek(s,result){
 const labels=s.lifestyle.labels||[];let total=0;
 for(const b of labels)for(const c of b.collections){
  if(c.status==='preparing'&&s.week>=c.readyWeek){c.status='selling';c.launchedWeek=s.week;c.rating=Math.round((6.4+I.rng(s)*1.8+(c.design?.monogram?.2:0))*10)/10;I.note(s,`${b.name}: “${c.name}” is on the market stalls. The town criers give it ${c.rating}/10.`);}
 }
 const competition=labels.reduce((n,b)=>n+b.collections.filter(c=>c.status==='selling').length,0);
 for(const b of labels)for(const c of b.collections){
  if(c.status!=='selling')continue;
  const units=Math.min(c.stock-c.sold,Math.round(weeklyBuyers(s,c.appeal,c.rating,competition)*(.85+I.rng(s)*.3))),revenue=units*c.unitPrice;
  c.sold+=units;c.revenue+=revenue;c.sales.push({week:s.week,units,revenue});b.totalRevenue=(b.totalRevenue||0)+revenue;total+=revenue;
  if(c.sold>=c.stock||s.week>=c.launchedWeek+COLLECTION_SALE_WEEKS-1){c.status=c.sold>=c.stock?'sold out':'closed';I.note(s,`${b.name}: “${c.name}” ${c.status==='sold out'?'sold out':'is off the stalls'}. ${c.sold.toLocaleString('en-US')} sold.`);}
 }
 if(total>0){s.player.money+=total;result.brand=(result.brand||0)+total;}
}

// ---- weekly hook ----
export function lifestyleWeek(s,result){
 ensureLifestyle(s);
 const fees=weeklyUpkeep(s);if(fees){s.player.money-=fees;result.maintenance=fees;}
 brandWeek(s,result);
 labelWeek(s,result);
 sponsorsWeek(s);
 for(const tour of s.packages.released)if(tour.type==='Promotional Tours'&&tour.isFinished&&tour.documentaryGenerated&&!tour.documentaryReleased)finishDocumentary(s,tour);
 return result;
}
