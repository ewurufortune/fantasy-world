import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultAppearance} from '../src/character.mjs';
import {customizerRows,cycleCustomizer,customizerOptionText} from '../src/customizer-rows.mjs';
const keys=(a,tab)=>customizerRows(a,tab).map(c=>c.name);
test('the outfit is medieval garb: garment (knight armour among them), hose and boots, with no modern rows',()=>{const a={...defaultAppearance,frontThighStyle:1,garb:3,garbBoots:1};assert.deepEqual(keys(a,'Outfit'),['garb','frontThighPantsVariant','garbBoots']);assert.deepEqual(keys({...a,garb:21},'Outfit'),['garb','garbBoots'],'no hose under leg armour');const rows=customizerRows(a,'Outfit');assert.equal(rows.find(c=>c.name==='garb').options.length,24,'every garment, no None');assert.deepEqual(rows.find(c=>c.name==='frontThighPantsVariant').options.map(o=>o.value),[1,2,3,4,5],'hose in the plain fabrics');assert.ok(!['Outfit','Accessories'].some(t=>keys(a,t).some(x=>/shirt|vest|Sleeve|shoe|headwear|glasses/i.test(x))));});
test('accessory detail rows follow compatible selections',()=>{for(const necklace of [0,1,2,3,4])assert.ok(!keys({...defaultAppearance,necklace},'Accessories').includes('pendant'));for(const necklace of [5,6,7]){const rows=keys({...defaultAppearance,necklace},'Accessories');assert.equal(rows[rows.indexOf('necklace')+1],'pendant');}assert.ok(!customizerRows(defaultAppearance,'Accessories').find(c=>c.name==='wristAccessory').options.some(o=>o.value===1),'no wristwatch');});
test('arrows wrap available options and preserve undo inputs',()=>{const a={...defaultAppearance,garb:1,garbBoots:1};const c=customizerRows(a,'Outfit').find(x=>x.name==='garb');const next=cycleCustomizer(a,c,-1);assert.equal(next.garb,24);assert.equal(a.garb,1);assert.equal(cycleCustomizer(next,customizerRows(next,'Outfit').find(x=>x.name==='garb'),1).garb,1);});
test('release counters use contiguous indices; development preserves names',()=>{const c=customizerRows({...defaultAppearance,earrings:2},'Accessories').find(x=>x.name==='earrings');assert.equal(customizerOptionText(c),`3 / ${c.options.length}`);assert.equal(customizerOptionText(c,true),c.options[2].label);assert.ok(keys(defaultAppearance,'Face').includes('lipColor'));assert.ok(!keys(defaultAppearance,'Accessories').includes('lipColor'));});
import {setCustomizer,customizerOptionName,customizerSwatches} from '../src/customizer-rows.mjs';
test('player-facing option names never show asset ids',()=>{const a={...defaultAppearance,headwear:2,necklace:5,earrings:1,bodyType:1,femaleShirtStyle:3};for(const tab of ['Face','Hair','Outfit','Accessories'])for(const c of customizerRows(a,tab))for(const o of c.options){const name=customizerOptionName(c,o.value);assert.doesNotMatch(name,/variant|_|\.png|previous|copy of|merged|^\d+$/i,`${c.name}: ${name}`);}const head=customizerRows(a,'Face').find(c=>c.name==='headStyle');assert.equal(customizerOptionName(head,head.options[1].value),'Face 1');});
test('chips jump straight to an option with the arrows’ side effects',()=>{const a={...defaultAppearance,garb:1,garbBoots:1};const c=customizerRows(a,'Outfit').find(x=>x.name==='garbBoots');const next=setCustomizer(a,c,3);assert.equal(next.garbBoots,3);assert.equal(setCustomizer(a,c,99),a);assert.equal(customizerOptionName(customizerRows(next,'Outfit').find(x=>x.name==='garb'),4),"Dúnedain Ranger's Gugel");});
test('colour rows have a swatch for every option',()=>{for(const [name,colours] of Object.entries(customizerSwatches)){const c=['Face','Hair','Outfit','Accessories'].flatMap(t=>customizerRows({...defaultAppearance,headwear:21,necklace:5,hairSet:1,maleHairStyle:1,frontShoe:4},t)).find(x=>x.name===name);if(c)assert.ok(colours.length>=c.options.length,name);}});
import {FABRICS,FEMALE_TOP_FABRICS,fabricName} from '../src/fabrics.mjs';
import fs from 'node:fs';
const swatchMap=fs.readFileSync(new URL('../src/fabric-swatches.ts',import.meta.url),'utf8');
const FABRIC_SWATCHES=new Proxy({},{get:(_,k)=>['webp','png'].some(e=>swatchMap.includes(`"${k}":require('../assets/ui/fabrics/${k}.${e}')`)&&fs.existsSync(new URL(`../assets/ui/fabrics/${k}.${e}`,import.meta.url)))});
test('every fabric has a real name and a baked swatch',()=>{
 for(const c of customizerRows({...defaultAppearance,shirtStyle:6,frontSleeveStyle:1,frontThighStyle:1,vestStyle:8},'Outfit').filter(c=>/Variant$/.test(c.name)))for(const o of c.options.filter(o=>o.value))assert.doesNotMatch(customizerOptionName(c,o.value),/fabric \d|variant|texture/i,c.name);
 assert.equal(fabricName('shirtVariant',13),'Holographic');assert.equal(fabricName('femaleShirtVariant',14,{femaleShirtStyle:3}),'Holographic');assert.equal(fabricName('femaleShirtVariant',13,{femaleShirtStyle:12}),'Holographic');assert.equal(fabricName('frontThighPantsVariant',6),'Black leather');
 for(let i=1;i<=FABRICS.length;i++){assert.ok(FABRIC_SWATCHES[`top-${i}`]);assert.ok(FABRIC_SWATCHES[`pants-${i}`]);}
 for(let i=1;i<=FEMALE_TOP_FABRICS.length;i++)assert.ok(FABRIC_SWATCHES[`ftop-${i}`]);
});
test('a hose fabric runs waist to hem',()=>{
 const a={...defaultAppearance,frontThighStyle:1,backThighStyle:1,garb:1,garbBoots:1};
 const legs=customizerRows(a,'Outfit','Hose & boots').find(c=>c.name==='frontThighPantsVariant');
 const c=setCustomizer(a,legs,5);
 for(const k of ['frontThighPantsVariant','backThighPantsVariant','frontShinPantsVariant','backShinPantsVariant','frontShinPants2Variant','waistClothingVariant'])assert.equal(c[k],5,k);
 assert.ok(!customizerRows(c,'Outfit','Hose & boots').some(r=>['waistClothingVariant','frontShinPantsVariant'].includes(r.name)),'follower rows stay hidden');
});
