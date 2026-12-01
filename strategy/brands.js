import {crewPeople} from './premium.js';
import {audienceSupport} from './audience.js';
import {backingForecast,backingActive,reserveBacking,brandPeople} from './project-backing.js';
export const BRAND_TYPES=['Clothing','Makeup','Skincare','Fragrance','Other'];
export const MAX_ACTIVE_COLLECTIONS=3;
export const activeCollectionCount=brand=>(brand?.collections||[]).filter(c=>['preparing','selling'].includes(c.status)).length;
// The limit is shared by all brands, so opening more brands never adds sales capacity.
export const activeCollectionTotal=brands=>(brands||[]).reduce((n,b)=>n+activeCollectionCount(b),0);
export const BRAND_BATCHES={small:{name:'Small',units:500,cost:20,days:7,people:3},medium:{name:'Medium',units:1500,cost:50,days:10,people:5},large:{name:'Large',units:4000,cost:120,days:14,people:8}};
const LEGACY_PRICES={accessible:{name:'Accessible',revenue:.07,demand:1.25},standard:{name:'Standard',revenue:.1,demand:1},premium:{name:'Premium',revenue:.15,demand:.6}};
// Design choices determine production expense and the resulting shelf price.
const SHAPE_COSTS={Clothing:[1,1.4,.95,1.8,.8,1.2],Makeup:[1.5,1.05,.85,.8,1.3,.9],Skincare:[1,1.2,1.1,1.05,.75,1.65],Fragrance:[1,1.1,1.3,1.35,1.05,1.5],Other:[1,1.1,1.3,1.35,1.05,1.5]};
const index=value=>Number.isInteger(value)&&value>=0&&value<6?value:0;
const money=value=>Math.round(value*100)/100;
export function brandDesignPricing(type,design={}){
 const d=design||{},bottle=type==='Fragrance'||type==='Other',shape=index(bottle?d.bottleShape:d.productShape);
 const parts=[{name:bottle?'Bottle':'Product',multiplier:(SHAPE_COSTS[type]||SHAPE_COSTS.Other)[shape]}];
 if(bottle){parts.push({name:'Cap',multiplier:[.1,.3,.2,.25,.08,.35][index(d.capShape)]});if((d.capColor||'#d4ae65')!=='#18141b')parts.push({name:'Cap finish',multiplier:.05});}
 const compact=type==='Makeup'&&shape===1;
 const label=compact?1:d.labelStyle??(type==='Clothing'||type==='Makeup'?1:0);
 if(label===0)parts.push({name:type==='Clothing'?'Patch':'Label plate',multiplier:.05});
 if(label===2)parts.push({name:type==='Clothing'?'Badge':'Label seal',multiplier:.1});
 if(d.monogram&&!compact)parts.push({name:'Monogram',multiplier:.04});
 if(['#d4ae65','#d58e94'].includes(d.inkColor))parts.push({name:'Metallic print',multiplier:.06});
 const costMultiplier=money(parts.reduce((sum,p)=>sum+p.multiplier,0));
 // Higher-priced designs cost more to make and attract fewer buyers at that price.
 const unitPrice=Math.round((.05+.045*costMultiplier)*1000)/1000;
 const demand=Math.max(.65,Math.min(1.25,1.05/Math.sqrt(costMultiplier)));
 return {costMultiplier,unitPrice,demand,parts};
}
export function createBrand(s,name,type){if(!s.annual||s.status!=='active')throw Error('Start an active industry campaign');if(typeof name!=='string'||!name.trim())throw Error('Name your brand');if(!BRAND_TYPES.includes(type))throw Error('Choose a product line');s.brands??=[];const brand={id:s.nextId++,name:name.trim().slice(0,60),type,collections:[]};s.brands.push(brand);return brand;}
export function collectionForecast(s,brandId,r){
 const brand=(s.brands||[]).find(b=>b.id===brandId),tier=BRAND_BATCHES[r.batch],designPricing=brandDesignPricing(brand?.type,r.design),price={revenue:designPricing.unitPrice,demand:designPricing.demand},c=s.characters.find(c=>c.id===r.coordinator),support=backingForecast(s,r.backing,'brand',brand?.type);
 const productionCost=money((tier?.cost||0)*designPricing.costMultiplier),cost=money(productionCost+support.cost),people=(tier?.people||0)+support.people,days=Math.max(3,(tier?.days||7)-Math.min(2,(c?.skills||[]).filter(x=>['Organization','Technology'].includes(x)).length));
 const committed=(s.actions||[]).reduce((n,a)=>n+a.people,0)+(s.music?.pending||[]).reduce((n,a)=>n+a.people,0)+(s.music?.productions||[]).reduce((n,a)=>n+a.people,0)+(s.performances||[]).filter(t=>['scheduled','active'].includes(t.status)).reduce((n,t)=>n+t.people,0)+brandPeople(s);
 const available=crewPeople(s)-committed;
 const rating=7+((c?.skills||[]).includes('Organization')?.2:0)+(support.backing?.effect==='reviews'?support.backing.bonus:0);
 const dailyDemand=Math.max(1,Math.round((4+audienceSupport(s)*1.8+(s.characters.find(c=>c.id==='ivan')?.profile||0))*(price?.demand||1)*(rating/7)*(support.backing?.effect==='sales'?1+support.backing.bonus:1)));
 const competition=1+(s.brands||[]).flatMap(b=>b.collections).filter(c=>c.status==='selling'||c.status==='preparing').length;
 const units=Math.min(tier?.units||0,Math.max(1,Math.round(dailyDemand/Math.sqrt(competition)))*28),revenue=Math.round(units*(price?.revenue||0)*100)/100;
 const error=!s.annual||s.status!=='active'?'Campaign is not active':!brand?'Choose a brand':activeCollectionTotal(s.brands)>=MAX_ACTIVE_COLLECTIONS?'You already have 3 active collections across your brands. Wait for one to finish selling.':!r.name?.trim()?'Name your collection':!tier?'Choose batch size':!c||c.side!=='movement'||c.status!=='available'?'Choose an available coordinator':support.error|| (s.funds<cost?'Not enough funds':available<people?'Not enough available crew':null);
 return {error,cost,productionCost,unitPrice:price.revenue,designPricing,people,days,rating,units,revenue,profit:Math.round((revenue-cost)*100)/100,backing:support.backing};
}
export function launchCollection(s,brandId,r){const f=collectionForecast(s,brandId,r);if(f.error)throw Error(f.error);const c=s.characters.find(c=>c.id===r.coordinator),tier=BRAND_BATCHES[r.batch],collection={id:s.nextId++,name:r.name.trim().slice(0,60),batch:r.batch,unitPrice:f.unitPrice,priceDemand:f.designPricing.demand,design:r.design?structuredClone(r.design):null,coordinator:r.coordinator,backing:f.backing,status:'preparing',end:s.day+f.days,people:f.people,cost:f.cost,stock:tier.units,sold:0,revenue:0,rating:0,lastDay:s.day};reserveBacking(s,collection.backing,collection.end);s.brands.find(b=>b.id===brandId).collections.push(collection);s.funds-=f.cost;c.status='busy';c.until=collection.end;return collection;}
function note(s,title,detail){s.log.push({id:s.nextId++,day:s.day,type:'brand',title,detail});}
export function tickBrands(s){for(const b of s.brands||[])for(const r of b.collections){
 if(r.status==='preparing'&&s.day>=r.end){const c=s.characters.find(c=>c.id===r.coordinator),ok=c?.side==='movement'&&c.status==='busy'&&c.until===r.end;if(c?.status==='busy'&&c.until===r.end){c.status='available';c.until=0;}if(!ok){r.status='cancelled';note(s,'Collection cancelled',`“${r.name}” could not launch. Production costs were spent.`);continue;}r.rating=Math.round((7+(c.skills.includes('Organization')?.2:0)+(backingActive(s,r.backing)&&r.backing.effect==='reviews'?r.backing.bonus:0))*10)/10;r.status='selling';r.launchedDay=s.day;r.lastDay=s.day-1;note(s,'Collection launched',`${b.name}: “${r.name}” is on sale. Reviews: ${r.rating}/10.`);}
 if(r.status!=='selling'||r.lastDay>=s.day)continue;
 const derived=brandDesignPricing(b.type,r.design),price=Number.isFinite(r.unitPrice)?{revenue:r.unitPrice,demand:r.priceDemand??derived.demand}:LEGACY_PRICES[r.pricing]||{revenue:derived.unitPrice,demand:derived.demand},boost=backingActive(s,r.backing)&&r.backing.effect==='sales'?1+r.backing.bonus:1;
 const competition=(s.brands||[]).flatMap(x=>x.collections).filter(x=>x.status==='selling').length;
 const daily=Math.max(1,Math.round((4+audienceSupport(s)*1.8+(s.characters.find(c=>c.id==='ivan')?.profile||0))*price.demand*(r.rating/7)*boost/Math.sqrt(competition)));
 const units=Math.min(r.stock-r.sold,daily),revenue=Math.round(units*price.revenue*100)/100;r.sold+=units;r.revenue=Math.round((r.revenue+revenue)*100)/100;s.funds+=revenue;r.sales??=[];r.sales.push({day:s.day,units,revenue});r.lastDay=s.day;
 if(r.sold===r.stock||s.day>=r.launchedDay+27){r.status=r.sold===r.stock?'sold out':'closed';note(s,r.status==='sold out'?'Collection sold out':'Collection finished',`${b.name}: “${r.name}” sold ${r.sold}/${r.stock}. Profit: ${Math.round((r.revenue-r.cost)*100)/100} funds.`);}
}}

export function cancelCollection(s,id){const r=(s.brands||[]).flatMap(b=>b.collections).find(c=>c.id===id&&c.status==='preparing');if(!r)return;const c=s.characters.find(c=>c.id===r.coordinator);if(c?.status==='busy'&&c.until===r.end){c.status='available';c.until=0;}r.status='cancelled';note(s,'Collection cancelled',`“${r.name}” was cancelled. Production costs were spent.`);}
