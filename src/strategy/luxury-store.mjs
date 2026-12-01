export const LUXURY_FINISHES=[
 {id:'turquoise',name:'Turquoise',hex:'#10c9d8'},
 {id:'ruby',name:'Ruby red',hex:'#bd233d'},
 {id:'sapphire',name:'Sapphire blue',hex:'#275ac4'},
 {id:'rose',name:'Rose pink',hex:'#eb83b5'},
 {id:'gold',name:'Champagne gold',hex:'#c3a16a'},
 {id:'pearl',name:'Pearl white',hex:'#f4f3ef'},
 {id:'graphite',name:'Graphite',hex:'#303642'},
];
export function luxuryFinish(game,id){const f=game.luxuryAssets?.find(x=>x.id===id)?.finish;return LUXURY_FINISHES.some(x=>x.id===f)?f:'turquoise';}
function validateFinish(finish){if(!LUXURY_FINISHES.some(x=>x.id===finish))throw Error('Choose an available finish.');}

// All prices use campaign units: 1 = $1K. Ownership has no hidden stat bonuses.
export const LUXURY_ITEMS=[
 {id:'city-hatch',name:'City Runabout',category:'Cars',price:12,description:'Your own keys, your own plans. A compact first car.'},
 {id:'executive-sedan',name:'Regent Sedan',category:'Cars',price:55,description:'A little more room, and a much better entrance.'},
 {id:'luxury-suv',name:'Bastion V8',category:'Cars',price:240,description:'A bold luxury SUV with a custom body kit.'},
 {id:'sports-car',name:'Velora GT',category:'Cars',price:320,description:'A low, sculpted sports coupe built to turn heads.'},
 {id:'roadster',name:'Solstice Roadster',category:'Cars',price:90,description:'A compact two-seater with the roof down and nowhere to rush.'},
 {id:'coupe-suv',name:'Vanta Sport',category:'Cars',price:135,description:'A sloping coupe roof with the height and presence of an SUV.'},
 {id:'three-row-suv',name:'Monarch XL',category:'Cars',price:190,description:'Three rows of luxury, with room for your closest people.'},
 {id:'grand-tourer',name:'Aurelia GT',category:'Cars',price:275,description:'A long-hood grand tourer for a stylish weekend escape.'},
 {id:'chauffeur-saloon',name:'Crown Sovereign',category:'Cars',price:480,description:'An imposing luxury saloon with a back seat worth arriving in.'},
 {id:'hypercar',name:'Vortex One',category:'Cars',price:2200,description:'A low, sculpted flagship with a towering wing and unmistakable presence.'},
 {id:'speedboat',name:'Weekend Runner',category:'Boats',price:25,description:'A small motorboat for a day out with your closest friends.'},
 {id:'cabin-cruiser',name:'Marina Cruiser',category:'Boats',price:180,description:'Your own cabin and a deck for staying out past sunset.'},
 {id:'superyacht',name:'Sovereign Yacht',category:'Boats',price:2400,description:'Three decks and enough room to bring the celebration aboard.'},
 {id:'helicopter',name:'Halo Helicopter',category:'Aircraft',price:950,description:'A private helicopter with a view above the traffic.'},
 {id:'private-jet',name:'Encore Jet',category:'Aircraft',price:4200,description:'Your first private jet, with a cabin just for your guests.'},
 {id:'flagship-jet',name:'Imperial Jet',category:'Aircraft',price:18000,description:'A flagship long-range jet for the life you once imagined.'},
 {id:'starter-home',name:'Palm Cottage',category:'Homes',price:160,description:'A welcoming coastal home with a porch of your own.'},
 {id:'townhouse',name:'Sunset Townhouse',category:'Homes',price:850,description:'Three floors, private balconies and a rooftop retreat.'},
 {id:'waterfront-villa',name:'Azure Estate',category:'Homes',price:6800,description:'A waterfront villa with sweeping terraces and a private pool.'},
].sort((a,b)=>a.price-b.price);
export function luxuryItems(category='All'){return LUXURY_ITEMS.filter(x=>category==='All'||x.category===category);}
export function ownsLuxury(game,id){return !!game.luxuryAssets?.some(x=>x.id===id);}
export function purchaseLuxury(game,id,finish='turquoise'){
 validateFinish(finish);
 const item=LUXURY_ITEMS.find(x=>x.id===id);if(!item)throw Error('This item is unavailable.');

 if(!Number.isFinite(game.funds)||game.funds<item.price)throw Error('You need more cash for this purchase.');
 const used=new Set((game.luxuryAssets||[]).map(x=>x.instanceId));let serial=(game.luxuryAssets||[]).length+1;while(used.has(`luxury-${serial}`))serial++;
 game.funds-=item.price;(game.luxuryAssets??=[]).push({id,instanceId:`luxury-${serial}`,price:item.price,day:game.day,finish});
 return item;
}
export function luxuryPrice(price){return price>=1000?`$${(price/1000).toLocaleString('en-US',{maximumFractionDigits:2})}M`:`$${price.toLocaleString('en-US',{maximumFractionDigits:2})}K`;}

export function luxuryCollection(game,category='All'){return (game.luxuryAssets||[]).flatMap((asset,index)=>{const item=LUXURY_ITEMS.find(x=>x.id===asset.id);return item&&(category==='All'||item.category===category)?[{...item,instanceId:asset.instanceId||`legacy-${index}`,finish:LUXURY_FINISHES.some(x=>x.id===asset.finish)?asset.finish:'turquoise',purchased:true}]:[];}).sort((a,b)=>a.price-b.price);}
